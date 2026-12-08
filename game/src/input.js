// Keyboard + mouse state. The game reads this each frame; nothing here
// touches the world, so the self-test can drive the world without input.

import { KEYS } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, movedAt: 0, clicked: null, down: false };
  const pressed = new Set(); // edge-triggered: consumed by the game each frame

  function codeOf(e) {
    return e.code || e.key;
  }

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(codeOf(e));
    keys.add(codeOf(e));
  });
  window.addEventListener('keyup', (e) => keys.delete(codeOf(e)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    mouse.movedAt = performance.now();
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.down = true;
    mouse.clicked = {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    };
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  function dir() {
    let x = 0;
    let y = 0;
    if (KEYS.left.some((c) => keys.has(c))) x -= 1;
    if (KEYS.right.some((c) => keys.has(c))) x += 1;
    if (KEYS.up.some((c) => keys.has(c))) y -= 1;
    if (KEYS.down.some((c) => keys.has(c))) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  function wasPressed(codes) {
    for (const c of codes) if (pressed.has(c)) return true;
    return false;
  }

  function endFrame() {
    pressed.clear();
    mouse.clicked = null;
  }

  return {
    keys,
    mouse,
    dir,
    wasPressed,
    endFrame,
    get sprinting() {
      return KEYS.sprint.some((c) => keys.has(c));
    },
  };
}
