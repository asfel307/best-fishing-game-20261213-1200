// Catch bookkeeping, the day quest, and the gear shop. Landed fish are sold
// at once for coins, and coins buy the next rod, line or lure tier.

import { GEAR_TRACKS, QUEST_GOAL_COINS, formatClock } from './config-species.js';
import { Sound } from './sound.js';

export function recordCatch(state, individual) {
  const entry = {
    speciesId: individual.species.id,
    name: individual.species.name,
    rarity: individual.species.rarity,
    weightKg: individual.weightKg,
    lengthCm: individual.lengthCm,
    value: individual.value,
    spotName: state.spotName,
    clock: formatClock(state.minutes),
  };
  state.log.unshift(entry);
  state.coins += individual.value;
  state.dayValue += individual.value;
  state.caughtCount += 1;
  if (individual.weightKg > state.bestWeightKg) {
    state.bestWeightKg = individual.weightKg;
    state.bestCatchName = individual.species.name;
  }
  Sound.coin();
  return entry;
}

export function questStatus(state) {
  return {
    goal: QUEST_GOAL_COINS,
    earned: state.dayValue,
    done: state.dayValue >= QUEST_GOAL_COINS,
    label: 'Day target: earn ' + QUEST_GOAL_COINS + ' coins',
  };
}

export function nextGearOffer(state, trackId) {
  const track = GEAR_TRACKS.find((t) => t.id === trackId);
  const owned = state.gear[trackId];
  if (owned >= track.tiers.length - 1) return null;
  return { track, tier: track.tiers[owned + 1], tierIndex: owned + 1 };
}

export function buyGear(state, trackId) {
  const offer = nextGearOffer(state, trackId);
  if (!offer) return { ok: false, reason: 'Already the best ' + trackId + '.' };
  if (state.coins < offer.tier.price) {
    Sound.denied();
    return { ok: false, reason: 'Need ' + offer.tier.price + ' coins for the ' + offer.tier.name + '.' };
  }
  state.coins -= offer.tier.price;
  state.gear[trackId] = offer.tierIndex;
  Sound.buy();
  return { ok: true, reason: offer.tier.name + ' equipped. ' + offer.tier.note + '.' };
}

export function daySummary(state) {
  const quest = questStatus(state);
  return {
    caught: state.caughtCount,
    earned: state.dayValue,
    coinsLeft: state.coins,
    bestName: state.bestCatchName || 'none yet',
    bestWeightKg: state.bestWeightKg,
    questDone: quest.done,
    questGoal: quest.goal,
    verdict: quest.done
      ? 'Target reached. The lake keeper tips her hat to you.'
      : 'Short of the target. Tomorrow the dawn bite is yours.',
  };
}
