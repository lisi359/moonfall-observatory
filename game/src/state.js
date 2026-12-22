// state.js — everything the room remembers: items, locks, progress, hints.

export const DIAL_SYMBOLS = ['star', 'moon', 'comet', 'sun', 'planet'];
export const DIAL_TARGET = ['star', 'moon', 'comet']; // what the wound orrery shows
export const KEYPAD_CODE = '2741'; // star clusters through the telescope: 2 · 7 · 4 · 1

export const ITEMS = {
  'small-key': { name: 'Small key', blurb: 'Still warm from the teapot.' },
  'crank':     { name: 'Crank handle', blurb: 'It fits something round and patient.' },
  'note':      { name: 'Torn note', blurb: '“Wind the orrery. It remembers the sky.”' },
  'brass-key': { name: 'Brass key', blurb: 'Heavy, and cut for the door’s padlock.' },
};

export function freshState() {
  return {
    startedAt: performance.now(),
    clicks: 0,
    idleClicks: 0,          // clicks since last real progress (gates the hint)
    inventory: [],           // item ids, in the order found
    selected: null,          // selected inventory item id
    teapotSearched: false,
    drawerOpen: false,
    orreryWound: false,
    dial: [1, 3, 4],         // indices into DIAL_SYMBOLS: moon, sun, planet
    dialOpen: false,
    keypadEntry: '',
    keypadOpen: false,
    padlockOpen: false,
    overlay: null,           // null | 'keypad' | 'dial' | 'telescope' | 'note' | 'chart'
    message: 'The door has three locks. Dawn is coming — find a way out before moonfall.',
    messageAt: performance.now(),
    hintLevel: 0,
    won: false,
    wonAt: 0,
    shake: 0,                // error shake timer for overlays
    flash: null,             // { x, y, at } sparkle where something just happened
  };
}

export function say(state, text) {
  state.message = text;
  state.messageAt = performance.now();
}

export function progress(state, text, x, y) {
  state.idleClicks = 0;
  state.hintLevel = 0;
  say(state, text);
  if (x !== undefined) state.flash = { x, y, at: performance.now() };
}

export function give(state, itemId) {
  if (!state.inventory.includes(itemId)) state.inventory.push(itemId);
  state.selected = itemId;
}

export function locksOpen(state) {
  return (state.dialOpen ? 1 : 0) + (state.keypadOpen ? 1 : 0) + (state.padlockOpen ? 1 : 0);
}

export function hintAvailable(state) {
  const stalledFor = performance.now() - state.startedAt;
  return !state.won && (state.idleClicks >= 8 || stalledFor > 45000);
}

// One honest nudge at a time, in the order the room wants to be solved.
export function nextHint(state) {
  if (!state.teapotSearched) return 'Something glints inside the teapot on the desk.';
  if (!state.drawerOpen) return 'The small key was made for a small lock — try the desk drawer.';
  if (!state.orreryWound) return 'The crank belongs to the orrery on the round table. Wind it.';
  if (!state.dialOpen) return 'The wound orrery lined up three signs: star, moon, comet. Set the door’s dial lock to match.';
  if (!state.keypadOpen) return 'Look through the telescope and count the stars in each circled cluster, left to right.';
  if (!state.padlockOpen) return 'The brass key from the orrery’s base fits the door’s padlock.';
  return 'All three locks are open. Click the door.';
}
