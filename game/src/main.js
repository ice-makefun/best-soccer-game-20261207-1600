// Senja Cup: game loop, screen flow and the debug hooks the play-test uses.
// ?selftest=1 runs the headless checks and prints the result on the page.
// ?shot=cover|title|play|goal poses the world for a screenshot.

import { VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import { runSelftest } from './selftest.js';
import { createWorld, startMatch, stepWorld } from './world.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');

const seed = Number(params.get('seed') || '20261207');
const world = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();
let pausedFrom = null;
let lastGoalSeen = null;

function setStatus(text) {
  statusEl.textContent = text;
  document.title = `Senja Cup — ${text}`;
}

function announce() {
  const s = world.score;
  if (world.phase === 'title') setStatus('Senja Cup. Press Enter to kick off.');
  else if (world.phase === 'play') setStatus(`Senja ${s.senja}, Pelita ${s.pelita}. ${Math.ceil(world.clock)} seconds left.`);
  else if (world.phase === 'goal') setStatus(`Goal! Senja ${s.senja}, Pelita ${s.pelita}.`);
  else if (world.phase === 'fulltime') setStatus(`Full time. Senja ${s.senja}, Pelita ${s.pelita}. Press R to play again.`);
  else if (world.phase === 'paused') setStatus('Paused. Press P to resume.');
}

let last = performance.now();
let elapsed = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;

  // Global keys, whatever the screen.
  if (input.wasPressed(['KeyM'])) {
    const muted = audio.toggleMute();
    setStatus(muted ? 'Sound muted.' : 'Sound on.');
  }
  if (input.wasPressed(['Enter']) && world.phase === 'title') {
    audio.unlock();
    audio.click();
    startMatch(world);
    announce();
  }
  if (input.wasPressed(['KeyR']) && (world.phase === 'fulltime' || world.phase === 'paused')) {
    audio.unlock();
    audio.click();
    startMatch(world);
    announce();
  }
  if (input.wasPressed(['KeyP']) && (world.phase === 'play' || world.phase === 'paused')) {
    audio.unlock();
    if (world.phase === 'play') {
      pausedFrom = 'play';
      world.phase = 'paused';
    } else {
      world.phase = pausedFrom || 'play';
    }
    announce();
  }

  // Sounds on phase changes.
  if (world.phase === 'goal' && lastGoalSeen !== world.lastGoal) {
    lastGoalSeen = world.lastGoal;
    audio.goal();
    audio.whistle();
  }
  if (world.phase === 'fulltime' && lastGoalSeen !== 'ft') {
    lastGoalSeen = 'ft';
    audio.whistle(true);
  }
  // A ?shot= pose is frozen: the screenshot shows the posed scene exactly,
  // with the clock and the ball where the pose put them.
  if (!frozen) {
    if (world.phase === 'play') {
      const before = world.score.senja + world.score.pelita;
      stepWorld(world, dt, input);
      const after = world.score.senja + world.score.pelita;
      if (after !== before) announce();
      if (world.phase === 'fulltime') announce();
    } else if (world.phase === 'goal') {
      stepWorld(world, dt, input);
      if (world.phase === 'play') announce();
    }
  }

  render(ctx, world, elapsed);
  input.endFrame();
  requestAnimationFrame(frame);
}

const shot = params.get('shot');
const frozen = !!shot;
if (params.get('selftest') === '1') {
  const result = runSelftest();
  window.__selftest = result;
  const pre = document.createElement('pre');
  pre.id = 'selftest-result';
  pre.textContent = JSON.stringify(result, null, 2);
  document.body.appendChild(pre);
  setStatus(`Self-test: ${result.pass}/${result.total} passed.`);
} else if (shot) {
  applyShot(world, shot);
  announce();
} else {
  world.phase = 'title';
  announce();
}

window.__game = {
  get screen() {
    return world.phase;
  },
  world,
  state: world,
  start: () => startMatch(world),
};

requestAnimationFrame(frame);
