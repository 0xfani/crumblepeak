// The full-screen moments: the title card over the living island, the pause veil, the win when all
// six peakstones are up, and the game over when the miner falls or the island's mass is gone. Each
// carries its own score line and the one key that moves on.
import { DISPLAY, FONT, PALETTE, PEAKSTONES, VIEW } from './config.js';
import { formatTime } from './hud.js';

function dim(g, alpha = 0.62) {
  const grad = g.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, `rgba(5,4,16,${Math.min(0.92, alpha + 0.18)})`);
  grad.addColorStop(0.55, `rgba(7,5,20,${alpha})`);
  grad.addColorStop(1, `rgba(16,8,24,${Math.min(0.92, alpha + 0.1)})`);
  g.fillStyle = grad;
  g.fillRect(0, 0, VIEW.width, VIEW.height);
}

export function drawTitle(g, game) {
  const { run } = game;
  dim(g, 0.5);

  // Title.
  g.save();
  g.textAlign = 'center';
  g.font = `900 92px ${DISPLAY}`;
  g.letterSpacing = '4px';
  g.fillStyle = 'rgba(0,0,0,0.5)';
  g.fillText('CRUMBLEPEAK', VIEW.width / 2 + 4, 236);
  const grad = g.createLinearGradient(0, 160, 0, 250);
  grad.addColorStop(0, '#ffe6b0');
  grad.addColorStop(0.55, '#f0b765');
  grad.addColorStop(1, '#c97b3c');
  g.fillStyle = grad;
  g.fillText('CRUMBLEPEAK', VIEW.width / 2, 232);
  g.letterSpacing = '0px';
  g.restore();

  // A cracked ridge line under the title.
  g.save();
  g.strokeStyle = 'rgba(255,138,60,0.7)';
  g.lineWidth = 2;
  g.beginPath();
  const ridge = [[420, 262], [470, 254], [512, 264], [556, 248], [600, 262], [648, 250], [700, 266], [756, 252], [812, 264], [860, 256]];
  ridge.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
  g.stroke();
  g.strokeStyle = 'rgba(255,210,138,0.5)';
  g.lineWidth = 1;
  g.beginPath();
  for (let i = 0; i < 12; i += 1) {
    const x = 440 + i * 36;
    g.moveTo(x, 268);
    g.lineTo(x + 10, 278 + (i % 3) * 5);
  }
  g.stroke();
  g.restore();

  g.textAlign = 'center';
  g.font = `500 24px ${FONT}`;
  g.fillStyle = PALETTE.amber;
  g.fillText('the island is falling apart — keep up', VIEW.width / 2, 306);

  // Controls.
  const boxW = 600;
  const boxX = VIEW.width / 2 - boxW / 2;
  const boxY = 352;
  g.fillStyle = 'rgba(9,7,20,0.82)';
  g.fillRect(boxX, boxY, boxW, 152);
  g.strokeStyle = 'rgba(255,226,176,0.18)';
  g.strokeRect(boxX + 0.5, boxY + 0.5, boxW - 1, 152);
  const rows = [
    ['A / D  or  ← →', 'walk the island'],
    ['W / Space', 'jump'],
    ['left mouse', 'mine blocks'],
    ['right mouse', 'place the selected block'],
    ['Q', 'bind an anchor stone from 3 rock'],
    ['1 / 2 / 3', 'pick soil, rock or anchor'],
  ];
  g.font = `13px ${FONT}`;
  rows.forEach(([key, what], i) => {
    const y = boxY + 28 + i * 21;
    g.textAlign = 'right';
    g.fillStyle = PALETTE.ui;
    g.font = `600 13px ${FONT}`;
    g.fillText(key, boxX + 212, y);
    g.textAlign = 'left';
    g.fillStyle = PALETTE.uiDim;
    g.font = `13px ${FONT}`;
    g.fillText(what, boxX + 240, y);
  });

  // A soft scrim under the copy keeps it legible over the island behind it.
  const band = 460;
  const scrim = g.createLinearGradient(0, band, 0, VIEW.height);
  scrim.addColorStop(0, 'rgba(5,4,14,0)');
  scrim.addColorStop(0.3, 'rgba(5,4,14,0.86)');
  scrim.addColorStop(1, 'rgba(5,4,14,0.94)');
  g.fillStyle = scrim;
  g.fillRect(0, band, VIEW.width, VIEW.height - band);

  g.textAlign = 'center';
  g.font = `600 13px ${FONT}`;
  g.fillStyle = 'rgba(246,236,216,0.72)';
  g.fillText('collect all six peakstones buried in the core before the edge eats the ground under you', VIEW.width / 2, 544);
  g.fillStyle = 'rgba(246,236,216,0.5)';
  g.fillText('anchor stone is the only thing the crumble cannot take', VIEW.width / 2, 566);

  const pulse = 0.82 + 0.18 * Math.sin(run.time * 3.4);
  g.save();
  g.globalAlpha = pulse;
  g.fillStyle = 'rgba(232,180,92,0.16)';
  g.fillRect(VIEW.width / 2 - 210, 592, 420, 46);
  g.strokeStyle = PALETTE.amber;
  g.strokeRect(VIEW.width / 2 - 210 + 0.5, 592.5, 419, 45);
  g.font = `700 23px ${FONT}`;
  g.fillStyle = PALETTE.ui;
  g.fillText('press Enter or click to start', VIEW.width / 2, 623);
  g.restore();
  g.font = `11px ${FONT}`;
  g.fillStyle = 'rgba(246,236,216,0.42)';
  g.fillText('seed ' + game.seedLabel + '  ·  the island is already cracking', VIEW.width / 2, 672);
}

