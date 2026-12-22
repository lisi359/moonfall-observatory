// room.js — draws the whole observatory study in one frame: window, desk,
// bookshelf, star chart, orrery, telescope, the three-lock door, inventory.

import { ITEMS, locksOpen } from './state.js';

export const W = 1280, H = 800, FLOOR_Y = 716; // inventory bar starts at FLOOR_Y

// Clickable regions, shared by drawing (hover glow) and input (hit test).
export const HOTSPOTS = [
  { id: 'window',    label: 'Arched window',   x: 96,   y: 76,  w: 272, h: 330 },
  { id: 'teapot',    label: 'Teapot',          x: 300,  y: 452, w: 92,  h: 74 },
  { id: 'desk',      label: 'Desk',            x: 84,   y: 520, w: 330, h: 180 },
  { id: 'drawer',    label: 'Desk drawer',     x: 104,  y: 566, w: 180, h: 62 },
  { id: 'books',     label: 'Bookshelf',       x: 408,  y: 118, w: 168, h: 356 },
  { id: 'chart',     label: 'Star chart',      x: 600,  y: 104, w: 196, h: 212 },
  { id: 'clock',     label: 'Stopped clock',   x: 824,  y: 96,  w: 104, h: 128 },
  { id: 'orrery',    label: 'Orrery',          x: 566,  y: 348, w: 250, h: 196 },
  { id: 'telescope', label: 'Telescope',       x: 846,  y: 372, w: 158, h: 300 },
  { id: 'cat',       label: 'Sleeping cat',    x: 104,  y: 330, w: 168, h: 84 },
  { id: 'dial',      label: 'Dial lock',       x: 1052, y: 238, w: 156, h: 104 },
  { id: 'keypad',    label: 'Keypad lock',     x: 1052, y: 372, w: 156, h: 104 },
  { id: 'padlock',   label: 'Brass padlock',   x: 1052, y: 506, w: 156, h: 104 },
  { id: 'door',      label: 'The door',        x: 1036, y: 84,  w: 208, h: 632 },
];

const INK = '#0d1126';
const GOLD = '#e8b64c';
const CREAM = '#f3e5c3';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function fill(ctx, color) { ctx.fillStyle = color; ctx.fill(); }
function text(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// Deterministic pseudo-random so the room looks identical every frame.
function rng(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

export function drawSymbol(ctx, symbol, x, y, size, color) {
  ctx.save();
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = Math.max(2, size / 9);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (symbol === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? size * 0.42 : size;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  } else if (symbol === 'moon') {
    ctx.beginPath(); ctx.arc(x, y, size * 0.85, Math.PI * 0.35, Math.PI * 1.65); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + size * 0.42, y, size * 0.68, Math.PI * 1.5, Math.PI * 0.5, true); ctx.stroke();
  } else if (symbol === 'comet') {
    ctx.beginPath(); ctx.arc(x + size * 0.35, y - size * 0.35, size * 0.34, 0, 7); ctx.fill();
    for (const [dx, dy] of [[-1, 0.25], [-0.85, 0.7], [-0.45, 1]]) {
      ctx.beginPath();
      ctx.moveTo(x + size * 0.2, y - size * 0.2);
      ctx.lineTo(x + dx * size, y + dy * size * 0.8);
      ctx.stroke();
    }
  } else if (symbol === 'sun') {
    ctx.beginPath(); ctx.arc(x, y, size * 0.45, 0, 7); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * size * 0.62, y + Math.sin(a) * size * 0.62);
      ctx.lineTo(x + Math.cos(a) * size, y + Math.sin(a) * size);
      ctx.stroke();
    }
  } else { // planet with a ring
    ctx.beginPath(); ctx.arc(x, y, size * 0.52, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y, size, size * 0.34, -0.35, 0, 7); ctx.stroke();
  }
  ctx.restore();
}

