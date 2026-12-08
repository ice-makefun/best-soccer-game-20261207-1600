// Senja Cup: shared constants for the pitch, the teams and the match rules.
// The pitch is horizontal: Senja Strikers (amber) attack the right goal,
// Pelita United (teal) attack the left goal. One period, two minutes.

export const VIEW = { w: 1280, h: 720 };

// Playable pitch area, below the scoreboard strip.
export const PITCH = { x: 64, y: 96, w: 1152, h: 552 };
export const GOAL = { depth: 26, mouth: 168 }; // mouth height, centred vertically
export const MATCH_SECONDS = 120;

export const TEAMS = {
  senja: {
    key: 'senja',
    name: 'Senja Strikers',
    short: 'SEN',
    home: 'left', // defends the left goal, attacks right
    kit: '#f5a623',
    kitDark: '#b97a12',
    trim: '#fff3d6',
    skin: ['#8d5524', '#c68642', '#e0ac69', '#f1c27d'],
  },
  pelita: {
    key: 'pelita',
    name: 'Pelita United',
    short: 'PEL',
    home: 'right',
    kit: '#1fa8a0',
    kitDark: '#0f6f6a',
    trim: '#d9fffb',
    skin: ['#5d4037', '#8d5524', '#a67c52', '#e0ac69'],
  },
};

// Formation spots as fractions of the pitch (x from own goal, y across).
// Each side: goalkeeper, two defenders, two forwards.
export const FORMATION = [
  { role: 'gk', x: 0.05, y: 0.5 },
  { role: 'df', x: 0.3, y: 0.28 },
  { role: 'df', x: 0.3, y: 0.72 },
  { role: 'fw', x: 0.58, y: 0.3 },
  { role: 'fw', x: 0.58, y: 0.7 },
];

export const PLAYER_R = 14;
export const BALL_R = 9;

export const TUNING = {
  playerAccel: 1500,
  playerMax: 250,
  sprintMax: 330,
  sprintDrain: 0.55, // stamina per second while sprinting
  staminaRegen: 0.22,
  ballFriction: 0.55, // per second, exponential
  ballMax: 900,
  shootPower: 640,
  passPower: 420,
  kickCooldown: 0.45,
  tackleCooldown: 0.9,
  tackleRange: 30,
  aiReact: 0.12,
  gkReach: 190,
};

export const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  shoot: ['Space'],
  pass: ['KeyX'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  pause: ['KeyP'],
  mute: ['KeyM'],
  restart: ['KeyR'],
  start: ['Enter'],
};
