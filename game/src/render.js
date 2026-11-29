// Everything the eye gets: a seeded starfield and drifting dusk nebula behind three parallax layers
// of half-glimpsed floating isles, procedural tile textures with three variants per block and a
// beveled, lit edge, orange cracks in three escalating stages, cyan bleed from buried peakstones, the
// miner (a pixel sprite with idle bob, walk frames, jump squash, pick swing and a warm rim light),
// falling debris, dust, the cursor brackets and a vignette. HUD and screens paint over this.
import {
  AIR, ANCHOR, BLOCKS, DEEP, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON,
  PALETTE, PEAK, PIXEL, PLAYER, ROCK, SOIL, TILE, TURF, VIEW,
} from './config.js';
import { createRandom, hash2 } from './random.js';
import { drawHud } from './hud.js';
import { drawLost, drawPaused, drawTitle, drawWon } from './screens.js';

// ---------------------------------------------------------------- the miner's sprite

/** Width and height of the miner's art, in sprite pixels (4 screen pixels each). */
const SPRITE_W = 13;
const SPRITE_H = 20;

/** Helmet, face, coat, pack, glove and boot, one character per palette colour. */
const MINER_COLORS = {
  k: '#f2d489',
  K: '#a8783a',
  l: '#fff6cf',
  f: '#d9a77b',
  e: '#241a14',
  o: '#b5643a',
  O: '#7f4023',
  b: '#e8b45c',
  p: '#463a52',
  g: '#9c5230',
  t: '#2a2536',
};

/** Head, coat, pack and arms; drawn over one of the leg frames below. */
const MINER_TORSO = [
  '....kkkkk....',
  '...kkkkkkK...',
  '...kkkklllK..',
  '...KffffffK..',
  '...KffffefK..',
  '....ffffff...',
  '....fffff....',
  '..ooooooooo..',
  '.poooooobboo.',
  '.poooooooogg.',
  '.poooooooog..',
  '..ooooooooo..',
  '..OOOOOOOOO..',
];

/** The four leg poses: standing, two walk frames and tucked in the air. */
const MINER_LEGS = {
  stand: ['...ooo.ooo...', '...OO..OO....', '...OO..OO....', '...tt..tt....', '...tt..tt....', '...tt..tt....', '..ttt..ttt...'],
  walkA: ['...ooo.ooo...', '..OO....OO...', '..OO....OO...', '.ttt.....tt..', '.ttt.....tt..', '.tt......tt..', 'ttt......tt..'],
  walkB: ['...ooo.ooo...', '...OO..OO....', '...OO..OO....', '..tt...ttt...', '..tt...ttt...', '..tt....tt...', '..tt....tt...'],
  air: ['...ooo.ooo...', '...OO..OO....', '...tt..tt....', '...ttt.ttt...', '....tt.tt....', '....tt.tt....', '....tt.tt....'],
};
const MINER_POSES = ['stand', 'walkA', 'walkB', 'air'];

/** Paint sprite rows into a 2D context at one pixel per sprite pixel. */
function paintRows(ctx, rows, solid) {
  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r];
    for (let c = 0; c < row.length; c += 1) {
      const ch = row[c];
      if (ch === '.' || ch === undefined) continue;
      ctx.fillStyle = solid ?? MINER_COLORS[ch] ?? '#ff00ff';
      ctx.fillRect(c, r, 1, 1);
    }
  }
}

/**
 * Pre-render each pose once: the coloured body, a dark copy for the outline and an amber copy whose
 * shadow becomes the soft rim light. Drawing ready-made sprites keeps the per-frame cost to a handful
 * of blits instead of several hundred rects.
 */
function buildMinerArt() {
  const make = (rows, color) => {
    const c = document.createElement('canvas');
    c.width = SPRITE_W * PIXEL;
    c.height = SPRITE_H * PIXEL;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.scale(PIXEL, PIXEL);
    paintRows(ctx, rows, color);
    return c;
  };
  const poses = {};
  const glow = {};
  const dark = {};
  for (const pose of MINER_POSES) {
    const art = MINER_TORSO.concat(MINER_LEGS[pose]);
    poses[pose] = make(art, null);
    glow[pose] = make(art, '#ffcf8a');
    dark[pose] = make(art, '#0a0714');
  }
  return { poses, glow, dark };
}

