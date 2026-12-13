// The reel fight: hold to reel in, release to give line. Tension must stay in
// the green band. Full tension snaps the line, long slack lets the fish shake
// free, and each species fights with its own surge pattern.

import { VIEW, clamp, gearTier } from './config-species.js';
import { Sound } from './sound.js';

export function startReelFight(state) {
  const fish = state.pendingFish;
  state.hooked = fish;
  state.pendingFish = null;
  state.phase = 'reeling';
  state.reelDistance = clamp((state.bobber.x - VIEW.dockX) / 780, 0.25, 1); // 1 far, 0 landed
  state.tension = 0.32;
  state.slackTime = 0;
  state.fightTime = 0;
  state.surgeIn = 1.1 + state.rng() * 1.2;
  state.surgeLeft = 0;
  state.fishPos = { x: state.bobber.x, y: VIEW.surfaceY + 70, angle: 0, jump: 0 };
  state.reelClickIn = 0;
}

export function tensionLimit(state) {
  return gearTier(state, 'line').tensionLimit;
}

// How hard the fish pulls right now, by fight pattern and surge state.
export function fishPullStrength(state) {
  const fish = state.hooked;
  if (!fish) return 0;
  const base = 0.16 + fish.species.strength * 0.17;
  const pattern = fish.species.fight;
  let pull = base;
  if (state.surgeLeft > 0) {
    if (pattern === 'runner') pull = base * 2.5;        // long fast run away
    else if (pattern === 'diver') pull = base * 2.1;    // heads for the bottom
    else if (pattern === 'jumper') pull = base * 1.9;   // leaps, tension spikes
    else if (pattern === 'thrash') pull = base * (1.6 + Math.sin(state.fightTime * 14) * 0.9);
    else pull = base * 1.6;
  } else if (pattern === 'thrash') {
    pull = base * (1 + Math.sin(state.fightTime * 6) * 0.35);
  }
  return pull;
}

export function updateReelFight(state, dt, holding) {
  const fish = state.hooked;
  if (!fish) return null;
  state.fightTime += dt;

  // Surge scheduling: stronger fish surge more often.
  state.surgeIn -= dt;
  if (state.surgeIn <= 0 && state.surgeLeft <= 0) {
    state.surgeLeft = 0.7 + state.rng() * 0.8;
    state.surgeIn = Math.max(0.9, 2.6 - fish.species.strength) + state.rng() * 1.4;
    if (fish.species.fight === 'jumper') state.fishPos.jump = 1;
    Sound.splash();
  }
  if (state.surgeLeft > 0) state.surgeLeft -= dt;

  const pull = fishPullStrength(state);
  const limit = tensionLimit(state);

  if (holding) {
    state.tension += (0.42 + pull) * dt;
    // Reeling gains line only while tension is healthy, not while it screams.
    const gain = state.tension < 0.78 * limit ? 0.115 : 0.045;
    state.reelDistance -= gain * dt * (1.15 - fish.species.strength * 0.3);
    state.reelClickIn -= dt;
    if (state.reelClickIn <= 0) { state.reelClickIn = 0.09; Sound.reelClick(); }
  } else {
    state.tension -= 0.55 * dt;
    state.reelDistance += pull * 0.055 * dt;            // the fish takes line back
  }
  state.tension = clamp(state.tension, 0, limit * 1.15);

  // Slack line for too long and the hook shakes out.
  if (state.tension < 0.1) state.slackTime += dt; else state.slackTime = Math.max(0, state.slackTime - dt * 2);

  updateHookedFishPosition(state, dt);

  if (state.tension >= limit) { Sound.lineSnap(); return 'snapped'; }
  if (state.slackTime > 2.4) return 'escaped';
  if (state.reelDistance <= 0.02) return 'landed';
  return null;
}

export function updateHookedFishPosition(state, dt) {
  const fish = state.hooked;
  const pos = state.fishPos;
  const targetX = VIEW.dockX + 90 + state.reelDistance * 740;
  pos.x += (targetX - pos.x) * Math.min(1, dt * 3.2);
  const depthBand = fish.species.depth[1];
  let targetY = VIEW.surfaceY + 46 + depthBand * 240;
  if (fish.species.fight === 'diver' && state.surgeLeft > 0) targetY += 90;
  if (pos.jump > 0) {
    pos.jump = Math.max(0, pos.jump - dt * 1.5);
    targetY = VIEW.surfaceY - Math.sin((1 - pos.jump) * Math.PI) * 120;
  }
  pos.y += (targetY - pos.y) * Math.min(1, dt * 4);
  pos.angle = Math.sin(state.fightTime * 7) * 0.16 - state.tension * 0.12;
}

// Tension as a 0..1 fraction of the line limit, for the HUD bar.
export function tensionFraction(state) {
  return clamp(state.tension / tensionLimit(state), 0, 1);
}
