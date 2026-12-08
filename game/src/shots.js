// Deterministic poses for the screenshots (?shot=cover|title|play|goal).
// Each pose sets the world to a fixed, readable scene: pitch, both goals,
// both teams, the ball, the scoreboard and the clock all visible.

import { PITCH } from './config.js';

const CX = PITCH.x + PITCH.w / 2;
const CY = PITCH.y + PITCH.h / 2;

function place(world, id, x, y) {
  const p = world.players.find((q) => q.id === id);
  if (p) {
    p.x = x;
    p.y = y;
    p.vx = 0;
    p.vy = 0;
  }
}

export function applyShot(world, name) {
  world.events = [];
  if (name === 'title') {
    world.phase = 'title';
    world.score = { senja: 0, pelita: 0 };
    world.clock = 120;
    return;
  }
  if (name === 'play') {
    world.phase = 'play';
    world.score = { senja: 1, pelita: 0 };
    world.clock = 83; // 01:23
    world.ball.x = CX + 260;
    world.ball.y = CY - 60;
    world.ball.vx = 180;
    world.ball.vy = 40;
    place(world, 'senja-4', CX + 180, CY - 20);
    place(world, 'senja-3', CX + 90, CY + 110);
    place(world, 'senja-1', PITCH.x + 300, CY - 120);
    place(world, 'senja-2', PITCH.x + 320, CY + 130);
    place(world, 'senja-0', PITCH.x + 70, CY + 30);
    place(world, 'pelita-4', CX + 330, CY + 40);
    place(world, 'pelita-3', CX + 200, CY - 130);
    place(world, 'pelita-1', PITCH.x + PITCH.w - 260, CY - 110);
    place(world, 'pelita-2', PITCH.x + PITCH.w - 240, CY + 120);
    place(world, 'pelita-0', PITCH.x + PITCH.w - 60, CY - 10);
    world.events.push({ t: 83, text: 'Senja press high — the crowd is on its feet.' });
    return;
  }
  if (name === 'goal') {
    world.phase = 'goal';
    world.phaseT = 0.6;
    world.score = { senja: 2, pelita: 1 };
    world.clock = 31; // 00:31
    world.lastGoal = { team: 'senja', scorer: 'senja-4' };
    world.ball.x = PITCH.x + PITCH.w - 10;
    world.ball.y = CY - 12;
    world.ball.vx = 60;
    world.ball.vy = 0;
    place(world, 'senja-4', CX + 320, CY - 30);
    place(world, 'senja-3', CX + 180, CY + 90);
    place(world, 'senja-1', PITCH.x + 420, CY - 140);
    place(world, 'senja-2', PITCH.x + 400, CY + 150);
    place(world, 'senja-0', PITCH.x + 80, CY);
    place(world, 'pelita-4', CX + 380, CY + 60);
    place(world, 'pelita-3', CX + 240, CY - 120);
    place(world, 'pelita-1', PITCH.x + PITCH.w - 220, CY - 100);
    place(world, 'pelita-2', PITCH.x + PITCH.w - 200, CY + 140);
    place(world, 'pelita-0', PITCH.x + PITCH.w - 50, CY + 40);
    world.events.push({ t: 31, text: 'GOAL! Senja Strikers make it 2–1.' });
    return;
  }
  // cover: late-game tension, 2–1, ball loose in front of the Pelita goal.
  world.phase = 'play';
  world.score = { senja: 2, pelita: 1 };
  world.clock = 47; // 00:47
  world.ball.x = CX + 300;
  world.ball.y = CY + 10;
  world.ball.vx = 240;
  world.ball.vy = -30;
  place(world, 'senja-4', CX + 220, CY - 40);
  place(world, 'senja-3', CX + 130, CY + 120);
  place(world, 'senja-1', PITCH.x + 340, CY - 130);
  place(world, 'senja-2', PITCH.x + 360, CY + 140);
  place(world, 'senja-0', PITCH.x + 70, CY - 20);
  place(world, 'pelita-4', CX + 360, CY + 70);
  place(world, 'pelita-3', CX + 250, CY - 110);
  place(world, 'pelita-1', PITCH.x + PITCH.w - 250, CY - 120);
  place(world, 'pelita-2', PITCH.x + PITCH.w - 230, CY + 130);
  place(world, 'pelita-0', PITCH.x + PITCH.w - 55, CY + 15);
  world.events.push({ t: 47, text: '47 seconds left — Senja hunt a third.' });
}
