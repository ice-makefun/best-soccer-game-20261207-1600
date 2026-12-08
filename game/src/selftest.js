// Headless checks (?selftest=1): run the world without input and assert the
// match rules. Results land on window.__selftest as { pass, fail, total, checks }.

import { MATCH_SECONDS, PITCH } from './config.js';
import { createWorld, doPass, doShoot, resetPositions, startMatch, stepWorld } from './world.js';

const CX = PITCH.x + PITCH.w / 2;
const CY = PITCH.y + PITCH.h / 2;

function fakeInput() {
  return {
    dir: () => ({ x: 0, y: 0 }),
    wasPressed: () => false,
    sprinting: false,
    mouse: { x: 0, y: 0, movedAt: 0, clicked: null },
  };
}

export function runSelftest() {
  const checks = [];
  const check = (name, ok, detail = '') => checks.push({ name, ok: !!ok, detail });

  // 1. A fresh world holds two teams of five, a ball and a two-minute clock.
  const w0 = createWorld(7);
  check('world has 10 players', w0.players.length === 10, `got ${w0.players.length}`);
  check('clock starts at 2:00', w0.clock === MATCH_SECONDS, `got ${w0.clock}`);
  check('score starts 0-0', w0.score.senja === 0 && w0.score.pelita === 0);

  // 2. Kickoff puts the ball on the centre spot and Senja in possession shape.
  startMatch(w0);
  check('match starts in play', w0.phase === 'play');
  check('ball on centre spot at kickoff', w0.ball.x === CX && w0.ball.y === CY);
  const taker = w0.players.find((p) => p.id === 'senja-3');
  check('kickoff forward beside the ball', Math.abs(taker.x - CX) <= 30 && taker.y === CY);
  const support = w0.players.find((p) => p.id === 'senja-4');
  check('second forward behind the taker', Math.abs(support.x - CX) <= 80 && support.y === CY + 40);

  // 3. A ball crossing the right goal line inside the mouth scores for Senja.
  const w1 = createWorld(7);
  startMatch(w1);
  w1.ball.x = PITCH.x + PITCH.w + 30;
  w1.ball.y = CY;
  w1.ball.vx = 400;
  w1.ball.vy = 0;
  stepWorld(w1, 1 / 60, fakeInput());
  check('goal in right mouth scores for Senja', w1.phase === 'goal' && w1.score.senja === 1, `phase=${w1.phase} score=${w1.score.senja}`);
  check('goal phase resumes play', (() => {
    for (let i = 0; i < 130; i++) stepWorld(w1, 1 / 60, fakeInput());
    return w1.phase === 'play' && Math.abs(w1.ball.x - CX) < 120;
  })());

  // 4. A ball crossing the left goal line inside the mouth scores for Pelita.
  const w2 = createWorld(7);
  startMatch(w2);
  w2.ball.x = PITCH.x - 30;
  w2.ball.y = CY;
  w2.ball.vx = -400;
  stepWorld(w2, 1 / 60, fakeInput());
  check('goal in left mouth scores for Pelita', w2.score.pelita === 1, `score=${w2.score.pelita}`);

  // 5. A ball hitting the goal line outside the mouth bounces back.
  const w3 = createWorld(7);
  startMatch(w3);
  w3.ball.x = PITCH.x + 4;
  w3.ball.y = PITCH.y + 20;
  w3.ball.vx = -300;
  stepWorld(w3, 1 / 60, fakeInput());
  check('ball bounces off the wall outside the mouth', w3.ball.vx > 0 && w3.phase === 'play');

  // 6. The clock runs out and the match ends.
  const w4 = createWorld(7);
  startMatch(w4);
  w4.clock = 0.5;
  stepWorld(w4, 1, fakeInput());
  check('clock hitting zero ends the match', w4.phase === 'fulltime' && w4.clock === 0);

  // 7. Shooting adds real velocity; passing moves the ball toward a mate.
  const w5 = createWorld(7);
  startMatch(w5);
  const shooter = w5.players.find((p) => p.id === 'senja-4');
  w5.ball.x = shooter.x + 10;
  w5.ball.y = shooter.y;
  const shot = doShoot(w5, shooter);
  check('shoot fires the ball toward goal', shot && w5.ball.vx > 300, `vx=${w5.ball.vx.toFixed(0)}`);
  const w6 = createWorld(7);
  startMatch(w6);
  const passer = w6.players.find((p) => p.id === 'senja-4');
  w6.ball.x = passer.x + 10;
  w6.ball.y = passer.y;
  const passed = doPass(w6, passer);
  check('pass moves the ball to a teammate', passed && Math.abs(w6.ball.vx) + Math.abs(w6.ball.vy) > 100);

  // 8. A long simulation stays finite and the keeper stays near its goal.
  const w7 = createWorld(11);
  startMatch(w7);
  let finite = true;
  for (let i = 0; i < 9000; i++) {
    stepWorld(w7, 1 / 60, fakeInput());
    for (const p of w7.players) {
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) finite = false;
    }
    if (!Number.isFinite(w7.ball.x) || !Number.isFinite(w7.ball.y)) finite = false;
    if (w7.phase === 'fulltime') break;
  }
  check('two-minute simulation stays finite', finite);
  check('simulation reaches full time', w7.phase === 'fulltime', `phase=${w7.phase}`);
  const gk = w7.players.find((p) => p.id === 'senja-0');
  check('keeper stays near its own goal', Math.abs(gk.x - (PITCH.x + 34)) < 220, `gk.x=${gk.x.toFixed(0)}`);
  check('simulation produces goals or shots', w7.score.senja + w7.score.pelita > 0 || w7.stats.shots.senja + w7.stats.shots.pelita > 0,
    `score ${w7.score.senja}-${w7.score.pelita}, shots ${w7.stats.shots.senja}-${w7.stats.shots.pelita}`);

  // 9. Restart resets the score and the clock.
  startMatch(w7);
  check('restart resets score and clock', w7.score.senja === 0 && w7.score.pelita === 0 && w7.clock === MATCH_SECONDS);

  // 10. resetPositions is symmetric for both kickoff teams.
  const w8 = createWorld(7);
  resetPositions(w8, 'pelita');
  const pelitaTaker = w8.players.find((p) => p.id === 'pelita-3');
  check('Pelita kickoff mirrors Senja', Math.abs(pelitaTaker.x - CX) <= 30 && pelitaTaker.y === CY);

  const pass = checks.filter((c) => c.ok).length;
  return { pass, fail: checks.length - pass, total: checks.length, checks };
}
