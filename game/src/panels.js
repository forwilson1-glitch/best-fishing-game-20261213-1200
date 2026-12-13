// The right-hand panel and the heads-up prompts. Drawing and click
// regions share one layout table so a button is always where it looks.

import { VIEW, DAY_GOAL, GEAR, gearPrice, tensionCap } from './state.js';
import { SPOTS, hourAt } from './spots.js';
import { speciesById } from './species.js';
import { roundRect } from './render.js';

const PX = VIEW.panelX;
const PAD = 18;
const INNER = VIEW.width - PX - PAD * 2;
const FONT = '"Avenir Next", "Segoe UI", system-ui, -apple-system, sans-serif';

const LAYOUT = {
  spotY: 104, spotH: 36,
  logY: 196, logRowH: 27, logRows: 6,
  shopY: 392, shopRowH: 54,
};

export function clickRegions(state) {
  const regions = [];
  SPOTS.forEach((spot, i) => {
    regions.push({
      id: `spot:${spot.id}`,
      x: PX + PAD + i * ((INNER + 8) / 3), y: LAYOUT.spotY,
      w: (INNER + 8) / 3 - 8, h: LAYOUT.spotH,
    });
  });
  GEAR.forEach((gear, i) => {
    regions.push({
      id: `buy:${gear.id}`,
      x: PX + PAD + INNER - 72, y: LAYOUT.shopY + 12 + i * LAYOUT.shopRowH,
      w: 72, h: 32,
    });
  });
  if (state.phase === 'title') {
    regions.push({ id: 'start', x: 356, y: 470, w: 260, h: 56 });
  }
  return regions;
}