export function drawPaused(g, game) {
  dim(g, 0.55);
  g.textAlign = 'center';
  g.font = `700 46px ${DISPLAY}`;
  g.fillStyle = PALETTE.ui;
  g.fillText('PAUSED', VIEW.width / 2, 330);
  g.font = `16px ${FONT}`;
  g.fillStyle = PALETTE.uiDim;
  g.fillText('press P or Escape to go on', VIEW.width / 2, 372);
}

function statRow(g, x, y, label, value) {
  g.textAlign = 'left';
  g.font = `12px ${FONT}`;
  g.fillStyle = PALETTE.uiDim;
  g.fillText(label, x, y);
  g.textAlign = 'right';
  g.font = `700 16px ${FONT}`;
  g.fillStyle = PALETTE.ui;
  g.fillText(value, x + 300, y);
}

export function drawWon(g, game) {
  const { run } = game;
  dim(g, 0.7);
  g.textAlign = 'center';
  g.font = `900 64px ${DISPLAY}`;
  g.letterSpacing = '3px';
  g.fillStyle = '#9ff6e6';
  g.shadowColor = PALETTE.glow;
  g.shadowBlur = 30;
  g.fillText('THE ISLAND HOLDS', VIEW.width / 2, 244);
  g.shadowBlur = 0;
  g.letterSpacing = '0px';
  g.font = `18px ${FONT}`;
  g.fillStyle = PALETTE.amber;
  g.fillText('six peakstones pulled from the crumbling core', VIEW.width / 2, 288);

  g.fillStyle = 'rgba(9,7,20,0.66)';
  g.fillRect(VIEW.width / 2 - 320, 330, 640, 190);
  g.strokeStyle = 'rgba(255,226,176,0.2)';
  g.strokeRect(VIEW.width / 2 - 320 + 0.5, 330.5, 639, 189);
  statRow(g, VIEW.width / 2 - 260, 374, 'SCORE', String(run.score));
  statRow(g, VIEW.width / 2 - 260, 410, 'PEAKSTONES', `${run.peakstones} / ${PEAKSTONES}`);
  statRow(g, VIEW.width / 2 - 260, 446, 'ISLAND LEFT', `${Math.round((run.mass / game.world.state.mass0) * 100)}%`);
  statRow(g, VIEW.width / 2 - 260, 482, 'TIME', formatTime(run.time));

  g.textAlign = 'center';
  g.font = `15px ${FONT}`;
  g.fillStyle = PALETTE.uiDim;
  g.fillText(`${run.placed} blocks placed · ${run.dug} mined · ${run.waves} crumble waves survived`, VIEW.width / 2, 566);
  g.font = `700 22px ${FONT}`;
  g.fillStyle = PALETTE.ui;
  g.fillText('press R to play again', VIEW.width / 2, 626);
}

export function drawLost(g, game) {
  const { run } = game;
  const wiped = run.mass <= 0;
  dim(g, 0.72);
  g.textAlign = 'center';
  g.font = `900 60px ${DISPLAY}`;
  g.letterSpacing = '3px';
  g.fillStyle = wiped ? PALETTE.crack : '#ffb9a0';
  g.shadowColor = 'rgba(255,90,60,0.7)';
  g.shadowBlur = 26;
  g.fillText(wiped ? 'THE ISLAND IS GONE' : 'THE VOID TAKES YOU', VIEW.width / 2, 244);
  g.shadowBlur = 0;
  g.letterSpacing = '0px';
  g.font = `18px ${FONT}`;
  g.fillStyle = PALETTE.uiDim;
  g.fillText(wiped ? 'the crumble ate the last of the rock' : 'the island let go, and so did you', VIEW.width / 2, 288);

  g.fillStyle = 'rgba(9,7,20,0.66)';
  g.fillRect(VIEW.width / 2 - 320, 330, 640, 190);
  g.strokeStyle = 'rgba(255,120,90,0.25)';
  g.strokeRect(VIEW.width / 2 - 320 + 0.5, 330.5, 639, 189);
  statRow(g, VIEW.width / 2 - 260, 374, 'SCORE', String(run.score));
  statRow(g, VIEW.width / 2 - 260, 410, 'PEAKSTONES', `${run.peakstones} / ${PEAKSTONES}`);
  statRow(g, VIEW.width / 2 - 260, 446, 'ISLAND LEFT', `${Math.round((run.mass / game.world.state.mass0) * 100)}%`);
  statRow(g, VIEW.width / 2 - 260, 482, 'TIME', formatTime(run.time));

  g.textAlign = 'center';
  g.font = `15px ${FONT}`;
  g.fillStyle = PALETTE.uiDim;
  g.fillText(`${run.placed} blocks placed · ${run.dug} mined · ${run.waves} crumble waves faced`, VIEW.width / 2, 566);
  g.font = `700 22px ${FONT}`;
  g.fillStyle = PALETTE.ui;
  g.fillText('press R to restart', VIEW.width / 2, 626);
}
