// Dawnline Lake: one day of fishing on a mountain lake, dawn to dusk.
// This file wires the pieces together: game state, input, the frame loop,
// scene composition, and the deterministic screenshot setups (?shot=...).

import { VIEW, DAY_START_MINUTES, DAY_END_MINUTES, speciesById, clamp } from './config-species.js';
import { SPOTS, spotById } from './spots-and-time.js';
import { beginPowerCharge, updatePowerCharge, releaseCast, updateCastFlight, updateWaiting,
  updateBiteWindow, tryHook, cancelToAim, setMessage, addRipple } from './cast-and-bite.js';
import { startReelFight, updateReelFight } from './reel-tension.js';
import { recordCatch, buyGear } from './catch-log-shop.js';
import { drawSkyAndMountains, drawWaterBody, drawDockAndAngler } from './render-water-sky.js';
import { drawFish, fishPixelLength } from './render-fish.js';
import { drawTopHud, drawBottomBar, drawPowerMeter, drawTensionBar, drawLineBobberRipples,
  drawMessageBanner, drawCaughtCard, drawLogShopPanel, drawHelpPanel, drawPauseAndDayEnd } from './hud-panels.js';
import { Sound } from './sound.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

// Small seeded random so screenshot setups and test runs repeat exactly.
function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function freshState(seed) {
  return {
    rng: makeRng(seed), time: 0, frozen: false,
    minutes: DAY_START_MINUTES, coins: 40, dayValue: 0, caughtCount: 0,
    spotId: 'dock', spotName: 'Old Dock', gear: { rod: 0, line: 0, lure: 0 },
    phase: 'aim', overlay: null, power: 0, powerDir: 1, holding: false,
    cast: null, bobber: null, bobberDip: 0, biteIn: 0, nibbleIn: 0, biteWindow: 0,
    pendingFish: null, hooked: null, fishPos: null, tension: 0, slackTime: 0,
    reelDistance: 0, fightTime: 0, surgeIn: 0, surgeLeft: 0, reelClickIn: 0,
    lureAttraction: 1, log: [], lastCatch: null, bestWeightKg: 0, bestCatchName: '',
    message: null, ripples: [], splashes: [], buttons: [], rodTip: { x: VIEW.rodTipX, y: VIEW.rodTipY },
    ambient: makeAmbientFish(makeRng(seed + 7)),
  };
}

// Background fish drifting in the visible water, so the lake feels alive and
// the player can read which species hold at this spot.
function makeAmbientFish(rng) {
  const ids = ['minnow', 'perch', 'carp', 'bass', 'trout', 'koi', 'minnow', 'perch'];
  return ids.map((id, i) => ({
    species: speciesById(id),
    x: 380 + rng() * 820, y: 420 + rng() * 260,
    dir: i % 2 ? -1 : 1, speed: 14 + rng() * 26, len: 52 + rng() * 70, phase: rng() * 9,
  }));
}

let state = freshState(Number(params.get('seed') || 1));

function splashAt(x, y, count = 22) {
  for (let i = 0; i < count; i++) {
    state.splashes.push({
      x, y, vx: (state.rng() - 0.5) * 260, vy: -90 - state.rng() * 190,
      born: state.time, life: 0.55 + state.rng() * 0.4,
    });
  }
}

function changeSpot(spotId) {
  if (!['aim', 'caught'].includes(state.phase) || state.overlay) {
    setMessage(state, 'Finish this cast first', 'Spots change between casts.', 2);
    return;
  }
  state.spotId = spotId;
  state.spotName = spotById(spotId).name;
  state.phase = 'aim';
  state.minutes += 8;
  setMessage(state, spotById(spotId).name, spotById(spotId).depthLabel + '. ' + spotById(spotId).blurb, 3.2);
}

function pressAction() {
  Sound.unlock();
  if (state.overlay === 'dayend') return;
  if (state.overlay) { state.overlay = null; return; }
  if (state.phase === 'aim') beginPowerCharge(state);
  else if (state.phase === 'waiting' || state.phase === 'bite') {
    if (tryHook(state)) {
      startReelFight(state);
      splashAt(state.fishPos.x, VIEW.surfaceY, 26);
      setMessage(state, 'Hooked a ' + state.hooked.species.name + '!',
        'Hold to reel. Release before the red zone.', 2.4);
    }
  } else if (state.phase === 'reeling') state.holding = true;
  else if (state.phase === 'caught') { state.phase = 'aim'; checkDayEnd(); }
}

function releaseAction() {
  if (state.phase === 'power') releaseCast(state);
  if (state.phase === 'reeling') state.holding = false;
}

function checkDayEnd() {
  if (state.minutes >= DAY_END_MINUTES && ['aim', 'caught'].includes(state.phase)) {
    state.overlay = 'dayend';
    state.phase = 'aim';
  }
}

