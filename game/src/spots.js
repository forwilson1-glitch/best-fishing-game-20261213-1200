// Three places to stand, four hours to stand there. The spot changes the
// backdrop dressing and which fish cruise below; the hour repaints the
// sky and wakes a different shift of fish.

export const SPOTS = [
  {
    id: 'shallows',
    name: 'Reed Shallows',
    key: '1',
    depth: 0.35,          // shallow water: gentle fish, gentle tension
    tensionScale: 0.85,
    hill: '#4a6b5d', hillFar: '#7d9b8a',
    waterTop: '#3e8f8a', waterDeep: '#175e63',
    dressing: 'reeds',
    hint: 'Calm water, easy fights.',
  },
  {
    id: 'dock',
    name: 'Lantern Dock',
    key: '2',
    depth: 0.6,
    tensionScale: 1.0,
    hill: '#3d4a6b', hillFar: '#6b7ba3',
    waterTop: '#35708f', waterDeep: '#14425e',
    dressing: 'lanterns',
    hint: 'Lamp light draws catfish.',
  },
  {
    id: 'channel',
    name: 'Deep Channel',
    key: '3',
    depth: 1.0,
    tensionScale: 1.2,
    hill: '#2e3a55', hillFar: '#54648a',
    waterTop: '#2a5d84', waterDeep: '#0d2f4d',
    dressing: 'buoys',
    hint: 'Big fish, hard fights.',
  },
];

export const HOURS = [
  {
    id: 'dawn', name: 'Dawn',
    skyTop: '#7fb2d9', skyMid: '#f2c99a', skyLow: '#ffd9a8',
    sun: '#fff3c4', sunY: 0.62, light: 0.9, stars: 0,
  },
  {
    id: 'noon', name: 'Noon',
    skyTop: '#4a9fd8', skyMid: '#8fcbe8', skyLow: '#d8f0f2',
    sun: '#fffbe8', sunY: 0.16, light: 1, stars: 0,
  },
  {
    id: 'dusk', name: 'Dusk',
    skyTop: '#4a4a7a', skyMid: '#c96a5a', skyLow: '#ffb36b',
    sun: '#ffcf8a', sunY: 0.7, light: 0.72, stars: 0.25,
  },
  {
    id: 'night', name: 'Night',
    skyTop: '#0d1830', skyMid: '#1c2f52', skyLow: '#33507a',
    sun: '#e8eef7', sunY: 0.24, light: 0.45, stars: 1,
  },
];

// The in-game clock: one full day is eight real minutes, starting at dawn.
// hourAt returns the current phase plus a 0..1 blend toward the next one
// so the sky can melt instead of snapping.
export const DAY_SECONDS = 480;

export function hourAt(dayClock) {
  const cycle = ((dayClock % DAY_SECONDS) + DAY_SECONDS) % DAY_SECONDS;
  const segment = DAY_SECONDS / HOURS.length;
  const index = Math.floor(cycle / segment);
  const within = (cycle - index * segment) / segment;
  const blend = Math.max(0, (within - 0.78) / 0.22);
  return {
    current: HOURS[index],
    next: HOURS[(index + 1) % HOURS.length],
    blend: Math.min(1, blend),
    clockLabel: clockLabel(cycle),
  };
}

function clockLabel(cycleSeconds) {
  const dayFraction = cycleSeconds / DAY_SECONDS;
  const minutes = Math.floor((5.5 + dayFraction * 24) * 60) % (24 * 60);
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

// Small colour helpers shared by the renderers.
export function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
  const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
  const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
  return `rgb(${r},${g},${bl})`;
}

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[0];
}
