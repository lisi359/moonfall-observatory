// overlays.js — close-ups that dim the room behind them: the keypad, the
// symbol dials, the telescope view, the star chart and the torn note.

import { DIAL_SYMBOLS } from './state.js';
import { drawSymbol, drawClusters } from './room.js';

const GOLD = '#e8b64c';
const CREAM = '#f3e5c3';

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function text(ctx, s, x, y, font, color, align = 'center') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(8,10,26,.68)';
  ctx.fillRect(0, 0, 1280, 800);
  rr(ctx, x, y, w, h, 18);
  ctx.fillStyle = '#232a4e'; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; rr(ctx, x, y, w, h, 18); ctx.stroke();
  text(ctx, title, x + w / 2, y + 36, 'bold 25px Georgia, serif', CREAM);
  // close button
  ctx.beginPath(); ctx.arc(x + w - 34, y + 34, 17, 0, 7);
  ctx.fillStyle = '#7a3b4f'; ctx.fill();
  ctx.strokeStyle = '#e8a0b4'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + w - 34, y + 34, 17, 0, 7); ctx.stroke();
  text(ctx, '✕', x + w - 34, y + 35, 'bold 16px Georgia, serif', '#ffe3ec');
  return { closeX: x + w - 34, closeY: y + 34 };
}

function shakeX(state) {
  const age = performance.now() - state.shake;
  return age < 320 ? Math.sin(age / 28) * 7 * (1 - age / 320) : 0;
}

// Each draw returns its clickable buttons: [{ id, x, y, w, h, label }]
export function drawOverlay(ctx, state) {
  if (!state.overlay) return [];
  const buttons = [];
  const sx = shakeX(state);
  ctx.save();
  ctx.translate(sx, 0);

  if (state.overlay === 'keypad') {
    const { closeX, closeY } = panel(ctx, 440, 120, 400, 520, 'KEYPAD LOCK');
    buttons.push({ id: 'close', x: closeX - 20, y: closeY - 20, w: 40, h: 40 });
    text(ctx, 'Four digits. The sky knows them.', 640, 182, 'italic 16.5px Georgia, serif', 'rgba(243,229,195,.8)');
    rr(ctx, 520, 206, 240, 58, 10); ctx.fillStyle = '#101736'; ctx.fill();
    ctx.strokeStyle = '#9fd4e8'; ctx.lineWidth = 2; rr(ctx, 520, 206, 240, 58, 10); ctx.stroke();
    text(ctx, state.keypadEntry.padEnd(4, '·').split('').join('  '), 640, 236,
      'bold 36px "Courier New", monospace', '#9fd4e8');
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '↵'];
    keys.forEach((k, i) => {
      const kx = 522 + (i % 3) * 84, ky = 286 + Math.floor(i / 3) * 78;
      rr(ctx, kx, ky, 72, 64, 12);
      ctx.fillStyle = k === '↵' ? '#2e6a4a' : k === 'C' ? '#7a3b4f' : '#333d6e'; ctx.fill();
      ctx.strokeStyle = 'rgba(232,182,76,.55)'; ctx.lineWidth = 2;
      rr(ctx, kx, ky, 72, 64, 12); ctx.stroke();
      text(ctx, k, kx + 36, ky + 33, 'bold 27px Georgia, serif', CREAM);
      buttons.push({ id: 'key:' + k, x: kx, y: ky, w: 72, h: 64, label: k });
    });
  }

  if (state.overlay === 'dial') {
    const { closeX, closeY } = panel(ctx, 390, 150, 500, 430, 'DIAL LOCK');
    buttons.push({ id: 'close', x: closeX - 20, y: closeY - 20, w: 40, h: 40 });
    text(ctx, 'Three signs, in the order the sky showed them.', 640, 212,
      'italic 16.5px Georgia, serif', 'rgba(243,229,195,.8)');
    state.dial.forEach((idx, i) => {
      const dx = 512 + i * 128, dy = 330;
      ctx.beginPath(); ctx.arc(dx, dy, 52, 0, 7); ctx.fillStyle = '#171d38'; ctx.fill();
      ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(dx, dy, 52, 0, 7); ctx.stroke();
      // tick marks round the dial
      for (let k = 0; k < 10; k++) {
        const a = k * Math.PI / 5;
        ctx.strokeStyle = 'rgba(232,182,76,.5)'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(dx + Math.cos(a) * 44, dy + Math.sin(a) * 44);
        ctx.lineTo(dx + Math.cos(a) * 50, dy + Math.sin(a) * 50);
        ctx.stroke();
      }
      drawSymbol(ctx, DIAL_SYMBOLS[idx], dx, dy, 27, '#ffe9a8');
      text(ctx, DIAL_SYMBOLS[idx].toUpperCase(), dx, dy + 78, 'bold 15px Georgia, serif', CREAM);
      text(ctx, '▲ click to turn', dx, dy - 76, '14.5px Georgia, serif', 'rgba(243,229,195,.65)');
      buttons.push({ id: 'dial:' + i, x: dx - 56, y: dy - 56, w: 112, h: 112, label: 'Turn dial ' + (i + 1) });
    });
    rr(ctx, 540, 478, 200, 54, 27); ctx.fillStyle = '#2e6a4a'; ctx.fill();
    ctx.strokeStyle = '#7ac89a'; ctx.lineWidth = 2.5; rr(ctx, 540, 478, 200, 54, 27); ctx.stroke();
    text(ctx, 'Try the lock', 640, 506, 'bold 19px Georgia, serif', '#dff5e6');
    buttons.push({ id: 'dial-try', x: 540, y: 478, w: 200, h: 54, label: 'Try the lock' });
  }

  if (state.overlay === 'telescope') {
    const { closeX, closeY } = panel(ctx, 240, 110, 800, 520, 'THROUGH THE TELESCOPE');
    buttons.push({ id: 'close', x: closeX - 20, y: closeY - 20, w: 40, h: 40 });
    // circular eyepiece view
    ctx.save();
    ctx.beginPath(); ctx.arc(640, 380, 196, 0, 7); ctx.clip();
    const sky = ctx.createRadialGradient(640, 380, 30, 640, 380, 210);
    sky.addColorStop(0, '#1c2658'); sky.addColorStop(1, '#0a1030');
    ctx.fillStyle = sky; ctx.fillRect(430, 170, 420, 420);
    let seed = 1234;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    ctx.fillStyle = 'rgba(255,244,214,.65)';
    for (let i = 0; i < 130; i++) ctx.fillRect(450 + rand() * 380, 190 + rand() * 380, 2, 2);
    drawClusters(ctx, 640, 380, 0.92, '#ffe9a8');
    ctx.restore();
    ctx.strokeStyle = '#8a6428'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.arc(640, 380, 196, 0, 7); ctx.stroke();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(640, 380, 204, 0, 7); ctx.stroke();
    text(ctx, 'Four circled clusters. Count the stars in each, left to right.',
      640, 606, 'italic 17px Georgia, serif', CREAM);
  }

  if (state.overlay === 'chart') {
    const { closeX, closeY } = panel(ctx, 290, 120, 700, 500, 'THE FOUR WATCHERS');
    buttons.push({ id: 'close', x: closeX - 20, y: closeY - 20, w: 40, h: 40 });
    rr(ctx, 330, 186, 620, 330, 8); ctx.fillStyle = '#e8dcc0'; ctx.fill();
    ctx.strokeStyle = '#8a6428'; ctx.lineWidth = 4; rr(ctx, 330, 186, 620, 330, 8); ctx.stroke();
    drawClusters(ctx, 640, 340, 1.05, '#44539c');
    text(ctx, '“count what the telescope sees”', 640, 472, 'italic 19px Georgia, serif', '#6a5578');
    text(ctx, 'The chart has hung here all along, hiding in plain sight.',
      640, 576, 'italic 16.5px Georgia, serif', 'rgba(243,229,195,.8)');
  }

  if (state.overlay === 'note') {
    const { closeX, closeY } = panel(ctx, 400, 190, 480, 380, 'TORN NOTE');
    buttons.push({ id: 'close', x: closeX - 20, y: closeY - 20, w: 40, h: 40 });
    ctx.save();
    ctx.translate(640, 392); ctx.rotate(-0.03);
    rr(ctx, -180, -110, 360, 220, 6); ctx.fillStyle = '#f3e5c3'; ctx.fill();
    ctx.strokeStyle = '#c8b088'; ctx.lineWidth = 3; rr(ctx, -180, -110, 360, 220, 6); ctx.stroke();
    text(ctx, 'Wind the orrery.', 0, -52, 'italic bold 27px Georgia, serif', '#4a3560');
    text(ctx, 'It remembers the sky —', 0, -8, 'italic 23px Georgia, serif', '#4a3560');
    text(ctx, 'and it keeps what you need', 0, 32, 'italic 23px Georgia, serif', '#4a3560');
    text(ctx, 'in its base.', 0, 72, 'italic 23px Georgia, serif', '#4a3560');
    drawSymbol(ctx, 'moon', 140, 78, 17, '#8a6428');
    ctx.restore();
  }

  ctx.restore();
  // buttons were drawn shifted by the shake; shift their hit boxes to match
  for (const b of buttons) b.x += sx;
  return buttons;
}

