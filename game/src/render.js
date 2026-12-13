// Painting the cove: sky by the hour, layered hills, a lit surface and a
// readable underwater world, then the dock, the angler and the line.
// The right-hand panel lives in panels.js; this file owns the water.

import { VIEW } from './state.js';
import { hourAt, spotById, mixHex } from './spots.js';
import { drawFish, mouthPoint } from './fish-art.js';
import { ROD_TIP } from './casting.js';

const W = VIEW.panelX;      // scene width; the panel takes the rest
const WATER = VIEW.waterY;

export function drawScene(ctx, state) {
  const hour = hourAt(state.dayClock);
  const spot = spotById(state.spotId);
  const t = state.time;
  drawSky(ctx, hour, t);
  drawHills(ctx, spot, hour);
  drawWater(ctx, state, spot, hour, t);
  drawUnderwater(ctx, state, spot, t);
  drawDressing(ctx, state, spot, hour, t);
  drawDockAndAngler(ctx, state, hour);
  drawLineAndTackle(ctx, state, t);
  drawFx(ctx, state);
}

function blended(hour, key) {
  return mixHex(hour.current[key], hour.next[key], hour.blend);
}

function drawSky(ctx, hour, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER);
  grad.addColorStop(0, blended(hour, 'skyTop'));
  grad.addColorStop(0.55, blended(hour, 'skyMid'));
  grad.addColorStop(1, blended(hour, 'skyLow'));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER + 2);

  const starAlpha = hour.current.stars + (hour.next.stars - hour.current.stars) * hour.blend;
  if (starAlpha > 0.03) {
    ctx.fillStyle = `rgba(255,255,255,${0.75 * starAlpha})`;
    for (let i = 0; i < 70; i++) {
      const sx = (Math.sin(i * 91.7) * 0.5 + 0.5) * W;
      const sy = (Math.sin(i * 47.3) * 0.5 + 0.5) * WATER * 0.55;
      const tw = 0.6 + 0.4 * Math.sin(t * 2 + i);
      ctx.globalAlpha = tw;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Sun (or moon at night) with a soft halo, mirrored later in the water.
  const sunX = W * 0.74;
  const sunY = 40 + blendedNumber(hour, 'sunY') * (WATER - 120);
  const halo = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 130);
  halo.addColorStop(0, 'rgba(255,240,200,0.55)');
  halo.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = blended(hour, 'sun');
  ctx.beginPath();
  ctx.arc(sunX, sunY, hour.current.id === 'night' ? 24 : 34, 0, Math.PI * 2);
  ctx.fill();
  if (hour.current.id === 'night') {
    ctx.fillStyle = 'rgba(160,178,200,0.5)';
    for (const [cx, cy, cr] of [[-8, -4, 5], [7, 6, 4], [2, -11, 3]]) {
      ctx.beginPath();
      ctx.arc(sunX + cx, sunY + cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Drifting clouds, two banks at different speeds; they dim with the day.
  const cloudAlpha = 0.1 + hour.current.light * hour.current.light * 0.5;
  ctx.fillStyle = `rgba(255,255,255,${cloudAlpha})`;
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 230 + t * (4 + i)) % (W + 260)) - 130;
    const cy = 52 + (i % 3) * 44;
    cloud(ctx, cx, cy, 46 + (i % 2) * 22);
  }
}

function blendedNumber(hour, key) {
  return hour.current[key] + (hour.next[key] - hour.current[key]) * hour.blend;
}

