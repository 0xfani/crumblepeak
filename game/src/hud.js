// The in-play HUD: the peakstone count with six gem pips, the island-mass bar that drains as the
// crumble takes blocks, the clock, the pack's three slots and one short line of controls.
import { BLOCKS, FONT, PALETTE, PEAKSTONES, SLOTS, SLOT_BLOCK, VIEW } from './config.js';

export function formatTime(seconds) {
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function panel(g, x, y, w, h, alpha = 0.52) {
  g.fillStyle = `rgba(9,7,20,${alpha})`;
  g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(255,226,176,0.16)';
  g.lineWidth = 1;
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function gemPip(g, x, y, r, filled) {
  g.save();
  g.beginPath();
  g.moveTo(x, y - r);
  g.lineTo(x + r, y);
  g.lineTo(x, y + r);
  g.lineTo(x - r, y);
  g.closePath();
  if (filled) {
    g.fillStyle = PALETTE.glow;
    g.shadowColor = PALETTE.glow;
    g.shadowBlur = 9;
    g.fill();
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.fillRect(x - 1, y - 2, 2, 2);
  } else {
    g.strokeStyle = 'rgba(120,220,212,0.45)';
    g.lineWidth = 1.5;
    g.stroke();
  }
  g.restore();
}

function itemIcon(g, x, y, size, blockId) {
  const spec = BLOCKS[blockId];
  g.fillStyle = spec.dark;
  g.fillRect(x, y, size, size);
  g.fillStyle = spec.base;
  g.fillRect(x + 2, y + 2, size - 4, size - 4);
  g.fillStyle = spec.light;
  g.fillRect(x + 2, y + 2, size - 4, 3);
  if (blockId === SLOT_BLOCK.anchor) {
    g.fillStyle = '#3b2a14';
    g.fillRect(x + 5, y + 5, 2, 2);
    g.fillRect(x + size - 7, y + 5, 2, 2);
    g.fillRect(x + 5, y + size - 7, 2, 2);
    g.fillRect(x + size - 7, y + size - 7, 2, 2);
    g.fillStyle = '#ffe6ad';
    g.fillRect(x + size / 2 - 1, y + size / 2 - 1, 2, 2);
  }
}

export function drawHud(g, game) {
  const { run } = game;
  const massPct = Math.max(0, Math.min(1, run.mass / game.world.state.mass0));

  // Peakstones.
  panel(g, 22, 20, 332, 92);
  g.textAlign = 'left';
  g.fillStyle = PALETTE.uiDim;
  g.font = `600 11px ${FONT}`;
  g.fillText('PEAKSTONES', 38, 41);
  g.fillStyle = PALETTE.ui;
  g.font = `700 24px ${FONT}`;
  g.fillText(`${run.peakstones} / ${PEAKSTONES}`, 38, 70);
  for (let i = 0; i < PEAKSTONES; i += 1) gemPip(g, 176 + i * 27, 62, 7, i < run.peakstones);
  g.fillStyle = PALETTE.uiDim;
  g.font = `11px ${FONT}`;
  g.fillText(run.peakstones >= PEAKSTONES ? 'all six found' : 'deep in the cyan-lit rock', 38, 94);

  // Island mass.
  panel(g, 22, 122, 332, 64);
  g.fillStyle = PALETTE.uiDim;
  g.font = `600 11px ${FONT}`;
  g.fillText('ISLAND MASS', 38, 143);
  const pctText = `${Math.round(massPct * 100)}%`;
  g.fillStyle = massPct < 0.25 ? PALETTE.danger : PALETTE.ui;
  g.textAlign = 'right';
  g.font = `700 14px ${FONT}`;
  g.fillText(pctText, 338, 143);
  g.textAlign = 'left';
  const barX = 38;
  const barY = 154;
  const barW = 300;
  const barH = 13;
  g.fillStyle = 'rgba(0,0,0,0.5)';
  g.fillRect(barX, barY, barW, barH);
  g.strokeStyle = 'rgba(255,226,176,0.2)';
  g.strokeRect(barX + 0.5, barY + 0.5, barW - 1, barH - 1);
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
  for (let i = 1; i < 4; i += 1) {
    g.fillStyle = 'rgba(9,7,20,0.5)';
    g.fillRect(barX + (barW / 4) * i, barY + 1, 1, barH - 2);
  }
  if (massPct < 0.25) {
    g.globalAlpha = 0.3 + 0.25 * Math.sin(run.time * 6);
    g.fillStyle = PALETTE.danger;
    g.fillRect(barX, barY, barW, barH);
    g.globalAlpha = 1;
  }

  // Clock and score, top right.
  panel(g, VIEW.width - 214, 20, 192, 62);
  g.textAlign = 'left';
  g.fillStyle = PALETTE.uiDim;
  g.font = `600 11px ${FONT}`;
  g.fillText('TIME', VIEW.width - 198, 42);
  g.fillText('SCORE', VIEW.width - 104, 42);
  g.fillStyle = PALETTE.ui;
  g.font = `700 20px ${FONT}`;
  g.fillText(formatTime(run.time), VIEW.width - 198, 68);
  g.fillText(String(run.score), VIEW.width - 104, 68);

  // The pack, bottom left: three slots, the selected one ringed in amber.
  const slotSize = 58;
  SLOTS.forEach((key, i) => {
    const x = 24 + i * (slotSize + 10);
    const y = VIEW.height - slotSize - 30;
    const selected = run.slot === i;
    g.fillStyle = selected ? 'rgba(40,28,18,0.82)' : 'rgba(9,7,20,0.58)';
    g.fillRect(x, y, slotSize, slotSize);
    g.strokeStyle = selected ? PALETTE.amber : 'rgba(255,226,176,0.18)';
    g.lineWidth = selected ? 2 : 1;
    g.strokeRect(x + 0.5, y + 0.5, slotSize - 1, slotSize - 1);
    itemIcon(g, x + 11, y + 8, 36, SLOT_BLOCK[key]);
    g.fillStyle = run.inv[key] > 0 ? PALETTE.ui : 'rgba(246,236,216,0.35)';
    g.font = `700 13px ${FONT}`;
    g.textAlign = 'right';
    g.fillText(String(run.inv[key]), x + slotSize - 6, y + slotSize - 6);
    g.textAlign = 'left';
    g.fillStyle = selected ? PALETTE.amber : PALETTE.uiDim;
    g.font = `10px ${FONT}`;
    g.fillText(String(i + 1), x + 5, y + 13);
  });
  g.fillStyle = PALETTE.uiDim;
  g.font = `11px ${FONT}`;
  g.fillText('Q: bind anchor stone (3 rock)', 24, VIEW.height - slotSize - 42);

  // One short line of controls, bottom right.
  g.textAlign = 'right';
  g.fillStyle = 'rgba(246,236,216,0.66)';
  g.font = `12px ${FONT}`;
  g.fillText('A / D move   ·   W or Space jump   ·   LMB mine   ·   RMB place   ·   1 – 3 select', VIEW.width - 26, VIEW.height - 34);
  g.fillStyle = 'rgba(246,236,216,0.34)';
  g.font = `11px ${FONT}`;
  g.fillText('anchor stone holds the rim where it stands', VIEW.width - 26, VIEW.height - 16);

  // A short-lived toast for what just happened.
  if (run.message && run.messageTime > 0) {
    const alpha = Math.min(1, run.messageTime * 2);
    g.globalAlpha = alpha;
    g.textAlign = 'center';
    g.font = `600 17px ${FONT}`;
    g.fillStyle = 'rgba(9,7,20,0.6)';
    const width = g.measureText(run.message).width + 34;
    g.fillRect(VIEW.width / 2 - width / 2, 126, width, 34);
    g.fillStyle = PALETTE.ui;
    g.fillText(run.message, VIEW.width / 2, 149);
    g.globalAlpha = 1;
  }
}
