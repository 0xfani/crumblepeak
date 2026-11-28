// Everything the eye gets: a seeded starfield and drifting dusk nebula behind three parallax layers
// of half-glimpsed floating isles, 16px procedural tile textures for the island, orange crack lines
// that spread before a block pops, cyan bleed from buried peakstones, the miner's headlamp, falling
// debris and its dust, the cursor brackets and a vignette. HUD and screens paint over this.
import {
  AIR, ANCHOR, BLOCKS, DEEP, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON,
  PALETTE, PEAK, PLAYER, ROCK, SOIL, TILE, TURF, VIEW,
} from './config.js';
import { createRandom } from './random.js';
import { drawHud } from './hud.js';
import { drawLost, drawPaused, drawTitle, drawWon } from './screens.js';

const CRACKS = [
  [[3, -1], [6, 5], [3, 10], [7, 17]],
  [[17, 2], [10, 5], [12, 11], [17, 15]],
  [[-1, 13], [5, 11], [9, 14], [16, 12]],
  [[8, -1], [9, 5], [13, 8]],
];

function makeTexture(id) {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const x = c.getContext('2d');
  const spec = BLOCKS[id];
  const rng = createRandom(9173 + id * 131);
  x.fillStyle = spec.base;
  x.fillRect(0, 0, 16, 16);

  for (let i = 0; i < 90; i += 1) {
    const px = Math.floor(rng() * 16);
    const py = Math.floor(rng() * 16);
    x.globalAlpha = 0.16 + rng() * 0.42;
    x.fillStyle = rng() < 0.52 ? spec.dark : spec.light;
    x.fillRect(px, py, 1, 1);
  }
  x.globalAlpha = 1;

  if (id === TURF) {
    x.fillStyle = spec.light;
    x.fillRect(0, 0, 16, 3);
    for (let i = 0; i < 7; i += 1) {
      const px = Math.floor(rng() * 15);
      x.fillStyle = i % 2 === 0 ? '#c9ad5c' : '#9d8740';
      x.fillRect(px, 0, 1, 2 + Math.floor(rng() * 3));
    }
    x.fillStyle = 'rgba(60,45,20,0.4)';
    x.fillRect(0, 3, 16, 1);
  } else if (id === SOIL) {
    x.fillStyle = 'rgba(30,20,12,0.35)';
    for (let i = 0; i < 4; i += 1) x.fillRect(Math.floor(rng() * 14), Math.floor(rng() * 16), 2, 1);
  } else if (id === ROCK || id === DEEP) {
    x.strokeStyle = 'rgba(18,16,30,0.55)';
    x.lineWidth = 1;
    for (let i = 0; i < 2; i += 1) {
      x.beginPath();
      x.moveTo(rng() * 16, rng() * 4);
      x.lineTo(rng() * 16, 8 + rng() * 4);
      x.lineTo(rng() * 16, 15);
      x.stroke();
    }
    if (id === DEEP) {
      x.fillStyle = 'rgba(120,235,225,0.5)';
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

  x.globalAlpha = 0.55;
  x.fillStyle = spec.light;
  x.fillRect(0, 0, 16, 1);
  x.fillStyle = spec.dark;
  x.fillRect(0, 15, 16, 1);
  x.globalAlpha = 1;
  return c;
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;

  const textures = BLOCKS.map((spec, id) => (id === AIR ? null : makeTexture(id)));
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
        let sx = ((isle.x - camera.x * factor) % span + span) % span - 300;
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
        g.drawImage(textures[id], sx, sy, TILE, TILE);

        // Warm rim light where the sky touches a top face; a cool void shadow beneath.
        if (world.get(x, y - 1) === AIR) {
          const rg = g.createLinearGradient(0, sy, 0, sy + 10);
          rg.addColorStop(0, 'rgba(255,196,116,0.34)');
          rg.addColorStop(1, 'rgba(255,196,116,0)');
          g.fillStyle = rg;
          g.fillRect(sx, sy, TILE, 10);
        }
        if (world.get(x, y + 1) === AIR) {
          g.fillStyle = 'rgba(6,4,16,0.42)';
          g.fillRect(sx, sy + TILE - 6, TILE, 6);
        }
        if (world.get(x - 1, y) === AIR) {
          g.fillStyle = 'rgba(6,4,16,0.18)';
          g.fillRect(sx, sy, 4, TILE);
        }
      }
    }

    // Orange cracks: a spreading fissure with a hot core, warm light bleeding out of the stone.
    for (const crack of game.world.state.cracks.values()) {
      const sx = crack.x * TILE - Math.round(camera.x);
      const sy = crack.y * TILE - Math.round(camera.y);
      if (sx < -TILE || sy < -TILE || sx > VIEW.width || sy > VIEW.height) continue;
      const glow = 0.55 + 0.45 * Math.abs(Math.sin(game.run.time * 5 + crack.x));
      g.save();
      g.globalCompositeOperation = 'lighter';
      const rg = g.createRadialGradient(sx + TILE / 2, sy + TILE / 2, 2, sx + TILE / 2, sy + TILE / 2, TILE * 0.9);
      rg.addColorStop(0, `rgba(255,120,50,${0.16 + crack.t * 0.22})`);
      rg.addColorStop(1, 'rgba(255,80,30,0)');
      g.fillStyle = rg;
      g.fillRect(sx - TILE / 2, sy - TILE / 2, TILE * 2, TILE * 2);
      g.restore();

      g.save();
      g.globalAlpha = Math.min(1, 0.45 + crack.t * 0.75) * glow;
      g.strokeStyle = PALETTE.crack;
      g.lineWidth = 3;
      g.shadowColor = PALETTE.crack;
      g.shadowBlur = 9 + crack.t * 10;
      const scale = TILE / 16;
      const branch = CRACKS[(crack.x + crack.y * 3) % CRACKS.length];
      g.beginPath();
      for (let i = 0; i < branch.length; i += 1) {
        const [px, py] = branch[i];
        if (i === 0) g.moveTo(sx + px * scale, sy + py * scale);
        else g.lineTo(sx + px * scale, sy + py * scale);
      }
      g.stroke();
      g.globalAlpha = Math.min(0.95, 0.3 + crack.t);
      g.strokeStyle = PALETTE.crackHot;
      g.lineWidth = 1.25;
      g.stroke();
      g.restore();
    }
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
    for (const p of world.state.dust) {
      const sx = p.x * TILE - camera.x;
      const sy = p.y * TILE - camera.y;
      if (sx < -20 || sy < -20 || sx > VIEW.width + 20 || sy > VIEW.height + 20) continue;
      g.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.35;
      g.fillStyle = PALETTE.dust;
      g.beginPath();
      g.arc(sx, sy, p.size * TILE * (1.4 - p.life / p.maxLife), 0, Math.PI * 2);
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
      g.fillStyle = d.light;
      g.fillRect(-size / 2, -size / 2, size, size * 0.32);
      g.fillStyle = d.color;
      g.fillRect(-size / 2, -size / 2 + size * 0.3, size, size * 0.7);
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(-size / 2, size * 0.22, size, size * 0.18);
      g.restore();
    }
    g.globalAlpha = 1;
  }

  function drawMiner(game) {
    const { player, camera, run } = game;
    const b = player.body;
    const px = b.x * TILE - camera.x;
    const py = b.y * TILE - camera.y;
    const w = PLAYER.width * TILE;
    const h = PLAYER.height * TILE;
    const face = b.facing;
    const step = Math.sin(b.walk * 2) * (b.onGround ? 2.2 : 1);
    const bob = b.onGround ? Math.abs(Math.sin(b.walk)) * 1.2 : 0;

    // Headlamp: a warm cone into the dark, drawn additively before the body.
    g.save();
    g.globalCompositeOperation = 'lighter';
    const lx = px + w * 0.55;
    const ly = py + h * 0.2;
    const lamp = g.createRadialGradient(lx, ly, 2, lx + face * 26, ly + 18, TILE * 3.6);
    lamp.addColorStop(0, 'rgba(255,226,164,0.30)');
    lamp.addColorStop(0.45, 'rgba(255,196,120,0.09)');
    lamp.addColorStop(1, 'rgba(255,170,90,0)');
    g.fillStyle = lamp;
    g.fillRect(lx - TILE * 4, ly - TILE * 2.4, TILE * 8, TILE * 6);
    g.restore();

    // Shadow.
    g.globalAlpha = 0.3;
    g.fillStyle = '#000000';
    g.beginPath();
    g.ellipse(px + w / 2, py + h + 2, w * 0.62, 4, 0, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;

    g.save();
    g.translate(px + w / 2, py + bob);
    g.scale(face, 1);
    g.translate(-w / 2, 0);

    // Boots and legs.
    g.fillStyle = '#2a2536';
    g.fillRect(w * 0.16 + step, h * 0.68, w * 0.26, h * 0.3);
    g.fillRect(w * 0.56 - step, h * 0.68, w * 0.26, h * 0.3);
    g.fillStyle = '#4a3a2c';
    g.fillRect(w * 0.12 + step, h * 0.94, w * 0.34, h * 0.06);
    g.fillRect(w * 0.52 - step, h * 0.94, w * 0.34, h * 0.06);

    // Coat, belt, pack.
    g.fillStyle = '#b5643a';
    g.fillRect(w * 0.12, h * 0.38, w * 0.74, h * 0.34);
    g.fillStyle = '#8c4527';
    g.fillRect(w * 0.12, h * 0.62, w * 0.74, h * 0.1);
    g.fillStyle = '#463a52';
    g.fillRect(w * 0.03, h * 0.42, w * 0.16, h * 0.24);
    g.fillStyle = '#e8b45c';
    g.fillRect(w * 0.4, h * 0.6, w * 0.14, h * 0.06);

    // Arm holding a pick.
    g.fillStyle = '#9c5230';
    g.fillRect(w * 0.66, h * 0.44 + (b.onGround ? step * 0.4 : -2), w * 0.16, h * 0.2);
    g.strokeStyle = '#c9b58e';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(w * 0.78, h * 0.52);
    g.lineTo(w * 0.95, h * 0.4);
    g.stroke();
    g.fillStyle = '#d9c7a0';
    g.fillRect(w * 0.92, h * 0.33, w * 0.16, 3);

    // Head and lamp helmet.
    g.fillStyle = '#d7a276';
    g.fillRect(w * 0.24, h * 0.16, w * 0.52, h * 0.22);
    g.fillStyle = '#3a2a20';
    g.fillRect(w * 0.6, h * 0.24, w * 0.09, h * 0.07);
    g.fillStyle = '#e4c07a';
    g.fillRect(w * 0.16, h * 0.06, w * 0.68, h * 0.13);
    g.fillRect(w * 0.14, h * 0.15, w * 0.76, h * 0.04);
    g.fillStyle = '#fff0bc';
    g.fillRect(w * 0.66, h * 0.1, w * 0.1, h * 0.07);
    g.fillStyle = '#c79a4c';
    g.fillRect(w * 0.18, h * 0.19, w * 0.18, h * 0.03);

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
    g.strokeStyle = reach ? '#ffe3a8' : 'rgba(255,120,100,0.55)';
    g.lineWidth = 2;
    g.globalAlpha = reach ? 0.85 : 0.5;
    const len = 8;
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
