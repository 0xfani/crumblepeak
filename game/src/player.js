// The miner: a warm-lit body that walks, jumps and falls through the block grid, stopped by solid
// cells one axis at a time. It also answers which cell the mouse points at, and carries the small
// animation state (bob clock, walk phase, pick swing, landing squash) the renderer reads.
// Standing still is safe only as long as the crumble leaves the ground beneath it.
import { PLAYER, WORLD } from './config.js';

/** How long a pick swing plays, in seconds. */
const SWING_TIME = 0.3;
/** How long a landing squash lasts, in seconds. */
const SQUASH_TIME = 0.22;

export function createPlayer(world) {
  const body = {
    x: 0, y: 0, vx: 0, vy: 0,
    onGround: false, facing: 1,
    walk: 0, clock: 0, airTime: 0,
    swing: 0, squash: 0,
  };
  let coyote = 0;
  let jumpBuffer = 0;
  let jumpHeld = false;

  function spawn(column) {
    body.x = column + 0.5 - PLAYER.width / 2;
    body.y = world.topAt(column) - PLAYER.height - 0.02;
    body.vx = 0;
    body.vy = 0;
    body.facing = 1;
    body.onGround = true;
    body.walk = 0;
    body.clock = 0;
    body.swing = 0;
    body.squash = 0;
    coyote = PLAYER.coyote;
    jumpBuffer = 0;
    jumpHeld = false;
  }

  function blocked(x, y) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
    }
    return false;
  }

  /** Play the pick swing; mining calls this so the arm and pick move in the same frame. */
  function swing() {
    body.swing = 1;
  }

  /** Advance one step with `move` (-1, 0, 1) and `jump` held. */
  function update(dt, move, jump) {
    body.clock += dt;
    body.swing = Math.max(0, body.swing - dt / SWING_TIME);
    body.squash = Math.max(0, body.squash - dt / SQUASH_TIME);

    body.vx = move * PLAYER.speed;
    if (move !== 0) body.facing = move;
    body.walk += move !== 0 ? dt * 10 : dt * 2.5;

    // A jump is buffered on the press, not while the key is held, so holding it cannot bunny-hop.
    jumpBuffer = jump && !jumpHeld ? PLAYER.jumpBuffer : Math.max(0, jumpBuffer - dt);
    jumpHeld = jump;
    coyote = body.onGround ? PLAYER.coyote : Math.max(0, coyote - dt);

    if (jumpBuffer > 0 && coyote > 0) {
      body.vy = -PLAYER.jump;
      jumpBuffer = 0;
      coyote = 0;
      body.onGround = false;
    }
    body.vy = Math.min(body.vy + PLAYER.gravity * dt, PLAYER.maxFall);

    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y)) body.x = nx;
    else {
      // Step over a single block while walking, so spokes of built island are easy to climb.
      let stepped = false;
      for (let lift = 0.35; lift <= 1.02; lift += 0.34) {
        if (!blocked(nx, body.y - lift) && blocked(body.x, body.y - lift - 0.01)) {
          body.y -= lift;
          body.x = nx;
          stepped = true;
          break;
        }
      }
      if (!stepped) body.vx = 0;
    }

    const ny = body.y + body.vy * dt;
    const wasGround = body.onGround;
    body.onGround = false;
    if (!blocked(body.x, ny)) {
      body.y = ny;
      if (wasGround) body.airTime = 0;
    } else {
      if (body.vy > 0) {
        body.y = Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001;
        body.onGround = true;
        body.airTime = 0;
        // Land hard enough and the legs take the hit; the renderer squashes the sprite.
        if (!wasGround && body.vy > 9) body.squash = Math.min(1, body.vy / 26);
      } else {
        body.y = Math.ceil(ny);
      }
      body.vy = 0;
    }
    if (!body.onGround) body.airTime += dt;
    if (blocked(body.x, body.y)) body.y -= 0.4; // a block popped in under the feet
    if (body.x < 0) body.x = 0;
    if (body.x + PLAYER.width > WORLD.width) body.x = WORLD.width - PLAYER.width;
  }

  /** Whether a cell is within the miner's reach, measured from the chest. */
  function reaches(cx, cy) {
    const mx = body.x + PLAYER.width / 2;
    const my = body.y + PLAYER.height * 0.5;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= PLAYER.reach;
  }

  /** Whether a cell overlaps the miner's box. */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  /** Whether the miner is falling into the void below the island. */
  function inVoid() {
    return body.y > WORLD.height - 8;
  }

  return { body, spawn, update, swing, blocked, reaches, overlaps, inVoid };
}
