// Interface: top HUD, spot tabs, power and tension meters, message banner,
// and the panels (catch log with gear shop, help, pause, day summary, catch
// card). Panels sit over the sky and edges so the water stays visible.

import { VIEW, clamp, formatClock, gearTier, RARITY_COLORS, GEAR_TRACKS } from './config-species.js';
import { SPOTS, phaseAt, spotById } from './spots-and-time.js';
import { questStatus, nextGearOffer, daySummary } from './catch-log-shop.js';
import { tensionFraction } from './reel-tension.js';
import { roundRect } from './render-water-sky.js';
import { drawFish, fishPixelLength } from './render-fish.js';

const INK = '#17303c';
const PAPER = 'rgba(255,250,238,0.96)';

function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = weight + ' ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function button(ctx, state, id, x, y, w, h, label, active, size = 18) {
  state.buttons.push({ id, x, y, w, h });
  ctx.fillStyle = active ? '#e8a33d' : 'rgba(23,48,60,0.82)';
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, size, active ? INK : '#ffffff', 'center');
}

export function drawTopHud(ctx, state) {
  ctx.fillStyle = 'rgba(23,48,60,0.88)';
  ctx.fillRect(0, 0, VIEW.width, 62);
  text(ctx, 'DAWNLINE LAKE', 18, 32, 25, '#ffd95e');
  const phase = phaseAt(state.minutes);
  const items = [
    ['Coins', String(state.coins), '#ffd95e'],
    ['Caught', String(state.caughtCount), '#bfe3c8'],
    ['Time', formatClock(state.minutes) + ' ' + phase.name, '#ffffff'],
    ['Spot', spotById(state.spotId).name, '#9fd4e8'],
  ];
  let x = 300;
  for (const [label, value, color] of items) {
    text(ctx, label, x, 20, 15, 'rgba(255,255,255,0.65)');
    text(ctx, value, x, 44, 23, color);
    x += label === 'Time' ? 205 : label === 'Spot' ? 185 : 130;
  }
  const quest = questStatus(state);
  text(ctx, 'Day target ' + Math.min(quest.earned, quest.goal) + ' / ' + quest.goal, 1258, 20, 15, 'rgba(255,255,255,0.65)', 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  roundRect(ctx, 1058, 36, 200, 14, 7); ctx.fill();
  ctx.fillStyle = quest.done ? '#7dd87d' : '#e8a33d';
  roundRect(ctx, 1058, 36, 200 * clamp(quest.earned / quest.goal, 0, 1), 14, 7); ctx.fill();

  // Spot tabs and panel buttons over the sky, clear of the water.
  SPOTS.forEach((spot, i) => {
    button(ctx, state, 'spot:' + spot.id, 428 + i * 148, 72, 140, 40,
      (i + 1) + ' ' + spot.name, state.spotId === spot.id, 17);
  });
  button(ctx, state, 'logshop', 1032, 72, 150, 40, 'Log + Shop (L)', state.overlay === 'logshop', 17);
  button(ctx, state, 'help', 1192, 72, 70, 40, 'Help', state.overlay === 'help', 17);
}

export function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(23,48,60,0.88)';
  ctx.fillRect(0, VIEW.height - 48, VIEW.width, 48);
  const hints = {
    aim: 'HOLD Space or mouse to charge the cast, release to throw. Keys 1-4 change spot.',
    power: 'Release in the gold zone for the longest cast!',
    casting: 'The bobber flies...',
    waiting: 'Wait for the bobber to SINK, then hook. Nibbles are a trap.',
    bite: 'BITE! Press Space or click NOW!',
    reeling: 'HOLD to reel, RELEASE when tension nears red. Slack line lets it escape.',
    caught: 'Press Space to cast again. L opens the log and shop.',
  };
  text(ctx, hints[state.phase] || '', 18, VIEW.height - 24, 20, '#ffffff');
  const gear = gearTier(state, 'rod').name + '  |  ' + gearTier(state, 'line').name + '  |  ' + gearTier(state, 'lure').name;
  text(ctx, gear, 1262, VIEW.height - 24, 17, '#9fd4e8', 'right');
}