function drawWalls(ctx, dawn) {
  const g = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  if (dawn) { g.addColorStop(0, '#4a4a72'); g.addColorStop(1, '#7a6a72'); }
  else { g.addColorStop(0, '#232c52'); g.addColorStop(0.7, '#1b2344'); g.addColorStop(1, '#161d38'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, FLOOR_Y);
  // wainscot + skirting
  ctx.fillStyle = dawn ? '#5c4a4e' : '#2c2a4a'; ctx.fillRect(0, 560, W, FLOOR_Y - 560);
  ctx.fillStyle = 'rgba(232,182,76,.35)'; ctx.fillRect(0, 558, W, 3);
  const rand = rng(42);
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2;
  for (let x = 40; x < W; x += 86) { ctx.beginPath(); ctx.moveTo(x, 566); ctx.lineTo(x, FLOOR_Y); ctx.stroke(); }
  // faint painted stars on the upper wall
  ctx.fillStyle = 'rgba(243,229,195,.20)';
  for (let i = 0; i < 70; i++) {
    const x = rand() * W, y = rand() * 300;
    ctx.fillRect(x, y, 2, 2);
  }
  // floor boards
  ctx.fillStyle = dawn ? '#6b5340' : '#3a2f3e'; ctx.fillRect(0, 668, W, FLOOR_Y - 668);
  ctx.strokeStyle = 'rgba(0,0,0,.3)';
  for (let x = 0; x < W; x += 118) { ctx.beginPath(); ctx.moveTo(x, 668); ctx.lineTo(x - 26, FLOOR_Y); ctx.stroke(); }
  // rug
  ctx.save();
  ctx.beginPath(); ctx.ellipse(640, 688, 330, 30, 0, 0, 7);
  fill(ctx, dawn ? '#8a4a52' : '#5e2f4a');
  ctx.beginPath(); ctx.ellipse(640, 688, 288, 22, 0, 0, 7);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

function drawWindow(ctx, t, dawn) {
  const x = 96, y = 76, w = 272, h = 330;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + 110);
  ctx.quadraticCurveTo(x + w / 2, y - 46, x + w, y + 110);
  ctx.lineTo(x + w, y + h); ctx.closePath();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  if (dawn) { sky.addColorStop(0, '#f7c873'); sky.addColorStop(1, '#e88a5a'); }
  else { sky.addColorStop(0, '#0a1030'); sky.addColorStop(1, '#27336b'); }
  ctx.fillStyle = sky; ctx.fill();
  ctx.clip();
  const rand = rng(7);
  for (let i = 0; i < 90; i++) {
    const sx = x + rand() * w, sy = y + rand() * h;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t / 900 + i));
    ctx.fillStyle = dawn ? 'rgba(255,255,255,.25)' : `rgba(255,244,214,${tw})`;
    ctx.fillRect(sx, sy, i % 9 ? 2 : 3, i % 9 ? 2 : 3);
  }
  // the moon, low and huge — moonfall is coming
  const mx = x + 188, my = y + 128 + (dawn ? 60 : 0);
  const glow = ctx.createRadialGradient(mx, my, 10, mx, my, 120);
  glow.addColorStop(0, dawn ? 'rgba(255,220,160,.55)' : 'rgba(240,230,200,.5)');
  glow.addColorStop(1, 'rgba(240,230,200,0)');
  ctx.fillStyle = glow; ctx.fillRect(x, y - 40, w, h + 40);
  ctx.beginPath(); ctx.arc(mx, my, 46, 0, 7); fill(ctx, dawn ? '#ffe9bd' : '#f2e8cd');
  ctx.fillStyle = 'rgba(190,175,140,.5)';
  for (const [dx, dy, r] of [[-14, -8, 9], [16, 14, 7], [4, -24, 5], [-24, 18, 6]]) {
    ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, 7); ctx.fill();
  }
  // rooftops silhouette
  ctx.fillStyle = dawn ? '#5a4258' : '#101736';
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + h - 52); ctx.lineTo(x + 70, y + h - 88);
  ctx.lineTo(x + 140, y + h - 52); ctx.lineTo(x + 205, y + h - 96); ctx.lineTo(x + w, y + h - 58);
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  ctx.restore();
  // frame + mullions
  ctx.strokeStyle = '#4a3560'; ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + 110);
  ctx.quadraticCurveTo(x + w / 2, y - 46, x + w, y + 110);
  ctx.lineTo(x + w, y + h); ctx.stroke();
  ctx.lineWidth = 6; ctx.strokeStyle = '#3d2c50';
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + 34); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y + 200); ctx.lineTo(x + w, y + 200); ctx.stroke();
  ctx.fillStyle = '#4a3560'; ctx.fillRect(x - 14, y + h, w + 28, 14);
}

