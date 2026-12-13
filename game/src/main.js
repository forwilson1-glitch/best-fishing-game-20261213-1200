// Emberfin Cove — entry point. Wires input to the casting/reeling state
// machine, keeps the ambient fish cruising, and paints scene + panels
// every frame. Screenshot poses come in through ?shot= (see shots.js).

import { VIEW, createState, resetDay, buyGear, say } from './state.js';
import { SPECIES } from './species.js';
import {
  beginCharge, updateCharge, releaseCast, updateFlight,
  updateWaiting, updateBite, strike, updateWaterFx, clearLine,
} from './casting.js';
import { startFight, updateFight, updateLanded } from './reeling.js';
import { drawScene } from './render.js';
import { drawPanels, clickRegions } from './panels.js';
import { applyShot } from './shots.js';
import { initAudio, sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || undefined;
const state = createState(seed);
const shot = params.get('shot');
if (shot) {
  applyShot(state, shot);
  // Poses fill the viewport exactly: no hint line, no page padding.
  document.querySelector('.hint').style.display = 'none';
  document.querySelector('.stage').style.padding = '0';
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

function fitCanvas() {
  const scale = Math.min(innerWidth / VIEW.width, innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
addEventListener('resize', fitCanvas);
fitCanvas();

// Fish that cruise under the surface whether you catch anything or not.
function stockAmbient() {
  state.ambientFish = [];
  for (let i = 0; i < 9; i++) {
    const species = SPECIES[Math.floor(state.rng() * SPECIES.length)];
    state.ambientFish.push({
      species,
      x: 300 + state.rng() * 620,
      y: VIEW.waterY + 62 + state.rng() * 180,
      size: 46 * species.length + state.rng() * 30,
      dir: state.rng() < 0.5 ? -1 : 1,
      speed: 12 + state.rng() * 22,
      phase: state.rng() * Math.PI * 2,
      ghost: i > 1,
    });
  }
}
stockAmbient();

const held = { key: false, mouse: false };
const isHeld = () => held.key || held.mouse;

function press() {
  initAudio();
  if (state.phase === 'title') {
    state.phase = 'idle';
    say(state, 'Hold SPACE to charge your cast.', 3);
  } else if (state.phase === 'idle') {
    beginCharge(state);
  } else if (state.phase === 'waiting' || state.phase === 'bite') {
    strike(state, startFight);
  }
}

function release() {
  if (state.phase === 'charging') releaseCast(state);
}

addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (event.code === 'Space') {
    event.preventDefault();
    held.key = true;
    press();
  } else if (key === '1' || key === '2' || key === '3') {
    switchSpot(['shallows', 'dock', 'channel'][Number(key) - 1]);
  } else if (key === 'b') {
    state.shopFocus = !state.shopFocus;
  } else if (key === 'r') {
    if (state.phase !== 'title') { resetDay(state); stockAmbient(); }
  } else if (key === 'enter' && state.phase === 'title') {
    press();
  }
});

addEventListener('keyup', (event) => {
  if (event.code === 'Space') {
    held.key = false;
    if (!held.mouse) release();
  }
});

function switchSpot(spotId) {
  if (state.spotId === spotId) return;
  if (['waiting', 'bite', 'reeling', 'flying', 'charging'].includes(state.phase)) {
    say(state, 'Reel in first, then move spots.', 2);
    return;
  }
  state.spotId = spotId;
  stockAmbient();
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.width / rect.width),
    y: (event.clientY - rect.top) * (VIEW.height / rect.height),
  };
}

canvas.addEventListener('pointerdown', (event) => {
  initAudio();
  const point = canvasPoint(event);
  for (const region of clickRegions(state)) {
    if (point.x >= region.x && point.x <= region.x + region.w &&
        point.y >= region.y && point.y <= region.y + region.h) {
      handleRegion(region.id);
      return;
    }
  }
  held.mouse = true;
  press();
});

addEventListener('pointerup', () => {
  const wasHeld = held.mouse;
  held.mouse = false;
  if (wasHeld && !held.key) release();
});

function handleRegion(id) {
  if (id === 'start') { press(); return; }
  if (id.startsWith('spot:')) { switchSpot(id.slice(5)); return; }
  if (id.startsWith('buy:')) {
    if (buyGear(state, id.slice(4))) sfx.buy(); else sfx.denied();
  }
}

// The clock runs while you fish (not on the title screen), so dawn melts
// into noon, dusk and night over an eight-minute day.
function update(dt) {
  state.time += dt;
  if (state.phase !== 'title') state.dayClock += dt;
  updateWaterFx(state, dt);
  for (const fish of state.ambientFish) {
    fish.x += fish.dir * fish.speed * dt;
    if (fish.x < 272) { fish.x = 272; fish.dir = 1; }
    if (fish.x > 946) { fish.x = 946; fish.dir = -1; }
  }
  switch (state.phase) {
    case 'charging': updateCharge(state, dt); break;
    case 'flying': updateFlight(state, dt); break;
    case 'waiting': updateWaiting(state, dt); break;
    case 'bite': updateBite(state); break;
    case 'reeling': updateFight(state, dt, isHeld()); break;
    case 'landed': updateLanded(state); break;
    default: break;
  }
}

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!state.frozen) update(dt);
  drawScene(ctx, state);
  drawPanels(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for local smoke tests; harmless in the browser.
window.__emberfin = { state, clearLine };