function update(dt) {
  if (state.frozen || state.overlay) return;
  state.time += dt;
  state.minutes += dt * 0.22;
  for (const fish of state.ambient) {
    fish.x += fish.dir * fish.speed * dt;
    fish.y += Math.sin(state.time * 1.4 + fish.phase) * 7 * dt;
    if (fish.x > 1240) fish.dir = -1;
    if (fish.x < 330) fish.dir = 1;
  }
  state.ripples = state.ripples.filter((r) => state.time - r.born < 1.7);
  state.splashes = state.splashes.filter((p) => state.time - p.born < p.life);

  if (state.phase === 'power') updatePowerCharge(state, dt);
  else if (state.phase === 'casting') updateCastFlight(state, dt);
  else if (state.phase === 'waiting') updateWaiting(state, dt);
  else if (state.phase === 'bite') updateBiteWindow(state, dt);
  else if (state.phase === 'reeling') {
    const outcome = updateReelFight(state, dt, state.holding);
    if (state.surgeLeft > 0 && state.rng() < dt * 7) splashAt(state.fishPos.x, VIEW.surfaceY, 8);
    if (outcome === 'landed') {
      const fish = state.hooked;
      state.lastCatch = fish;
      recordCatch(state, fish);
      state.hooked = null;
      state.phase = 'caught';
      splashAt(330, VIEW.surfaceY, 30);
      setMessage(state, fish.species.name + ' landed!',
        fish.weightKg.toFixed(2) + ' kg, sold for ' + fish.value + ' coins.', 3);
    } else if (outcome === 'snapped') {
      cancelToAim(state, 'The line snapped!', 'Release earlier in the red zone, or buy stronger line (L).');
    } else if (outcome === 'escaped') {
      cancelToAim(state, 'It shook free...', 'Slack line for too long loses the fish.');
    }
  }
  if (state.phase === 'aim') checkDayEnd();
}

function drawSplashes() {
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const p of state.splashes) {
    const age = state.time - p.born;
    const x = p.x + p.vx * age;
    const y = p.y + p.vy * age + 430 * age * age;
    ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawSceneFish() {
  for (const fish of state.ambient) {
    drawFish(ctx, fish.species, fish.x, fish.y, fish.len, 0, fish.dir,
      state.time * 5 + fish.phase, 0.55);
  }
  // The fish eyeing the bobber, visible under the surface as it closes in.
  if ((state.phase === 'waiting' || state.phase === 'bite') && state.pendingFish && state.bobber) {
    const fish = state.pendingFish;
    const close = state.phase === 'bite' ? 0 : clamp(state.biteIn / 6, 0, 1) * 150;
    const x = state.bobber.x - 70 - close;
    const y = VIEW.surfaceY + 74 + Math.sin(state.time * 3) * 8;
    drawFish(ctx, fish.species, x, y, fishPixelLength(fish), -0.22, 1, state.time * 7);
  }
  if (state.phase === 'reeling' && state.hooked && state.fishPos) {
    const fish = state.hooked;
    drawFish(ctx, fish.species, state.fishPos.x, state.fishPos.y,
      fishPixelLength(fish, 1.12), state.fishPos.angle, -1, state.time * 11);
    if (state.fishPos.y < VIEW.surfaceY) splashAtOnce(state.fishPos.x);
  }
  if (state.phase === 'caught' && state.lastCatch) {
    drawFish(ctx, state.lastCatch.species, 400, 330, fishPixelLength(state.lastCatch, 0.9),
      -0.5, -1, state.time * 9);
  }
}

let lastCoverSplash = -1;
function splashAtOnce(x) {
  if (state.frozen) {
    if (lastCoverSplash === state.time) return;
    lastCoverSplash = state.time;
    for (let i = 0; i < 26; i++) {
      state.splashes.push({ x: x + (state.rng() - 0.5) * 130, y: VIEW.surfaceY,
        vx: 0, vy: 0, born: state.time - state.rng() * 0.3, life: 2 });
    }
    // Pre-age the drops so a frozen frame shows them mid-flight.
    for (const p of state.splashes) { p.vx = (state.rng() - 0.5) * 200; p.vy = -160 - state.rng() * 140; }
  }
}

function render() {
  state.buttons = [];
  drawSkyAndMountains(ctx, state);
  drawWaterBody(ctx, state);
  drawSceneFish();
  drawDockAndAngler(ctx, state);
  drawLineBobberRipples(ctx, state);
  drawSplashes();
  drawTopHud(ctx, state);
  drawBottomBar(ctx, state);
  drawPowerMeter(ctx, state);
  drawTensionBar(ctx, state);
  drawMessageBanner(ctx, state);
  drawCaughtCard(ctx, state);
  drawLogShopPanel(ctx, state);
  drawHelpPanel(ctx, state);
  drawPauseAndDayEnd(ctx, state);
}

// ---- Input ---------------------------------------------------------------
window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'enter') { event.preventDefault(); pressAction(); }
  else if (key >= '1' && key <= '4') changeSpot(SPOTS[Number(key) - 1].id);
  else if (key === 'l') state.overlay = state.overlay === 'logshop' ? null : 'logshop';
  else if (key === 'h') state.overlay = state.overlay === 'help' ? null : 'help';
  else if (key === 'p') state.overlay = state.overlay === 'pause' ? null : 'pause';
  else if (key === 'm') setMessage(state, Sound.toggleMute() ? 'Sound off' : 'Sound on', '', 1.4);
  else if (key === 'r') { state = freshState(Number(params.get('seed') || 1)); setMessage(state, 'A new dawn at Dawnline Lake', 'Reach 900 coins before 19:30.', 3); }
  else if (key === 'escape') state.overlay = null;
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ' || event.key === 'Enter') releaseAction();
});

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * VIEW.width / rect.width,
    y: (event.clientY - rect.top) * VIEW.height / rect.height,
  };
}

