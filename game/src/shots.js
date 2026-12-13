// Screenshot poses: ?shot=cover|bite|reel|shop&seed=N drops the game into
// a real, reachable state with a fixed seed and holds it still, so the
// storefront renders are the game itself, not a mock-up.

import { VIEW } from './state.js';
import { speciesById } from './species.js';
import { addRipple, addSplash } from './casting.js';

const KING_ENTRY = { speciesId: 'emberfin-king', name: 'Emberfin King', weight: 4.82, value: 463, trophy: true };
const PRESET_LOG = [
  { speciesId: 'cinder-perch', name: 'Cinder Perch', weight: 0.92, value: 31, trophy: false },
  { speciesId: 'copper-trout', name: 'Copper Trout', weight: 1.46, value: 64, trophy: false },
  { speciesId: 'jade-pike', name: 'Jade Pike', weight: 1.87, value: 97, trophy: false },
  { speciesId: 'lantern-catfish', name: 'Lantern Catfish', weight: 2.31, value: 134, trophy: false },
  { speciesId: 'glass-minnow', name: 'Glass Minnow', weight: 0.21, value: 6, trophy: false },
];

function stockLog(state, count, withKing) {
  const entries = withKing ? [KING_ENTRY, ...PRESET_LOG] : PRESET_LOG;
  state.log = entries.slice(0, count).map((e) => ({ ...e }));
  state.catchesToday = count;
  state.goldToday = state.log.reduce((sum, e) => sum + e.value, 0);
  state.gold = 128 + state.goldToday;
}

export function applyShot(state, shot) {
  state.frozen = true;
  state.time = 12.5;
  state.message = '';
  state.messageUntil = 0;

  if (shot === 'cover') {
    // Dawn at the lantern dock, the King mid-leap, log full of the day.
    state.spotId = 'dock';
    state.dayClock = 26;
    stockLog(state, 6, true);
    state.gear = { rod: 3, lure: 2, line: 3 };
    const king = speciesById('emberfin-king');
    state.phase = 'landed';
    state.landed = {
      species: king,
      caught: { ...KING_ENTRY },
      x: 618, y: VIEW.waterY - 132, angle: -0.58,
      until: Number.POSITIVE_INFINITY,
    };
    addSplash(state, 560, VIEW.waterY, 26);
    addRipple(state, 566, 78, 1);
    addRipple(state, 566, 46, 0.85);
  } else if (shot === 'bite') {
    // The plunge: bobber under, rings spreading, prompt up.
    state.spotId = 'shallows';
    state.dayClock = 128;   // late morning
    stockLog(state, 3);
    state.gear = { rod: 2, lure: 2, line: 2 };
    state.phase = 'bite';
    state.bobber = { x: 648, y: VIEW.waterY, dip: 1, depth: 0.7 };
    state.wait = {
      species: speciesById('jade-pike'),
      caught: { speciesId: 'jade-pike', name: 'Jade Pike', weight: 2.04, value: 106, trophy: false },
      depth: 0.7,
      windowEnds: Number.POSITIVE_INFINITY,
      nibbles: [],
    };
    addRipple(state, 648, 52, 1);
    addRipple(state, 648, 30, 0.9);
    addSplash(state, 648, VIEW.waterY, 14);
  } else if (shot === 'reel') {
    // Mid-fight in the deep channel at dusk, tension in the green.
    state.spotId = 'channel';
    state.dayClock = 262;   // dusk
    stockLog(state, 4);
    state.gear = { rod: 3, lure: 3, line: 2 };
    const eel = speciesById('star-eel');
    state.phase = 'reeling';
    state.fight = {
      species: eel,
      caught: { speciesId: 'star-eel', name: 'Star Eel', weight: 1.92, value: 142, trophy: false },
      depth: 0.9,
      stamina: 0.62, staminaMax: 1.5,
      tension: 0.58,
      x: 612, y: VIEW.waterY + 96,
      surgeUntil: state.time + 10,
      nextSurge: Number.POSITIVE_INFINITY,
      surgeDir: 1,
      tickAt: 0,
      spotScale: 1.2,
    };
    addRipple(state, 612, 58, 0.95);
    addSplash(state, 612, VIEW.waterY, 12);
  } else if (shot === 'shop') {
    // Night at the lantern dock, shop open, catfish hour.
    state.spotId = 'dock';
    state.dayClock = 392;   // night
    stockLog(state, 5);
    state.gear = { rod: 2, lure: 3, line: 2 };
    state.shopFocus = true;
    state.phase = 'idle';
    state.message = 'Night falls — lantern catfish are rising.';
    state.messageUntil = Number.POSITIVE_INFINITY;
    addRipple(state, 700, 34, 0.6);
  } else {
    state.frozen = false;
    return false;
  }
  // Settle the splash droplets into a photogenic arc.
  for (const drop of state.splashes) {
    drop.y -= 14 + state.rng() * 34;
    drop.life = 10;
  }
  return true;
}
