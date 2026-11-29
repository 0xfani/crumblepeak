// The island grid: seeded generation (a warm-skinned floating mass of turf, soil, rock and deeprock,
// with six peakstones sealed in the core), reading and writing cells, and the game's twist — the
// crumble. Every few seconds a wave picks exposed rim blocks, cracks them, and pops them off into the
// void; the pieces fall as debris trailing dust, the spot a block leaves coughs up a puff, and the
// island loses mass. Anchor stone protects itself and the eight cells around it.
import {
  AIR, ANCHOR, BLOCKS, CRUMBLE, DEEP, PEAK, PEAKSTONES, ROCK, SOIL, TURF, WORLD, crumbleInterval,
} from './config.js';

const POP_SPEED = 26;
/** How hard one popped block kicks the screen. Waves read as heaviness, not noise. */
const POP_SHAKE = 4.4;
const MAX_SHAKE = 15;
/** Dust is garnish, not weather: cap the live particles so a big wave still reads cleanly. */
const MAX_DUST = 240;

export function createWorld(random) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  const state = {
    cells,
    mass: 0,
    mass0: 1,
    peakstones: [],
    cracks: new Map(),
    debris: [],
    dust: [],
    events: [],
    shake: 0,
    waveClock: 0,
    interval: CRUMBLE.baseInterval,
    waves: 0,
    popped: 0,
    peakstonesFound: 0,
  };

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : AIR);
  const solid = (x, y) => (inside(x, y) ? BLOCKS[cells[index(x, y)]].solid : false);

  function set(x, y, id) {
    if (!inside(x, y)) return;
    const before = cells[index(x, y)];
    cells[index(x, y)] = id;
    if (before === AIR && id !== AIR) state.mass += 1;
    else if (before !== AIR && id === AIR) state.mass -= 1;
  }

  /** The top solid row of column x, or the world's floor. */
  function topAt(x) {
    for (let y = 0; y < h; y += 1) if (solid(x, y)) return y;
    return h - 1;
  }

  /** The lowest solid row of column x, or -1. */
  function bottomAt(x) {
    for (let y = h - 1; y >= 0; y -= 1) if (solid(x, y)) return y;
    return -1;
  }

  /** How many of the eight neighbours of a cell are not solid. */
  function exposure(x, y) {
    let n = 0;
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (dx === 0 && dy === 0) continue;
        if (!solid(x + dx, y + dy)) n += 1;
      }
    }
    return n;
  }

  /** Anchor stone shields itself and every cell it touches, so a placed wall holds the crumble line. */
  function anchored(x, y) {
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (get(x + dx, y + dy) === ANCHOR) return true;
      }
    }
    return false;
  }

  function generate() {
    cells.fill(AIR);
    state.cracks.clear();
    state.debris.length = 0;
    state.dust.length = 0;
    state.events.length = 0;
    state.peakstones.length = 0;
    state.shake = 0;
    state.mass = 0;
    state.waves = 0;
    state.popped = 0;
    state.waveClock = 0;
    state.peakstonesFound = 0;
    state.interval = CRUMBLE.baseInterval;

    const { cx, surface, halfWidth, depth } = WORLD;
    for (let x = 0; x < w; x += 1) {
      const u = (x - cx) / halfWidth;
      if (Math.abs(u) >= 1) continue;
      const taper = Math.sqrt(1 - u * u);
      // A gently rolling crown, dropping away at the rim so the island reads as a broken shard.
      const roll = Math.sin(x * 0.42) * 0.7 + Math.sin(x * 0.17 + 1.7) * 1.1;
      const top = surface + Math.round(roll * (0.4 + taper) - (1 - taper) * 3.4);
      const thick = Math.max(2, Math.round(depth * Math.pow(taper, 0.72)));
      const bottom = top + thick;
      for (let y = top; y < bottom && y < h; y += 1) {
        const d = y - top;
        let id;
        if (d === 0) id = TURF;
        else if (d < 3) id = SOIL;
        else if (d < thick * 0.55) id = ROCK;
        else id = DEEP;
        set(x, y, id);
      }
    }

    // A few hanging shards under the rim, so the silhouette is not a clean lens.
    for (let i = 0; i < 7; i += 1) {
      const x = cx + Math.round((random() - 0.5) * halfWidth * 1.7);
      const bottom = bottomAt(x);
      if (bottom < 0) continue;
      const spike = 1 + Math.floor(random() * 3);
      for (let d = 1; d <= spike; d += 1) if (!solid(x, bottom + d)) set(x, bottom + d, DEEP);
    }

    // Six hollows in the deep rock, each holding one peakstone. Buried, but a miner can break in.
    for (let i = 0; i < PEAKSTONES; i += 1) {
      const spread = (i - (PEAKSTONES - 1) / 2) / ((PEAKSTONES - 1) / 2);
      const gx = Math.round(cx + spread * 13 + (random() - 0.5) * 3);
      const gy = surface + 5 + Math.floor(random() * (depth - 7));
      // Find the nearest solid deep cell to the intended spot.
      let best = null;
      for (let r = 0; r < 8 && best === null; r += 1) {
        for (let dy = -r; dy <= r && best === null; dy += 1) {
          for (let dx = -r; dx <= r; dx += 1) {
            const id = get(gx + dx, gy + dy);
            if ((id === ROCK || id === DEEP) && get(gx + dx, gy + dy - 1) !== AIR && get(gx + dx, gy + dy + 1) !== AIR) {
              best = [gx + dx, gy + dy];
              break;
            }
          }
        }
      }
      if (best === null) best = [gx, gy + 2];
      const [px, py] = best;
      // A small pocket around the gem keeps it reachable but still deep.
      for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) set(px + dx, py + dy, AIR);
      set(px, py, PEAK);
      set(px - 2, py, AIR);
      state.peakstones.push([px, py]);
    }

    state.mass0 = Math.max(1, state.mass);
  }

  /** Mine a cell: AIR when it cannot be dug, else the block id that was there. */
  function dig(x, y) {
    const id = get(x, y);
    if (id === AIR || !inside(x, y) || !BLOCKS[id].solid) return AIR;
    set(x, y, AIR);
    state.cracks.delete(index(x, y));
    return id;
  }

  /** Place a block in an empty cell; false when the cell is taken or outside. */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    set(x, y, id);
    return true;
  }

  /** Pick the cells the next wave will take: exposed, unanchored rim blocks, farthest out first. */
  function pickWave() {
    const { cx, surface, depth, halfWidth } = WORLD;
    const count = Math.min(CRUMBLE.maxWave, CRUMBLE.baseWave + Math.floor(state.waves / CRUMBLE.waveRamp));
    const pool = [];
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const id = cells[index(x, y)];
        if (id === AIR || id === PEAK || id === ANCHOR) continue;
        if (state.cracks.has(index(x, y))) continue;
        const exposed = exposure(x, y);
        if (exposed < 2) continue;
        if (anchored(x, y)) continue;
        // Distance from the island's heart, stretched so the underside counts as rim too.
        const nx = (x - cx) / halfWidth;
        const ny = (y - (surface + depth * 0.32)) / (depth * 0.95);
        const radial = Math.sqrt(nx * nx + ny * ny);
        pool.push({ x, y, score: exposed * 1.6 + radial * 6 + random() * 2.5 });
      }
    }
    pool.sort((a, b) => b.score - a.score);
    const take = Math.min(count, pool.length);
    const chosen = pool.slice(0, Math.max(take, Math.min(pool.length, take * 3)));
    for (let i = chosen.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
    }
    return chosen.slice(0, take);
  }

  /** Run one crumble wave now (the clock also calls this). */
  function wave() {
    const picked = pickWave();
    for (const cell of picked) state.cracks.set(index(cell.x, cell.y), { x: cell.x, y: cell.y, t: 0 });
    if (picked.length > 0) state.events.push({ type: 'crack', count: picked.length });
    state.waves += 1;
    return picked.length;
  }

  /** A small ring of grit where a block left the island: quick, warm-grey, gone in half a second. */
  function puff(x, y) {
    for (let i = 0; i < 8; i += 1) {
      const angle = random() * Math.PI * 2;
      const speed = 0.6 + random() * 1.7;
      const life = 0.34 + random() * 0.3;
      state.dust.push({
        x: x + 0.25 + random() * 0.5,
        y: y + 0.3 + random() * 0.4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.5 - 0.45,
        size: 0.1 + random() * 0.17,
        life,
        maxLife: life,
        warm: random() < 0.55,
        drift: 0.55,
      });
    }
  }

  function popBlock(x, y) {
    const id = get(x, y);
    if (id === AIR) return;
    set(x, y, AIR);
    state.popped += 1;
    const spec = BLOCKS[id];
    for (let i = 0; i < 4; i += 1) {
      state.debris.push({
        x: x + 0.1 + random() * 0.8,
        y: y + 0.1 + random() * 0.8,
        vx: (random() - 0.5) * 3.8,
        vy: -random() * 1.2 + 0.6,
        size: 0.3 + random() * 0.34,
        rot: random() * Math.PI * 2,
        spin: (random() - 0.5) * 8,
        life: 5,
        maxLife: 5,
        color: spec.base,
        light: spec.light,
        dustClock: 0,
      });
    }
    puff(x, y);
    state.shake = Math.min(MAX_SHAKE, state.shake + POP_SHAKE);
    state.events.push({ type: 'pop', x, y, block: id });
  }

  /** Advance the crumble, cracks and debris. */
  function tick(dt) {
    state.waveClock += dt;
    state.interval = crumbleInterval(state.peakstonesFound, state.waves);
    const wait = state.waves === 0 ? CRUMBLE.firstWave : state.interval;
    if (state.waveClock >= wait) {
      state.waveClock = 0;
      wave();
    }

    for (const [key, crack] of state.cracks) {
      crack.t += dt / CRUMBLE.popTime;
      if (crack.t >= 1) {
        state.cracks.delete(key);
        popBlock(crack.x, crack.y);
      }
    }

    for (let i = state.debris.length - 1; i >= 0; i -= 1) {
      const d = state.debris[i];
      d.vy = Math.min(POP_SPEED, d.vy + 17 * dt);
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.rot += d.spin * dt;
      d.life -= dt;
      d.dustClock -= dt;
      if (d.dustClock <= 0) {
        d.dustClock = 0.11;
        state.dust.push({
          x: d.x, y: d.y,
          vx: (random() - 0.5) * 0.7, vy: -random() * 0.5,
          size: 0.1 + random() * 0.22, life: 1.1, maxLife: 1.1,
          warm: false, drift: 0.15,
        });
      }
      if (d.life <= 0 || d.y > h + 8) state.debris.splice(i, 1);
    }

    for (let i = state.dust.length - 1; i >= 0; i -= 1) {
      const p = state.dust[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - p.drift * dt;
      p.vy += (p.vy < 0.3 ? 0.5 : 0) * dt;
      p.life -= dt;
      if (p.life <= 0) state.dust.splice(i, 1);
    }

    if (state.dust.length > MAX_DUST) state.dust.splice(0, state.dust.length - MAX_DUST);
    state.shake = Math.max(0, state.shake - 18 * dt);
  }

  function takeEvents() {
    const out = state.events;
    state.events = [];
    return out;
  }

  generate();
  return {
    state, get, set, solid, topAt, bottomAt, exposure, anchored,
    generate, dig, place, tick, wave, takeEvents, width: w, height: h,
  };
}