canvas.addEventListener('mousedown', (event) => {
  const p = canvasPoint(event);
  const hit = [...state.buttons].reverse().find((b) =>
    p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) { handleButton(hit.id); return; }
  pressAction();
});
window.addEventListener('mouseup', releaseAction);

function handleButton(id) {
  Sound.unlock();
  if (id.startsWith('spot:')) changeSpot(id.slice(5));
  else if (id === 'logshop') state.overlay = state.overlay === 'logshop' ? null : 'logshop';
  else if (id === 'help') state.overlay = state.overlay === 'help' ? null : 'help';
  else if (id === 'restart') { state = freshState(1); }
  else if (id.startsWith('buy:')) {
    const result = buyGear(state, id.slice(4));
    setMessage(state, result.ok ? 'Gear upgraded' : 'Cannot buy yet', result.reason, 2.6);
    if (result.ok) state.overlay = 'logshop';
  }
}

// ---- Deterministic screenshot setups --------------------------------------
function seedRichDay() {
  state.coins = 685;
  state.dayValue = 812;
  state.caughtCount = 7;
  state.gear = { rod: 1, line: 1, lure: 1 };
  state.bestWeightKg = 6.4;
  state.bestCatchName = 'Frost Salmon';
  const rows = [
    ['salmon', 6.4, 74, 1664, '06:12'], ['trout', 2.1, 41, 378, '06:48'],
    ['bass', 2.8, 44, 364, '07:20'], ['perch', 0.9, 29, 81, '07:44'],
    ['koi', 3.2, 47, 672, '12:10'], ['carp', 3.9, 52, 273, '13:02'],
    ['minnow', 0.18, 15, 11, '13:30'],
  ];
  state.log = rows.map(([id, kg, cm, value, clock]) => ({
    speciesId: id, name: speciesById(id).name, rarity: speciesById(id).rarity,
    weightKg: kg, lengthCm: cm, value, spotName: 'Deep Rocks', clock,
  }));
  state.frozen = true;
  state.time = 12.4;
}

function setupShot(name) {
  seedRichDay();
  if (name === 'cover') {
    state.minutes = 6 * 60 + 35;
    state.spotId = 'deep'; state.spotName = 'Deep Rocks';
    state.phase = 'reeling';
    state.hooked = { species: speciesById('sturgeon'), weightKg: 11.8, lengthCm: 102, value: 4956, sizeT: 0.7 };
    state.fishPos = { x: 915, y: 274, angle: -0.36, jump: 0.6 };
    state.reelDistance = 0.62;
    state.tension = 0.92;
    state.fightTime = 6;
    addRipple(state, 915, VIEW.surfaceY, 60);
    addRipple(state, 885, VIEW.surfaceY, 34);
  } else if (name === 'bite') {
    state.minutes = 7 * 60 + 5;
    state.spotId = 'reed'; state.spotName = 'Reed Bay';
    state.phase = 'bite';
    state.bobber = { x: 880, y: VIEW.surfaceY };
    state.bobberDip = 1;
    state.biteWindow = 0.8;
    state.pendingFish = { species: speciesById('koi'), weightKg: 3.4, lengthCm: 49, value: 714, sizeT: 0.6 };
    addRipple(state, 880, VIEW.surfaceY, 52);
    addRipple(state, 880, VIEW.surfaceY, 30);
    setMessage(state, 'BITE!', 'Press SPACE or click NOW to set the hook', 99);
  } else if (name === 'reel') {
    state.minutes = 18 * 60 + 20;
    state.spotId = 'mouth'; state.spotName = 'River Mouth';
    state.phase = 'reeling';
    state.hooked = { species: speciesById('trout'), weightKg: 2.4, lengthCm: 44, value: 432, sizeT: 0.65 };
    state.fishPos = { x: 830, y: 452, angle: 0.18, jump: 0 };
    state.reelDistance = 0.55;
    state.tension = 0.78;
    state.fightTime = 4;
    state.surgeLeft = 0.5;
    addRipple(state, 830, VIEW.surfaceY, 40);
    setMessage(state, 'Mist Trout is running!', 'Release line before tension hits red.', 99);
  } else if (name === 'logshop') {
    state.minutes = 13 * 60 + 40;
    state.spotId = 'reed'; state.spotName = 'Reed Bay';
    state.phase = 'aim';
    state.overlay = 'logshop';
  }
  for (const ripple of state.ripples) ripple.born = state.time - 0.7;
}

const shot = params.get('shot');
if (shot) setupShot(shot);
else setMessage(state, 'Dawn at Dawnline Lake', 'Hold Space to cast. Reach 900 coins before 19:30.', 4.5);

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