export function drawWin(ctx, state) {
  const secs = Math.max(1, Math.round((state.wonAt - state.startedAt) / 1000));
  const mm = Math.floor(secs / 60), ss = String(secs % 60).padStart(2, '0');
  rr(ctx, 330, 196, 620, 330, 20);
  ctx.fillStyle = 'rgba(20,24,52,.92)'; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3.5; rr(ctx, 330, 196, 620, 330, 20); ctx.stroke();
  drawSymbol(ctx, 'sun', 640, 272, 34, '#ffb84c');
  text(ctx, 'YOU ESCAPED BEFORE MOONFALL', 640, 336, 'bold 31px Georgia, serif', CREAM);
  text(ctx, 'Three locks, one patient room, and a cat who never woke up.',
    640, 376, 'italic 17.5px Georgia, serif', 'rgba(243,229,195,.85)');
  text(ctx, `Out in ${mm}:${ss} · ${state.clicks} clicks`, 640, 420,
    'bold 19px Georgia, serif', '#ffe9a8');
  rr(ctx, 530, 452, 220, 52, 26); ctx.fillStyle = '#2e6a4a'; ctx.fill();
  ctx.strokeStyle = '#7ac89a'; ctx.lineWidth = 2.5; rr(ctx, 530, 452, 220, 52, 26); ctx.stroke();
  text(ctx, 'Play again (R)', 640, 479, 'bold 18.5px Georgia, serif', '#dff5e6');
  return [{ id: 'again', x: 530, y: 452, w: 220, h: 52, label: 'Play again' }];
}