function drawDesk(ctx, state, t) {
  // lamp glow
  const flick = 0.9 + 0.1 * Math.sin(t / 130) * Math.sin(t / 47);
  const glow = ctx.createRadialGradient(170, 452, 8, 170, 452, 240 * flick);
  glow.addColorStop(0, 'rgba(255,196,96,.42)');
  glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 220, 460, 496);
  // desk body
  rr(ctx, 84, 526, 330, 174, 8); fill(ctx, '#4c3450');
  rr(ctx, 72, 512, 354, 22, 6); fill(ctx, '#63466a');
  ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(72, 512, 354, 5);
  // drawer (slides out when open)
  const slide = state.drawerOpen ? 34 : 0;
  rr(ctx, 104, 566 + slide * 0.25, 180, 62, 6); fill(ctx, state.drawerOpen ? '#2e2138' : '#5a4066');
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
  rr(ctx, 112, 574 + slide * 0.25, 164, 46, 4); ctx.stroke();
  if (!state.drawerOpen) {
    ctx.beginPath(); ctx.arc(194, 597, 9, 0, 7); fill(ctx, GOLD);
    ctx.beginPath(); ctx.arc(194, 597, 4, 0, 7); fill(ctx, INK); // tiny keyhole
  } else {
    text(ctx, 'empty now', 194, 605, 'italic 15px Georgia, serif', 'rgba(243,229,195,.55)', 'center');
  }
  // cupboard door on the right of the desk
  rr(ctx, 304, 566, 92, 112, 6); fill(ctx, '#543c60');
  ctx.strokeStyle = 'rgba(232,182,76,.5)'; rr(ctx, 312, 574, 76, 96, 4); ctx.stroke();
  ctx.beginPath(); ctx.arc(382, 622, 6, 0, 7); fill(ctx, GOLD);
  // papers + inkwell + quill
  ctx.save(); ctx.translate(238, 500); ctx.rotate(-0.06);
  ctx.fillStyle = CREAM; ctx.fillRect(-52, -14, 104, 26);
  ctx.strokeStyle = 'rgba(60,50,90,.6)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-42, -6 + i * 8); ctx.lineTo(38 - i * 14, -6 + i * 8); ctx.stroke(); }
  ctx.restore();
  ctx.beginPath(); ctx.arc(150, 506, 11, 0, 7); fill(ctx, '#232a4e');
  ctx.strokeStyle = '#e9e2d0'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(152, 502); ctx.quadraticCurveTo(180, 466, 206, 458); ctx.stroke();
  // oil lamp
  ctx.beginPath(); ctx.ellipse(170, 508, 26, 8, 0, 0, 7); fill(ctx, '#8a6428');
  ctx.beginPath(); ctx.moveTo(158, 508); ctx.quadraticCurveTo(170, 462, 182, 508); ctx.closePath();
  fill(ctx, 'rgba(255,214,140,.85)');
  const flame = 1 + 0.16 * Math.sin(t / 90);
  ctx.beginPath(); ctx.ellipse(170, 482, 6, 13 * flame, 0, 0, 7); fill(ctx, '#ffb84c');
  ctx.beginPath(); ctx.ellipse(170, 486, 3, 7 * flame, 0, 0, 7); fill(ctx, '#fff3cf');
}

function drawTeapot(ctx, state, t) {
  const x = 346, y = 492;
  // steam
  ctx.strokeStyle = 'rgba(240,240,255,.5)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const ph = (t / 1400 + i * 0.5) % 1;
    ctx.globalAlpha = 0.55 * (1 - ph);
    ctx.beginPath();
    ctx.moveTo(x - 34, y - 26 - ph * 34);
    ctx.quadraticCurveTo(x - 44, y - 44 - ph * 34, x - 32, y - 62 - ph * 34);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // body
  ctx.beginPath(); ctx.ellipse(x, y, 40, 30, 0, 0, 7); fill(ctx, '#2e7f86');
  ctx.beginPath(); ctx.ellipse(x - 12, y - 10, 18, 11, -0.5, 0, 7);
  fill(ctx, 'rgba(255,255,255,.28)');
  // spout + handle + lid
  ctx.strokeStyle = '#2e7f86'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(x - 34, y - 4); ctx.quadraticCurveTo(x - 58, y - 16, x - 56, y - 34); ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(x + 42, y - 2, 17, -1.2, 1.2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, y - 28, 20, 8, 0, 0, 7); fill(ctx, '#256a70');
  ctx.beginPath(); ctx.arc(x, y - 36, 6, 0, 7); fill(ctx, GOLD);
  drawSymbol(ctx, 'moon', x, y + 2, 13, 'rgba(243,229,195,.9)');
  if (!state.teapotSearched) { // the glint that gives it away
    const tw = 0.5 + 0.5 * Math.sin(t / 260);
    ctx.globalAlpha = tw;
    drawSymbol(ctx, 'star', x - 52, y - 44, 9, '#ffe9a8');
    ctx.globalAlpha = 1;
  }
}

function drawBookshelf(ctx) {
  rr(ctx, 408, 118, 168, 356, 6); fill(ctx, '#3d2a4a');
  const palette = ['#7a3b4f', '#2e6f73', '#b07a2e', '#44539c', '#5d7a3a', '#8a4a7a', '#a34a3a'];
  const rand = rng(99);
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = 140 + shelf * 86;
    let bx = 420;
    while (bx < 552) {
      const bw = 13 + rand() * 12, bh = 52 + rand() * 16;
      const lean = rand() > 0.88 ? 0.14 : 0;
      ctx.save(); ctx.translate(bx + bw / 2, sy + 66); ctx.rotate(lean);
      ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
      ctx.fillRect(-bw / 2, -bh, bw, bh);
      ctx.fillStyle = 'rgba(232,182,76,.75)';
      ctx.fillRect(-bw / 2 + 2, -bh + 7, bw - 4, 2.5);
      ctx.fillRect(-bw / 2 + 2, -12, bw - 4, 2.5);
      ctx.restore();
      bx += bw + 2.5;
    }
    ctx.fillStyle = '#543c60'; ctx.fillRect(412, sy + 66, 160, 8);
  }
  // a globe on top
  ctx.beginPath(); ctx.arc(492, 96, 24, 0, 7); fill(ctx, '#2e6f73');
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(492, 96, 24, 9, 0.4, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(492, 120); ctx.lineTo(492, 132); ctx.stroke();
}

