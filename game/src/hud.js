// The in-play HUD: the peakstone count with six gem pips, the island-mass bar that drains as the
// crumble takes blocks, a small crumble-speed readout that tightens with every stone, the clock,
// the pack's three slots and one short line of controls. Each cluster sits on its own dark backing
// panel so the small text stays legible over the twilight sky.
import {
  BLOCKS, FONT, PALETTE, PEAKSTONES, SLOTS, SLOT_BLOCK, VIEW, crumbleInterval,
} from './config.js';

export function formatTime(seconds) {
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** A dark cluster panel with a warm inner edge, so HUD text never fights the sky. */
function panel(g, x, y, w, h) {
  g.fillStyle = PALETTE.panel;
  g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(255,255,255,0.035)';
  g.fillRect(x + 1, y + 1, w - 2, 1);
  g.strokeStyle = PALETTE.panelEdge;
  g.lineWidth = 1;
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

/** Small all-caps label text with a touch of shadow. */
function label(g, text, x, y, color = PALETTE.uiDim, size = 12) {
  g.textAlign = 'left';
  g.font = `700 ${size}px ${FONT}`;
  g.fillStyle = color;
  g.shadowColor = 'rgba(0,0,0,0.55)';
  g.shadowBlur = 3;
  g.fillText(text, x, y);
  g.shadowBlur = 0;
}

/** One peakstone pip: a cut gem with a bright core when collected, a faint outline when not. */
function gemPip(g, x, y, r, filled, fresh) {
  g.save();
  const diamond = (rr) => {
    g.beginPath();
    g.moveTo(x, y - rr);
    g.lineTo(x + rr * 0.82, y);
    g.lineTo(x, y + rr);
    g.lineTo(x - rr * 0.82, y);
    g.closePath();
  };
  diamond(r);
  if (filled) {
    g.fillStyle = fresh ? '#ffffff' : PALETTE.glow;
    g.shadowColor = PALETTE.glow;
    g.shadowBlur = 8 + fresh * 12;
    g.fill();
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.beginPath();
    g.moveTo(x, y - r * 0.55);
    g.lineTo(x + r * 0.32, y - r * 0.05);
    g.lineTo(x, y + r * 0.3);
    g.lineTo(x - r * 0.32, y - r * 0.05);
    g.closePath();
    g.fill();
  } else {
    g.strokeStyle = 'rgba(130,220,212,0.6)';
    g.lineWidth = 1.5;
    g.stroke();
    g.fillStyle = 'rgba(90,200,195,0.14)';
    g.fill();
  }
  g.restore();
}

/** A hotbar icon: beveled block art, sharpened with an outline and a highlight edge. */
function itemIcon(g, x, y, size, blockId) {
  const spec = BLOCKS[blockId];
  g.fillStyle = '#0a0814';
  g.fillRect(x - 1, y - 1, size + 2, size + 2);
  g.fillStyle = spec.dark;
  g.fillRect(x, y, size, size);
  g.fillStyle = spec.base;
  g.fillRect(x + 2, y + 2, size - 4, size - 4);
  g.fillStyle = spec.light;
  g.globalAlpha = 0.22;
  g.fillRect(x + 2, y + 2, size - 4, size - 4);
  g.globalAlpha = 1;
  g.fillStyle = spec.light;
  g.fillRect(x + 2, y + 2, size - 4, 3);
  g.fillRect(x + 2, y + 2, 2, size - 4);
  g.fillStyle = 'rgba(0,0,0,0.28)';
  g.fillRect(x + 2, y + size - 5, size - 4, 3);

  if (blockId === SLOT_BLOCK.rock) {
    g.strokeStyle = 'rgba(24,20,38,0.7)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x + 9, y + 8);
    g.lineTo(x + 14, y + 16);
    g.lineTo(x + 24, y + 19);
    g.moveTo(x + 20, y + 8);
    g.lineTo(x + 18, y + 15);
    g.stroke();
    g.fillStyle = 'rgba(140,225,220,0.5)';
    g.fillRect(x + 15, y + 24, 2, 2);
  } else if (blockId === SLOT_BLOCK.soil) {
    g.fillStyle = 'rgba(40,26,14,0.5)';
    g.fillRect(x + 8, y + 14, 3, 2);
    g.fillRect(x + 22, y + 12, 2, 2);
    g.fillRect(x + 16, y + 24, 3, 2);
  } else {
    g.fillStyle = '#3b2a14';
    g.fillRect(x + 5, y + 5, 3, 3);
    g.fillRect(x + size - 8, y + 5, 3, 3);
    g.fillRect(x + 5, y + size - 8, 3, 3);
    g.fillRect(x + size - 8, y + size - 8, 3, 3);
    g.fillStyle = '#ffe6ad';
    g.fillRect(x + size / 2 - 2, y + size / 2 - 2, 4, 4);
  }
  g.strokeStyle = 'rgba(255,226,176,0.22)';
  g.lineWidth = 1;
  g.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
}

/** The crumble-speed meter: six chevrons, filled as peakstones come out, with the current gap. */
function crumbleMeter(g, x, y, level, seconds) {
  for (let i = 0; i < PEAKSTONES; i += 1) {
    const cx = x + i * 13;
    const lit = i < level;
    g.fillStyle = lit ? (level >= 5 ? PALETTE.danger : level >= 3 ? '#ffa45c' : PALETTE.amber) : 'rgba(255,226,176,0.26)';
    g.beginPath();
    g.moveTo(cx, y - 6);
    g.lineTo(cx + 8, y);
    g.lineTo(cx, y + 6);
    g.lineTo(cx + 3, y);
    g.closePath();
    g.fill();
  }
  g.textAlign = 'right';
  g.font = `700 13px ${FONT}`;
  g.fillStyle = level >= 5 ? PALETTE.danger : PALETTE.ui;
  g.fillText(`${seconds.toFixed(1)}s`, x + 224, y + 5);
  g.textAlign = 'left';
}

export function drawHud(g, game) {
  const { run } = game;
  const mass0 = game.world.state.mass0;
  const massPct = Math.max(0, Math.min(1, run.mass / mass0));
  const flash = Math.max(0, Math.min(1, run.gemFlash ?? 0));

  // ------------------------------------------------------------ top left: peakstones
  panel(g, 20, 18, 344, 104);
  label(g, 'PEAKSTONES', 38, 44, PALETTE.uiDim, 12);
  g.save();
  g.translate(38, 78);
  const pop = 1 + flash * 0.16;
  g.scale(pop, pop);
  g.textAlign = 'left';
  g.font = `800 28px ${FONT}`;
  g.fillStyle = flash > 0.2 ? '#ffffff' : PALETTE.ui;
  if (flash > 0.2) {
    g.shadowColor = PALETTE.glow;
    g.shadowBlur = 14 * flash;
  }
  g.fillText(`${run.peakstones} / ${PEAKSTONES}`, 0, 0);
  g.restore();
  for (let i = 0; i < PEAKSTONES; i += 1) {
    const fresh = i === run.peakstones - 1 ? flash : 0;
    gemPip(g, 196 + i * 27, 68, 8, i < run.peakstones, fresh);
  }
  label(g, run.peakstones >= PEAKSTONES ? 'all six found' : 'deep in the cyan-lit rock', 38, 100, PALETTE.uiDim, 13);

  // ------------------------------------------------------------ top left: island mass and crumble speed
  panel(g, 20, 132, 344, 88);
  label(g, 'ISLAND MASS', 38, 156, PALETTE.uiDim, 12);
  g.textAlign = 'right';
  g.font = `800 15px ${FONT}`;
  g.fillStyle = massPct < 0.25 ? PALETTE.danger : PALETTE.ui;
  g.fillText(`${Math.round(massPct * 100)}%`, 346, 156);
  g.textAlign = 'left';

  const barX = 38;
  const barY = 164;
  const barW = 308;
  const barH = 15;
  g.fillStyle = 'rgba(0,0,0,0.62)';
  g.fillRect(barX, barY, barW, barH);
  const grad = g.createLinearGradient(barX, 0, barX + barW, 0);
  if (massPct < 0.25) {
    grad.addColorStop(0, '#ff7a4c');
    grad.addColorStop(1, '#ffb06a');
  } else {
    grad.addColorStop(0, '#d98a3f');
    grad.addColorStop(0.6, '#f2c465');
    grad.addColorStop(1, '#7fe8c8');
  }
  g.fillStyle = grad;
  g.fillRect(barX + 1, barY + 1, Math.max(0, (barW - 2) * massPct), barH - 2);
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.fillRect(barX + 1, barY + 1, Math.max(0, (barW - 2) * massPct), 2);
  for (let i = 1; i < 4; i += 1) {
    g.fillStyle = 'rgba(9,7,20,0.55)';
    g.fillRect(barX + (barW / 4) * i, barY + 1, 1, barH - 2);
  }
  g.strokeStyle = 'rgba(255,226,176,0.22)';
  g.strokeRect(barX + 0.5, barY + 0.5, barW - 1, barH - 1);
  if (massPct < 0.25) {
    g.globalAlpha = 0.28 + 0.24 * Math.sin(run.time * 6);
    g.fillStyle = PALETTE.danger;
    g.fillRect(barX, barY, barW, barH);
    g.globalAlpha = 1;
  }

  const gap = crumbleInterval(run.peakstones, run.waves);
  label(g, 'CRUMBLE', 38, 202, PALETTE.uiDim, 11);
  crumbleMeter(g, 118, 197, run.peakstones, gap);

  // ------------------------------------------------------------ top right: clock and score
  panel(g, VIEW.width - 236, 18, 216, 78);
  label(g, 'TIME', VIEW.width - 218, 42, PALETTE.uiDim, 11);
  label(g, 'SCORE', VIEW.width - 112, 42, PALETTE.uiDim, 11);
  g.textAlign = 'left';
  g.font = `800 22px ${FONT}`;
  g.fillStyle = PALETTE.ui;
  g.fillText(formatTime(run.time), VIEW.width - 218, 72);
  g.fillText(String(run.score), VIEW.width - 112, 72);

  // ------------------------------------------------------------ bottom left: pack and anchor hint
  const slotSize = 56;
  const slotY = VIEW.height - 82;
  panel(g, 14, VIEW.height - 166, 236, 152);
  label(g, 'Q: bind anchor stone', 28, VIEW.height - 138, PALETTE.amber, 12);
  g.textAlign = 'right';
  g.font = `600 11px ${FONT}`;
  g.fillStyle = PALETTE.uiDim;
  g.fillText('3 rock', 236, VIEW.height - 138);
  g.textAlign = 'left';

  SLOTS.forEach((key, i) => {
    const x = 24 + i * (slotSize + 12);
    const selected = run.slot === i;
    g.fillStyle = selected ? 'rgba(52,36,20,0.9)' : 'rgba(9,7,20,0.66)';
    g.fillRect(x, slotY, slotSize, slotSize);
    g.strokeStyle = selected ? PALETTE.amber : 'rgba(255,226,176,0.22)';
    g.lineWidth = selected ? 2 : 1;
    g.strokeRect(x + 0.5, slotY + 0.5, slotSize - 1, slotSize - 1);
    itemIcon(g, x + 10, slotY + 7, 36, SLOT_BLOCK[key]);
    g.fillStyle = run.inv[key] > 0 ? PALETTE.ui : 'rgba(246,236,216,0.35)';
    g.font = `800 13px ${FONT}`;
    g.textAlign = 'right';
    g.fillText(String(run.inv[key]), x + slotSize - 6, slotY + slotSize - 6);
    g.textAlign = 'left';
    g.fillStyle = 'rgba(6,4,14,0.82)';
    g.fillRect(x + 2, slotY + 2, 14, 14);
    g.fillStyle = selected ? PALETTE.amber : PALETTE.ui;
    g.font = `700 10px ${FONT}`;
    g.fillText(String(i + 1), x + 6, slotY + 13);
  });

  // ------------------------------------------------------------ bottom right: controls
  const hint1 = 'A / D move   ·   W or Space jump   ·   LMB mine   ·   RMB place   ·   1 – 3 select';
  const hint2 = 'anchor stone holds the rim where it stands';
  g.font = `600 13px ${FONT}`;
  const hint1W = g.measureText(hint1).width;
  g.font = `500 12px ${FONT}`;
  const hint2W = g.measureText(hint2).width;
  const pad = 14;
  const panelW = Math.max(hint1W, hint2W) + pad * 2;
  const panelX = VIEW.width - 18 - panelW;
  const panelY = VIEW.height - 84;
  panel(g, panelX, panelY, panelW, 62);
  g.textAlign = 'right';
  g.font = `600 13px ${FONT}`;
  g.fillStyle = 'rgba(246,236,216,0.92)';
  g.fillText(hint1, VIEW.width - 18 - pad, panelY + 26);
  g.font = `500 12px ${FONT}`;
  g.fillStyle = 'rgba(198,185,163,0.95)';
  g.fillText(hint2, VIEW.width - 18 - pad, panelY + 47);

  // ------------------------------------------------------------ toast for what just happened
  if (run.message && run.messageTime > 0) {
    const alpha = Math.min(1, run.messageTime * 2);
    g.save();
    g.globalAlpha = alpha;
    g.textAlign = 'center';
    g.font = `600 17px ${FONT}`;
    const width = g.measureText(run.message).width + 38;
    g.fillStyle = 'rgba(9,7,20,0.82)';
    g.fillRect(VIEW.width / 2 - width / 2, 128, width, 36);
    g.strokeStyle = 'rgba(255,226,176,0.22)';
    g.lineWidth = 1;
    g.strokeRect(VIEW.width / 2 - width / 2 + 0.5, 128.5, width - 1, 35);
    g.fillStyle = PALETTE.ui;
    g.fillText(run.message, VIEW.width / 2, 152);
    g.restore();
  }
}
