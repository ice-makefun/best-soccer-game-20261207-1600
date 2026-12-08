// Senja Cup world: players, ball, physics, AI, goals and the match clock.
// Pure state + step functions; rendering lives in render.js, so the
// self-test can run the world headless and the shot poses can place it.

import { BALL_R, FORMATION, GOAL, MATCH_SECONDS, PITCH, PLAYER_R, TEAMS, TUNING } from './config.js';
import { makeRng, range } from './random.js';

const CX = PITCH.x + PITCH.w / 2;
const CY = PITCH.y + PITCH.h / 2;
const GOAL_TOP = CY - GOAL.mouth / 2;
const GOAL_BOT = CY + GOAL.mouth / 2;

export function goalLineX(teamKey) {
  return teamKey === 'senja' ? PITCH.x : PITCH.x + PITCH.w;
}

export function attackDir(teamKey) {
  return teamKey === 'senja' ? 1 : -1; // Senja attacks right, Pelita attacks left
}

export function createWorld(seed = 20261207) {
  const rng = makeRng(seed);
  const players = [];
  for (const teamKey of ['senja', 'pelita']) {
    const team = TEAMS[teamKey];
    FORMATION.forEach((spot, i) => {
      // Mirror x for Pelita (they defend the right goal).
      const fx = teamKey === 'senja' ? spot.x : 1 - spot.x;
      players.push({
        id: `${teamKey}-${i}`,
        team: teamKey,
        role: spot.role,
        num: i + 1,
        home: { x: PITCH.x + fx * PITCH.w, y: PITCH.y + spot.y * PITCH.h },
        x: PITCH.x + fx * PITCH.w,
        y: PITCH.y + spot.y * PITCH.h,
        vx: 0,
        vy: 0,
        face: attackDir(teamKey),
        stamina: 1,
        kickCd: 0,
        tackleCd: 0,
        aiWait: range(rng, 0, TUNING.aiReact),
        skin: team.skin[i % team.skin.length],
        controlled: false,
      });
    });
  }
  return {
    rng,
    seed,
    players,
    ball: { x: CX, y: CY, vx: 0, vy: 0, lastTouch: null, spin: 0 },
    score: { senja: 0, pelita: 0 },
    clock: MATCH_SECONDS, // counts down during play
    phase: 'title', // title | play | goal | fulltime | paused
    phaseT: 0, // time spent in the current phase
    lastGoal: null, // { team, scorer }
    goalScorers: [],
    kickoffTeam: 'senja',
    controlledId: 'senja-4',
    events: [], // { t, text } — commentary feed, newest last
    stats: { shots: { senja: 0, pelita: 0 }, tackles: 0, saves: 0 },
    shake: 0,
  };
}

export function teamPlayers(world, teamKey) {
  return world.players.filter((p) => p.team === teamKey);
}

export function controlledPlayer(world) {
  return world.players.find((p) => p.id === world.controlledId) || null;
}