// The clue in plain sight: four circled star clusters, 2 · 7 · 4 · 1.
export const CLUSTERS = [2, 7, 4, 1];
export function drawClusters(ctx, cx, cy, scale, ink) {
  const offsets = [[-0.3, -0.2], [0.25, 0.3], [0.4, -0.35], [-0.45, 0.35], [0, -0.05],
                   [0.55, 0.1], [-0.15, 0.55], [0.15, -0.6], [-0.6, -0.05]];
  CLUSTERS.forEach((count, i) => {
    const x = cx + (i - 1.5) * 118 * scale, y = cy + (i % 2 ? 16 : -16) * scale;
    ctx.strokeStyle = ink; ctx.lineWidth = 2 * scale;
    ctx.beginPath(); ctx.arc(x, y, 44 * scale, 0, 7); ctx.stroke();
    for (let s = 0; s < count; s++) {
      const [dx, dy] = offsets[s % offsets.length];
      drawSymbol(ctx, 'star', x + dx * 52 * scale, y + dy * 52 * scale, 8.5 * scale, ink);
    }
    if (i < 3) { // dotted path between clusters
      ctx.save(); ctx.setLineDash([3, 6]); ctx.strokeStyle = ink;
      ctx.beginPath();
      ctx.moveTo(x + 46 * scale, y);
      ctx.lineTo(x + 72 * scale, cy + ((i + 1) % 2 ? 16 : -16) * scale);
      ctx.stroke(); ctx.restore();
    }
  });
}

function drawChart(ctx) {
  rr(ctx, 600, 104, 196, 212, 4); fill(ctx, '#e8dcc0');
  ctx.strokeStyle = '#8a6428'; ctx.lineWidth = 5; rr(ctx, 600, 104, 196, 212, 4); ctx.stroke();
  text(ctx, 'THE FOUR WATCHERS', 698, 128, 'bold 15px Georgia, serif', '#4a3560', 'center');
  drawClusters(ctx, 698, 196, 0.36, '#44539c');
  text(ctx, 'count what the telescope sees', 698, 282, 'italic 14.5px Georgia, serif', '#6a5578', 'center');
  // pins
  for (const px of [612, 784]) { ctx.beginPath(); ctx.arc(px, 116, 5, 0, 7); fill(ctx, '#a34a3a'); }
}

function drawClock(ctx) {
  rr(ctx, 824, 96, 104, 128, 10); fill(ctx, '#3d2a4a');
  ctx.beginPath(); ctx.arc(876, 148, 40, 0, 7); fill(ctx, CREAM);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(876, 148, 40, 0, 7); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    ctx.strokeStyle = '#4a3560'; ctx.lineWidth = i % 3 ? 2 : 3.5;
    ctx.beginPath();
    ctx.moveTo(876 + Math.sin(a) * 32, 148 - Math.cos(a) * 32);
    ctx.lineTo(876 + Math.sin(a) * 37, 148 - Math.cos(a) * 37);
    ctx.stroke();
  }
  // stopped at 11:47 — thirteen minutes to moonfall, forever
  const hand = (angle, len, wdt) => {
    ctx.strokeStyle = INK; ctx.lineWidth = wdt; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(876, 148);
    ctx.lineTo(876 + Math.sin(angle) * len, 148 - Math.cos(angle) * len); ctx.stroke();
  };
  hand((11.78 / 12) * Math.PI * 2, 20, 5);
  hand((47 / 60) * Math.PI * 2, 30, 3.5);
  ctx.beginPath(); ctx.arc(876, 148, 4.5, 0, 7); fill(ctx, '#a34a3a');
  text(ctx, '11:47', 876, 206, 'bold 15px Georgia, serif', GOLD, 'center');
}

