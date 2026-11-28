// Every tuning number of CRUMBLEPEAK in one place: the canvas, the island's size, the twilight
// palette, the block registry, the crumble timings, the miner's body and the start of a run.
// Tiles are the unit of length; seconds are the unit of time.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface, in pixels; the canvas is scaled to the window by CSS. */
export const VIEW = { width: 1280, height: 720 };
/** The one typeface of the game (system fonts only; nothing is fetched). */
export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
/** The display face for CRUMBLEPEAK itself. */
export const DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
/** One tile on screen, in pixels (16px textures drawn at two times). */
export const TILE = 32;

/** The world, in tiles. The island floats in the middle of it; below is only void. */
export const WORLD = { width: 112, height: 68, cx: 56, surface: 27, halfWidth: 18, depth: 13 };
/** How many peakstones sleep in the deep rock. */
export const PEAKSTONES = 6;
/** The distance a miner falls below the island before the void takes them. */
export const KILL_Y = WORLD.height - 8;

/** The crumble: a wave of rim blocks cracks, holds for a moment, then pops off into the void. */
export const CRUMBLE = {
  firstWave: 4.5,
  popTime: 1.15,
  baseInterval: 3.4,
  minInterval: 1.25,
  intervalRamp: 0.01,
  baseWave: 5,
  waveRamp: 30,
  maxWave: 16,
};

/** The miner's box, in tiles, and how it moves. */
export const PLAYER = {
  width: 0.72,
  height: 1.72,
  speed: 6.8,
  jump: 12.8,
  gravity: 34,
  maxFall: 36,
  reach: 5.4,
  coyote: 0.09,
  jumpBuffer: 0.12,
};

/** The run's screens. */
export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

/** What a fresh run carries. */
export const START = { soil: 10, rock: 3, anchor: 0 };
/** Rock spent to craft one anchor stone. */
export const CRAFT_COST = 3;
/** The placeable blocks, by hotbar slot; 1, 2 and 3 pick them. */
export const SLOTS = ['soil', 'rock', 'anchor'];

export const AIR = 0;
export const TURF = 1;
export const SOIL = 2;
export const ROCK = 3;
export const DEEP = 4;
export const PEAK = 5;
export const ANCHOR = 6;

/**
 * Each block: its name, its three texture tones, whether it is solid, whether the crumble can take
 * it, what mining it yields (a hotbar key, null for the peakstone) and how brightly it glows.
 */
export const BLOCKS = [
  { name: 'air', solid: false, crumbles: false, yields: null, base: '#000000', light: '#000000', dark: '#000000', glow: 0 },
  { name: 'turf', solid: true, crumbles: true, yields: 'soil', base: '#8b7c3c', light: '#b8a057', dark: '#5c5127', glow: 0 },
  { name: 'soil', solid: true, crumbles: true, yields: 'soil', base: '#755031', light: '#96683f', dark: '#4b3321', glow: 0 },
  { name: 'rock', solid: true, crumbles: true, yields: 'rock', base: '#55506b', light: '#6d6685', dark: '#38344a', glow: 0 },
  { name: 'deeprock', solid: true, crumbles: true, yields: 'rock', base: '#413d5a', light: '#575073', dark: '#2a2740', glow: 0 },
  { name: 'peakstone', solid: true, crumbles: false, yields: 'peakstone', base: '#2fb9b0', light: '#8ff7ec', dark: '#177b80', glow: 1 },
  { name: 'anchor', solid: true, crumbles: false, yields: 'anchor', base: '#b5833c', light: '#f0cf83', dark: '#6e4a1c', glow: 0.35 },
];

/** The block a slot places. */
export const SLOT_BLOCK = { soil: SOIL, rock: ROCK, anchor: ANCHOR };

/** The twilight palette: deep indigo void, warm amber rim light, cyan peakstones. */
export const PALETTE = {
  skyTop: '#070716',
  skyMid: '#161233',
  skyLow: '#2e1e3e',
  horizon: '#4d2b3c',
  star: '#e8e4ff',
  starWarm: '#ffd9a0',
  starCool: '#9fe8ff',
  glow: '#5fefe0',
  crack: '#ff8a3c',
  crackHot: '#ffd08a',
  amber: '#e8b45c',
  amberDeep: '#a86b2a',
  dust: '#c8a879',
  voidShade: '#05040d',
  ui: '#f6ecd8',
  uiDim: '#b9ad9c',
  danger: '#ff6a5c',
  good: '#6fe6c8',
  silhouette: '#181327',
  silhouetteFar: '#120e20',
};
