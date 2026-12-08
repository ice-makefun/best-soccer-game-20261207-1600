// Senja Cup rendering: a floodlit evening pitch, two kits, a readable ball,
// and a scoreboard with the clock. All drawing is plain canvas 2D.

import { BALL_R, GOAL, PITCH, PLAYER_R, TEAMS, VIEW } from './config.js';
import { formatClock, resultText } from './world.js';

const CX = PITCH.x + PITCH.w / 2;
const CY = PITCH.y + PITCH.h / 2;
const GOAL_TOP = CY - GOAL.mouth / 2;
const GOAL_BOT = CY + GOAL.mouth / 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx, t) {
  // Evening sky above the stands.
  const sky = ctx.createLinearGradient(0, 0, 0, PITCH.y);
  sky.addColorStop(0, '#1b2a4a');
  sky.addColorStop(1, '#3a2b52');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, PITCH.y);
  // Floodlight glow.
  for (const lx of [120, 640, 1160]) {
    const g = ctx.createRadialGradient(lx, 26, 4, lx, 26, 120);
    g.addColorStop(0, 'rgba(255,244,200,0.55)');
    g.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = g;
    ctx.fillRect(lx - 120, 0, 240, PITCH.y);
  }
  // Stands: dotted crowd rows.
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let x = 20; x < VIEW.w; x += 14) {
    for (let y = 52; y < 84; y += 12) {
      if ((x * 7 + y * 13) % 5 === 0) ctx.fillRect(x, y, 4, 4);
    }
  }
  // Grass: alternating mowing stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f8f4e' : '#2a8347';
    ctx.fillRect(PITCH.x + (i * PITCH.w) / stripes, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  // Subtle light sweep.
  const sweep = ctx.createLinearGradient(PITCH.x, 0, PITCH.x + PITCH.w, 0);
  sweep.addColorStop(0, 'rgba(255,255,255,0.05)');
  sweep.addColorStop(0.5, 'rgba(255,255,255,0)');
  sweep.addColorStop(1, 'rgba(255,255,255,0.05)');
  ctx.fillStyle = sweep;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);

  // Line markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(CX, PITCH.y);
  ctx.lineTo(CX, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CX, CY, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(CX, CY, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes.
  for (const left of [true, false]) {
    const bx = left ? PITCH.x : PITCH.x + PITCH.w - 150;
    ctx.strokeRect(bx, CY - 130, 150, 260);
    const sx = left ? PITCH.x : PITCH.x + PITCH.w - 62;
    ctx.strokeRect(sx, CY - 70, 62, 140);
    ctx.beginPath();
    ctx.arc(left ? PITCH.x + 104 : PITCH.x + PITCH.w - 104, CY, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  ctx.lineWidth = 2;
  for (const [cx, cy, a0] of [
    [PITCH.x, PITCH.y, 0],
    [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI],
    [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 12, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoal(ctx, left) {
  const x = left ? PITCH.x - GOAL.depth : PITCH.x + PITCH.w;
  ctx.fillStyle = '#e8e8e8';
  ctx.fillRect(x, GOAL_TOP - 4, GOAL.depth, 8);
  ctx.fillRect(x, GOAL_BOT - 4, GOAL.depth, 8);
  ctx.fillRect(left ? x : x + GOAL.depth - 6, GOAL_TOP, 6, GOAL.mouth);
  // Net: faint grid.
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  for (let gy = GOAL_TOP + 14; gy < GOAL_BOT; gy += 14) {
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + GOAL.depth, gy);
    ctx.stroke();
  }
  for (let gx = x + 8; gx < x + GOAL.depth; gx += 9) {
    ctx.beginPath();
    ctx.moveTo(gx, GOAL_TOP);
    ctx.lineTo(gx, GOAL_BOT);
    ctx.stroke();
  }
  // Posts.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(left ? PITCH.x : PITCH.x + PITCH.w, GOAL_TOP, 5, 0, Math.PI * 2);
  ctx.arc(left ? PITCH.x : PITCH.x + PITCH.w, GOAL_BOT, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, p, t) {
  const team = TEAMS[p.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + PLAYER_R - 2, PLAYER_R, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled ring + arrow.
  if (p.controlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 5, 0, Math.PI * 2);
    ctx.stroke();
    const bob = Math.sin(t * 5) * 3;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER_R - 16 + bob);
    ctx.lineTo(p.x - 7, p.y - PLAYER_R - 26 + bob);
    ctx.lineTo(p.x + 7, p.y - PLAYER_R - 26 + bob);
    ctx.closePath();
    ctx.fill();
  }
  // Body: kit circle with trim ring and number.
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Head.
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 3, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 6, 6.5, Math.PI, 0);
  ctx.fill();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 7);
  // Role tag for the keeper.
  if (p.role === 'gk') {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.fillText('GK', p.x, p.y - PLAYER_R - 8);
  }
}

function drawBall(ctx, b) {
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(b.x + 2, b.y + BALL_R - 2, BALL_R, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8f8f8';
  ctx.beginPath();
  ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Spinning patches.
  ctx.fillStyle = '#222222';
  for (let i = 0; i < 3; i++) {
    const a = b.spin + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(a) * 4.5, b.y + Math.sin(a) * 4.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, world) {
  const bw = 560;
  const bx = (VIEW.w - bw) / 2;
  const by = 14;
  const bh = 56;
  ctx.fillStyle = 'rgba(10,16,28,0.88)';
  rr(ctx, bx, by, bw, bh, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  // Left: Senja.
  ctx.fillStyle = TEAMS.senja.kit;
  ctx.beginPath();
  ctx.arc(bx + 34, by + bh / 2, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SEN', bx + 56, by + bh / 2 + 1);
  // Score.
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${world.score.senja} – ${world.score.pelita}`, bx + bw / 2, by + bh / 2 + 1);
  // Right: Pelita.
  ctx.fillStyle = TEAMS.pelita.kit;
  ctx.beginPath();
  ctx.arc(bx + bw - 34, by + bh / 2, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('PEL', bx + bw - 56, by + bh / 2 + 1);
  // Clock under the score.
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(formatClock(world.clock), bx + bw / 2, by + bh - 2);
  // Labels at the sides.
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'left';
  ctx.fillText('★ SENJA CUP', 24, by + 22);
  ctx.textAlign = 'right';
  ctx.fillText(world.phase === 'fulltime' ? 'FULL TIME' : '1ST HALF', VIEW.w - 24, by + 22);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('5 v 5  ·  2:00', VIEW.w - 24, by + 42);
}

function drawHelp(ctx) {
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD / arrows — move   ·   SPACE — shoot   ·   X — pass   ·   CLICK — shoot at cursor   ·   SHIFT — sprint   ·   P — pause   ·   M — mute', VIEW.w / 2, VIEW.h - 14);
}

function drawEvents(ctx, world) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  world.events.slice(-3).forEach((ev, i) => {
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = `rgba(255,255,255,${0.85 - i * 0.22})`;
    ctx.fillText(ev.text, 24, VIEW.h - 44 - (2 - i) * 20);
  });
}

function overlay(ctx, alpha) {
  ctx.fillStyle = `rgba(8,12,24,${alpha})`;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function centred(ctx, x, y, lines) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((l) => {
    ctx.font = l.font;
    ctx.fillStyle = l.color;
    ctx.fillText(l.text, x, y + l.dy);
  });
}

export function render(ctx, world, t) {
  ctx.save();
  if (world.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawPitch(ctx, t);
  drawGoal(ctx, true);
  drawGoal(ctx, false);
  // Players sorted so lower ones draw last.
  const sorted = [...world.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, t);
  drawBall(ctx, world.ball);
  drawScoreboard(ctx, world);
  drawHelp(ctx);
  drawEvents(ctx, world);

  if (world.phase === 'title') {
    overlay(ctx, 0.62);
    centred(ctx, VIEW.w / 2, 250, [
      { font: 'bold 64px system-ui, sans-serif', color: '#ffd76a', text: 'SENJA CUP', dy: 0 },
      { font: 'bold 24px system-ui, sans-serif', color: '#ffffff', text: 'Senja Strikers  vs  Pelita United', dy: 62 },
      { font: '18px system-ui, sans-serif', color: 'rgba(255,255,255,0.85)', text: '5-a-side under the lights. Two minutes, most goals wins.', dy: 104 },
      { font: '16px system-ui, sans-serif', color: 'rgba(255,255,255,0.7)', text: 'WASD / arrows to move · SPACE to shoot · X to pass · CLICK to shoot at the cursor', dy: 140 },
      { font: '16px system-ui, sans-serif', color: 'rgba(255,255,255,0.7)', text: 'SHIFT to sprint · P to pause · M to mute', dy: 166 },
      { font: 'bold 22px system-ui, sans-serif', color: '#ffffff', text: 'Press ENTER to kick off', dy: 216 },
    ]);
  } else if (world.phase === 'goal') {
    const team = TEAMS[world.lastGoal.team];
    overlay(ctx, 0.25);
    centred(ctx, VIEW.w / 2, 300, [
      { font: 'bold 72px system-ui, sans-serif', color: team.kit, text: 'GOOOL!', dy: 0 },
      { font: 'bold 26px system-ui, sans-serif', color: '#ffffff', text: `${team.name} — ${world.score.senja} : ${world.score.pelita}`, dy: 70 },
    ]);
  } else if (world.phase === 'fulltime') {
    overlay(ctx, 0.66);
    const winner = world.score.senja > world.score.pelita ? TEAMS.senja : world.score.pelita > world.score.senja ? TEAMS.pelita : null;
    centred(ctx, VIEW.w / 2, 260, [
      { font: 'bold 52px system-ui, sans-serif', color: '#ffffff', text: 'FULL TIME', dy: 0 },
      { font: 'bold 44px system-ui, sans-serif', color: winner ? winner.kit : '#ffffff', text: `${world.score.senja} – ${world.score.pelita}`, dy: 66 },
      { font: 'bold 24px system-ui, sans-serif', color: '#ffffff', text: resultText(world), dy: 118 },
      { font: '16px system-ui, sans-serif', color: 'rgba(255,255,255,0.75)', text: `Shots ${world.stats.shots.senja}–${world.stats.shots.pelita}  ·  Tackles ${world.stats.tackles}  ·  Saves ${world.stats.saves}`, dy: 152 },
      { font: 'bold 20px system-ui, sans-serif', color: '#ffd76a', text: 'Press R to play again', dy: 200 },
    ]);
  } else if (world.phase === 'paused') {
    overlay(ctx, 0.55);
    centred(ctx, VIEW.w / 2, 320, [
      { font: 'bold 48px system-ui, sans-serif', color: '#ffffff', text: 'PAUSED', dy: 0 },
      { font: '18px system-ui, sans-serif', color: 'rgba(255,255,255,0.8)', text: 'Press P to resume · R to restart the match', dy: 60 },
    ]);
  }
  ctx.restore();
}