function drawOrrery(ctx, state, t) {
  // round table
  ctx.beginPath(); ctx.ellipse(691, 560, 148, 26, 0, 0, 7); fill(ctx, '#63466a');
  ctx.beginPath(); ctx.ellipse(691, 552, 148, 26, 0, 0, 7); fill(ctx, '#75537e');
  ctx.fillStyle = '#4c3450'; ctx.fillRect(678, 566, 26, 128);
  ctx.beginPath(); ctx.ellipse(691, 700, 62, 12, 0, 0, 7); fill(ctx, '#4c3450');
  const cx = 691, cy = 448;
  const spin = state.orreryWound ? t / 2600 : 0.7;
  // orbit rings
  for (const [rx, ry] of [[118, 34], [86, 25], [54, 16]]) {
    ctx.strokeStyle = 'rgba(232,182,76,.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.stroke();
  }
  // central sun on its stem
  ctx.strokeStyle = '#8a6428'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(cx, 552); ctx.lineTo(cx, cy + 16); ctx.stroke();
  const sunGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 62);
  sunGlow.addColorStop(0, 'rgba(255,196,96,.65)'); sunGlow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = sunGlow; ctx.fillRect(cx - 62, cy - 62, 124, 124);
  ctx.beginPath(); ctx.arc(cx, cy, 21, 0, 7); fill(ctx, '#ffb84c');
  ctx.beginPath(); ctx.arc(cx - 6, cy - 7, 8, 0, 7); fill(ctx, '#ffe0a0');
  // three planets; once wound they line up and carry their signs
  const planets = [
    // homes put the signs left-to-right in dial order: star, moon, comet
    { rx: 54, ry: 16, r: 9, color: '#7ab5a8', speed: 2.6, sign: 'star', home: 0.95 },
    { rx: 86, ry: 25, r: 12, color: '#c8d4e8', speed: 1.7, sign: 'moon', home: 0 },
    { rx: 118, ry: 34, r: 14, color: '#c86a5a', speed: 1.1, sign: 'comet', home: -0.95 },
  ];
  planets.forEach((p, i) => {
    const a = state.orreryWound
      ? Math.PI / 2 + p.home + Math.sin(spin * p.speed) * 0.05
      : spin * p.speed + i * 2.2;
    const px = cx + Math.cos(a) * p.rx, py = cy + Math.sin(a) * p.ry;
    ctx.strokeStyle = 'rgba(200,180,140,.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, cy + 10); ctx.lineTo(px, py + p.r * 0.6); ctx.stroke();
    ctx.beginPath(); ctx.arc(px, py, p.r, 0, 7); fill(ctx, p.color);
    ctx.beginPath(); ctx.arc(px - p.r * 0.35, py - p.r * 0.35, p.r * 0.4, 0, 7);
    fill(ctx, 'rgba(255,255,255,.35)');
    if (state.orreryWound) {
      drawSymbol(ctx, p.sign, px, py + p.r + 24, 13, '#ffe9a8');
    }
  });
  // base with its little compartment + crank socket
  rr(ctx, cx - 58, 522, 116, 34, 8); fill(ctx, '#8a6428');
  rr(ctx, cx - 58, 522, 116, 10, 5); fill(ctx, '#a87c34');
  if (state.orreryWound) {
    rr(ctx, cx - 34, 530, 68, 20, 4); fill(ctx, '#2e2138');
    text(ctx, 'compartment open', cx, 540, 'italic 12.5px Georgia, serif', 'rgba(243,229,195,.7)', 'center');
  }
  // crank, fitted once wound
  if (state.orreryWound) {
    ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + 58, 539); ctx.lineTo(cx + 84, 539); ctx.lineTo(cx + 84, 516); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 84, 512, 7, 0, 7); fill(ctx, '#a34a3a');
  } else {
    ctx.beginPath(); ctx.arc(cx + 44, 539, 8, 0, 7); fill(ctx, INK);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx + 44, 539, 8, 0, 7); ctx.stroke();
  }
}

function drawTelescope(ctx, t) {
  ctx.save();
  ctx.translate(925, 560);
  // tripod
  ctx.strokeStyle = '#5a4066'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (const [dx, dy] of [[-62, 140], [8, 148], [70, 136]]) {
    ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(dx, dy); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0, -44, 14, 0, 7); fill(ctx, '#8a6428');
  // tube, aimed up-left at the window
  ctx.rotate(-0.62);
  const tube = ctx.createLinearGradient(0, -22, 0, 22);
  tube.addColorStop(0, '#c89848'); tube.addColorStop(0.5, '#8a6428'); tube.addColorStop(1, '#6a4c1e');
  rr(ctx, -118, -21, 196, 42, 18); ctx.fillStyle = tube; ctx.fill();
  rr(ctx, -138, -26, 30, 52, 8); fill(ctx, '#543c60');
  ctx.beginPath(); ctx.ellipse(-138, 0, 7, 21, 0, 0, 7); fill(ctx, '#9fd4e8');
  rr(ctx, 66, -13, 34, 26, 6); fill(ctx, '#543c60');
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-110, -16, 180, 6);
  for (const bx of [-70, -6, 52]) { ctx.fillStyle = '#543c60'; ctx.fillRect(bx, -23, 9, 46); }
  ctx.restore();
  const tw = 0.5 + 0.5 * Math.sin(t / 320 + 2);
  ctx.globalAlpha = tw * 0.9;
  drawSymbol(ctx, 'star', 800, 428, 9, '#ffe9a8');
  ctx.globalAlpha = 1;
}

function drawCat(ctx, t) {
  // curled asleep on the window sill, moonlight on its back
  ctx.save();
  ctx.translate(188, 398);
  ctx.scale(0.78, 0.78);
  const x = 0, y = 0;
  const breathe = Math.sin(t / 700) * 2;
  ctx.beginPath(); ctx.ellipse(x, y, 58, 26 + breathe * 0.4, 0, 0, 7); fill(ctx, '#3a3f5e');
  ctx.beginPath(); ctx.arc(x - 48, y - 12, 21, 0, 7); fill(ctx, '#454b70');
  for (const dx of [-62, -36]) { // ears
    ctx.beginPath();
    ctx.moveTo(x + dx, y - 26); ctx.lineTo(x + dx + 6, y - 44); ctx.lineTo(x + dx + 15, y - 27);
    ctx.closePath(); fill(ctx, '#454b70');
  }
  // tail curled round, tip flicking
  ctx.strokeStyle = '#3a3f5e'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 52, y + 8);
  ctx.quadraticCurveTo(x + 84, y + 16, x + 66, y - 6 + Math.sin(t / 480) * 5);
  ctx.stroke();
  // closed eyes + stripes
  ctx.strokeStyle = '#c8d4e8'; ctx.lineWidth = 2.5;
  for (const dx of [-56, -40]) {
    ctx.beginPath(); ctx.arc(x + dx, y - 14, 5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(200,212,232,.35)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x - 8 + i * 16, y - 24 + breathe * 0.3);
    ctx.lineTo(x - 4 + i * 16, y - 8);
    ctx.stroke();
  }
  text(ctx, 'z', x - 78, y - 48 - (t / 60) % 14, 'italic bold 19px Georgia, serif', 'rgba(200,212,232,.75)');
  text(ctx, 'z', x - 92, y - 70 - (t / 60) % 14, 'italic bold 14px Georgia, serif', 'rgba(200,212,232,.5)');
  ctx.restore();
}

