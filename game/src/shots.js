// The four screenshot scenes behind ?shot=start|edge|build|end. Each one regenerates the island from
// the seed, then plays the real rules forward with fixed steps — the crumble runs on its own seeded
// randomness, the miner falls with the same physics a player gets — so the same seed always stages
// the same frame. Nothing here is drawn twice: the shot is the live game.
import {
  AIR, CRUMBLE, MODE_LOST, MODE_PLAY, MODE_TITLE, PLAYER, STEP, TILE, VIEW, WORLD,
} from './config.js';
import { craftAnchor, placeAt, scoreOf } from './blocks.js';

/** Hold a set of controls for `seconds` of simulated play. */
function sim(game, api, seconds, controls = {}) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    api.step(game, STEP, { move: 0, jump: false, dig: false, place: false, mouse: game.mouse, ...controls });
  }
}

/** The rightmost column of the island: the rim the crumble is eating. */
function rightRim(game) {
  for (let x = game.world.width - 1; x >= 0; x -= 1) {
    if (game.world.bottomAt(x) >= 0) return x;
  }
  return WORLD.cx;
}

/**
 * Spread the cracks in frame across the three readability stages (light, deep, about to fall), so one
 * screenshot shows the whole escalation; cracks off camera are left mid-crack. Sorted by distance to
 * the miner, so the picture is the same every render.
 */
function staggerCracks(game) {
  const { camera, player } = game;
  const levels = [0.52, 0.86, 0.18];
  const inFrame = [...game.world.state.cracks.values()]
    .filter((crack) => {
      const sx = crack.x * TILE - camera.x;
      const sy = crack.y * TILE - camera.y;
      return sx > 0 && sy > 0 && sx < VIEW.width && sy < VIEW.height;
    })
    .sort((a, b) => Math.hypot(a.x - player.body.x, a.y - player.body.y) - Math.hypot(b.x - player.body.x, b.y - player.body.y));
  inFrame.forEach((crack, i) => {
    crack.t = levels[i % levels.length];
  });
  for (const crack of game.world.state.cracks.values()) {
    if (!inFrame.includes(crack)) crack.t = 0.45;
  }
}

/** Erode the island to `fraction` of its starting mass by running real waves, with the miner at rest. */
function erode(game, api, fraction) {
  const target = Math.floor(game.world.state.mass0 * fraction);
  for (let guard = 0; guard < 90 && game.run.mode === MODE_PLAY && game.world.state.mass > target; guard += 1) {
    game.world.wave();
    sim(game, api, CRUMBLE.popTime + 0.55);
  }
}

function aimAt(game, cx, cy) {
  game.mouse = { x: cx * TILE + TILE / 2 - game.camera.x, y: cy * TILE + TILE / 2 - game.camera.y };
}

/** Frame the miner so their chest sits at `ax` of the width and their feet at `ay` of the height. */
function crop(game, ax, ay) {
  const b = game.player.body;
  const centerX = (b.x + PLAYER.width / 2) * TILE;
  const feetY = (b.y + PLAYER.height) * TILE;
  const maxX = WORLD.width * TILE - VIEW.width;
  const maxY = WORLD.height * TILE - VIEW.height;
  game.camera.x = Math.max(0, Math.min(maxX, centerX - VIEW.width * ax));
  game.camera.y = Math.max(0, Math.min(maxY, feetY - VIEW.height * ay));
}

/** Wipe leftovers from the erosion runs so the staged beat is the only thing in the air. */
function sweep(world) {
  world.state.debris.length = 0;
  world.state.dust.length = 0;
  world.state.cracks.clear();
  world.state.shake = 0;
}

/**
 * Crack the lip the miner is about to swing at: the reachable cells of the rim column and its inner
 * neighbour (plus one more column if the lip is a thin shell), held at the hottest readable stage.
 * Returns the cell the cursor should bite.
 */
function crackRim(game) {
  const { world, player } = game;
  const rim = rightRim(game);
  const chosen = [];
  const crackColumn = (x) => {
    const top = world.topAt(x);
    for (let y = top; y < top + 3; y += 1) {
      if (world.get(x, y) === AIR) continue;
      if (!player.reaches(x, y)) continue;
      world.state.cracks.set(y * world.width + x, { x, y, t: 0.9 });
      chosen.push([x, y]);
    }
  };
  // The last two columns of the lip, then one more only if the lip is a single thin shell.
  crackColumn(rim);
  crackColumn(rim - 1);
  if (chosen.length < 2) crackColumn(rim - 2);
  return chosen[0] ?? [rim, world.topAt(rim)];
}

