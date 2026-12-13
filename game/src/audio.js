// Every sound is synthesised on the spot — no audio files ship with the
// game. The context is created on the first user gesture, as browsers
// require, and stays silent in screenshot poses.

let ctx = null;
let master = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

function tone(freqFrom, freqTo, seconds, type, gainPeak, delay) {
  if (!ctx) return;
  const start = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freqFrom, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), start + seconds);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak || 0.2, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(master);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

function noiseBurst(seconds, filterFreq, gainPeak, delay) {
  if (!ctx) return;
  const start = ctx.currentTime + (delay || 0);
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = gainPeak;
  source.connect(filter).connect(gain).connect(master);
  source.start(start);
}

export const sfx = {
  cast() { noiseBurst(0.28, 2400, 0.12); tone(520, 940, 0.22, 'sine', 0.05); },
  splash() { noiseBurst(0.32, 900, 0.22); tone(300, 120, 0.2, 'sine', 0.08); },
  nibble() { tone(880, 880, 0.07, 'triangle', 0.06); },
  bite() {
    tone(1180, 1180, 0.1, 'square', 0.07);
    tone(1560, 1560, 0.14, 'square', 0.07, 0.1);
    noiseBurst(0.25, 1200, 0.18);
  },
  reelTick() { tone(1900, 1500, 0.03, 'square', 0.025); },
  surge() { noiseBurst(0.4, 700, 0.2); tone(160, 90, 0.35, 'sawtooth', 0.05); },
  snap() { noiseBurst(0.12, 4000, 0.25); tone(700, 140, 0.3, 'sawtooth', 0.1, 0.03); },
  landed() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.32, 'triangle', 0.14, i * 0.09));
    noiseBurst(0.45, 800, 0.16);
  },
  coin() { tone(1320, 1760, 0.12, 'triangle', 0.1); },
  buy() { tone(784, 784, 0.1, 'triangle', 0.1); tone(1175, 1175, 0.18, 'triangle', 0.1, 0.09); },
  denied() { tone(220, 180, 0.16, 'square', 0.05); },
};
