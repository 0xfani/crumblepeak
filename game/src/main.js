// Boot and the one loop. The world is generated once from the seed; a run starts on the title screen
// and moves through play, pause, win and game over. Simulation advances in fixed 1/60 s steps, the
// renderer paints what is there, and every outcome the rules reported this frame becomes a sound.
// The peakstone count is handed to the world each step, which is what tightens the crumble.
//
// ?seed=N fixes the island. ?shot=start|edge|build|end (&seed=N) stages that scene for a screenshot
// instead of running the loop, paints it twice and sets window.__shotReady.
import {
  KILL_Y, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON, PEAKSTONES, PLAYER, START,
  STEP, TILE, VIEW, WORLD,
} from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { craftAnchor, mineAt, placeAt, scoreOf } from './blocks.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import {
  ACTION_CONFIRM, ACTION_CRAFT, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput,
} from './input.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
/** How fast the HUD's peakstone counter cools off after a pickup. */
const GEM_FLASH_DECAY = 2.6;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

export function createRun(seedValue) {
  const random = createRandom(seedValue);
  const world = createWorld(random);
  const player = createPlayer(world);
  const camera = { x: 0, y: 0 };
  const run = {
    mode: MODE_TITLE,
    time: 0,
    peakstones: 0,
    mass: 0,
    inv: { ...START },
    slot: 0,
    dug: 0,
    placed: 0,
    waves: 0,
    score: 0,
    message: '',
    messageTime: 0,
    fallSound: false,
    gemFlash: 0,
    screenClock: 0,
  };
  const game = {
    seed: seedValue,
    seedLabel: `#${seedValue}`,
    world,
    player,
    camera,
    run,
    events: [],
    mouse: { x: VIEW.width / 2, y: VIEW.height / 2 },
    cellAt: (px, py) => ({
      x: Math.floor((px + camera.x) / TILE),
      y: Math.floor((py + camera.y) / TILE),
    }),
  };
  reset(game);
  run.mode = MODE_TITLE;
  return game;
}

/** Start a fresh run on the same seed. The island always grows back the same shape. */
export function reset(game) {
  const { world, player, run } = game;
  world.generate();
  player.spawn(WORLD.cx);
  run.time = 0;
  run.peakstones = 0;
  run.mass = world.state.mass;
  run.inv = { ...START };
  run.slot = 0;
  run.dug = 0;
  run.placed = 0;
  run.waves = 0;
  run.score = scoreOf(run);
  run.message = '';
  run.messageTime = 0;
  run.fallSound = false;
  run.gemFlash = 0;
  run.screenClock = 0;
  game.events.length = 0;
  follow(game, 1, true);
}

/** The camera trails the miner, but never leaves the world. */
export function follow(game, rate, snap = false) {
  const { camera, player } = game;
  const b = player.body;
  const tx = (b.x + PLAYER.width / 2) * TILE - VIEW.width / 2;
  const ty = (b.y + PLAYER.height / 2) * TILE - VIEW.height * 0.48;
  const maxX = WORLD.width * TILE - VIEW.width;
  const maxY = WORLD.height * TILE - VIEW.height;
  const cx = Math.max(0, Math.min(maxX, tx));
  const cy = Math.max(0, Math.min(maxY, ty));
  camera.x = snap ? cx : camera.x + (cx - camera.x) * rate;
  camera.y = snap ? cy : camera.y + (cy - camera.y) * rate;
}

function lose(game, message) {
  const { run } = game;
  run.mode = MODE_LOST;
  run.message = message;
  run.messageTime = 0;
  run.score = scoreOf(run);
  run.screenClock = 0;
  game.events.push({ type: 'over' });
}

/** The title's backdrop: the whole shard, framed, with the camera resting on it. */
export function frameIsland(game) {
  const { camera } = game;
  camera.x = Math.max(0, Math.min(WORLD.width * TILE - VIEW.width, WORLD.cx * TILE - VIEW.width / 2));
  camera.y = Math.max(0, Math.min(WORLD.height * TILE - VIEW.height, WORLD.surface * TILE - VIEW.height * 0.55));
}