// ---------------------------------------------------------------- procedural textures

/**
 * One 16×16 texture for a block and one of its three variants. Each variant gets its own seeded
 * randomness, so a row of rock is a mix of veins, pebbles and strata instead of one repeated stamp;
 * a bevel of light on the top-left and shade on the bottom-right makes every face read as a solid.
 */
function makeTexture(id, variant) {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const x = c.getContext('2d');
  const spec = BLOCKS[id];
  const rng = createRandom(hash2(id * 977 + 13, variant, 733));

  x.fillStyle = spec.base;
  x.fillRect(0, 0, 16, 16);

  // Speckled grain: the shared base of every block.
  for (let i = 0; i < 74 + variant * 18; i += 1) {
    const px = Math.floor(rng() * 16);
    const py = Math.floor(rng() * 16);
    x.globalAlpha = 0.14 + rng() * 0.4;
    x.fillStyle = rng() < 0.55 ? spec.dark : spec.light;
    x.fillRect(px, py, rng() < 0.18 ? 2 : 1, 1);
  }
  x.globalAlpha = 1;

  if (id === TURF) {
    x.fillStyle = spec.light;
    x.fillRect(0, 0, 16, 3);
    for (let i = 0; i < 8; i += 1) {
      const px = Math.floor(rng() * 15);
      x.fillStyle = ['#c9ad5c', '#9d8740', '#b8a057'][i % 3];
      x.fillRect(px, 0, 1, 2 + Math.floor(rng() * 3));
    }
    if (variant === 2) {
      x.fillStyle = '#e8b45c';
      x.fillRect(3 + Math.floor(rng() * 9), 1, 1, 1);
    }
    x.fillStyle = 'rgba(60,45,20,0.45)';
    x.fillRect(0, 3, 16, 1);
  } else if (id === SOIL) {
    if (variant === 0) {
      x.fillStyle = 'rgba(34,22,12,0.45)';
      for (let i = 0; i < 4; i += 1) x.fillRect(Math.floor(rng() * 13), Math.floor(rng() * 15), 2, 1);
    } else if (variant === 1) {
      x.strokeStyle = 'rgba(58,38,22,0.7)';
      x.lineWidth = 1;
      x.beginPath();
      x.moveTo(3 + rng() * 3, 0);
      x.lineTo(5 + rng() * 4, 6);
      x.lineTo(4 + rng() * 5, 15);
      x.stroke();
    } else {
      x.fillStyle = 'rgba(150,104,63,0.55)';
      x.fillRect(4, 8, 3, 2);
      x.fillRect(10, 4, 2, 2);
      x.fillStyle = 'rgba(40,26,14,0.5)';
      x.fillRect(4, 9, 3, 1);
      x.fillRect(10, 5, 2, 1);
    }
  } else if (id === ROCK || id === DEEP) {
    if (variant === 0) {
      // A thin mineral seam, not a repeated X.
      x.strokeStyle = 'rgba(20,17,32,0.55)';
      x.lineWidth = 1;
      x.beginPath();
      x.moveTo(1 + rng() * 3, 1);
      x.lineTo(6 + rng() * 3, 7);
      x.lineTo(4 + rng() * 4, 15);
      x.stroke();
      x.fillStyle = spec.light;
      x.fillRect(10 + Math.floor(rng() * 3), 4 + Math.floor(rng() * 6), 2, 1);
    } else if (variant === 1) {
      // A cluster of small stones, each with its own lit top-left.
      for (let i = 0; i < 2; i += 1) {
        const px = 2 + Math.floor(rng() * 9);
        const py = 3 + Math.floor(rng() * 8);
        x.fillStyle = 'rgba(18,16,30,0.4)';
        x.fillRect(px, py, 4, 3);
        x.fillStyle = spec.light;
        x.fillRect(px, py, 4, 1);
        x.fillStyle = spec.base;
        x.fillRect(px + 1, py + 1, 2, 1);
      }
    } else {
      // Strata: a couple of horizontal bedding lines.
      x.fillStyle = 'rgba(20,17,32,0.42)';
      x.fillRect(0, 5 + Math.floor(rng() * 2), 16, 1);
      x.fillRect(2 + Math.floor(rng() * 3), 11, 13, 1);
      x.fillStyle = spec.light;
      x.fillRect(3 + Math.floor(rng() * 8), 7, 2, 1);
    }
    if (id === DEEP) {
      x.fillStyle = 'rgba(120,235,225,0.55)';
      for (let i = 0; i < 3; i += 1) x.fillRect(Math.floor(rng() * 16), Math.floor(rng() * 16), 1, 1);
    }
  } else if (id === PEAK) {
    x.fillStyle = '#0f4a55';
    x.fillRect(0, 0, 16, 16);
    x.fillStyle = spec.dark;
    x.fillRect(2, 2, 12, 12);
    x.fillStyle = spec.base;
    x.beginPath();
    x.moveTo(8, 1);
    x.lineTo(14, 8);
    x.lineTo(8, 15);
    x.lineTo(2, 8);
    x.closePath();
    x.fill();
    x.fillStyle = spec.light;
    x.beginPath();
    x.moveTo(8, 3);
    x.lineTo(11, 8);
    x.lineTo(8, 11);
    x.lineTo(5, 8);
    x.closePath();
    x.fill();
    x.fillStyle = '#ffffff';
    x.fillRect(7, 6, 2, 2);
    x.fillRect(10, 4, 1, 1);
  } else if (id === ANCHOR) {
    x.fillStyle = spec.dark;
    x.fillRect(2, 2, 12, 12);
    x.fillStyle = spec.base;
    x.fillRect(3, 3, 10, 10);
    x.fillStyle = spec.light;
    x.fillRect(5, 2, 6, 2);
    x.fillRect(2, 5, 2, 6);
    x.fillStyle = '#3b2a14';
    x.fillRect(4, 4, 2, 2);
    x.fillRect(10, 4, 2, 2);
    x.fillRect(4, 10, 2, 2);
    x.fillRect(10, 10, 2, 2);
    x.fillStyle = '#ffe0a0';
    x.fillRect(7, 7, 2, 2);
  }

  // The bevel: light on the top and left, shade on the bottom and right.
  x.globalAlpha = 0.5;
  x.fillStyle = spec.light;
  x.fillRect(0, 0, 16, 1);
  x.globalAlpha = 0.28;
  x.fillRect(0, 0, 1, 16);
  x.globalAlpha = 0.5;
  x.fillStyle = spec.dark;
  x.fillRect(0, 15, 16, 1);
  x.globalAlpha = 0.3;
  x.fillRect(15, 0, 1, 16);
  x.globalAlpha = 1;
  return c;
}