function drawPlantAndStool(ctx) {
  // stool with a plant, left of the orrery table
  ctx.fillStyle = '#4c3450'; ctx.fillRect(446, 636, 10, 66); ctx.fillRect(486, 636, 10, 66);
  rr(ctx, 436, 622, 72, 16, 5); fill(ctx, '#63466a');
  ctx.beginPath();
  ctx.moveTo(452, 622); ctx.lineTo(492, 622); ctx.lineTo(486, 586); ctx.lineTo(458, 586);
  ctx.closePath(); fill(ctx, '#a34a3a');
  ctx.fillStyle = '#b85a46'; ctx.fillRect(452, 580, 40, 10);
  ctx.strokeStyle = '#4a7a4e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const [dx, dy] of [[-30, -52], [-12, -66], [6, -72], [24, -58], [36, -40]]) {
    ctx.beginPath(); ctx.moveTo(472, 584);
    ctx.quadraticCurveTo(472 + dx * 0.5, 584 + dy * 0.6, 472 + dx, 584 + dy); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(472 + dx, 584 + dy, 11, 6, dx / 40, 0, 7); fill(ctx, '#5d945f');
  }
}

function lockPlate(ctx, x, y, w, h, label, open) {
  rr(ctx, x, y, w, h, 12); fill(ctx, open ? '#2e4a3e' : '#2a2140');
  ctx.strokeStyle = open ? '#7ac89a' : GOLD; ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  text(ctx, label, x + w / 2, y + 18, 'bold 14px Georgia, serif', open ? '#a8e0bc' : CREAM, 'center');
  if (open) text(ctx, 'OPEN ✓', x + w / 2, y + h - 16, 'bold 15px Georgia, serif', '#7ac89a', 'center');
}