function cloud(ctx, x, y, r) {
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.5, r * 0.42, 0, 0, Math.PI * 2);
  ctx.ellipse(x - r * 0.7, y + r * 0.12, r * 0.9, r * 0.34, 0, 0, Math.PI * 2);
  ctx.ellipse(x + r * 0.75, y + r * 0.1, r * 0.95, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHills(ctx, spot, hour) {
  const shade = 0.55 + hour.current.light * 0.45;
  ctx.fillStyle = mixHex(spot.hillFar, '#101c2c', 1 - shade);
  hillPath(ctx, 0.52, [0.16, 0.3, 0.2, 0.38, 0.24, 0.34, 0.18]);
  ctx.fillStyle = mixHex(spot.hill, '#0b1622', 1 - shade);
  hillPath(ctx, 0.72, [0.3, 0.18, 0.36, 0.22, 0.4, 0.26, 0.32]);

  // The lighthouse on the far point, lamp lit from dusk on.
  const lx = W * 0.9;
  const ly = WATER - 118;
  ctx.fillStyle = mixHex('#e8e2d4', '#5a6474', 1 - shade);
  ctx.beginPath();
  ctx.moveTo(lx - 13, ly + 118);
  ctx.lineTo(lx - 8, ly);
  ctx.lineTo(lx + 8, ly);
  ctx.lineTo(lx + 13, ly + 118);
  ctx.fill();
  ctx.fillStyle = mixHex('#c94f38', '#4a2c34', 1 - shade);
  ctx.fillRect(lx - 10.5, ly + 34, 21, 17);
  ctx.fillRect(lx - 12, ly + 74, 24, 17);
  ctx.fillStyle = '#22303f';
  ctx.fillRect(lx - 9, ly - 14, 18, 15);
  const lampOn = hour.current.id === 'dusk' || hour.current.id === 'night' || hour.current.id === 'dawn';
  ctx.fillStyle = lampOn ? '#ffd98a' : '#9fb4c4';
  ctx.fillRect(lx - 5, ly - 11, 10, 9);
  if (lampOn) {
    const beam = ctx.createRadialGradient(lx, ly - 6, 2, lx, ly - 6, 90);
    beam.addColorStop(0, 'rgba(255,217,138,0.5)');
    beam.addColorStop(1, 'rgba(255,217,138,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(lx - 95, ly - 100, 190, 190);
  }
}

function hillPath(ctx, base, peaks) {
  ctx.beginPath();
  ctx.moveTo(0, WATER);
  const step = W / (peaks.length - 1);
  peaks.forEach((p, i) => {
    const x = i * step;
    const y = WATER - p * WATER * base;
    if (i === 0) ctx.lineTo(x, y);
    else {
      const px = (i - 0.5) * step;
      ctx.quadraticCurveTo(px, y - 26, x, y);
    }
  });
  ctx.lineTo(W, WATER);
  ctx.closePath();
  ctx.fill();
}

function drawWater(ctx, state, spot, hour, t) {
  const grad = ctx.createLinearGradient(0, WATER, 0, VIEW.height);
  grad.addColorStop(0, mixHex(spot.waterTop, '#0a1a2c', 1 - hour.current.light * 0.75));
  grad.addColorStop(1, mixHex(spot.waterDeep, '#050f1c', 1 - hour.current.light * 0.7));
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER, W, VIEW.height - WATER);

  // Sun glitter path.
  const sunX = W * 0.74;
  ctx.fillStyle = 'rgba(255,236,190,0.5)';
  for (let i = 0; i < 46; i++) {
    const gy = WATER + 8 + (i / 46) * (VIEW.height - WATER - 30);
    const spread = 14 + (gy - WATER) * 0.32;
    const gx = sunX + Math.sin(i * 37.7 + t * 1.7) * spread;
    const len = 8 + ((i * 13) % 22);
    ctx.globalAlpha = 0.16 + 0.3 * Math.abs(Math.sin(t * 2.2 + i * 1.7));
    ctx.fillRect(gx - len / 2, gy, len, 2.4);
  }
  ctx.globalAlpha = 1;

  // Surface line with a gentle travelling wave.
  ctx.strokeStyle = 'rgba(235,250,255,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 14) {
    const y = WATER + Math.sin(x * 0.02 + t * 1.9) * 2.2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawUnderwater(ctx, state, spot, t) {
  // Light shafts slanting down.
  ctx.fillStyle = 'rgba(190,230,240,0.07)';
  for (let i = 0; i < 4; i++) {
    const x = 300 + i * 180 + Math.sin(t * 0.3 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(x, WATER);
    ctx.lineTo(x + 54, WATER);
    ctx.lineTo(x + 150, VIEW.height);
    ctx.lineTo(x + 60, VIEW.height);
    ctx.fill();
  }
  // Reef rocks and weed beds along the floor.
  ctx.fillStyle = 'rgba(16,42,52,0.85)';
  for (let i = 0; i < 7; i++) {
    const rx = 250 + i * 108 + (i % 2) * 30;
    ctx.beginPath();
    ctx.ellipse(rx, VIEW.height - 12, 58 - (i % 3) * 9, 30 - (i % 2) * 7, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(46,140,110,0.8)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const wx = 268 + i * 27 + Math.sin(i * 8.1) * 8;
    const sway = Math.sin(t * 1.3 + i * 1.4) * 7;
    const hgt = 44 + ((i * 29) % 52);
    ctx.beginPath();
    ctx.moveTo(wx, VIEW.height);
    ctx.quadraticCurveTo(wx + sway * 0.4, VIEW.height - hgt * 0.6, wx + sway, VIEW.height - hgt);
    ctx.stroke();
  }
  // Ambient fish cruising below — the promise of the place.
  for (const fish of state.ambientFish) {
    const bob = Math.sin(t * 2 + fish.phase) * 5;
    drawFish(ctx, fish.species, fish.x, fish.y + bob, fish.size,
      Math.sin(t * 3 + fish.phase) * 0.07, fish.dir < 0, fish.ghost);
  }
}

// Spot dressing: reeds, dock lanterns or channel buoys tell you where
// you are before you read a word of the panel.
function drawDressing(ctx, state, spot, hour, t) {
  if (spot.dressing === 'reeds') {
    ctx.strokeStyle = 'rgba(58,110,72,0.95)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 30; i++) {
      const rx = 300 + i * 23 + Math.sin(i * 5.3) * 7;
      const sway = Math.sin(t * 1.1 + i) * 5;
      const hgt = 56 + ((i * 37) % 64);
      ctx.beginPath();
      ctx.moveTo(rx, WATER + 26);
      ctx.quadraticCurveTo(rx + sway * 0.5, WATER - hgt * 0.5, rx + sway, WATER - hgt);
      ctx.stroke();
      if (i % 4 === 0) {
        ctx.fillStyle = '#7a5230';
        ctx.beginPath();
        ctx.ellipse(rx + sway, WATER - hgt - 8, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (spot.dressing === 'lanterns') {
    for (let i = 0; i < 4; i++) {
      const lx = 330 + i * 185;
      const ly = WATER - 96 + Math.sin(t * 0.9 + i * 1.6) * 3;
      ctx.strokeStyle = 'rgba(30,38,48,0.9)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(lx, WATER + 30);
      ctx.lineTo(lx, ly - 16);
      ctx.stroke();
      const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 62);
      glow.addColorStop(0, 'rgba(255,190,90,0.55)');
      glow.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 66, ly - 66, 132, 132);
      ctx.fillStyle = '#2b3542';
      roundRect(ctx, lx - 11, ly - 16, 22, 32, 5);
      ctx.fill();
      ctx.fillStyle = '#ffc46b';
      roundRect(ctx, lx - 7, ly - 11, 14, 22, 3);
      ctx.fill();
      // Lamp reflection shimmering down the water.
      ctx.fillStyle = 'rgba(255,190,90,0.4)';
      for (let r = 0; r < 9; r++) {
        const ry = WATER + 10 + r * 17;
        const wob = Math.sin(t * 2.4 + r * 1.9 + i) * (4 + r * 1.4);
        ctx.globalAlpha = 0.34 - r * 0.032;
        ctx.fillRect(lx + wob - 9, ry, 18, 2.6);
      }
      ctx.globalAlpha = 1;
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const bx = 420 + i * 210;
      const by = WATER + Math.sin(t * 1.6 + i * 2.1) * 4;
      ctx.fillStyle = '#c94f38';
      ctx.beginPath();
      ctx.moveTo(bx - 17, by + 8);
      ctx.lineTo(bx, by - 26);
      ctx.lineTo(bx + 17, by + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f2ead8';
      ctx.fillRect(bx - 10, by - 9, 20, 7);
      ctx.fillStyle = (Math.sin(t * 2.6 + i * 2) > 0.2) ? '#ffd98a' : '#8a6a3a';
      ctx.beginPath();
      ctx.arc(bx, by - 30, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawDockAndAngler(ctx, state, hour) {
  const deckY = WATER - 16;
  // Pilings and planks.
  ctx.fillStyle = '#4a3626';
  for (const px of [36, 118, 200, 262]) ctx.fillRect(px, deckY, 15, 120);
  ctx.fillStyle = '#6e4f33';
  ctx.fillRect(0, deckY - 12, 300, 14);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 22; x < 300; x += 34) {
    ctx.beginPath();
    ctx.moveTo(x, deckY - 12);
    ctx.lineTo(x, deckY + 2);
    ctx.stroke();
  }
  // A crate and a bucket of bait beside the angler.
  ctx.fillStyle = '#7d5a38';
  ctx.fillRect(38, deckY - 46, 44, 34);
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.strokeRect(38, deckY - 46, 44, 34);
  ctx.beginPath();
  ctx.moveTo(38, deckY - 46);
  ctx.lineTo(82, deckY - 12);
  ctx.moveTo(82, deckY - 46);
  ctx.lineTo(38, deckY - 12);
  ctx.stroke();
  ctx.fillStyle = '#37505e';
  ctx.beginPath();
  ctx.moveTo(96, deckY - 34);
  ctx.lineTo(128, deckY - 34);
  ctx.lineTo(122, deckY - 12);
  ctx.lineTo(102, deckY - 12);
  ctx.closePath();
  ctx.fill();

  // The angler: a warm silhouette against the sky.
  const ink = mixHex('#24303e', '#0d1420', 1 - hour.current.light);
  const hipX = 168;
  const hipY = deckY - 78;
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineCap = 'round';
  // Legs, one braced forward.
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(hipX - 16, deckY - 14);
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(hipX + 30, deckY - 16);
  ctx.stroke();
  // Torso leaning into the cast.
  const lean = state.phase === 'charging' ? -0.16
    : state.phase === 'reeling' ? 0.14 : 0.05;
  const shoulderX = hipX + Math.sin(lean) * 62 + 6;
  const shoulderY = hipY - 58;
  ctx.lineWidth = 23;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(shoulderX, shoulderY);
  ctx.stroke();
  // Head with a wide hat.
  ctx.beginPath();
  ctx.arc(shoulderX + 4, shoulderY - 22, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(shoulderX + 4, shoulderY - 30, 27, 6.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(shoulderX - 8, shoulderY - 46, 24, 15);
  // Arms reaching to the rod handle.
  const handle = { x: 208, y: 318 };
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY + 4);
  ctx.quadraticCurveTo(shoulderX + 26, shoulderY + 26, handle.x, handle.y);
  ctx.moveTo(shoulderX - 2, shoulderY + 12);
  ctx.quadraticCurveTo(shoulderX + 18, shoulderY + 44, handle.x - 14, handle.y + 16);
  ctx.stroke();

  // The rod itself, bending with charge and fight tension.
  const bend = state.phase === 'charging' ? state.cast.power * 26
    : state.phase === 'reeling' ? 14 + state.fight.tension * 30
    : state.phase === 'landed' ? 30 : 8;
  ctx.strokeStyle = '#2e2118';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(handle.x - 26, handle.y + 30);
  ctx.quadraticCurveTo(
    (handle.x + ROD_TIP.x) / 2 + bend * 0.4, (handle.y + ROD_TIP.y) / 2 + bend * 0.35,
    ROD_TIP.x, ROD_TIP.y);
  ctx.stroke();
  ctx.fillStyle = '#c9a24d';
  ctx.beginPath();
  ctx.arc(handle.x - 6, handle.y + 14, 7, 0, Math.PI * 2);
  ctx.fill();
}

function lineTo(ctx, x, y, sag) {
  ctx.strokeStyle = 'rgba(240,248,255,0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(ROD_TIP.x, ROD_TIP.y);
  ctx.quadraticCurveTo((ROD_TIP.x + x) / 2, Math.max(ROD_TIP.y, y) + sag, x, y);
  ctx.stroke();
}

function drawLineAndTackle(ctx, state, t) {
  if (state.phase === 'flying' && state.cast) {
    lineTo(ctx, state.cast.x, state.cast.y, 26);
    drawBobber(ctx, state.cast.x, state.cast.y, 0);
  } else if ((state.phase === 'waiting' || state.phase === 'bite') && state.bobber) {
    const bob = Math.sin(t * 2.4) * 2.4;
    const dipY = state.bobber.dip * 15;
    const by = WATER + bob + dipY;
    lineTo(ctx, state.bobber.x, by - 8, 34 - state.bobber.dip * 22);
    drawBobber(ctx, state.bobber.x, by, state.bobber.dip);
    // The fish circling below, deciding.
    if (state.wait) {
      const fx = state.bobber.x + Math.sin(t * 0.9) * 52;
      drawFish(ctx, state.wait.species, fx, WATER + 74 + Math.sin(t * 1.7) * 8,
        74 * state.wait.species.length, Math.cos(t * 0.9) * 0.12,
        Math.cos(t * 0.9) < 0, true);
    }
  } else if (state.phase === 'reeling' && state.fight) {
    const fight = state.fight;
    const size = 92 * fight.species.length + fight.caught.weight * 9;
    const angle = Math.sin(t * 5.2) * 0.22 - 0.08;
    const flip = fight.surgeDir < 0 && state.time < fight.surgeUntil;
    const mouth = mouthPoint(fight.x, fight.y, size, angle, flip);
    lineTo(ctx, mouth.x, mouth.y, 6);
    drawFish(ctx, fight.species, fight.x, fight.y, size, angle, flip, false);
    // Direction arrow while it surges.
    if (state.time < fight.surgeUntil) {
      const dir = fight.surgeDir;
      const ax = fight.x + dir * (size * 0.62);
      ctx.fillStyle = '#ffb02e';
      ctx.beginPath();
      ctx.moveTo(ax + dir * 22, fight.y - 52);
      ctx.lineTo(ax - dir * 12, fight.y - 66);
      ctx.lineTo(ax - dir * 12, fight.y - 38);
      ctx.closePath();
      ctx.fill();
    }
  } else if (state.phase === 'landed' && state.landed) {
    const landed = state.landed;
    const size = 98 * landed.species.length + landed.caught.weight * 9;
    const mouth = mouthPoint(landed.x, landed.y, size, landed.angle, false);
    lineTo(ctx, mouth.x, mouth.y, 10);
    // Droplets trailing the leap.
    ctx.fillStyle = 'rgba(220,245,255,0.8)';
    for (let i = 0; i < 12; i++) {
      const dx = landed.x - 30 - i * 9;
      const dy = landed.y + 26 + i * 13 + Math.sin(t * 6 + i) * 3;
      ctx.beginPath();
      ctx.arc(dx, dy, 3.2 - i * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
    drawFish(ctx, landed.species, landed.x, landed.y, size, landed.angle, false, false);
  } else if (state.phase === 'idle' || state.phase === 'charging') {
    // Lure dangling from the rod tip, ready.
    const sway = Math.sin(t * 1.8) * 5;
    lineTo(ctx, ROD_TIP.x + 16 + sway, ROD_TIP.y + 44, 4);
    drawBobber(ctx, ROD_TIP.x + 16 + sway, ROD_TIP.y + 48, 0);
  }
}

function drawBobber(ctx, x, y, dip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(dip * 0.5);
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d93b2b';
  ctx.beginPath();
  ctx.arc(0, 0, 8, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#2b3542';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(0, -19);
  ctx.stroke();
  ctx.fillStyle = '#ffb02e';
  ctx.beginPath();
  ctx.arc(0, -21, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFx(ctx, state) {
  ctx.strokeStyle = 'rgba(225,248,255,0.8)';
  for (const ripple of state.ripples) {
    ctx.globalAlpha = Math.max(0, ripple.alpha);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, ripple.radius, ripple.radius * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(230,250,255,0.9)';
  for (const drop of state.splashes) {
    ctx.beginPath();
    ctx.arc(drop.x, drop.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}