function crisp(game) {
  game.world.state.shake = 0;
  game.run.messageTime = 0;
}

/**
 * Stage `name` on `game`. `api` is the live state machine ({ step, reset, follow, frameIsland }) so a
 * shot uses exactly the code the player does. Unknown names fall back to the title.
 */
export function stageShot(name, game, api) {
  api.reset(game);
  game.player.spawn(WORLD.cx);
  game.run.mode = MODE_TITLE;

  if (name === 'edge' || name === 'build' || name === 'end') {
    game.run.mode = MODE_PLAY;
    api.follow(game, 1, true);
  }

  if (name === 'start' || name === 'title') {
    game.run.time = 1.35;
    game.world.wave();
    for (const crack of game.world.state.cracks.values()) crack.t = 0.55;
    game.run.mode = MODE_TITLE;
    api.frameIsland(game);
    game.mouse = { x: VIEW.width / 2, y: VIEW.height / 2 };
    crisp(game);
    return;
  }

  if (name === 'edge') {
    // The collapse beat, framed close: the island is already down to three-fifths of its mass, the
    // old lip has just popped off into the void, and the miner is at the fresh rim mid-swing on the
    // blocks that are about to go next.
    game.player.spawn(WORLD.cx);
    sim(game, api, 0.4);
    erode(game, api, 0.66);
    if (game.run.mode !== MODE_PLAY) return;
    sweep(game.world);

    // A real wave takes the old lip: every chunk below is genuinely falling, not painted in.
    game.world.wave();
    sim(game, api, CRUMBLE.popTime + 0.55);
    if (game.run.mode !== MODE_PLAY) return;

    // Stand on the cheek of the collapse and crack the lip by hand, so one frame carries the pick,
    // the hottest crack stage and the drop all at once. Other cracks from the erosion are dropped.
    game.world.state.cracks.clear();
    game.player.spawn(rightRim(game) - 2);
    const target = crackRim(game);
    game.player.body.facing = 1;
    game.player.swing();
    game.player.body.swing = 0.74;
    crop(game, 0.64, 0.38);
    aimAt(game, target[0], target[1]);
    crisp(game);
    return;
  }

  if (name === 'build') {
    // Mid-game: the crumble has eaten a slice of the island, then the miner bridges off the rim and
    // sets an anchor stone at the far end of the new platform.
    game.player.spawn(WORLD.cx);
    sim(game, api, 1.2);
    erode(game, api, 0.82);
    api.follow(game, 1, true);

    game.run.inv.soil = 12;
    game.run.inv.rock = 3;
    craftAnchor(game);
    const rim = rightRim(game);
    const row = game.world.topAt(rim);
    game.run.slot = 0;
    placeAt(game, rim + 1, row, { free: true });
    placeAt(game, rim + 2, row, { free: true });
    game.run.slot = 2;
    placeAt(game, rim + 3, row, { free: true });

    game.player.body.x = rim + 1.5 - PLAYER.width / 2;
    game.player.body.y = row - PLAYER.height - 0.02;
    game.player.body.vy = 0;
    game.run.mode = MODE_PLAY;
    api.follow(game, 1, true);
    game.world.wave();
    sim(game, api, 0.9);
    crop(game, 0.62, 0.38);
    staggerCracks(game);
    aimAt(game, rim + 3, row);
    game.run.message = 'anchor set — the crumble holds here';
    game.run.messageTime = 40;
    game.world.state.shake = 0;
    return;
  }

  if (name === 'end') {
    // A greedier run: a few waves survived, two peakstones pulled, then one step too far past the rim.
    game.player.spawn(WORLD.cx);
    sim(game, api, 1);
    erode(game, api, 0.9);
    game.run.peakstones = 2;
    game.run.dug = 9;
    game.run.placed = 6;
    game.run.inv.soil = 4;
    game.player.spawn(rightRim(game) - 2);
    api.follow(game, 1, true);
    for (let i = 0; i < 500 && game.run.mode === MODE_PLAY; i += 1) {
      api.step(game, STEP, { move: 1, jump: false, dig: false, place: false, mouse: game.mouse });
    }
    game.mouse = { x: VIEW.width / 2, y: VIEW.height / 2 };
    if (game.run.mode === MODE_PLAY) {
      game.run.mode = MODE_LOST;
      game.run.message = 'the void takes you';
    }
    game.run.score = scoreOf(game.run);
    return;
  }

  // Unknown shot: the title, with the island framed.
  game.run.time = 1.6;
  api.frameIsland(game);
  crisp(game);
}
