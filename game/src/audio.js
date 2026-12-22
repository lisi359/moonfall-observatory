// audio.js — every sound is synthesized with WebAudio; no audio files.

let ctx = null;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function clunk(when = 0) {
  tone(140, 0.16, 'triangle', 0.22, when, 70);
  tone(920, 0.05, 'square', 0.04, when);
}

export const sfx = {
  click()   { tone(660, 0.05, 'triangle', 0.05); },
  pickup()  { tone(880, 0.09, 'sine', 0.1); tone(1318, 0.14, 'sine', 0.1, 0.07); },
  unlock()  { clunk(); tone(1568, 0.2, 'sine', 0.09, 0.1); },
  drawer()  { tone(220, 0.25, 'sawtooth', 0.03, 0, 160); clunk(0.18); },
  crank()   { for (let i = 0; i < 5; i++) tone(300 + i * 90, 0.07, 'square', 0.035, i * 0.11); },
  dialTick(){ tone(1046, 0.045, 'square', 0.045); },
  beep()    { tone(1174, 0.07, 'sine', 0.08); },
  error()   { tone(196, 0.22, 'sawtooth', 0.07); tone(185, 0.26, 'sawtooth', 0.07, 0.05); },
  purr()    { tone(98, 0.5, 'sine', 0.1, 0, 82); tone(98, 0.5, 'sine', 0.08, 0.55, 82); },
  door()    { tone(180, 0.7, 'sawtooth', 0.04, 0, 120); clunk(0.65); },
  win()     { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.5, 'sine', 0.11, i * 0.14)); },
};
