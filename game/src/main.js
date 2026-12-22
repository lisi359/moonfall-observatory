// main.js — canvas loop, mouse + keyboard input, hover labels, hint gating,
// and the ?shot= staging used to photograph the real game for screenshots.

import { freshState, say, hintAvailable, nextHint } from './state.js';
import { drawRoom, HOTSPOTS, W, H, FLOOR_Y } from './room.js';
import { drawOverlay, drawWin } from './overlays.js';
import { clickHotspot, clickOverlayButton, clickInventory } from './puzzles.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let state = freshState();
let mouse = { x: -99, y: -99 };
let overlayButtons = [];

// Screenshot staging: ?shot=1..4 poses the real game mid-story.
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  state.startedAt = performance.now() - (shot === '1' ? 4000 : 75400);
  if (shot === '2') {
    state.teapotSearched = true;
    state.drawerOpen = true;
    state.orreryWound = true;
    state.inventory = ['small-key', 'crank', 'note', 'brass-key'];
    state.selected = 'brass-key';
    state.message = 'The planets line up — star, moon, comet — and the orrery base gives up a brass key!';
  } else if (shot === '3') {
    state.teapotSearched = true;
    state.drawerOpen = true;
    state.orreryWound = true;
    state.dial = [0, 1, 2];
    state.dialOpen = true;
    state.inventory = ['small-key', 'crank', 'note', 'brass-key'];
    state.selected = 'brass-key';
    state.keypadEntry = '274';
    state.overlay = 'keypad';
    state.message = 'Counted through the telescope: 2 · 7 · 4 · 1…';
  } else if (shot === '4') {
    state.teapotSearched = true;
    state.drawerOpen = true;
    state.orreryWound = true;
    state.dial = [0, 1, 2];
    state.dialOpen = true;
    state.keypadOpen = true;
    state.keypadEntry = '2741';
    state.padlockOpen = true;
    state.inventory = ['small-key', 'crank', 'note', 'brass-key'];
    state.clicks = 23;
    state.won = true;
    state.wonAt = state.startedAt + 75400;
    state.message = 'Dawn air, rooftops, freedom. You are out before moonfall.';
  }
}

function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * W / r.width,
    y: (e.clientY - r.top) * H / r.height,
  };
}

function hotspotAt(x, y) {
  // smallest matching region wins, so locks beat the door behind them
  let best = null;
  for (const hs of HOTSPOTS) {
    if (x >= hs.x && x <= hs.x + hs.w && y >= hs.y && y <= hs.y + hs.h) {
      if (!best || hs.w * hs.h < best.w * best.h) best = hs;
    }
  }
  return best;
}

function inventoryAt(x, y) {
  if (y < FLOOR_Y + 12 || y > FLOOR_Y + 74) return null;
  for (let i = 0; i < state.inventory.length; i++) {
    const sx = 330 + i * 104;
    if (x >= sx && x <= sx + 88) return state.inventory[i];
  }
  return null;
}

function hintButtonAt(x, y) {
  return hintAvailable(state) && x >= 824 && x <= 992 && y >= 16 && y <= 56;
}

function useHint() {
  if (!hintAvailable(state)) return;
  state.hintLevel++;
  sfx.click();
  say(state, 'Hint: ' + nextHint(state));
  state.idleClicks = 0; // a hint buys thinking time before the next stall
}

canvas.addEventListener('mousemove', (e) => { mouse = toGame(e); });
canvas.addEventListener('mouseleave', () => { mouse = { x: -99, y: -99 }; });

canvas.addEventListener('click', (e) => {
  const { x, y } = toGame(e);
  state.clicks++;
  if (state.won) {
    const b = overlayButtons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (b && b.id === 'again') { state = freshState(); sfx.click(); }
    return;
  }
  if (state.overlay) {
    const b = overlayButtons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (b) clickOverlayButton(state, b.id);
    return;
  }
  if (hintButtonAt(x, y)) { useHint(); return; }
  const item = inventoryAt(x, y);
  if (item) { clickInventory(state, item); return; }
  const hs = hotspotAt(x, y);
  if (hs) {
    const before = JSON.stringify([state.inventory, state.dialOpen, state.keypadOpen,
      state.padlockOpen, state.drawerOpen, state.orreryWound, state.teapotSearched]);
    clickHotspot(state, hs.id);
    const after = JSON.stringify([state.inventory, state.dialOpen, state.keypadOpen,
      state.padlockOpen, state.drawerOpen, state.orreryWound, state.teapotSearched]);
    if (before === after && !state.overlay) state.idleClicks++;
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && state.overlay) { state.overlay = null; return; }
  if ((e.key === 'h' || e.key === 'H') && !state.overlay) { useHint(); return; }
  if ((e.key === 'r' || e.key === 'R') && state.won) { state = freshState(); return; }
  if (state.overlay === 'keypad') {
    if (/^[0-9]$/.test(e.key)) clickOverlayButton(state, 'key:' + e.key);
    else if (e.key === 'Enter') clickOverlayButton(state, 'key:↵');
    else if (e.key === 'Backspace') clickOverlayButton(state, 'key:C');
  }
  if (state.overlay === 'dial' && ['1', '2', '3'].includes(e.key)) {
    clickOverlayButton(state, 'dial:' + (Number(e.key) - 1));
  }
});

function drawHoverLabel(hover) {
  if (!hover || state.overlay || state.won) return;
  ctx.font = 'bold 15px Georgia, serif';
  const w = ctx.measureText(hover.label).width + 26;
  const x = Math.min(Math.max(mouse.x - w / 2, 8), W - w - 8);
  const y = Math.max(mouse.y - 46, 8);
  ctx.beginPath(); ctx.roundRect(x, y, w, 30, 15);
  ctx.fillStyle = 'rgba(13,17,38,.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,168,.8)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(hover.label, x + w / 2, y + 16);
}

function frame(now) {
  const t = shot ? 4200 : now; // frozen, flattering light for screenshots
  const hover = state.overlay || state.won ? null : hotspotAt(mouse.x, mouse.y);
  drawRoom(ctx, state, t, hover, hintAvailable(state) || shot === '2');
  overlayButtons = drawOverlay(ctx, state);
  if (state.won) overlayButtons = drawWin(ctx, state);
  drawHoverLabel(hover);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
