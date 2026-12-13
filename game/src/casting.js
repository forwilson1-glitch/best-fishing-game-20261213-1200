// Casting and the wait: charge the throw, land the bobber, then read the
// water. Small fish tap the bait (a light dip and a thin ripple); a real
// take drags the bobber under. Striking at a tap scares everything off.

import { VIEW, chargeSpeed, maxCastX, say } from './state.js';
import { pickSpecies, rollCatch } from './species.js';
import { hourAt, spotById } from './spots.js';
import { sfx } from './audio.js';

export const ROD_TIP = { x: 268, y: 226 };
export const CAST_MIN_X = 330;

export function beginCharge(state) {
  if (state.phase !== 'idle') return;
  state.phase = 'charging';
  state.cast = { power: 0, dir: 1 };
}

export function updateCharge(state, dt) {
  const cast = state.cast;
  cast.power += cast.dir * chargeSpeed(state) * dt;
  if (cast.power >= 1) { cast.power = 1; cast.dir = -1; }
  if (cast.power <= 0) { cast.power = 0; cast.dir = 1; }
}

export function releaseCast(state) {
  if (state.phase !== 'charging') return;
  const power = state.cast.power;
  const targetX = CAST_MIN_X + power * (maxCastX(state) - CAST_MIN_X);
  state.cast = {
    power,
    x: ROD_TIP.x, y: ROD_TIP.y,
    targetX,
    t: 0,
    duration: 0.55 + power * 0.45,
    depth: Math.min(1, 0.15 + power * 0.85),
  };
  state.phase = 'flying';
  sfx.cast();
}

export function updateFlight(state, dt) {
  const cast = state.cast;
  cast.t += dt / cast.duration;
  if (cast.t >= 1) {
    landBobber(state, cast.targetX, cast.depth);
    return;
  }
  const t = cast.t;
  cast.x = ROD_TIP.x + (cast.targetX - ROD_TIP.x) * t;
  const arc = Math.sin(t * Math.PI) * (120 + cast.power * 90);
  cast.y = ROD_TIP.y + (VIEW.waterY - ROD_TIP.y) * t - arc;
}

function landBobber(state, x, depth) {
  state.bobber = { x, y: VIEW.waterY, dip: 0, depth };
  state.cast = null;
  state.phase = 'waiting';
  addRipple(state, x, 26, 0.7);
  addSplash(state, x, VIEW.waterY, 7);
  sfx.splash();
  scheduleBite(state, depth);
  say(state, depth > 0.75 ? 'Deep cast. Something big may cruise by…'
    : depth > 0.45 ? 'Good cast. Watch the bobber…'
    : 'Short cast, shallow water. Watch the bobber…', 2.2);
}

// Decide when (and what) bites. Better lures shorten the wait; the fish
// is chosen now so nibbles can be blamed on the little ones.
function scheduleBite(state, depth) {
  const lure = state.gear.lure;
  const waitSeconds = (3.2 + state.rng() * 5.5) * (1.12 - lure * 0.09);
  const spot = spotById(state.spotId);
  const hour = hourAt(state.dayClock).current;
  const species = pickSpecies(state.rng, spot.id, hour.id, depth * spot.depth + depth * 0.4, lure);
  const nibbleCount = Math.floor(state.rng() * 3);
  const nibbles = [];
  for (let i = 0; i < nibbleCount; i++) {
    nibbles.push({ at: state.time + waitSeconds * (0.25 + state.rng() * 0.55), shown: false });
  }
  state.wait = {
    biteAt: state.time + waitSeconds,
    nibbles,
    species,
    caught: rollCatch(state.rng, species),
    depth,
  };
}

export function updateWaiting(state, dt) {
  const wait = state.wait;
  const bobber = state.bobber;
  bobber.dip = Math.max(0, bobber.dip - dt * 2.2);
  for (const nibble of wait.nibbles) {
    if (!nibble.shown && state.time >= nibble.at) {
      nibble.shown = true;
      bobber.dip = 0.45;
      addRipple(state, bobber.x, 13, 0.4);
      sfx.nibble();
    }
  }
  if (state.time >= wait.biteAt) {
    state.phase = 'bite';
    wait.windowEnds = state.time + 0.95;
    bobber.dip = 1;
    addRipple(state, bobber.x, 44, 1);
    addRipple(state, bobber.x, 24, 0.8);
    addSplash(state, bobber.x, VIEW.waterY, 12);
    sfx.bite();
  }
}

export function updateBite(state) {
  if (state.time > state.wait.windowEnds) {
    say(state, 'Too slow — it spat the hook and drifted off.', 2.6);
    clearLine(state);
  }
}

// The strike: right moment hooks the fish, wrong moment ends the cast.
export function strike(state, startFight) {
  if (state.phase === 'bite') {
    const { species, caught, depth } = state.wait;
    state.wait = null;
    startFight(state, species, caught, depth);
    return true;
  }
  if (state.phase === 'waiting') {
    say(state, 'That was only a nibble — you scared them off.', 2.6);
    addSplash(state, state.bobber.x, VIEW.waterY, 9);
    clearLine(state);
    return false;
  }
  return false;
}

export function clearLine(state) {
  state.phase = 'idle';
  state.cast = null;
  state.bobber = null;
  state.wait = null;
  state.fight = null;
}

export function addRipple(state, x, radius, strength) {
  state.ripples.push({ x, y: VIEW.waterY + 4, radius: radius * 0.3, max: radius, alpha: strength });
  if (state.ripples.length > 24) state.ripples.shift();
}

export function addSplash(state, x, y, count) {
  for (let i = 0; i < count; i++) {
    state.splashes.push({
      x: x + (state.rng() - 0.5) * 26,
      y,
      vx: (state.rng() - 0.5) * 90,
      vy: -(60 + state.rng() * 150),
      life: 0.55 + state.rng() * 0.3,
    });
  }
  if (state.splashes.length > 160) state.splashes.splice(0, state.splashes.length - 160);
}

export function updateWaterFx(state, dt) {
  for (const ripple of state.ripples) {
    ripple.radius += dt * 46;
    ripple.alpha -= dt * 0.55;
  }
  state.ripples = state.ripples.filter((r) => r.alpha > 0.02);
  for (const drop of state.splashes) {
    drop.x += drop.vx * dt;
    drop.y += drop.vy * dt;
    drop.vy += 520 * dt;
    drop.life -= dt;
  }
  state.splashes = state.splashes.filter((d) => d.life > 0 && d.y < VIEW.waterY + 26);
}
