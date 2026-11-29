// The verb layer over the grid: mining yields a block into the pack, placing spends one, and Q
// spends three rock on an anchor stone — the one thing the crumble cannot take. Every outcome lands
// in game.events so the loop can play the right sound and nudge the screen.
import { AIR, BLOCKS, CRAFT_COST, PEAK, PEAKSTONES, SLOT_BLOCK, SLOTS } from './config.js';

/** The block id the selected hotbar slot places. */
export function selectedBlock(game) {
  return SLOT_BLOCK[SLOTS[game.run.slot]];
}

/** Mine the cell under the cursor. Returns true when a block came out. */
export function mineAt(game, cx, cy) {
  const { world, player, run } = game;
  if (!player.reaches(cx, cy)) return false;
  const id = world.dig(cx, cy);
  if (id === AIR) return false;
  player.swing();
  run.dug += 1;
  const spec = BLOCKS[id];
  if (id === PEAK) {
    run.peakstones += 1;
    run.gemFlash = 1;
    run.message = run.peakstones >= PEAKSTONES ? 'the last peakstone wakes' : `peakstone ${run.peakstones} of ${PEAKSTONES}`;
    run.messageTime = 2.6;
    game.events.push({ type: 'gem', count: run.peakstones });
  } else if (spec.yields) {
    run.inv[spec.yields] += 1;
    run.message = `+1 ${spec.yields}`;
    run.messageTime = 1.1;
    game.events.push({ type: 'dig', block: id });
  }
  return true;
}

/** Place the selected block in the cell under the cursor (opts.free skips the reach test, for staged shots). */
export function placeAt(game, cx, cy, opts = {}) {
  const { world, player, run } = game;
  const key = SLOTS[run.slot];
  if (run.inv[key] <= 0) {
    run.message = `no ${key} left`;
    run.messageTime = 1.2;
    return false;
  }
  if (!opts.free && (!player.reaches(cx, cy) || player.overlaps(cx, cy))) return false;
  if (!world.place(cx, cy, SLOT_BLOCK[key])) return false;
  run.inv[key] -= 1;
  run.placed += 1;
  game.events.push({ type: key === 'anchor' ? 'anchor' : 'place' });
  if (key === 'anchor') {
    run.message = 'anchor set — the crumble holds here';
    run.messageTime = 2.2;
  }
  return true;
}

/** Q: three rock become one anchor stone, and the pack selects it. */
export function craftAnchor(game) {
  const { run } = game;
  if (run.inv.rock < CRAFT_COST) {
    run.message = `need ${CRAFT_COST} rock to bind an anchor (have ${run.inv.rock})`;
    run.messageTime = 2;
    game.events.push({ type: 'deny' });
    return false;
  }
  run.inv.rock -= CRAFT_COST;
  run.inv.anchor += 1;
  run.slot = 2;
  run.message = 'anchor stone bound (slot 3)';
  run.messageTime = 2;
  game.events.push({ type: 'craft' });
  return true;
}

/** The score the end screens show: gems first, then the building, mining and time survived. */
export function scoreOf(run) {
  return run.peakstones * 1000 + run.placed * 10 + run.dug * 4 + Math.round(run.mass / 4) + Math.round(run.time * 5);
}
