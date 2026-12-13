// One plain object holds the whole game. The casting and reeling modules
// move it between phases; the renderers only read it.

export const VIEW = { width: 1280, height: 720, panelX: 972, waterY: 438 };
export const DAY_GOAL = { catches: 8, gold: 850 };

// Deterministic RNG so screenshot poses and tests replay exactly.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const GEAR = [
  {
    id: 'rod', name: 'Rod', max: 5,
    prices: [0, 60, 130, 240, 400],
    describe: (lvl) => `Cast power ${lvl} · slower meter`,
  },
  {
    id: 'lure', name: 'Lure', max: 5,
    prices: [0, 50, 115, 215, 360],
    describe: (lvl) => `Bite rate ${lvl} · rarer fish`,
  },
  {
    id: 'line', name: 'Line', max: 5,
    prices: [0, 55, 125, 230, 390],
    describe: (lvl) => `Tension cap ${lvl} · fewer snaps`,
  },
];

export function createState(seed) {
  return {
    rng: mulberry32(seed || (Date.now() % 2147483647)),
    phase: 'title',        // title | idle | charging | flying | waiting | bite | reeling | landed
    spotId: 'dock',
    day: 1,
    dayClock: 18,          // just after dawn
    gold: 40,
    catchesToday: 0,
    goldToday: 0,
    log: [],               // newest first: {name, weight, value, trophy}
    gear: { rod: 1, lure: 1, line: 1 },
    shopFocus: false,
    dayComplete: false,
    message: '',
    messageUntil: 0,
    time: 0,
    frozen: false,         // screenshot poses hold still
    cast: null,            // {power, x, y, vx, vy, depth}
    bobber: null,          // {x, y, dip, ripple}
    wait: null,            // {biteAt, nibbles:[{at,shown}], hooked}
    fight: null,           // {species, catch, stamina, tension, surge, surgeDir, x, y}
    landed: null,          // {species, catch, x, y, angle, until}
    ripples: [],
    splashes: [],
    ambientFish: [],
  };
}

export function resetDay(state) {
  state.day += 1;
  state.dayClock = 18;
  state.catchesToday = 0;
  state.goldToday = 0;
  state.log = [];
  state.dayComplete = false;
  state.phase = 'idle';
  state.cast = null;
  state.bobber = null;
  state.wait = null;
  state.fight = null;
  state.landed = null;
  say(state, `Day ${state.day} — the cove is waking up.`, 3);
}

export function say(state, text, seconds) {
  state.message = text;
  state.messageUntil = state.time + (seconds || 2.5);
}

export function recordCatch(state, caught) {
  state.log.unshift(caught);
  if (state.log.length > 9) state.log.length = 9;
  state.catchesToday += 1;
  state.gold += caught.value;
  state.goldToday += caught.value;
  if (!state.dayComplete &&
      (state.catchesToday >= DAY_GOAL.catches || state.goldToday >= DAY_GOAL.gold)) {
    state.dayComplete = true;
  }
}

export function gearPrice(state, gearId) {
  const gear = GEAR.find((g) => g.id === gearId);
  const level = state.gear[gearId];
  if (!gear || level >= gear.max) return null;
  return gear.prices[level];
}

export function buyGear(state, gearId) {
  const price = gearPrice(state, gearId);
  if (price === null) { say(state, 'That gear is already top tier.', 2); return false; }
  if (state.gold < price) { say(state, `Need ${price} gold for that upgrade.`, 2); return false; }
  state.gold -= price;
  state.gear[gearId] += 1;
  const gear = GEAR.find((g) => g.id === gearId);
  say(state, `${gear.name} upgraded to Lv ${state.gear[gearId]}.`, 2.5);
  return true;
}

// Derived numbers the gameplay modules share.
export function tensionCap(state) {
  return 0.82 + state.gear.line * 0.09;   // Lv1 0.91 … Lv5 1.27
}

export function chargeSpeed(state) {
  return 1.25 - state.gear.rod * 0.11;    // better rods sweep slower
}

export function maxCastX(state) {
  return 560 + state.gear.rod * 62;       // Lv1 622 … Lv5 870
}