export function ballOwner(world) {
  const b = world.ball;
  let best = null;
  let bestD = 34;
  for (const p of world.players) {
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function log(world, text) {
  world.events.push({ t: world.clock, text });
  if (world.events.length > 5) world.events.shift();
}

export function resetPositions(world, kickoffTeam) {
  world.kickoffTeam = kickoffTeam;
  for (const p of world.players) {
    p.x = p.home.x;
    p.y = p.home.y;
    p.vx = 0;
    p.vy = 0;
    p.kickCd = 0;
    p.tackleCd = 0;
    p.stamina = 1;
    p.face = attackDir(p.team);
  }
  // Kickoff team takes the centre: one forward on the ball, the other behind.
  const takers = teamPlayers(world, kickoffTeam).filter((p) => p.role === 'fw');
  if (takers[0]) {
    takers[0].x = CX - attackDir(kickoffTeam) * 26;
    takers[0].y = CY;
  }
  if (takers[1]) {
    takers[1].x = CX - attackDir(kickoffTeam) * 70;
    takers[1].y = CY + 40;
  }
  world.ball.x = CX;
  world.ball.y = CY;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.lastTouch = null;
  // Control the kickoff team's forward nearest the ball.
  const ctrl = teamPlayers(world, 'senja')
    .filter((p) => p.role !== 'gk')
    .sort((a, b) => Math.hypot(a.x - CX, a.y - CY) - Math.hypot(b.x - CX, b.y - CY))[0];
  if (ctrl) {
    world.controlledId = ctrl.id;
    for (const p of world.players) p.controlled = p.id === ctrl.id;
  }
}

export function startMatch(world) {
  world.score = { senja: 0, pelita: 0 };
  world.clock = MATCH_SECONDS;
  world.goalScorers = [];
  world.events = [];
  world.stats = { shots: { senja: 0, pelita: 0 }, tackles: 0, saves: 0 };
  world.lastGoal = null;
  resetPositions(world, 'senja');
  world.phase = 'play';
  world.phaseT = 0;
  log(world, 'Kick-off! Senja Strikers get us going.');
}

function switchControl(world) {
  // Auto-switch to the Senja outfielder nearest the ball.
  const b = world.ball;
  const cands = teamPlayers(world, 'senja').filter((p) => p.role !== 'gk');
  let best = null;
  let bestD = Infinity;
  for (const p of cands) {
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best && best.id !== world.controlledId) {
    world.controlledId = best.id;
    for (const p of world.players) p.controlled = p.id === best.id;
  }
}

function clampToPitch(p, r) {
  p.x = Math.max(PITCH.x + r, Math.min(PITCH.x + PITCH.w - r, p.x));
  p.y = Math.max(PITCH.y + r, Math.min(PITCH.y + PITCH.h - r, p.y));
}

function movePlayer(world, p, mx, my, dt, sprint) {
  const max = sprint && p.stamina > 0.05 ? TUNING.sprintMax : TUNING.playerMax;
  p.vx += mx * TUNING.playerAccel * dt;
  p.vy += my * TUNING.playerAccel * dt;
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > max) {
    p.vx = (p.vx / sp) * max;
    p.vy = (p.vy / sp) * max;
  }
  // Friction when no input.
  if (mx === 0 && my === 0) {
    p.vx *= Math.pow(0.0015, dt);
    p.vy *= Math.pow(0.0015, dt);
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampToPitch(p, PLAYER_R);
  if (Math.abs(mx) > 0.01) p.face = Math.sign(mx);
  if (sprint && (mx !== 0 || my !== 0)) p.stamina = Math.max(0, p.stamina - TUNING.sprintDrain * dt);
  else p.stamina = Math.min(1, p.stamina + TUNING.staminaRegen * dt);
  p.kickCd = Math.max(0, p.kickCd - dt);
  p.tackleCd = Math.max(0, p.tackleCd - dt);
}

function shootBall(world, p, tx, ty, power) {
  const dx = tx - world.ball.x;
  const dy = ty - world.ball.y;
  const d = Math.hypot(dx, dy) || 1;
  world.ball.vx = (dx / d) * power;
  world.ball.vy = (dy / d) * power;
  world.ball.lastTouch = p.id;
  p.kickCd = TUNING.kickCooldown;
  world.shake = Math.min(10, 3 + power / 160);
}

export function doShoot(world, p) {
  const b = world.ball;
  const d = Math.hypot(p.x - b.x, p.y - b.y);
  if (d > PLAYER_R + BALL_R + 14 || p.kickCd > 0) return false;
  const targetX = goalLineX(p.team === 'senja' ? 'pelita' : 'senja');
  // Aim slightly inside the far post, with a little error.
  const aimY = CY + (world.rng() - 0.5) * GOAL.mouth * 0.7;
  shootBall(world, p, targetX, aimY, TUNING.shootPower);
  world.stats.shots[p.team] += 1;
  return true;
}

export function doPass(world, p) {
  const b = world.ball;
  const d = Math.hypot(p.x - b.x, p.y - b.y);
  if (d > PLAYER_R + BALL_R + 14 || p.kickCd > 0) return false;
  // Nearest teammate roughly ahead (toward the attacked goal).
  const dir = attackDir(p.team);
  const mates = teamPlayers(world, p.team).filter((m) => m.id !== p.id);
  mates.sort((a, c) => {
    const sa = (a.x - p.x) * dir * 2 - Math.abs(a.y - p.y);
    const sc = (c.x - p.x) * dir * 2 - Math.abs(c.y - p.y);
    return sc - sa;
  });
  const mate = mates[0];
  if (!mate) return false;
  shootBall(world, p, mate.x, mate.y, TUNING.passPower);
  return true;
}

function aiMove(world, p, dt) {
  const b = world.ball;
  const dir = attackDir(p.team);
  const ownGoalX = goalLineX(p.team);
  const foeGoalX = goalLineX(p.team === 'senja' ? 'pelita' : 'senja');
  const distBall = Math.hypot(p.x - b.x, p.y - b.y);
  p.aiWait -= dt;

  let tx = p.home.x;
  let ty = p.home.y;
  let sprint = false;

  if (p.role === 'gk') {
    // Hold the line, shuffle with the ball; rush out when it is close.
    const ballNear = Math.abs(b.x - ownGoalX) < TUNING.gkReach && Math.abs(b.y - CY) < 190;
    tx = ownGoalX + dir * 34;
    ty = CY + (b.y - CY) * 0.55;
    if (ballNear) {
      tx = b.x;
      ty = b.y;
      sprint = true;
    }
  } else {
    const owner = ballOwner(world);
    const myTeamHasIt = owner && owner.team === p.team;
    const iAmNearest = (() => {
      let best = null;
      let bestD = Infinity;
      for (const m of teamPlayers(world, p.team)) {
        if (m.role === 'gk') continue;
        const dd = Math.hypot(m.x - b.x, m.y - b.y);
        if (dd < bestD) {
          bestD = dd;
          best = m;
        }
      }
      return best === p;
    })();

    if (owner === p) {
      // I have the ball: dribble at goal, shoot in range, pass if crowded.
      const distGoal = Math.hypot(foeGoalX - p.x, CY - p.y);
      const nearestFoe = Math.min(
        ...teamPlayers(world, p.team === 'senja' ? 'pelita' : 'senja').map((f) => Math.hypot(f.x - p.x, f.y - p.y)),
      );
      if (distGoal < 300 && p.aiWait <= 0) {
        if (doShoot(world, p)) p.aiWait = TUNING.aiReact * 4;
      } else if (nearestFoe < 55 && p.aiWait <= 0) {
        if (doPass(world, p)) p.aiWait = TUNING.aiReact * 4;
      } else {
        tx = foeGoalX - dir * 60;
        ty = CY + (p.y - CY) * 0.4;
        sprint = distGoal > 320;
      }
    } else if (!myTeamHasIt && iAmNearest) {
      // Chase the ball.
      tx = b.x;
      ty = b.y;
      sprint = distBall > 130;
    } else if (myTeamHasIt) {
      // Support: push up, spread out.
      tx = p.home.x + dir * 170;
      ty = p.home.y + (b.y - CY) * 0.25;
    } else {
      // Mark: sit between the ball and our goal, near home.
      tx = (p.home.x + b.x) / 2 - dir * 40;
      ty = (p.home.y + b.y) / 2;
    }
  }

  // Steer toward the target.
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d > 8) movePlayer(world, p, dx / d, dy / d, dt, sprint);
  else movePlayer(world, p, 0, 0, dt, false);

  // Tackle: if the ball owner is a foe in reach, poke it loose.
  const owner = ballOwner(world);
  if (owner && owner.team !== p.team && p.tackleCd <= 0 && distBall < TUNING.tackleRange + PLAYER_R) {
    const b2 = world.ball;
    const ddx = b2.x - p.x;
    const ddy = b2.y - p.y;
    const dd = Math.hypot(ddx, ddy) || 1;
    b2.vx = (ddx / dd) * 300 + p.vx * 0.4;
    b2.vy = (ddy / dd) * 300 + p.vy * 0.4;
    b2.lastTouch = p.id;
    p.tackleCd = TUNING.tackleCooldown;
    world.stats.tackles += 1;
  }
}

function stepBall(world, dt) {
  const b = world.ball;
  const damp = Math.exp(-TUNING.ballFriction * dt);
  b.vx *= damp;
  b.vy *= damp;
  const sp = Math.hypot(b.vx, b.vy);
  if (sp > TUNING.ballMax) {
    b.vx = (b.vx / sp) * TUNING.ballMax;
    b.vy = (b.vy / sp) * TUNING.ballMax;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.spin += sp * dt * 0.02;

  // Top / bottom walls bounce.
  if (b.y < PITCH.y + BALL_R) {
    b.y = PITCH.y + BALL_R;
    b.vy = Math.abs(b.vy) * 0.82;
  }
  if (b.y > PITCH.y + PITCH.h - BALL_R) {
    b.y = PITCH.y + PITCH.h - BALL_R;
    b.vy = -Math.abs(b.vy) * 0.82;
  }

  // Goals: the mouth is open; the posts and the wall behind bounce.
  const inMouth = b.y > GOAL_TOP && b.y < GOAL_BOT;
  if (b.x < PITCH.x - GOAL.depth) {
    // Behind the left goal line.
    if (inMouth) return 'goal-left';
    b.x = PITCH.x - GOAL.depth;
    b.vx = Math.abs(b.vx) * 0.8;
  }
  if (b.x > PITCH.x + PITCH.w + GOAL.depth) {
    if (inMouth) return 'goal-right';
    b.x = PITCH.x + PITCH.w + GOAL.depth;
    b.vx = -Math.abs(b.vx) * 0.8;
  }
  if (!inMouth) {
    if (b.x < PITCH.x + BALL_R) {
      b.x = PITCH.x + BALL_R;
      b.vx = Math.abs(b.vx) * 0.82;
    }
    if (b.x > PITCH.x + PITCH.w - BALL_R) {
      b.x = PITCH.x + PITCH.w - BALL_R;
      b.vx = -Math.abs(b.vx) * 0.82;
    }
  }
  return null;
}

function collidePlayers(world) {
  const b = world.ball;
  for (const p of world.players) {
    const dx = b.x - p.x;
    const dy = b.y - p.y;
    const d = Math.hypot(dx, dy);
    const min = PLAYER_R + BALL_R;
    if (d < min && d > 0.001) {
      // Push the ball out and give it some of the player's motion.
      const nx = dx / d;
      const ny = dy / d;
      b.x = p.x + nx * min;
      b.y = p.y + ny * min;
      const push = Math.max(60, Math.hypot(p.vx, p.vy) * 0.9);
      b.vx += nx * push * 0.25;
      b.vy += ny * push * 0.25;
      b.lastTouch = p.id;
    }
  }
  // Players gently separate from each other.
  const ps = world.players;
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i];
      const c = ps[j];
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_R * 2 - 2;
      if (d < min && d > 0.001) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        c.x += nx * push;
        c.y += ny * push;
      }
    }
  }
}