// ---------------------------------------------------------------- crack geometry

/**
 * A deterministic fissure for one tile: three branches walking out from an off-centre start. Stage 1
 * shows the first, stage 2 the second, stage 3 all three — so the same crack visibly deepens before
 * the block lets go, however long you look at it.
 */
function crackBranches(cx, cy) {
  const rng = createRandom(hash2(cx, cy, 91));
  const ox = 5 + rng() * 6;
  const oy = 5 + rng() * 6;
  const branches = [];
  for (let b = 0; b < 3; b += 1) {
    const base = (b / 3) * Math.PI * 2 + rng() * 1.2;
    const pts = [[ox, oy]];
    let px = ox;
    let py = oy;
    // Long, near-straight segments so the line reads as a fracture, not a doodle.
    for (let s = 1; s <= 3; s += 1) {
      const len = 4.4 + rng() * 3.4;
      const angle = base + (rng() - 0.5) * 0.55;
      px = Math.min(15.4, Math.max(0.6, px + Math.cos(angle) * len));
      py = Math.min(15.4, Math.max(0.6, py + Math.sin(angle) * len));
      pts.push([px, py]);
    }
    branches.push(pts);
  }
  return branches;
}

function crackStage(t) {
  return t < 0.34 ? 0 : t < 0.7 ? 1 : 2;
}