function drawDoor(ctx, state, t, dawn) {
  const x = 1036, y = 84, w = 208, h = 632;
  const allOpen = locksOpen(state) === 3;
  // frame
  rr(ctx, x - 16, y - 16, w + 32, h + 16, 14); fill(ctx, '#3d2a4a');
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; rr(ctx, x - 16, y - 16, w + 32, h + 16, 14); ctx.stroke();
  if (state.won) {
    // open doorway onto dawn
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#ffe9bd'); g.addColorStop(0.55, '#f7b873'); g.addColorStop(1, '#e88a5a');
    rr(ctx, x, y, w, h, 8); ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); ctx.arc(x + w / 2, y + 190, 52, 0, 7); fill(ctx, '#fff6dd');
    ctx.fillStyle = '#8a5a68';
    ctx.beginPath();
    ctx.moveTo(x, y + h); ctx.lineTo(x, y + h - 130); ctx.lineTo(x + 70, y + h - 196);
    ctx.lineTo(x + 140, y + h - 128); ctx.lineTo(x + w, y + h - 176); ctx.lineTo(x + w, y + h);
    ctx.closePath(); ctx.fill();
    // the door itself, swung toward us
    ctx.save();
    ctx.transform(1, 0, -0.16, 1, x + 66, 0);
    rr(ctx, 0, y + 6, 52, h - 12, 6); fill(ctx, '#543c60');
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; rr(ctx, 8, y + 30, 36, 180, 5); ctx.stroke();
    rr(ctx, 8, y + 250, 36, 180, 5); ctx.stroke();
    ctx.restore();
    return;
  }
  // closed door: planks + panels
  rr(ctx, x, y, w, h, 8); fill(ctx, '#4c3450');
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x + i * w / 4, y + 6); ctx.lineTo(x + i * w / 4, y + h - 6); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(232,182,76,.4)'; ctx.lineWidth = 2.5;
  rr(ctx, x + 18, y + 22, w - 36, 108, 8); ctx.stroke();
  drawSymbol(ctx, 'moon', x + w / 2, y + 66, 30, GOLD);
  text(ctx, 'MOONFALL', x + w / 2, y + 112, 'bold 17px Georgia, serif', CREAM, 'center');
  // handle
  ctx.beginPath(); ctx.arc(x + 30, y + 330, 13, 0, 7); fill(ctx, GOLD);
  ctx.beginPath(); ctx.arc(x + 30, y + 330, 6, 0, 7); fill(ctx, '#8a6428');

  // Lock 1 — symbol dials
  lockPlate(ctx, 1052, 238, 156, 104, 'DIAL LOCK', state.dialOpen);
  const signs = ['star', 'moon', 'comet', 'sun', 'planet'];
  state.dial.forEach((idx, i) => {
    const dx = 1086 + i * 44, dy = 292;
    ctx.beginPath(); ctx.arc(dx, dy, 19, 0, 7);
    fill(ctx, state.dialOpen ? '#3e6a52' : '#171d38');
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(dx, dy, 19, 0, 7); ctx.stroke();
    drawSymbol(ctx, signs[idx], dx, dy, 11, state.dialOpen ? '#a8e0bc' : '#ffe9a8');
  });
  // Lock 2 — keypad
  lockPlate(ctx, 1052, 372, 156, 104, 'KEYPAD LOCK', state.keypadOpen);
  rr(ctx, 1078, 402, 104, 30, 5); fill(ctx, '#101736');
  const shown = state.keypadOpen ? '2 7 4 1' : (state.keypadEntry.padEnd(4, '·').split('').join(' '));
  text(ctx, shown, 1130, 418, 'bold 20px "Courier New", monospace', state.keypadOpen ? '#7ac89a' : '#9fd4e8', 'center');
  for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) {
    ctx.beginPath(); ctx.arc(1092 + c * 19, 448 + r * 16, 5.5, 0, 7);
    fill(ctx, state.keypadOpen ? '#3e6a52' : '#454b70');
  }
  // Lock 3 — brass padlock on a chain
  lockPlate(ctx, 1052, 506, 156, 104, 'PADLOCK', state.padlockOpen);
  ctx.strokeStyle = '#9aa4c0'; ctx.lineWidth = 5;
  ctx.setLineDash([9, 6]);
  ctx.beginPath(); ctx.moveTo(1058, 540); ctx.quadraticCurveTo(1130, 566, 1202, 540); ctx.stroke();
  ctx.setLineDash([]);
  const px = 1130, py = 566;
  ctx.strokeStyle = '#c8d4e8'; ctx.lineWidth = 8;
  ctx.beginPath();
  if (state.padlockOpen) ctx.arc(px, py - 16, 17, Math.PI * 0.95, Math.PI * 2.15);
  else ctx.arc(px, py - 16, 17, Math.PI, Math.PI * 2);
  ctx.stroke();
  rr(ctx, px - 24, py - 16, 48, 40, 8); fill(ctx, state.padlockOpen ? '#7a8a6a' : GOLD);
  ctx.beginPath(); ctx.arc(px, py + 2, 6, 0, 7); fill(ctx, INK);
  ctx.fillRect(px - 2.5, py + 2, 5, 11);
  if (allOpen) {
    const pulse = 0.6 + 0.4 * Math.sin(t / 240);
    ctx.globalAlpha = pulse;
    text(ctx, 'click the door!', x + w / 2, y + h - 26, 'bold italic 19px Georgia, serif', '#ffe9a8', 'center');
    ctx.globalAlpha = 1;
  }
}

