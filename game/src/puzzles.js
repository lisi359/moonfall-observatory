// puzzles.js — the clue chain: teapot → drawer → crank → orrery →
// dial signs + brass key, telescope stars → keypad, then the door.

import { DIAL_SYMBOLS, DIAL_TARGET, KEYPAD_CODE, ITEMS, say, progress, give, locksOpen } from './state.js';
import { sfx } from './audio.js';

function allOpenLine(state) {
  return locksOpen(state) === 3 ? ' That was the last one — the door is free!' : '';
}

export function clickHotspot(state, id) {
  if (state.won) return;
  switch (id) {
    case 'teapot':
      if (!state.teapotSearched) {
        state.teapotSearched = true;
        give(state, 'small-key');
        sfx.pickup();
        progress(state, 'Inside the teapot: a small key, still warm. Someone hid it where tea goes.', 346, 470);
      } else {
        sfx.click();
        say(state, 'Just tea now. Cold, sadly.');
      }
      break;

    case 'drawer':
    case 'desk':
      if (state.drawerOpen) {
        sfx.click();
        say(state, 'The drawer is empty. It gave up its crank and its note.');
      } else if (state.inventory.includes('small-key')) {
        state.drawerOpen = true;
        give(state, 'crank');
        state.inventory.push('note');
        sfx.drawer();
        progress(state, 'The small key turns. Inside: a crank handle and a torn note. (Click the note to read it.)', 194, 590);
      } else {
        sfx.error();
        state.shake = performance.now();
        say(state, 'Locked. A small keyhole, waiting for a small key.');
      }
      break;

    case 'orrery':
      if (state.orreryWound) {
        sfx.click();
        say(state, 'The planets hold their line: star, moon, comet. The base compartment stands open.');
      } else if (state.inventory.includes('crank')) {
        state.orreryWound = true;
        give(state, 'brass-key');
        sfx.crank();
        setTimeout(() => sfx.unlock(), 620);
        progress(state,
          'The crank winds, the planets swing into line — star, moon, comet — and the base clicks open: a brass key!',
          691, 440);
      } else {
        sfx.click();
        say(state, 'A beautiful orrery, run down. Its crank socket is empty.');
      }
      break;

    case 'telescope':
      sfx.click();
      state.overlay = 'telescope';
      say(state, 'Through the eyepiece, four circled clusters of stars…');
      break;

    case 'chart':
      sfx.click();
      state.overlay = 'chart';
      say(state, '“The Four Watchers.” The clue was on the wall the whole time.');
      break;

    case 'books':
      sfx.click();
      say(state, 'Star atlases, tide tables, one cookbook. Nothing falls out — this time.');
      break;

    case 'clock':
      sfx.click();
      say(state, 'Stopped at 11:47. Thirteen minutes to moonfall, forever. No help there.');
      break;

    case 'window':
      sfx.click();
      say(state, 'The moon is enormous and sinking. Dawn — and moonfall — are close.');
      break;

    case 'cat':
      sfx.purr();
      say(state, 'The cat purrs in its sleep. It has never once worried about locks.');
      break;

    case 'dial':
      if (state.dialOpen) { sfx.click(); say(state, 'The dial lock hangs open: star, moon, comet.'); }
      else { sfx.click(); state.overlay = 'dial'; say(state, 'Three symbol dials. What order does the sky insist on?'); }
      break;

    case 'keypad':
      if (state.keypadOpen) { sfx.click(); say(state, 'The keypad glows green. 2-7-4-1, counted from the stars.'); }
      else { sfx.click(); state.overlay = 'keypad'; say(state, 'A four-digit keypad. Guessing would take until next moonfall.'); }
      break;

    case 'padlock':
      if (state.padlockOpen) {
        sfx.click();
        say(state, 'The brass padlock hangs open on its chain.');
      } else if (state.inventory.includes('brass-key')) {
        state.padlockOpen = true;
        sfx.unlock();
        progress(state, 'The brass key turns with a deep clunk. Padlock open!' + allOpenLine(state), 1130, 566);
      } else {
        sfx.error();
        state.shake = performance.now();
        say(state, 'A heavy brass padlock. It wants a heavy brass key.');
      }
      break;

    case 'door':
      if (locksOpen(state) === 3) {
        state.won = true;
        state.wonAt = performance.now();
        sfx.door();
        setTimeout(() => sfx.win(), 500);
        say(state, 'Dawn air, rooftops, freedom. You are out before moonfall.');
      } else {
        sfx.error();
        state.shake = performance.now();
        const left = 3 - locksOpen(state);
        say(state, `The door will not budge — ${left} lock${left > 1 ? 's' : ''} still hold${left > 1 ? '' : 's'} it.`);
      }
      break;
  }
}

export function clickOverlayButton(state, id) {
  if (id === 'close') {
    sfx.click();
    state.overlay = null;
    return;
  }
  if (id.startsWith('key:')) {
    const k = id.slice(4);
    if (k === 'C') {
      state.keypadEntry = '';
      sfx.click();
    } else if (k === '↵') {
      tryKeypad(state);
    } else if (state.keypadEntry.length < 4) {
      state.keypadEntry += k;
      sfx.beep();
      if (state.keypadEntry.length === 4) tryKeypad(state);
    }
    return;
  }
  if (id.startsWith('dial:')) {
    const i = Number(id.slice(5));
    state.dial[i] = (state.dial[i] + 1) % DIAL_SYMBOLS.length;
    sfx.dialTick();
    return;
  }
  if (id === 'dial-try') {
    const signs = state.dial.map((i) => DIAL_SYMBOLS[i]);
    if (signs.join() === DIAL_TARGET.join()) {
      state.dialOpen = true;
      state.overlay = null;
      sfx.unlock();
      progress(state, 'Star, moon, comet — the dial lock springs open!' + allOpenLine(state), 1130, 290);
    } else {
      sfx.error();
      state.shake = performance.now();
      say(state, `The dials read ${signs.join(', ')}. The lock does not care for that order.`);
    }
  }
}

function tryKeypad(state) {
  if (state.keypadEntry === KEYPAD_CODE) {
    state.keypadOpen = true;
    state.overlay = null;
    sfx.unlock();
    progress(state, '2-7-4-1 — counted from the stars. The keypad lock clicks open!' + allOpenLine(state), 1130, 424);
  } else if (state.keypadEntry.length === 4) {
    sfx.error();
    state.shake = performance.now();
    say(state, `${state.keypadEntry.split('').join('-')}… a flat buzz. Wrong count, or wrong sky.`);
    state.keypadEntry = '';
  } else {
    sfx.click();
    say(state, 'Four digits, no fewer. The clusters hold the count.');
  }
}

export function clickInventory(state, itemId) {
  if (itemId === 'note') {
    sfx.click();
    state.overlay = 'note';
    state.selected = 'note';
    return;
  }
  state.selected = state.selected === itemId ? null : itemId;
  sfx.click();
  if (state.selected) say(state, `${ITEMS[itemId].name} — ${ITEMS[itemId].blurb}`);
}
