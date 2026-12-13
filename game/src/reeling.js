// The fight: hold to reel and the tension climbs; let go and it eases.
// The fish surges in bursts — reeling hard through a surge is how lines
// snap. Drain its stamina and it comes up in a leap.

import { VIEW, tensionCap, recordCatch, say } from './state.js';
import { spotById } from './spots.js';
import { addRipple, addSplash } from './casting.js';
import { sfx } from './audio.js';

export function startFight(state, species, caught, depth) {
  const spot = spotById(state.spotId);
  state.phase = 'reeling';
  state.fight = {
    species,
    caught,
    depth,
    stamina: 0.55 + species.fight * 0.75 + caught.weight * 0.08,
    staminaMax: 0.55 + species.fight * 0.75 + caught.weight * 0.08,
    tension: 0.32,
    x: state.bobber ? state.bobber.x : 620,
    y: VIEW.waterY + 92,
    surgeUntil: 0,
    nextSurge: state.time + 1.1 + state.rng() * 1.4,
    surgeDir: 1,
    tickAt: 0,
    spotScale: spot.tensionScale,
  };
  state.bobber = null;
  say(state, `Hooked! A ${species.name} — hold SPACE to reel, ease off when it surges.`, 3);
}

export function updateFight(state, dt, reeling) {
  const fight = state.fight;
  const cap = tensionCap(state);
  const surging = state.time < fight.surgeUntil;

  if (!surging && state.time >= fight.nextSurge) {
    fight.surgeUntil = state.time + 0.75 + state.rng() * 0.55;
    fight.nextSurge = fight.surgeUntil + 1.3 + state.rng() * 1.8;
    fight.surgeDir = state.rng() < 0.5 ? -1 : 1;
    addSplash(state, fight.x, VIEW.waterY, 14);
    addRipple(state, fight.x, 52, 0.9);
    sfx.surge();
  }

  const fishPull = fight.species.fight * 0.16 * fight.spotScale;
  if (reeling) {
    fight.tension += dt * (0.34 + fishPull + (surging ? 0.62 : 0)) * fight.spotScale;
    fight.stamina -= dt * (surging ? 0.05 : 0.16);
    fight.x -= dt * (surging ? 6 : 34);
    if (state.time >= fight.tickAt) { fight.tickAt = state.time + 0.09; sfx.reelTick(); }
  } else {
    fight.tension -= dt * 0.55;
    fight.stamina -= dt * 0.015;
    fight.x += dt * (surging ? 46 : 10);
  }
  if (surging) {
    fight.tension += dt * 0.14 * fight.spotScale;
    fight.x += fight.surgeDir * dt * 26;
  }
  fight.tension = Math.max(0.04, fight.tension);
  fight.x = Math.min(905, Math.max(330, fight.x));
  fight.y = VIEW.waterY + 88 + Math.sin(state.time * 2.6) * 16;

  if (fight.tension > cap) {
    sfx.snap();
    addSplash(state, fight.x, VIEW.waterY, 16);
    say(state, `The line snapped! The ${fight.species.name} is gone.`, 3);
    state.fight = null;
    state.phase = 'idle';
    return;
  }
  if (fight.stamina <= 0 || fight.x <= 335) landFish(state);
}

export function landFish(state) {
  const fight = state.fight;
  recordCatch(state, fight.caught);
  state.landed = {
    species: fight.species,
    caught: fight.caught,
    x: Math.max(430, fight.x),
    y: VIEW.waterY - 118,
    angle: -0.62,
    until: state.time + 3.4,
  };
  addSplash(state, state.landed.x, VIEW.waterY, 30);
  addRipple(state, state.landed.x, 70, 1);
  addRipple(state, state.landed.x, 42, 0.8);
  state.fight = null;
  state.phase = 'landed';
  sfx.landed();
  const c = fight.caught;
  say(state, `${c.trophy ? 'Trophy! ' : ''}${c.name} · ${c.weight.toFixed(2)} kg · +${c.value} gold`, 3.4);
}

export function updateLanded(state) {
  if (state.time >= state.landed.until) {
    state.landed = null;
    state.phase = 'idle';
    if (state.dayComplete) {
      say(state, 'Day complete! Press R for a new day, or keep fishing.', 4);
    }
  }
}
