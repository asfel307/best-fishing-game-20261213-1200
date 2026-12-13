// Casting and the bite: hold to charge the power meter, release to throw,
// then read the bobber. Small nibbles tease first; the real bite sinks the
// bobber with a ripple and a short hook window. Mashing early scares the fish.

import { VIEW, clamp, lerp, gearTier, MINUTES_PER_CAST } from './config-species.js';
import { spotById, pickBitingSpecies, rollIndividual } from './spots-and-time.js';
import { Sound } from './sound.js';

export function setMessage(state, text, sub = '', seconds = 2.6) {
  state.message = { text, sub, until: state.time + seconds };
}

export function beginPowerCharge(state) {
  if (state.phase !== 'aim') return;
  state.phase = 'power';
  state.power = 0;
  state.powerDir = 1;
}

export function updatePowerCharge(state, dt) {
  if (state.phase !== 'power') return;
  state.power += state.powerDir * dt * 1.15;
  if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
  if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
}

// The sweet spot on the meter throws farthest; overcharging splashes short.
export function castDistanceForPower(power, rodReach) {
  const sweet = 1 - Math.abs(power - 0.82) * 0.55;
  return clamp(0.18 + power * sweet * rodReach, 0.15, 1.05);
}

export function releaseCast(state) {
  if (state.phase !== 'power') return;
  const rod = gearTier(state, 'rod');
  const reach = castDistanceForPower(state.power, rod.castReach);
  const landX = VIEW.dockX + 150 + reach * 780;
  state.cast = {
    t: 0, duration: 0.55 + reach * 0.5,
    fromX: VIEW.rodTipX, fromY: VIEW.rodTipY,
    landX, x: VIEW.rodTipX, y: VIEW.rodTipY,
    depthBand: clamp(reach * spotById(state.spotId).depth + 0.12, 0.1, 1),
  };
  state.phase = 'casting';
  state.minutes += MINUTES_PER_CAST;
  Sound.castWhoosh();
}

export function updateCastFlight(state, dt) {
  const cast = state.cast;
  if (!cast) return;
  cast.t += dt;
  const t = clamp(cast.t / cast.duration, 0, 1);
  cast.x = lerp(cast.fromX, cast.landX, t);
  const arc = Math.sin(t * Math.PI) * (120 + state.power * 90);
  cast.y = lerp(cast.fromY, VIEW.surfaceY, t) - arc;
  if (t >= 1) {
    state.bobber = { x: cast.landX, y: VIEW.surfaceY };
    addRipple(state, cast.landX, VIEW.surfaceY, 26);
    Sound.bobberPlop();
    startWaitingForBite(state);
  }
}

export function addRipple(state, x, y, radius) {
  state.ripples.push({ x, y, radius, born: state.time });
  if (state.ripples.length > 24) state.ripples.shift();
}

// Waiting: a fish is chosen by spot, time, depth and lure, then it circles in.
// Nibbles dip the bobber a little; only the full sink is the hook moment.
export function startWaitingForBite(state) {
  state.phase = 'waiting';
  state.lureAttraction = gearTier(state, 'lure').attraction;
  const species = pickBitingSpecies(state, state.rng);
  state.pendingFish = rollIndividual(species, state.rng);
  state.biteIn = 2.2 + state.rng() * 4.5 / Math.sqrt(state.lureAttraction);
  state.nibbleIn = 0.8 + state.rng() * 1.4;
  state.bobberDip = 0;
  setMessage(state, 'Waiting for a bite...', 'Watch the bobber. Hook only when it sinks.', 2.2);
}

export function updateWaiting(state, dt) {
  state.bobberDip = Math.max(0, state.bobberDip - dt * 2.2);
  state.nibbleIn -= dt;
  if (state.nibbleIn <= 0 && state.biteIn > 0.7) {
    state.nibbleIn = 0.9 + state.rng() * 1.6;
    state.bobberDip = 0.45;
    addRipple(state, state.bobber.x, VIEW.surfaceY, 14);
    Sound.nibble();
  }
  state.biteIn -= dt;
  if (state.biteIn <= 0) triggerBite(state);
}

export function triggerBite(state) {
  state.phase = 'bite';
  state.biteWindow = 0.95;               // seconds to set the hook
  state.bobberDip = 1;
  addRipple(state, state.bobber.x, VIEW.surfaceY, 44);
  addRipple(state, state.bobber.x, VIEW.surfaceY, 24);
  Sound.biteAlert();
  setMessage(state, 'BITE!', 'Press SPACE or click NOW to set the hook', 1.1);
}

export function updateBiteWindow(state, dt) {
  state.bobberDip = 1;
  state.biteWindow -= dt;
  if (state.biteWindow <= 0) {
    state.phase = 'aim';
    state.pendingFish = null;
    setMessage(state, 'It slipped away...', 'Hook the moment the bobber sinks.', 2.4);
  }
}

// Returns true when the hook sets and the reel fight should begin.
export function tryHook(state) {
  if (state.phase === 'waiting') {
    state.phase = 'aim';
    state.pendingFish = null;
    setMessage(state, 'Too soon!', 'That was only a nibble. The fish is gone.', 2.4);
    return false;
  }
  if (state.phase !== 'bite') return false;
  Sound.hookSet();
  Sound.splash();
  return true;
}

export function cancelToAim(state, text, sub) {
  state.phase = 'aim';
  state.pendingFish = null;
  state.hooked = null;
  if (text) setMessage(state, text, sub || '', 2.8);
}