/** Advance one fixed step of the run. */
export function step(game, dt, controls = {}) {
  const { run, world, player } = game;
  if (run.mode !== MODE_PLAY) return;
  run.time += dt;
  run.screenClock += dt;
  if (run.messageTime > 0) run.messageTime = Math.max(0, run.messageTime - dt);
  if (run.gemFlash > 0) run.gemFlash = Math.max(0, run.gemFlash - dt * GEM_FLASH_DECAY);

  // The crumble listens to the peakstone count, so the last stones are a real race.
  world.state.peakstonesFound = run.peakstones;
  world.tick(dt);
  for (const event of world.takeEvents()) game.events.push(event);

  player.update(dt, controls.move ?? 0, Boolean(controls.jump));

  if (controls.slot !== undefined && controls.slot >= 0) run.slot = controls.slot;
  if (controls.mouse) {
    const cell = game.cellAt(controls.mouse.x, controls.mouse.y);
    if (controls.dig) mineAt(game, cell.x, cell.y);
    if (controls.place) placeAt(game, cell.x, cell.y);
  }

  run.mass = world.state.mass;
  run.waves = world.state.waves;
  run.score = scoreOf(run);
  follow(game, 0.14);

  if (player.inVoid() || player.body.y > KILL_Y) {
    if (!run.fallSound) {
      run.fallSound = true;
      game.events.push({ type: 'fall' });
    }
    lose(game, 'the void takes you');
    return;
  }
  if (run.mass <= 0) {
    lose(game, 'the island is gone');
    return;
  }
  if (run.peakstones >= PEAKSTONES) {
    run.mode = MODE_WON;
    run.score = scoreOf(run);
    run.screenClock = 0;
    game.events.push({ type: 'win' });
  }
}

function playSounds(audio, events) {
  for (const event of events) {
    if (event.type === 'dig') audio.dig();
    else if (event.type === 'place') audio.place();
    else if (event.type === 'crack') audio.crack();
    else if (event.type === 'pop') audio.pop();
    else if (event.type === 'gem') audio.gem(event.count ?? 1);
    else if (event.type === 'craft') audio.craft();
    else if (event.type === 'anchor') audio.anchor();
    else if (event.type === 'deny') audio.deny();
    else if (event.type === 'fall') audio.fall();
    else if (event.type === 'over') audio.over();
    else if (event.type === 'win') audio.win();
  }
}

function runShot(name, game, renderer) {
  stageShot(name, game, { step, reset, follow, frameIsland });
  let painted = 0;
  function paint() {
    renderer.draw(game, game.mouse);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame(game, renderer) {
  const canvas = document.getElementById('game');
  const input = createInput(canvas, VIEW);
  const audio = createAudio();
  let accumulator = 0;
  let last = performance.now();
  frameIsland(game);

  function begin() {
    reset(game);
    game.run.mode = MODE_PLAY;
    input.clearClicks();
    audio.start();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const frameDt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += frameDt;
    game.run.screenClock += frameDt;

    const actions = input.takeActions();
    const { run } = game;
    if (actions & ACTION_MUTE) audio.toggleMute();
    if (run.mode === MODE_TITLE) {
      if (actions & ACTION_CONFIRM) {
        audio.unlock();
        begin();
      }
    } else if (run.mode === MODE_PLAY) {
      if (actions & ACTION_PAUSE) run.mode = MODE_PAUSED;
      if (actions & ACTION_CRAFT) craftAnchor(game);
      const slot = input.takeSlot();
      if (slot >= 0) run.slot = slot;
    } else if (run.mode === MODE_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) run.mode = MODE_PLAY;
    } else if (run.mode === MODE_WON || run.mode === MODE_LOST) {
      if (actions & (ACTION_RESTART | ACTION_CONFIRM)) {
        audio.unlock();
        begin();
      }
    }

    if (run.mode === MODE_PLAY || run.mode === MODE_PAUSED) {
      while (accumulator >= STEP) {
        const clicks = input.takeClicks();
        step(game, STEP, {
          move: input.move(),
          jump: input.jump(),
          dig: clicks.dig,
          place: clicks.place,
          mouse: input.mouse,
        });
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      input.takeClicks();
    }

    playSounds(audio, game.events);
    game.events.length = 0;
    renderer.draw(game, input.mouse);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.run.mode === MODE_PLAY) game.run.mode = MODE_PAUSED;
  });
  requestAnimationFrame(frame);
}

const canvas = document.getElementById('game');
const game = createRun(seed);
const renderer = createRenderer(canvas);
if (shot) runShot(shot, game, renderer);
else runGame(game, renderer);