export function drawPanels(ctx, state) {
  drawPanel(ctx, state);
  drawMeter(ctx, state);
  drawPrompt(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.font = `${weight || 500} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function drawPanel(ctx, state) {
  ctx.fillStyle = 'rgba(16,28,40,0.96)';
  ctx.fillRect(PX, 0, VIEW.width - PX, VIEW.height);
  ctx.fillStyle = 'rgba(255,196,107,0.5)';
  ctx.fillRect(PX, 0, 2, VIEW.height);
  const x = PX + PAD;
  const hour = hourAt(state.dayClock);

  text(ctx, 'E M B E R F I N   C O V E', x, 34, 14, '#ffc46b', 700);
  text(ctx, `Day ${state.day} · ${hour.clockLabel} ${hour.current.name}`, x, 64, 18.5, '#f4f8fb', 700);
  text(ctx, `${state.gold} gold`, PX + PAD + INNER, 64, 17, '#ffc46b', 700, 'right');

  // Day goal progress: catches toward the target.
  text(ctx, `Catch ${state.catchesToday}/${DAY_GOAL.catches}`, x, 92, 16, '#cfe0ec', 600);
  text(ctx, `earned ${state.goldToday}/${DAY_GOAL.gold}g`, PX + PAD + INNER, 92, 13.5, '#8fa9bd', 500, 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x + 88, 82, 54, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#ffb02e';
  const frac = Math.min(1, state.catchesToday / DAY_GOAL.catches);
  if (frac > 0) { roundRect(ctx, x + 88, 82, 54 * frac, 8, 4); ctx.fill(); }

  // Spot switcher.
  SPOTS.forEach((spot, i) => {
    const bx = PX + PAD + i * ((INNER + 8) / 3);
    const bw = (INNER + 8) / 3 - 8;
    const active = state.spotId === spot.id;
    ctx.fillStyle = active ? '#ffb02e' : 'rgba(255,255,255,0.09)';
    roundRect(ctx, bx, LAYOUT.spotY, bw, LAYOUT.spotH, 8);
    ctx.fill();
    const short = spot.name.split(' ')[0] === 'Reed' ? 'Reeds'
      : spot.name.split(' ')[0] === 'Lantern' ? 'Dock' : 'Channel';
    text(ctx, `${spot.key} ${short}`, bx + bw / 2, LAYOUT.spotY + 23, 15,
      active ? '#23180a' : '#dbe8f2', 700, 'center');
  });
  const spot = SPOTS.find((s) => s.id === state.spotId);
  text(ctx, `${spot.name} — ${spot.hint}`, x, 162, 13.5, '#8fa9bd', 500);

  drawLog(ctx, state, x);
  drawShop(ctx, state, x);

  const helpY = 584;
  text(ctx, 'Hold SPACE / mouse: charge cast', x, helpY, 13.5, '#7e97ab', 500);
  text(ctx, 'SPACE on the bite: strike · hold: reel', x, helpY + 21, 13.5, '#7e97ab', 500);
  text(ctx, '1/2/3 spots · B shop · R new day', x, helpY + 42, 13.5, '#7e97ab', 500);
  if (state.dayComplete) {
    ctx.fillStyle = 'rgba(255,176,46,0.16)';
    roundRect(ctx, x, 648, INNER, 44, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,176,46,0.7)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, 648, INNER, 44, 10);
    ctx.stroke();
    text(ctx, '★ DAY COMPLETE — press R', x + INNER / 2, 676, 16, '#ffc46b', 800, 'center');
  }
}

function sectionHeader(ctx, x, y, label, right) {
  text(ctx, label, x, y, 14, '#ffc46b', 800);
  if (right) text(ctx, right, PX + PAD + INNER, y, 13.5, '#8fa9bd', 600, 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y + 8, INNER, 1.5);
}

function drawLog(ctx, state, x) {
  sectionHeader(ctx, x, 186, 'CATCH LOG',
    state.log.length ? `today ${state.catchesToday} fish · ${state.goldToday}g` : '');
  if (!state.log.length) {
    text(ctx, 'No fish yet today. The cove is waiting…', x, LAYOUT.logY + 24, 14.5, '#7e97ab', 500);
    return;
  }
  state.log.slice(0, LAYOUT.logRows).forEach((entry, i) => {
    const y = LAYOUT.logY + 22 + i * LAYOUT.logRowH;
    const species = speciesById(entry.speciesId);
    ctx.fillStyle = species.body;
    ctx.beginPath();
    ctx.ellipse(x + 9, y - 5, 9, 5.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 1, y - 5);
    ctx.lineTo(x - 4, y - 10);
    ctx.lineTo(x - 4, y);
    ctx.fill();
    text(ctx, entry.name + (entry.trophy ? ' ★' : ''), x + 26, y, 15, '#eef5fa', 600);
    text(ctx, `${entry.weight.toFixed(2)} kg`, x + 172, y, 13.5, '#a9c0d2', 500);
    text(ctx, `+${entry.value}g`, PX + PAD + INNER, y, 15, '#ffc46b', 700, 'right');
  });
}

function drawShop(ctx, state, x) {
  sectionHeader(ctx, x, 378, 'GEAR SHOP', state.shopFocus ? 'press B to close' : 'press B');
  GEAR.forEach((gear, i) => {
    const y = LAYOUT.shopY + i * LAYOUT.shopRowH;
    const level = state.gear[gear.id];
    const price = gearPrice(state, gear.id);
    if (state.shopFocus) {
      ctx.fillStyle = 'rgba(255,176,46,0.08)';
      roundRect(ctx, x - 6, y + 2, INNER + 12, LAYOUT.shopRowH - 4, 10);
      ctx.fill();
    }
    text(ctx, gear.name, x, y + 24, 16.5, '#f4f8fb', 700);
    // Level pips.
    for (let p = 0; p < gear.max; p++) {
      ctx.fillStyle = p < level ? '#ffb02e' : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(x + 58 + p * 15, y + 18, 4.6, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, gear.describe(level), x, y + 45, 13, '#8fa9bd', 500);
    const bx = PX + PAD + INNER - 72;
    const afford = price !== null && state.gold >= price;
    ctx.fillStyle = price === null ? 'rgba(255,255,255,0.1)'
      : afford ? '#ffb02e' : 'rgba(255,255,255,0.16)';
    roundRect(ctx, bx, y + 12, 72, 32, 8);
    ctx.fill();
    text(ctx, price === null ? 'MAX' : `${price}g ↑`,
      bx + 36, y + 33, 15, afford ? '#23180a' : '#9db4c6', 800, 'center');
  });
}

// Bottom-centre meter: cast power while charging, line tension in a fight.
function drawMeter(ctx, state) {
  let label = null;
  let frac = 0;
  let dangerFrom = 1;
  if (state.phase === 'charging' && state.cast) {
    label = 'CAST POWER — release to throw';
    frac = state.cast.power;
    dangerFrom = 0.82;
  } else if (state.phase === 'reeling' && state.fight) {
    label = state.time < state.fight.surgeUntil
      ? 'IT SURGES — ease off the reel!'
      : 'LINE TENSION — hold SPACE to reel';
    frac = Math.min(1, state.fight.tension / tensionCap(state));
    dangerFrom = 0.78;
  }
  if (!label) return;
  const mx = 292;
  const mw = 560;
  const my = 656;
  ctx.fillStyle = 'rgba(10,20,32,0.72)';
  roundRect(ctx, mx - 18, my - 40, mw + 36, 76, 14);
  ctx.fill();
  text(ctx, label, mx + mw / 2, my - 14, 17, '#f4f8fb', 800, 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, mx, my, mw, 18, 9);
  ctx.fill();
  ctx.fillStyle = 'rgba(217,59,43,0.55)';
  roundRect(ctx, mx + mw * dangerFrom, my, mw * (1 - dangerFrom), 18, 9);
  ctx.fill();
  ctx.fillStyle = frac > dangerFrom ? '#ff5a3c' : '#7ed491';
  if (frac > 0.01) { roundRect(ctx, mx, my, mw * frac, 18, 9); ctx.fill(); }
  if (state.phase === 'reeling' && state.fight) {
    const staminaFrac = Math.max(0, state.fight.stamina / state.fight.staminaMax);
    text(ctx, `fish stamina`, mx, my + 34, 12.5, '#a9c0d2', 600);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    roundRect(ctx, mx + 92, my + 24, mw - 92, 9, 4.5);
    ctx.fill();
    ctx.fillStyle = '#6fc3df';
    if (staminaFrac > 0.01) { roundRect(ctx, mx + 92, my + 24, (mw - 92) * staminaFrac, 9, 4.5); ctx.fill(); }
  }
}

function drawPrompt(ctx, state) {
  if (state.phase === 'bite') {
    const pulse = 1 + Math.sin(state.time * 14) * 0.05;
    ctx.save();
    ctx.translate(486, 128);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(160,32,18,0.88)';
    roundRect(ctx, -238, -44, 476, 84, 18);
    ctx.fill();
    ctx.strokeStyle = '#ffc46b';
    ctx.lineWidth = 3;
    roundRect(ctx, -238, -44, 476, 84, 18);
    ctx.stroke();
    text(ctx, 'BITE!  Press SPACE', 0, 14, 44, '#fff6e0', 900, 'center');
    ctx.restore();
    return;
  }
  if (state.phase === 'landed' && state.landed) {
    const c = state.landed.caught;
    ctx.fillStyle = 'rgba(10,24,38,0.82)';
    roundRect(ctx, 226, 52, 520, 86, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,196,107,0.8)';
    ctx.lineWidth = 2;
    roundRect(ctx, 226, 52, 520, 86, 16);
    ctx.stroke();
    text(ctx, `${c.trophy ? '★ ' : ''}${c.name}`, 486, 96, 36, '#fff3d6', 900, 'center');
    text(ctx, `${c.weight.toFixed(2)} kg · +${c.value} gold · catch ${state.catchesToday}/${DAY_GOAL.catches}`,
      486, 126, 18, '#cfe0ec', 600, 'center');
    return;
  }
  if (state.message && state.time < state.messageUntil && state.phase !== 'title') {
    ctx.font = `600 17px ${FONT}`;
    const w = ctx.measureText(state.message).width + 44;
    ctx.fillStyle = 'rgba(10,24,38,0.78)';
    roundRect(ctx, 486 - w / 2, 30, w, 42, 21);
    ctx.fill();
    text(ctx, state.message, 486, 57, 17, '#eef5fa', 600, 'center');
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8,18,30,0.55)';
  ctx.fillRect(0, 0, PX, VIEW.height);
  text(ctx, 'EMBERFIN COVE', 486, 208, 64, '#fff3d6', 900, 'center');
  text(ctx, '余烬湾 · a small fishing day', 486, 246, 21, '#ffc46b', 600, 'center');
  const lines = [
    'Hold SPACE to charge your cast, release to throw.',
    'Little taps are nibbles — wait for the bobber to plunge.',
    'Strike on the BITE, then reel in bursts: ease off when it surges.',
    'Three spots, four hours, seven fish. Fill the day: 8 catches.',
  ];
  lines.forEach((line, i) => text(ctx, line, 486, 306 + i * 32, 18.5, '#e6f0f7', 500, 'center'));
  ctx.fillStyle = '#ffb02e';
  roundRect(ctx, 356, 470, 260, 56, 14);
  ctx.fill();
  text(ctx, 'Start fishing', 486, 507, 23, '#23180a', 900, 'center');
  text(ctx, 'mouse + keyboard · sound on first click', 486, 562, 14.5, '#a9c0d2', 500, 'center');
}