function onGoal(world, side) {
  // side: which goal the ball entered. Left goal belongs to Senja.
  const scoringTeam = side === 'goal-left' ? 'pelita' : 'senja';
  world.score[scoringTeam] += 1;
  const scorer = world.ball.lastTouch
    ? world.players.find((p) => p.id === world.ball.lastTouch)
    : null;
  world.lastGoal = { team: scoringTeam, scorer: scorer ? scorer.id : null };
  world.goalScorers.push({ team: scoringTeam, at: world.clock, by: scorer ? scorer.id : '—' });
  log(world, `GOAL! ${TEAMS[scoringTeam].name} make it ${world.score.senja}–${world.score.pelita}.`);
  world.phase = 'goal';
  world.phaseT = 0;
  world.shake = 10;
}

export function stepWorld(world, dt, input) {
  if (world.phase === 'play') {
    world.clock -= dt;
    if (world.clock <= 0) {
      world.clock = 0;
      world.phase = 'fulltime';
      world.phaseT = 0;
      log(world, 'Full time!');
      return;
    }
  }
  if (world.phase === 'goal') {
    world.phaseT += dt;
    // Ball drifts to a stop during the celebration, then kick off.
    stepBall(world, dt);
    if (world.phaseT > 1.8) {
      const conceded = world.lastGoal.team === 'senja' ? 'pelita' : 'senja';
      resetPositions(world, conceded);
      world.phase = 'play';
      world.phaseT = 0;
      log(world, 'Play resumes.');
    }
    return;
  }
  if (world.phase !== 'play') return;

  // Controlled player (Senja).
  const ctrl = controlledPlayer(world);
  if (ctrl && input) {
    const d = input.dir();
    movePlayer(world, ctrl, d.x, d.y, dt, input.sprinting);
    if (input.wasPressed(['Space'])) {
      // Shoot toward the mouse when it moved recently, else toward goal.
      const m = input.mouse;
      const recentMouse = performance.now() - m.movedAt < 2500;
      if (recentMouse && Math.hypot(m.x - world.ball.x, m.y - world.ball.y) > 60) {
        const p = ctrl;
        const b = world.ball;
        if (Math.hypot(p.x - b.x, p.y - b.y) <= PLAYER_R + BALL_R + 14 && p.kickCd <= 0) {
          shootBall(world, p, m.x, m.y, TUNING.shootPower);
          world.stats.shots.senja += 1;
        }
      } else {
        doShoot(world, ctrl);
      }
    }
    if (input.wasPressed(['KeyX'])) doPass(world, ctrl);
    if (input.mouse.clicked) {
      const c = input.mouse.clicked;
      const p = ctrl;
      const b = world.ball;
      if (Math.hypot(p.x - b.x, p.y - b.y) <= PLAYER_R + BALL_R + 14 && p.kickCd <= 0) {
        shootBall(world, p, c.x, c.y, TUNING.shootPower);
        world.stats.shots.senja += 1;
      }
    }
  }

  // Everyone else is AI — including Senja teammates.
  for (const p of world.players) {
    if (p.id === world.controlledId) continue;
    aiMove(world, p, dt);
  }

  switchControl(world);
  const goalSide = stepBall(world, dt);
  collidePlayers(world);
  if (goalSide) onGoal(world, goalSide);
  world.shake = Math.max(0, world.shake - dt * 22);
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function resultText(world) {
  const { senja, pelita } = world.score;
  if (senja > pelita) return 'Senja Strikers win!';
  if (pelita > senja) return 'Pelita United win.';
  return 'A draw under the Senja lights.';
}
