// The fish of Emberfin Cove. Every species has a home water, a favourite
// hour, and a temperament the reeling game reads when it fights back.

export const SPECIES = [
  {
    id: 'glass-minnow',
    name: 'Glass Minnow',
    body: '#b9d9e8', belly: '#eef7fb', fin: '#7fb3cc', mark: '#5d93ad',
    shape: 'minnow', length: 0.55,
    weightKg: [0.08, 0.35], valuePerKg: 26,
    spots: { shallows: 5, dock: 3, channel: 1 },
    hours: { dawn: 3, noon: 4, dusk: 2, night: 1 },
    fight: 0.25, rarity: 1,
    blurb: 'A silver flicker that schools in the reeds.',
  },
  {
    id: 'cinder-perch',
    name: 'Cinder Perch',
    body: '#e86a33', belly: '#f7c08a', fin: '#b34a1f', mark: '#7e2f12',
    shape: 'perch', length: 0.8,
    weightKg: [0.3, 1.4], valuePerKg: 34,
    spots: { shallows: 4, dock: 3, channel: 2 },
    hours: { dawn: 4, noon: 3, dusk: 3, night: 1 },
    fight: 0.45, rarity: 1,
    blurb: 'Ember-orange flanks, bold at first light.',
  },
  {
    id: 'copper-trout',
    name: 'Copper Trout',
    body: '#b87333', belly: '#ecd3ae', fin: '#8a5424', mark: '#5f3a16',
    shape: 'trout', length: 0.95,
    weightKg: [0.5, 2.2], valuePerKg: 44,
    spots: { shallows: 2, dock: 3, channel: 4 },
    hours: { dawn: 4, noon: 2, dusk: 4, night: 1 },
    fight: 0.6, rarity: 2,
    blurb: 'Speckled like a kettle left on the fire.',
  },
  {
    id: 'jade-pike',
    name: 'Jade Pike',
    body: '#3f9e6e', belly: '#cfe8c9', fin: '#2b7350', mark: '#1d4f37',
    shape: 'pike', length: 1.25,
    weightKg: [0.8, 3.6], valuePerKg: 52,
    spots: { shallows: 3, dock: 1, channel: 4 },
    hours: { dawn: 2, noon: 4, dusk: 3, night: 1 },
    fight: 0.8, rarity: 3,
    blurb: 'A green torpedo that waits in the weed.',
  },
  {
    id: 'lantern-catfish',
    name: 'Lantern Catfish',
    body: '#2e4a7a', belly: '#93a9c9', fin: '#1e3357', mark: '#ffd98a',
    shape: 'catfish', length: 1.1,
    weightKg: [0.9, 4.2], valuePerKg: 58,
    spots: { shallows: 1, dock: 5, channel: 2 },
    hours: { dawn: 1, noon: 1, dusk: 4, night: 5 },
    fight: 0.7, rarity: 3,
    blurb: 'Whiskers glow faintly under the dock lamps.',
  },
  {
    id: 'star-eel',
    name: 'Star Eel',
    body: '#6b4fa1', belly: '#c9b8e8', fin: '#4c3578', mark: '#ffe9a8',
    shape: 'eel', length: 1.35,
    weightKg: [0.6, 2.8], valuePerKg: 74,
    spots: { shallows: 1, dock: 2, channel: 5 },
    hours: { dawn: 1, noon: 1, dusk: 3, night: 5 },
    fight: 0.9, rarity: 4,
    blurb: 'Violet, star-dusted, and strong for its size.',
  },
  {
    id: 'emberfin-king',
    name: 'Emberfin King',
    body: '#d93b2b', belly: '#ffc46b', fin: '#ffb02e', mark: '#7e1408',
    shape: 'king', length: 1.5,
    weightKg: [2.4, 6.5], valuePerKg: 96,
    spots: { shallows: 1, dock: 2, channel: 4 },
    hours: { dawn: 5, noon: 1, dusk: 5, night: 2 },
    fight: 1.15, rarity: 6,
    blurb: 'The cove legend. Gold fins, furnace heart.',
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Weighted draw: where you stand, what hour it is, how far you cast and
// how good your lure is all bend the odds. Deep casts and fine lures
// pull the rare, heavy fish up the table.
export function pickSpecies(rng, spotId, hourId, castDepth, lureLevel) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    let w = (s.spots[spotId] || 1) * (s.hours[hourId] || 1);
    w *= Math.pow(1.55, (s.rarity - 1) * castDepth);
    w *= 1 + (lureLevel - 1) * 0.16 * s.rarity;
    if (s.id === 'emberfin-king') w *= 0.14 + castDepth * 0.3;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

// A caught fish: weight skewed toward the small end, value from weight
// with a bonus when the fish is near its species maximum.
export function rollCatch(rng, species) {
  const [lo, hi] = species.weightKg;
  const t = Math.pow(rng(), 1.6);
  const weight = lo + (hi - lo) * t;
  const trophy = t > 0.85 ? 1.5 : 1;
  const value = Math.max(3, Math.round(weight * species.valuePerKg * trophy));
  return { speciesId: species.id, name: species.name, weight, value, trophy: t > 0.85 };
}
