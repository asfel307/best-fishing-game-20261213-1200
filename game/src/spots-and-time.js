// Fishing spots around the lake and the day cycle. Spot depth, cover and the
// time of day together decide which species are feeding and how fast they bite.

import { SPECIES, DAY_START_MINUTES, DAY_END_MINUTES, clamp } from './config-species.js';

export const SPOTS = [
  { id: 'dock', name: 'Old Dock', depthLabel: 'Shallow shelf, 3 m', depth: 0.35,
    blurb: 'Perch and minnows under the planks. Easy first casts.',
    skyTint: '#f7c98b', waterTop: '#4d97a8', waterDeep: '#1d5a6e' },
  { id: 'reed', name: 'Reed Bay', depthLabel: 'Weedy bay, 5 m', depth: 0.55,
    blurb: 'Carp and koi drift between the reeds at midday.',
    skyTint: '#f2d49b', waterTop: '#4f9a8a', waterDeep: '#1c5c50' },
  { id: 'deep', name: 'Deep Rocks', depthLabel: 'Cold drop-off, 14 m', depth: 0.95,
    blurb: 'Catfish, salmon and the Crown Sturgeon hold here.',
    skyTint: '#e8b98a', waterTop: '#3d84a0', waterDeep: '#123c56' },
  { id: 'mouth', name: 'River Mouth', depthLabel: 'Moving water, 7 m', depth: 0.7,
    blurb: 'Trout ride the inflow at dawn. Current pulls the bobber.',
    skyTint: '#f7cf9e', waterTop: '#549aae', waterDeep: '#1a5468' },
];

export const PHASES = [
  { id: 'dawn', name: 'Dawn', until: 8 * 60, sunT: 0.12, sky: ['#f9c784', '#f6e3c0'], light: 0.85 },
  { id: 'morning', name: 'Morning', until: 11 * 60 + 30, sunT: 0.38, sky: ['#a8d4e8', '#e6f2e4'], light: 1 },
  { id: 'midday', name: 'Midday', until: 16 * 60, sunT: 0.62, sky: ['#8ec8e8', '#dff0e8'], light: 1 },
  { id: 'dusk', name: 'Dusk', until: DAY_END_MINUTES + 1, sunT: 0.92, sky: ['#f2a56b', '#f7d9b0'], light: 0.8 },
];

export function spotById(id) { return SPOTS.find((s) => s.id === id); }

export function phaseAt(minutes) {
  for (const phase of PHASES) if (minutes < phase.until) return phase;
  return PHASES[PHASES.length - 1];
}

export function dayProgress(minutes) {
  return clamp((minutes - DAY_START_MINUTES) / (DAY_END_MINUTES - DAY_START_MINUTES), 0, 1);
}

// Which species can bite right now, and how strongly each is drawn to the bobber.
// Cast distance matters: far casts reach the deep band of the spot.
export function activeSpeciesWeights(state) {
  const phase = phaseAt(state.minutes).id;
  const castDepth = state.cast ? state.cast.depthBand : 0.4;
  const lure = state.lureAttraction || 1;
  const rows = [];
  for (const fish of SPECIES) {
    if (!fish.spots.includes(state.spotId)) continue;
    const inPhase = fish.phases.includes(phase);
    let weight = inPhase ? 1 : 0.12;                    // off hours: a rare stray
    const bandMid = (fish.depth[0] + fish.depth[1]) / 2;
    weight *= 1.25 - Math.abs(bandMid - castDepth);     // depth match rewards reading the spot
    const rarityBase = { common: 3.2, uncommon: 1.7, rare: 0.65, legendary: 0.16 }[fish.rarity];
    weight *= rarityBase;
    if (fish.rarity === 'rare' || fish.rarity === 'legendary') weight *= lure;
    if (fish.rarity === 'common') weight /= Math.sqrt(lure); // better lures thin out the small fry
    rows.push({ fish, weight: Math.max(0.01, weight) });
  }
  return rows;
}

export function pickBitingSpecies(state, rng) {
  const rows = activeSpeciesWeights(state);
  let total = 0;
  for (const row of rows) total += row.weight;
  let roll = rng() * total;
  for (const row of rows) { roll -= row.weight; if (roll <= 0) return row.fish; }
  return rows[rows.length - 1].fish;
}

// Roll one individual fish: size skews small, price follows weight and rarity.
export function rollIndividual(species, rng) {
  const skew = Math.pow(rng(), 1.6);
  const weightKg = species.weightKg[0] + (species.weightKg[1] - species.weightKg[0]) * skew;
  const lengthCm = species.lengthCm[0] + (species.lengthCm[1] - species.lengthCm[0]) * skew;
  const value = Math.max(2, Math.round(weightKg * species.pricePerKg));
  return { species, weightKg, lengthCm, value, sizeT: skew };
}