export function drawPowerMeter(ctx, state) {
  if (state.overlay) return;
  if (state.phase !== 'power' && state.phase !== 'aim') return;
  const x = 430, y = 668, w = 460, h = 34;
  ctx.fillStyle = 'rgba(23,48,60,0.85)';
  roundRect(ctx, x - 14, y - 40, w + 28, h + 56, 14); ctx.fill();
  text(ctx, state.phase === 'power' ? 'CAST POWER' : 'Hold Space to cast', x + w / 2, y - 18, 20, '#ffffff', 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x, y, w, h, 9); ctx.fill();
  ctx.fillStyle = 'rgba(255,217,94,0.55)';           // sweet zone near 0.82
  ctx.fillRect(x + w * 0.72, y, w * 0.2, h);
  const p = state.phase === 'power' ? state.power : 0;
  ctx.fillStyle = p > 0.92 ? '#e85d4a' : '#7dd87d';
  if (p > 0.01) { roundRect(ctx, x, y, w * p, h, 9); ctx.fill(); }
  text(ctx, 'gold = longest cast', x + w / 2, y + h / 2 + 1, 16, INK, 'center');
}

export function drawTensionBar(ctx, state) {
  if (state.phase !== 'reeling' || !state.hooked) return;
  const x = 340, y = 650, w = 600, h = 36;
  ctx.fillStyle = 'rgba(23,48,60,0.88)';
  roundRect(ctx, x - 16, y - 74, w + 32, h + 96, 16); ctx.fill();
  const fish = state.hooked;
  text(ctx, fish.species.name + ' on the line!', x + w / 2, y - 50, 26, '#ffd95e', 'center');
  text(ctx, 'LINE TENSION', x, y - 20, 16, 'rgba(255,255,255,0.75)');
  text(ctx, state.slackTime > 0.6 ? 'TOO SLACK! Reel!' : '', x + w, y - 20, 17, '#ff9d8a', 'right');
  ctx.fillStyle = '#3f9e5f'; ctx.fillRect(x, y, w * 0.62, h);          // safe green
  ctx.fillStyle = '#e8c95e'; ctx.fillRect(x + w * 0.62, y, w * 0.2, h); // careful
  ctx.fillStyle = '#d94f3d'; ctx.fillRect(x + w * 0.82, y, w * 0.18, h); // snap zone
  const frac = tensionFraction(state);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + w * frac - 4, y - 7, 8, h + 14);
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.strokeRect(x + w * frac - 4, y - 7, 8, h + 14);
  // Distance to the dock.
  text(ctx, 'To dock', x, y + h + 16, 15, 'rgba(255,255,255,0.75)');
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  roundRect(ctx, x + 78, y + h + 9, w - 78, 13, 6); ctx.fill();
  ctx.fillStyle = '#9fd4e8';
  roundRect(ctx, x + 78, y + h + 9, (w - 78) * (1 - clamp(state.reelDistance, 0, 1)), 13, 6); ctx.fill();
}

export function drawLineBobberRipples(ctx, state) {
  for (const ripple of state.ripples) {
    const age = state.time - ripple.born;
    if (age > 1.6) continue;
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.75 * (1 - age / 1.6)).toFixed(3) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y + 3, ripple.radius * (0.4 + age), ripple.radius * 0.22 * (0.4 + age), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tip = state.rodTip || { x: VIEW.rodTipX, y: VIEW.rodTipY };
  let target = null;
  if (state.phase === 'casting' && state.cast) target = state.cast;
  else if (state.phase === 'reeling' && state.fishPos && state.hooked) {
    // The line ends at the fish mouth, on the dock side of its head.
    target = { x: state.fishPos.x - fishPixelLength(state.hooked, 1.12) * 0.44, y: state.fishPos.y };
  }
  else if (state.bobber && ['waiting', 'bite'].includes(state.phase)) {
    target = { x: state.bobber.x, y: VIEW.surfaceY + state.bobberDip * 20 + Math.sin(state.time * 2.4) * 3 };
  }
  if (!target) return;
  const sag = state.phase === 'reeling' ? 6 : 42;
  ctx.strokeStyle = state.phase === 'reeling' && tensionFraction(state) > 0.82 ? '#ffb0a0' : 'rgba(255,255,255,0.92)';
  ctx.lineWidth = state.phase === 'reeling' ? 3 : 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
  ctx.stroke();

  if (state.phase === 'waiting' || state.phase === 'bite' || state.phase === 'casting') {
    const bx = target.x, by = target.y;
    ctx.fillStyle = '#e8452e';
    ctx.beginPath(); ctx.arc(bx, by, 13, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd95e';
    ctx.fillRect(bx - 2, by - 26, 4, 14);
  }
  if (state.phase === 'bite') {
    const bob = Math.sin(state.time * 10) * 6;
    ctx.font = '900 84px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 10; ctx.strokeStyle = INK;
    ctx.strokeText('!', target.x, target.y - 78 + bob);
    ctx.fillStyle = '#ffd95e';
    ctx.fillText('!', target.x, target.y - 78 + bob);
  }
}

export function drawMessageBanner(ctx, state) {
  if (!state.message || state.time > state.message.until) return;
  if (state.overlay) return;
  const w = 640, x = (VIEW.width - w) / 2, y = 128;
  ctx.fillStyle = 'rgba(23,48,60,0.86)';
  roundRect(ctx, x, y, w, state.message.sub ? 84 : 58, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,94,0.8)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, state.message.sub ? 84 : 58, 16); ctx.stroke();
  text(ctx, state.message.text, VIEW.width / 2, y + 30, 31, '#ffffff', 'center');
  if (state.message.sub) text(ctx, state.message.sub, VIEW.width / 2, y + 62, 19, '#cfe8f2', 'center', 'normal');
}

