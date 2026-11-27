// Every tuning number and colour for Turkey Run in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. One metre of run is 40 px of scrolling ground.
export const FIELD = { width: 1280, height: 720, groundY: 620, metresPerPx: 1 / 40 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The turkey: a short hop clears a hay bale, a full jump clears the oven. */
export const TURKEY = {
  x: 220,
  width: 84,
  height: 64,
  duckHeight: 38,
  gravity: 2000,
  jumpVelocity: -900,
  doubleJumpVelocity: -820,
  invulnerable: 1.5,
};

export const LIVES = 3;

/** How far the farmer starts behind the turkey, in px, and how much closer each hit brings him. */
export const FARMER = { gapStart: 210, gapPerLife: 55, minGap: 46 };

/** Scroll speed in px/s: the run gets faster every 250 m. */
export const SPEED = { base: 340, perLevel: 16, max: 620 };

/** Seconds of run per level; speeds and spawn rates stop growing at the last level. */
export const LEVEL = { metres: 250, max: 12 };

/** The finish line: reach this many metres and the turkey escapes to the woods. */
export const ESCAPE_DISTANCE = 1500;

/** Obstacles the turkey meets on the run. `kind` decides how to beat it: jump or duck. */
export const OBSTACLES = {
  oven: { width: 92, height: 112, kind: 'jump', points: 5 },
  hay: { width: 74, height: 62, kind: 'jump', points: 3 },
  fence: { width: 58, height: 80, kind: 'jump', points: 3 },
  groundKnife: { width: 26, height: 72, kind: 'jump', points: 5 },
  flyingKnife: { width: 96, height: 26, kind: 'duck', points: 6 },
};
export const SPAWN = { interval: 1.05, intervalScale: 0.93, minInterval: 0.62 };

/** Pickups: corn is common, pie and the golden feather are rare treats. */
export const PICKUPS = {
  corn: { size: 30, points: 10 },
  pie: { size: 36, points: 25 },
  feather: { size: 30, points: 50 },
};
export const PICKUP_INTERVAL = 1.6;

/** How many obstacles and pickups can exist at once; the pools are allocated once, at boot. */
export const POOL_SIZE = 48;

export const PALETTE = {
  skyTop: '#2b1a3e',
  skyMid: '#b8452c',
  skyLow: '#f2a541',
  sun: '#ffd97a',
  cloud: '#f7d9b0',
  hillFar: '#7a4a2b',
  hillNear: '#5d3a22',
  barn: '#8c2f26',
  barnRoof: '#5e1f18',
  ground: '#6b4423',
  grass: '#c98a2e',
  grassDark: '#a06a1f',
  pumpkin: '#e8721c',
  turkeyBody: '#8a5230',
  turkeyDark: '#5e3520',
  turkeyWing: '#6e3f24',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c0392b', '#8a4b2a'],
  head: '#d9a066',
  beak: '#e8a33c',
  wattle: '#e5534b',
  eye: '#1c1410',
  leg: '#e8a33c',
  farmerShirt: '#b8302a',
  farmerHat: '#e8c33c',
  farmerSkin: '#e8b88a',
  farmerPants: '#3a5a8c',
  ovenBody: '#3c414d',
  ovenDoor: '#ff7a1a',
  ovenTrim: '#c9ced6',
  knifeBlade: '#dfe3ea',
  knifeHandle: '#7a4a26',
  hay: '#e8c33c',
  hayDark: '#c99a1f',
  fence: '#7a5230',
  corn: '#f2c94c',
  cornHusk: '#4e9b47',
  pie: '#e8a33c',
  feather: '#ffd94d',
  panel: '#241a12',
  panelEdge: '#f2a541',
  text: '#fff3e0',
  muted: '#e8c9a0',
  danger: '#ff5a3c',
  good: '#7ddb6a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
