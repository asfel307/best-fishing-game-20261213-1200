// Dawnline Lake: shared constants, the fish species table, and the gear catalog.
// Every species carries its own look (body colors, pattern, shape), its size and
// price range, where and when it feeds, and how it fights once hooked.

export const VIEW = { width: 1280, height: 800, surfaceY: 348, dockX: 238, rodTipX: 318, rodTipY: 268 };
export const DAY_START_MINUTES = 5 * 60 + 30;   // first light, 05:30
export const DAY_END_MINUTES = 19 * 60 + 30;    // last light, 19:30
export const MINUTES_PER_CAST = 14;             // one cast and wait costs lake time
export const QUEST_GOAL_COINS = 900;            // the day target shown in the HUD

// pattern: how the body is painted. fight: how it behaves on the line.
// spots and phases list where the species is active; depth is its swim band.
export const SPECIES = [
  { id: 'minnow', name: 'Silver Minnow', rarity: 'common', pattern: 'plain', fight: 'steady',
    body: '#c8d6da', belly: '#eef4f2', fin: '#8fb0b8', accent: '#5d8894',
    lengthCm: [9, 16], weightKg: [0.05, 0.22], pricePerKg: 60, strength: 0.25, depth: [0.12, 0.3],
    spots: ['dock', 'reed', 'mouth'], phases: ['dawn', 'morning', 'midday', 'dusk'] },
  { id: 'perch', name: 'Sun Perch', rarity: 'common', pattern: 'stripes', fight: 'steady',
    body: '#e8a33d', belly: '#f7ddae', fin: '#c96f2e', accent: '#7a4a21',
    lengthCm: [18, 32], weightKg: [0.3, 1.1], pricePerKg: 90, strength: 0.45, depth: [0.2, 0.45],
    spots: ['dock', 'reed'], phases: ['dawn', 'morning', 'dusk'] },
  { id: 'carp', name: 'Reed Carp', rarity: 'common', pattern: 'scales', fight: 'diver',
    body: '#b98a4a', belly: '#e6cf9e', fin: '#8a6535', accent: '#6e4f27',
    lengthCm: [30, 58], weightKg: [1.2, 4.6], pricePerKg: 70, strength: 0.7, depth: [0.55, 0.85],
    spots: ['reed', 'mouth'], phases: ['morning', 'midday', 'dusk'] },
  { id: 'bass', name: 'Stone Bass', rarity: 'uncommon', pattern: 'plain', fight: 'runner',
    body: '#6d8a6a', belly: '#cfd8bd', fin: '#4c6a52', accent: '#33473a',
    lengthCm: [28, 50], weightKg: [0.9, 3.4], pricePerKg: 130, strength: 0.85, depth: [0.35, 0.65],
    spots: ['dock', 'deep', 'mouth'], phases: ['dawn', 'dusk'] },
  { id: 'trout', name: 'Mist Trout', rarity: 'uncommon', pattern: 'spots', fight: 'jumper',
    body: '#7fa8b8', belly: '#e8e2d4', fin: '#5d8894', accent: '#d97b8c',
    lengthCm: [26, 48], weightKg: [0.7, 2.8], pricePerKg: 180, strength: 0.8, depth: [0.25, 0.55],
    spots: ['mouth', 'deep'], phases: ['dawn', 'morning'] },
  { id: 'koi', name: 'Ember Koi', rarity: 'uncommon', pattern: 'patches', fight: 'steady',
    body: '#f2ead8', belly: '#fbf6ea', fin: '#e08a4c', accent: '#d95f33',
    lengthCm: [32, 55], weightKg: [1.4, 4.2], pricePerKg: 210, strength: 0.65, depth: [0.3, 0.6],
    spots: ['reed', 'dock'], phases: ['midday', 'dusk'] },
  { id: 'catfish', name: 'Deep Catfish', rarity: 'rare', pattern: 'whiskers', fight: 'diver',
    body: '#4c5a68', belly: '#93a3ad', fin: '#37434e', accent: '#232c34',
    lengthCm: [45, 85], weightKg: [2.5, 9.5], pricePerKg: 150, strength: 1.15, depth: [0.7, 0.95],
    spots: ['deep', 'mouth'], phases: ['dusk', 'midday'] },
  { id: 'salmon', name: 'Frost Salmon', rarity: 'rare', pattern: 'spots', fight: 'runner',
    body: '#a8bfc4', belly: '#f0e6da', fin: '#7d9aa2', accent: '#c96a5e',
    lengthCm: [48, 80], weightKg: [2.2, 7.8], pricePerKg: 260, strength: 1.1, depth: [0.3, 0.6],
    spots: ['deep', 'mouth'], phases: ['dawn', 'morning'] },
  { id: 'eel', name: 'Moon Eel', rarity: 'rare', pattern: 'eel', fight: 'thrash',
    body: '#5a6e8a', belly: '#b9c4d4', fin: '#42536c', accent: '#d9e2ee',
    lengthCm: [55, 95], weightKg: [1.0, 3.6], pricePerKg: 300, strength: 0.95, depth: [0.6, 0.9],
    spots: ['deep', 'reed'], phases: ['dusk'] },
  { id: 'sturgeon', name: 'Crown Sturgeon', rarity: 'legendary', pattern: 'plates', fight: 'thrash',
    body: '#8a7d5c', belly: '#d8cbaa', fin: '#6e6247', accent: '#e8c95e',
    lengthCm: [80, 140], weightKg: [8, 24], pricePerKg: 420, strength: 1.45, depth: [0.65, 0.95],
    spots: ['deep'], phases: ['dawn', 'dusk'] },
];

export const RARITY_COLORS = { common: '#bfe3c8', uncommon: '#9fd4e8', rare: '#d9b8f2', legendary: '#ffd95e' };

// Gear has three tracks. Rods throw farther, line holds more tension,
// lures pull better fish toward the bobber and calm the first surge.
export const GEAR_TRACKS = [
  { id: 'rod', label: 'Rod', tiers: [
    { name: 'Willow Rod', price: 0, castReach: 0.78, note: 'Short, honest casts' },
    { name: 'Bamboo Rod', price: 160, castReach: 0.92, note: 'Reach the far shelf' },
    { name: 'Carbon Rod', price: 420, castReach: 1.08, note: 'Full lake range' },
  ] },
  { id: 'line', label: 'Line', tiers: [
    { name: 'Cotton Line', price: 0, tensionLimit: 1.0, note: 'Snaps under big fish' },
    { name: 'Braided Line', price: 140, tensionLimit: 1.35, note: 'Hold through surges' },
    { name: 'Steel Leader', price: 380, tensionLimit: 1.75, note: 'Built for sturgeon' },
  ] },
  { id: 'lure', label: 'Lure', tiers: [
    { name: 'Bread Crust', price: 0, attraction: 1.0, note: 'Minnows love it' },
    { name: 'Copper Spoon', price: 180, attraction: 1.45, note: 'Draws bass and trout' },
    { name: 'Glow Minnow', price: 460, attraction: 2.0, note: 'Rare fish notice it' },
  ] },
];

export function speciesById(id) { return SPECIES.find((s) => s.id === id); }
export function gearTier(state, trackId) {
  const track = GEAR_TRACKS.find((t) => t.id === trackId);
  return track.tiers[state.gear[trackId]];
}
export function formatClock(minutes) {
  const h = Math.floor(minutes / 60), m = Math.floor(minutes % 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}
export function lerp(a, b, t) { return a + (b - a) * t; }
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