export function drawCaughtCard(ctx, state) {
  if (state.phase !== 'caught' || !state.lastCatch) return;
  const fish = state.lastCatch;
  const x = 770, y = 150, w = 450, h = 250;
  ctx.fillStyle = PAPER;
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = '#e8a33d'; ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, 20); ctx.stroke();
  text(ctx, 'CAUGHT!', x + w / 2, y + 36, 34, '#c96f2e', 'center');
  drawFish(ctx, fish.species, x + w / 2, y + 108, Math.min(300, fishPixelLength(fish, 1.15)), -0.06, 1, state.time * 6);
  text(ctx, fish.species.name, x + w / 2, y + 168, 30, INK, 'center');
  text(ctx, fish.weightKg.toFixed(2) + ' kg   ' + Math.round(fish.lengthCm) + ' cm   +' + fish.value + ' coins',
    x + w / 2, y + 204, 22, '#38604e', 'center');
  text(ctx, fish.species.rarity.toUpperCase(), x + w / 2, y + 232, 16, '#8a6a45', 'center');
}

export function drawLogShopPanel(ctx, state) {
  if (state.overlay !== 'logshop') return;
  const x = 300, y = 122, w = 940, h = 560;
  ctx.fillStyle = PAPER;
  roundRect(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = '#38604e'; ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, 22); ctx.stroke();
  text(ctx, "Today's catch log", x + 30, y + 42, 32, INK);
  text(ctx, 'Earned today: ' + state.dayValue + ' coins   Wallet: ' + state.coins,
    x + w - 30, y + 42, 21, '#38604e', 'right');
  ctx.strokeStyle = 'rgba(23,48,60,0.2)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 30, y + 68); ctx.lineTo(x + w - 30, y + 68); ctx.stroke();

  // Log rows, newest first.
  if (state.log.length === 0) text(ctx, 'No fish yet. The dawn bite waits.', x + 30, y + 110, 21, '#5d6a72', 'left', 'normal');
  state.log.slice(0, 8).forEach((entry, i) => {
    const ry = y + 102 + i * 46;
    ctx.fillStyle = i % 2 ? 'rgba(56,96,78,0.07)' : 'rgba(56,96,78,0.14)';
    roundRect(ctx, x + 24, ry - 19, 520, 40, 9); ctx.fill();
    ctx.fillStyle = RARITY_COLORS[entry.rarity] || '#cccccc';
    ctx.beginPath(); ctx.arc(x + 46, ry + 1, 9, 0, Math.PI * 2); ctx.fill();
    text(ctx, entry.name, x + 66, ry + 1, 21, INK);
    text(ctx, entry.weightKg.toFixed(2) + ' kg', x + 300, ry + 1, 19, '#38604e');
    text(ctx, '+' + entry.value, x + 400, ry + 1, 21, '#c96f2e');
    text(ctx, entry.clock, x + 520, ry + 1, 17, '#5d6a72', 'right', 'normal');
  });

  // Shop cards on the right.
  text(ctx, 'Gear shop', x + 580, y + 100, 27, INK);
  GEAR_TRACKS.forEach((track, i) => {
    const cy = y + 128 + i * 128;
    const owned = track.tiers[state.gear[track.id]];
    const offer = nextGearOffer(state, track.id);
    ctx.fillStyle = 'rgba(232,163,61,0.14)';
    roundRect(ctx, x + 576, cy, 334, 116, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(201,111,46,0.5)'; ctx.lineWidth = 2;
    roundRect(ctx, x + 576, cy, 334, 116, 14); ctx.stroke();
    text(ctx, track.label + ': ' + owned.name, x + 594, cy + 26, 21, INK);
    if (offer) {
      text(ctx, 'Next: ' + offer.tier.name, x + 594, cy + 56, 19, '#38604e');
      text(ctx, offer.tier.note, x + 594, cy + 82, 16, '#5d6a72', 'left', 'normal');
      const afford = state.coins >= offer.tier.price;
      button(ctx, state, 'buy:' + track.id, x + 760, cy + 62, 132, 42,
        offer.tier.price + ' coins', afford, 18);
    } else {
      text(ctx, 'Best tier owned. Fish fear you.', x + 594, cy + 60, 18, '#38604e', 'left', 'normal');
    }
  });
  text(ctx, 'Press L or click Log + Shop to close', x + w / 2, y + h - 26, 18, '#5d6a72', 'center', 'normal');
}

export function drawHelpPanel(ctx, state) {
  if (state.overlay !== 'help') return;
  const x = 340, y = 130, w = 600, h = 520;
  ctx.fillStyle = PAPER;
  roundRect(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = '#38604e'; ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, 22); ctx.stroke();
  text(ctx, 'How to fish Dawnline Lake', x + w / 2, y + 44, 30, INK, 'center');
  const lines = [
    '1. Pick a spot with keys 1-4. Depth and cover',
    '    decide which species feed there.',
    '2. HOLD Space or mouse: power meter fills.',
    '    Release in the gold zone to cast far.',
    '3. Nibbles dip the bobber. Wait for the SINK,',
    '    the ripple and the !, then hook at once.',
    '4. HOLD to reel, RELEASE to give line. Keep',
    '    tension in the green. Red snaps the line,',
    '    long slack shakes the hook free.',
    '5. Dawn and dusk fish bite best. Sell catches,',
    '    buy rod, line and lure in the shop (L).',
    'Reach 900 coins before 19:30 to win the day.',
    'P pause    M mute    R restart day',
  ];
  lines.forEach((line, i) => text(ctx, line, x + 44, y + 96 + i * 32, 21, INK, 'left', 'normal'));
}

export function drawPauseAndDayEnd(ctx, state) {
  if (state.overlay === 'pause') {
    ctx.fillStyle = 'rgba(23,48,60,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, 'PAUSED', VIEW.width / 2, 360, 64, '#ffffff', 'center');
    text(ctx, 'Press P to keep fishing', VIEW.width / 2, 420, 24, '#cfe8f2', 'center', 'normal');
  }
  if (state.overlay === 'dayend') {
    const s = daySummary(state);
    const x = 360, y = 150, w = 560, h = 470;
    ctx.fillStyle = PAPER;
    roundRect(ctx, x, y, w, h, 24); ctx.fill();
    ctx.strokeStyle = '#e8a33d'; ctx.lineWidth = 5;
    roundRect(ctx, x, y, w, h, 24); ctx.stroke();
    text(ctx, 'Day at Dawnline Lake', x + w / 2, y + 52, 36, INK, 'center');
    const rows = [
      ['Fish caught', String(s.caught)],
      ['Coins earned', s.earned + ' / ' + s.questGoal],
      ['Best catch', s.bestWeightKg > 0 ? s.bestName + ' ' + s.bestWeightKg.toFixed(2) + ' kg' : 'none'],
      ['Coins left', String(s.coinsLeft)],
    ];
    rows.forEach(([label, value], i) => {
      text(ctx, label, x + 60, y + 128 + i * 54, 24, '#5d6a72', 'left', 'normal');
      text(ctx, value, x + w - 60, y + 128 + i * 54, 26, INK, 'right');
    });
    text(ctx, s.questDone ? 'DAY TARGET REACHED!' : 'Target missed this time', x + w / 2, y + 356, 28,
      s.questDone ? '#38604e' : '#c9534a', 'center');
    text(ctx, s.verdict, x + w / 2, y + 396, 19, INK, 'center', 'normal');
    button(ctx, state, 'restart', x + w / 2 - 130, y + h - 62, 260, 46, 'Fish another day (R)', true, 19);
  }
}