export function drawItemIcon(ctx, id, x, y, size) {
  ctx.save(); ctx.translate(x, y);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (id === 'small-key' || id === 'brass-key') {
    const big = id === 'brass-key';
    ctx.strokeStyle = big ? GOLD : '#c8d4e8'; ctx.lineWidth = big ? 7 : 5;
    ctx.beginPath(); ctx.arc(-size * 0.34, 0, size * 0.3, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-size * 0.08, 0); ctx.lineTo(size * 0.52, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(size * 0.34, 0); ctx.lineTo(size * 0.34, size * 0.3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(size * 0.52, 0); ctx.lineTo(size * 0.52, size * 0.38); ctx.stroke();
    if (big) drawSymbol(ctx, 'moon', -size * 0.34, 0, size * 0.17, GOLD);
  } else if (id === 'crank') {
    ctx.strokeStyle = '#c89848'; ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-size * 0.5, size * 0.3); ctx.lineTo(0, size * 0.3);
    ctx.lineTo(0, -size * 0.3); ctx.lineTo(size * 0.42, -size * 0.3);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(size * 0.48, -size * 0.3, size * 0.17, 0, 7); fill(ctx, '#a34a3a');
    ctx.beginPath(); ctx.arc(-size * 0.5, size * 0.3, size * 0.15, 0, 7); fill(ctx, '#8a6428');
  } else if (id === 'note') {
    ctx.rotate(-0.08);
    rr(ctx, -size * 0.42, -size * 0.52, size * 0.84, size * 1.04, 4); fill(ctx, CREAM);
    ctx.strokeStyle = 'rgba(60,50,90,.65)'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-size * 0.28, -size * 0.3 + i * size * 0.2);
      ctx.lineTo(size * (0.28 - (i % 2) * 0.14), -size * 0.3 + i * size * 0.2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHud(ctx, state, t, hintOn) {
  // title + objective, top-left over the wall
  text(ctx, 'MOONFALL OBSERVATORY', 28, 34, 'bold 27px Georgia, serif', CREAM);
  text(ctx, 'One room. Three locks. Out before dawn.', 28, 62, 'italic 16.5px Georgia, serif', 'rgba(243,229,195,.8)');
  // locks tally, top-centre
  const open = locksOpen(state);
  rr(ctx, 548, 16, 238, 40, 20); fill(ctx, 'rgba(13,17,38,.72)');
  ctx.strokeStyle = 'rgba(232,182,76,.6)'; ctx.lineWidth = 2; rr(ctx, 548, 16, 238, 40, 20); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const lx = 588 + i * 44;
    ctx.beginPath(); ctx.arc(lx, 36, 11, 0, 7);
    fill(ctx, i < open ? '#3e6a52' : '#2a2140');
    ctx.strokeStyle = i < open ? '#7ac89a' : GOLD; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(lx, 36, 11, 0, 7); ctx.stroke();
    text(ctx, i < open ? '✓' : '✕', lx, 37, 'bold 12px Georgia, serif', i < open ? '#a8e0bc' : '#e8b64c', 'center');
  }
  text(ctx, `${open}/3 locks`, 736, 37, 'bold 16px Georgia, serif', CREAM, 'center');
  // hint button (only once the room has stalled)
  if (hintOn) {
    rr(ctx, 824, 16, 168, 40, 20); fill(ctx, 'rgba(122,59,79,.9)');
    ctx.strokeStyle = '#e8a0b4'; ctx.lineWidth = 2; rr(ctx, 824, 16, 168, 40, 20); ctx.stroke();
    text(ctx, '💡  Hint (H)', 908, 37, 'bold 16.5px Georgia, serif', '#ffe3ec', 'center');
  }
  // narration bar above the inventory
  rr(ctx, 190, 664, 900, 44, 22); fill(ctx, 'rgba(13,17,38,.82)');
  ctx.strokeStyle = 'rgba(232,182,76,.45)'; ctx.lineWidth = 1.5; rr(ctx, 190, 664, 900, 44, 22); ctx.stroke();
  text(ctx, state.message, 640, 687, 'italic 17.5px Georgia, serif', CREAM, 'center');
  // inventory bar
  ctx.fillStyle = '#12172f'; ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);
  ctx.fillStyle = GOLD; ctx.fillRect(0, FLOOR_Y, W, 3);
  text(ctx, 'INVENTORY', 28, FLOOR_Y + 24, 'bold 15px Georgia, serif', 'rgba(243,229,195,.75)');
  text(ctx, 'click an item, then click where to use it', 28, FLOOR_Y + 50, 'italic 13.5px Georgia, serif', 'rgba(243,229,195,.5)');
  for (let i = 0; i < 6; i++) {
    const sx = 330 + i * 104, sy = FLOOR_Y + 12;
    rr(ctx, sx, sy, 88, 62, 10); fill(ctx, '#1d2447');
    const id = state.inventory[i];
    const sel = id && state.selected === id;
    ctx.strokeStyle = sel ? '#ffe9a8' : 'rgba(232,182,76,.4)';
    ctx.lineWidth = sel ? 3.5 : 1.5;
    rr(ctx, sx, sy, 88, 62, 10); ctx.stroke();
    if (id) {
      drawItemIcon(ctx, id, sx + 44, sy + 26, 30);
      text(ctx, ITEMS[id].name, sx + 44, sy + 52, 'bold 12.5px Georgia, serif', sel ? '#ffe9a8' : CREAM, 'center');
    }
  }
  if (state.inventory.length === 0) {
    text(ctx, '— empty pockets —', 640, FLOOR_Y + 43, 'italic 16px Georgia, serif', 'rgba(243,229,195,.45)', 'center');
  }
}

export function drawRoom(ctx, state, t, hover, hintOn) {
  const dawn = state.won;
  drawWalls(ctx, dawn);
  drawWindow(ctx, t, dawn);
  drawBookshelf(ctx);
  drawChart(ctx);
  drawClock(ctx);
  drawDesk(ctx, state, t);
  drawTeapot(ctx, state, t);
  drawPlantAndStool(ctx);
  drawOrrery(ctx, state, t);
  drawTelescope(ctx, t);
  drawCat(ctx, t);
  drawDoor(ctx, state, t, dawn);
  // hover glow + label
  if (hover && !state.overlay && !state.won) {
    ctx.strokeStyle = 'rgba(255,233,168,.85)'; ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 6]);
    rr(ctx, hover.x, hover.y, hover.w, hover.h, 12); ctx.stroke();
    ctx.setLineDash([]);
  }
  // sparkle where progress just happened
  if (state.flash) {
    const age = performance.now() - state.flash.at;
    if (age < 900) {
      ctx.globalAlpha = 1 - age / 900;
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + age / 300;
        drawSymbol(ctx, 'star',
          state.flash.x + Math.cos(a) * (16 + age / 22),
          state.flash.y + Math.sin(a) * (16 + age / 22), 8, '#ffe9a8');
      }
      ctx.globalAlpha = 1;
    }
  }
  drawHud(ctx, state, t, hintOn);
}