// ---------------------------------------------------------------- the renderer

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;

  const textures = BLOCKS.map((spec, id) => {
    if (id === AIR) return null;
    const variants = id === PEAK || id === ANCHOR ? 1 : 3;
    return Array.from({ length: variants }, (_, v) => makeTexture(id, v));
  });
  const miner = buildMinerArt();
  const crackCache = new Map();

  const skyRng = createRandom(20261128);
  const stars = Array.from({ length: 230 }, () => ({
    x: skyRng(),
    y: skyRng() * 0.8,
    size: skyRng() < 0.86 ? 1 : 2,
    tone: skyRng(),
    phase: skyRng() * Math.PI * 2,
    speed: 0.35 + skyRng() * 1.1,
  }));
  const farIsles = Array.from({ length: 7 }, (_, i) => ({
    x: 160 + i * 250 + skyRng() * 160,
    y: 120 + skyRng() * 300,
    w: 60 + skyRng() * 130,
    h: 14 + skyRng() * 26,
    depth: 10 + skyRng() * 26,
    tone: i % 2,
  }));

  function drawSky(game) {
    const { camera, run } = game;
    const grad = g.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.46, PALETTE.skyMid);
    grad.addColorStop(0.78, PALETTE.skyLow);
    grad.addColorStop(1, PALETTE.horizon);
    g.fillStyle = grad;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    // Dusk clouds, two huge soft blooms drifting very slowly.
    const drift = (run.time * 4) % (VIEW.width + 900);
    const blooms = [
      { x: 340 - drift * 0.35, y: 250, r: 360, color: 'rgba(104,58,132,0.22)' },
      { x: 980 - drift * 0.2, y: 400, r: 420, color: 'rgba(44,84,120,0.20)' },
      { x: 640, y: 620, r: 520, color: 'rgba(196,92,64,0.10)' },
    ];
    for (const b of blooms) {
      const rg = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      rg.addColorStop(0, b.color);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg;
      g.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    }

    for (const s of stars) {
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(run.time * s.speed + s.phase));
      g.globalAlpha = twinkle * (s.size === 2 ? 0.9 : 0.6);
      g.fillStyle = s.tone < 0.16 ? PALETTE.starWarm : s.tone < 0.3 ? PALETTE.starCool : PALETTE.star;
      const sx = s.x * VIEW.width - camera.x * 0.02;
      const sy = s.y * VIEW.height - camera.y * 0.02;
      g.fillRect(sx, sy, s.size, s.size);
      if (s.size === 2) g.fillRect(sx - 1, sy + 1, 4, 1);
    }
    g.globalAlpha = 1;

    // Far isles: two depths, each drifting at its own parallax rate.
    for (let layer = 0; layer < 2; layer += 1) {
      const factor = layer === 0 ? 0.08 : 0.2;
      const alpha = layer === 0 ? 0.5 : 0.75;
      for (const isle of farIsles) {
        if (isle.tone !== layer) continue;
        const span = VIEW.width + 600;
        const sx = ((isle.x - camera.x * factor) % span + span) % span - 300;
        const sy = isle.y - camera.y * factor * 0.6;
        g.globalAlpha = alpha;
        g.fillStyle = layer === 0 ? PALETTE.silhouetteFar : PALETTE.silhouette;
        g.beginPath();
        g.ellipse(sx, sy, isle.w * 0.5, isle.h * 0.5, 0, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.moveTo(sx - isle.w * 0.34, sy);
        g.lineTo(sx + isle.w * 0.3, sy);
        g.lineTo(sx + 4, sy + isle.depth);
        g.closePath();
        g.fill();
        if (layer === 1) {
          g.globalAlpha = 0.28;
          g.fillStyle = '#c79a55';
          g.fillRect(sx - isle.w * 0.3, sy - isle.h * 0.28, isle.w * 0.55, 1);
          g.fillStyle = 'rgba(95,239,224,0.5)';
          g.fillRect(sx + isle.w * 0.16, sy - 2, 2, 2);
        }
        g.globalAlpha = 1;
      }
    }
  }

  /** A single crack tile: dark underlay, orange fissure, white-hot core, stage by stage. */
  function drawCrack(game, crack) {
    const { camera, run } = game;
    const sx = crack.x * TILE - Math.round(camera.x);
    const sy = crack.y * TILE - Math.round(camera.y);
    if (sx < -TILE || sy < -TILE || sx > VIEW.width || sy > VIEW.height) return;

    const stage = crackStage(crack.t);
    const pulse = 0.7 + 0.3 * Math.abs(Math.sin(run.time * 5 + crack.x));
    const key = `${crack.x},${crack.y}`;
    let branches = crackCache.get(key);
    if (branches === undefined) {
      if (crackCache.size > 512) crackCache.clear();
      branches = crackBranches(crack.x, crack.y);
      crackCache.set(key, branches);
    }

    // Warm light bleeding out of the stone.
    g.save();
    g.globalCompositeOperation = 'lighter';
    const rg = g.createRadialGradient(sx + TILE / 2, sy + TILE / 2, 2, sx + TILE / 2, sy + TILE / 2, TILE * (0.9 + crack.t * 0.5));
    rg.addColorStop(0, `rgba(255,120,50,${0.14 + crack.t * 0.24})`);
    rg.addColorStop(1, 'rgba(255,80,30,0)');
    g.fillStyle = rg;
    g.fillRect(sx - TILE / 2, sy - TILE / 2, TILE * 2, TILE * 2);
    g.restore();

    // The block darkens as it gives way, so the hot lines have something to read against.
    if (stage === 2) {
      g.fillStyle = 'rgba(28,10,4,0.26)';
      g.fillRect(sx, sy, TILE, TILE);
    }

    const scale = TILE / 16;
    const shown = stage + 1;
    g.save();
    g.lineCap = 'butt';
    g.lineJoin = 'miter';

    const tracePaths = () => {
      for (let b = 0; b < shown; b += 1) {
        const pts = branches[b];
        g.beginPath();
        for (let i = 0; i < pts.length; i += 1) {
          const [px, py] = pts[i];
          if (i === 0) g.moveTo(sx + px * scale, sy + py * scale);
          else g.lineTo(sx + px * scale, sy + py * scale);
        }
        g.stroke();
      }
    };

    // Dark seam first, so the crack is readable even over pale rock.
    g.globalAlpha = 0.65 + crack.t * 0.3;
    g.strokeStyle = 'rgba(26,8,2,0.9)';
    g.lineWidth = 6.5 + stage * 1.8;
    tracePaths();

    g.globalAlpha = Math.min(1, 0.6 + crack.t * 0.7) * pulse;
    g.strokeStyle = PALETTE.crack;
    g.lineWidth = 3.6 + stage * 0.8;
    g.shadowColor = PALETTE.crack;
    g.shadowBlur = 8 + stage * 4;
    tracePaths();

    g.globalAlpha = Math.min(1, 0.55 + crack.t);
    g.strokeStyle = PALETTE.crackHot;
    g.lineWidth = 1.6;
    g.shadowBlur = 0;
    tracePaths();

    // About to fall: hot flecks in the seams and a thin fault line all the way round.
    if (stage === 2) {
      g.globalAlpha = 0.55 + 0.45 * pulse;
      g.fillStyle = PALETTE.crackHot;
      for (const [px, py] of branches[0]) g.fillRect(sx + (px - 0.5) * scale, sy + (py - 0.5) * scale, 3, 3);
      g.globalAlpha = 0.4 + 0.3 * pulse;
      g.strokeStyle = 'rgba(255,180,110,0.85)';
      g.lineWidth = 1;
      g.strokeRect(sx + 1.5, sy + 1.5, TILE - 3, TILE - 3);
    }
    g.restore();
  }

  function drawTiles(game) {
    const { world, camera } = game;
    const x0 = Math.floor(camera.x / TILE) - 1;
    const y0 = Math.floor(camera.y / TILE) - 1;
    const x1 = x0 + Math.ceil(VIEW.width / TILE) + 2;
    const y1 = y0 + Math.ceil(VIEW.height / TILE) + 2;

    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (id === AIR) continue;
        const sx = x * TILE - Math.round(camera.x);
        const sy = y * TILE - Math.round(camera.y);
        const bank = textures[id];
        g.drawImage(bank[hash2(x, y, id) % bank.length], sx, sy, TILE, TILE);

        // A side-on read: warm sky rim on top faces, cold void shade below and to the right.
        if (world.get(x, y - 1) === AIR) {
          const rg = g.createLinearGradient(0, sy, 0, sy + 11);
          rg.addColorStop(0, 'rgba(255,206,130,0.4)');
          rg.addColorStop(0.35, 'rgba(255,180,110,0.16)');
          rg.addColorStop(1, 'rgba(255,170,90,0)');
          g.fillStyle = rg;
          g.fillRect(sx, sy, TILE, 11);
          g.fillStyle = 'rgba(255,224,170,0.32)';
          g.fillRect(sx, sy, TILE, 1);
        }
        if (world.get(x, y + 1) === AIR) {
          g.fillStyle = 'rgba(6,4,16,0.46)';
          g.fillRect(sx, sy + TILE - 7, TILE, 7);
          g.fillStyle = 'rgba(6,4,16,0.28)';
          g.fillRect(sx, sy + TILE - 10, TILE, 3);
        }
        if (world.get(x - 1, y) === AIR) {
          g.fillStyle = 'rgba(255,206,140,0.1)';
          g.fillRect(sx, sy, 3, TILE);
        }
        if (world.get(x + 1, y) === AIR) {
          g.fillStyle = 'rgba(6,4,16,0.24)';
          g.fillRect(sx + TILE - 4, sy, 4, TILE);
        }
      }
    }

    for (const crack of game.world.state.cracks.values()) drawCrack(game, crack);
  }

  function drawPeakGlow(game) {
    const { world, camera, run } = game;
    for (const [px, py] of world.state.peakstones) {
      if (world.get(px, py) !== PEAK) continue;
      const sx = (px + 0.5) * TILE - camera.x;
      const sy = (py + 0.5) * TILE - camera.y;
      if (sx < -160 || sy < -160 || sx > VIEW.width + 160 || sy > VIEW.height + 160) continue;
      const pulse = 0.7 + 0.3 * Math.sin(run.time * 2.3 + px);
      // Bleed through the rock: a hint for the miner, in the same cyan as the gem.
      g.save();
      g.globalCompositeOperation = 'lighter';
      const rg = g.createRadialGradient(sx, sy, 2, sx, sy, TILE * 2.6 * pulse);
      rg.addColorStop(0, 'rgba(120,255,240,0.30)');
      rg.addColorStop(0.5, 'rgba(80,220,215,0.10)');
      rg.addColorStop(1, 'rgba(40,120,140,0)');
      g.fillStyle = rg;
      g.fillRect(sx - TILE * 3, sy - TILE * 3, TILE * 6, TILE * 6);
      g.restore();
    }
    // Anchors get a thin steady amber ring, so a held line reads at a glance.
    for (let y = 0; y < world.height; y += 1) {
      for (let x = 0; x < world.width; x += 1) {
        if (world.get(x, y) !== ANCHOR) continue;
        const sx = x * TILE - camera.x;
        const sy = y * TILE - camera.y;
        if (sx < -TILE || sy < -TILE || sx > VIEW.width || sy > VIEW.height) continue;
        g.save();
        g.globalAlpha = 0.34 + 0.14 * Math.sin(run.time * 3 + x);
        g.strokeStyle = '#ffd98d';
        g.lineWidth = 2;
        g.strokeRect(sx + 2, sy + 2, TILE - 4, TILE - 4);
        g.restore();
      }
    }
  }

  function drawDebris(game) {
    const { world, camera } = game;
    // Dust and grit: warm airborne puffs rise and fade, cold debris trails sink.
    for (const p of world.state.dust) {
      const sx = p.x * TILE - camera.x;
      const sy = p.y * TILE - camera.y;
      if (sx < -24 || sy < -24 || sx > VIEW.width + 24 || sy > VIEW.height + 24) continue;
      const fade = Math.max(0, p.life / p.maxLife);
      g.globalAlpha = fade * (p.warm ? 0.3 : 0.2);
      g.fillStyle = p.warm ? '#e2c294' : PALETTE.dust;
      g.beginPath();
      g.arc(sx, sy, p.size * TILE * (1.3 - fade * 0.5), 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;

    for (const d of world.state.debris) {
      const sx = d.x * TILE - camera.x;
      const sy = d.y * TILE - camera.y;
      if (sx < -40 || sy < -40 || sx > VIEW.width + 40 || sy > VIEW.height + 40) continue;
      const size = d.size * TILE;
      g.save();
      g.globalAlpha = Math.min(1, d.life * 1.6);
      g.translate(sx, sy);
      g.rotate(d.rot);
      g.fillStyle = 'rgba(6,4,16,0.5)';
      g.fillRect(-size / 2 - 1, -size / 2 - 1, size + 2, size + 2);
      g.fillStyle = d.light;
      g.fillRect(-size / 2, -size / 2, size, size * 0.32);
      g.fillStyle = d.color;
      g.fillRect(-size / 2, -size / 2 + size * 0.3, size, size * 0.7);
      g.fillStyle = 'rgba(0,0,0,0.28)';
      g.fillRect(-size / 2, size * 0.22, size, size * 0.18);
      g.restore();
    }
    g.globalAlpha = 1;
  }

  function drawMiner(game) {
    const { player, camera } = game;
    const b = player.body;
    const px = b.x * TILE - camera.x;
    const py = b.y * TILE - camera.y;
    const w = PLAYER.width * TILE;
    const h = PLAYER.height * TILE;
    const face = b.facing;

    let pose = 'stand';
    if (!b.onGround) pose = 'air';
    else if (Math.abs(b.vx) > 0.4) pose = Math.sin(b.walk) >= 0 ? 'walkA' : 'walkB';
    const bob = b.onGround ? (Math.abs(b.vx) > 0.4 ? Math.abs(Math.sin(b.walk)) * 2 : Math.sin(b.clock * 2.6) * 2) : 0;

    // Jump stretch and landing squash, anchored at the feet.
    let sx = 1;
    let sy = 1;
    if (!b.onGround && b.vy < -3) {
      sy = 1.05;
      sx = 0.96;
    } else if (!b.onGround && b.vy > 9) {
      sy = 1.03;
      sx = 0.98;
    }
    if (b.squash > 0) {
      sy *= 1 - b.squash * 0.18;
      sx *= 1 + b.squash * 0.13;
    }

    // Headlamp: a warm cone into the dark, drawn additively behind the body.
    g.save();
    g.globalCompositeOperation = 'lighter';
    const lx = px + w * 0.6;
    const ly = py + h * 0.24;
    const lamp = g.createRadialGradient(lx, ly, 2, lx + face * 30, ly + 22, TILE * 4);
    lamp.addColorStop(0, 'rgba(255,226,164,0.32)');
    lamp.addColorStop(0.45, 'rgba(255,196,120,0.1)');
    lamp.addColorStop(1, 'rgba(255,170,90,0)');
    g.fillStyle = lamp;
    g.fillRect(lx - TILE * 4.4, ly - TILE * 2.6, TILE * 9, TILE * 6.4);
    g.restore();

    // Shadow.
    g.globalAlpha = 0.32;
    g.fillStyle = '#000000';
    g.beginPath();
    g.ellipse(px + w / 2, py + h + 2, w * 0.66, 4.5, 0, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;

    g.save();
    g.translate(px + w / 2, py + h + bob);
    g.scale(face * sx, sy);

    const ox = -(SPRITE_W / 2) * PIXEL;
    const oy = -SPRITE_H * PIXEL;
    const spriteW = SPRITE_W * PIXEL;
    const spriteH = SPRITE_H * PIXEL;

    // Soft rim light: a tight amber spill off the silhouette, just enough to lift it off the rock.
    g.save();
    g.globalAlpha = 0.62;
    g.shadowColor = 'rgba(255,176,92,0.9)';
    g.shadowBlur = 9;
    g.drawImage(miner.glow[pose], ox, oy, spriteW, spriteH);
    g.restore();

    // A hard dark outline separates the miner from the island behind it.
    g.globalAlpha = 0.7;
    for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, -2]]) {
      g.drawImage(miner.dark[pose], ox + dx, oy + dy, spriteW, spriteH);
    }
    g.globalAlpha = 1;
    g.drawImage(miner.poses[pose], ox, oy, spriteW, spriteH);

    // The pick: resting when idle, a fast arc when a block is mined.
    const swing = b.swing;
    const handX = (10 - SPRITE_W / 2) * PIXEL;
    const handY = (9.5 - SPRITE_H) * PIXEL;
    const sp = 1 - swing;
    const angle = 0.8 - Math.sin(Math.min(1, sp * 1.7) * Math.PI) * 1.7;
    g.save();
    g.translate(handX, handY);
    g.rotate(angle);
    // Sharpened dark outline, then the handle and a crossways head.
    g.fillStyle = 'rgba(8,6,16,0.85)';
    g.fillRect(-4, -3, 19, 6);
    g.fillRect(11, -8, 7, 16);
    g.fillStyle = '#8a6b3f';
    g.fillRect(-3, -1.5, 17, 3);
    g.fillStyle = '#b08a52';
    g.fillRect(-3, -1.5, 17, 1);
    g.fillStyle = '#d9c7a0';
    g.fillRect(12, -6, 5, 12);
    g.fillStyle = '#fff0c4';
    g.fillRect(12, -6, 5, 2);
    g.restore();

    if (swing > 0.55) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = (swing - 0.55) / 0.45;
      g.strokeStyle = '#ffe9b0';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(handX + 6, handY - 2, 22, -1.1, 0.5);
      g.stroke();
      g.restore();
    }

    g.restore();

    // Falling: a thread of grit and a faint whoosh line.
    if (b.airTime > 0.25 && b.vy > 6) {
      g.globalAlpha = Math.min(0.5, b.airTime * 0.6);
      g.strokeStyle = PALETTE.dust;
      g.lineWidth = 1.5;
      for (let i = 0; i < 3; i += 1) {
        g.beginPath();
        g.moveTo(px + w * (0.2 + i * 0.3), py - 6 - i * 5);
        g.lineTo(px + w * (0.2 + i * 0.3), py - 26 - i * 5);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
  }

  function drawAim(game, mouse) {
    if (!mouse) return;
    const cell = game.cellAt(mouse.x, mouse.y);
    const reach = game.player.reaches(cell.x, cell.y);
    const sx = cell.x * TILE - Math.round(game.camera.x);
    const sy = cell.y * TILE - Math.round(game.camera.y);
    if (sx < -TILE || sy < -TILE || sx > VIEW.width || sy > VIEW.height) return;
    g.save();
    g.strokeStyle = reach ? '#ffe3a8' : 'rgba(255,120,100,0.6)';
    g.lineWidth = 2;
    g.globalAlpha = reach ? 0.9 : 0.55;
    const len = 9;
    const corners = [[0, 0], [TILE, 0], [0, TILE], [TILE, TILE]];
    for (const [cx, cy] of corners) {
      const dx = cx === 0 ? 1 : -1;
      const dy = cy === 0 ? 1 : -1;
      g.beginPath();
      g.moveTo(sx + cx + dx * len, sy + cy);
      g.lineTo(sx + cx, sy + cy);
      g.lineTo(sx + cx, sy + cy + dy * len);
      g.stroke();
    }
    g.fillStyle = reach ? 'rgba(255,227,168,0.85)' : 'rgba(255,120,100,0.5)';
    g.fillRect(sx + TILE / 2 - 1, sy + TILE / 2 - 1, 2, 2);
    g.restore();
  }

  function vignette() {
    const rg = g.createRadialGradient(VIEW.width / 2, VIEW.height * 0.46, VIEW.height * 0.32, VIEW.width / 2, VIEW.height * 0.5, VIEW.height * 0.86);
    rg.addColorStop(0, 'rgba(0,0,0,0)');
    rg.addColorStop(1, 'rgba(3,2,10,0.55)');
    g.fillStyle = rg;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  /** Paint a whole frame of `game` in its current mode. */
  function draw(game, mouse) {
    g.save();
    const shake = game.world.state.shake;
    if (shake > 0.15) {
      const s = Math.min(1, shake / 8);
      g.translate(Math.sin(game.run.time * 71) * shake * s, Math.cos(game.run.time * 53) * shake * 0.6 * s);
    }
    drawSky(game);
    drawTiles(game);
    drawPeakGlow(game);
    drawDebris(game);
    if (game.run.mode !== MODE_TITLE) drawMiner(game);
    if (game.run.mode === MODE_PLAY || game.run.mode === MODE_PAUSED) drawAim(game, mouse);
    g.restore();
    vignette();

    if (game.run.mode === MODE_PLAY) {
      drawHud(g, game);
    } else if (game.run.mode === MODE_TITLE) {
      drawTitle(g, game);
    } else if (game.run.mode === MODE_PAUSED) {
      drawHud(g, game);
      drawPaused(g, game);
    } else if (game.run.mode === MODE_WON) {
      drawHud(g, game);
      drawWon(g, game);
    } else if (game.run.mode === MODE_LOST) {
      drawHud(g, game);
      drawLost(g, game);
    }
  }

  return { draw };
}
