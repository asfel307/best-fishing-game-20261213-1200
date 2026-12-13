// The lake scene: sky and sun by time of day, pine mountains, the water body
// with light rays and a lakebed, spot dressing (reeds, rocks, river inflow),
// and the dock with the angler. The interface never covers this water.

import { VIEW, lerp, clamp } from './config-species.js';
import { phaseAt, spotById, dayProgress } from './spots-and-time.js';

function gradient(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [t, color] of stops) g.addColorStop(t, color);
  return g;
}

export function drawSkyAndMountains(ctx, state) {
  const phase = phaseAt(state.minutes);
  ctx.fillStyle = gradient(ctx, 0, VIEW.surfaceY, [[0, phase.sky[0]], [1, phase.sky[1]]]);
  ctx.fillRect(0, 0, VIEW.width, VIEW.surfaceY);

  // Sun travelling the day arc, warm at both ends of the day.
  const sunX = lerp(180, 1100, dayProgress(state.minutes));
  const sunY = 250 - Math.sin(dayProgress(state.minutes) * Math.PI) * 165;
  const warm = phase.id === 'dawn' || phase.id === 'dusk';
  ctx.fillStyle = warm ? 'rgba(255,166,88,0.35)' : 'rgba(255,240,180,0.4)';
  ctx.beginPath(); ctx.arc(sunX, sunY, 74, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = warm ? '#ffb066' : '#fff3b0';
  ctx.beginPath(); ctx.arc(sunX, sunY, 40, 0, Math.PI * 2); ctx.fill();

  // Clouds drifting slowly.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 290 + state.time * 6) % 1400) - 60;
    const cy = 70 + (i % 3) * 42;
    for (const [ox, oy, r] of [[0, 0, 30], [34, 6, 24], [-34, 8, 22], [8, -14, 24]]) {
      ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Two mountain ridges with snow caps, then a pine shore line.
  ridge(ctx, [[0, 348], [150, 190], [300, 300], [470, 150], [640, 290], [820, 175], [990, 300], [1140, 205], [1280, 300]], '#7d9db0', true);
  ridge(ctx, [[0, 348], [120, 262], [300, 330], [520, 240], [730, 330], [930, 255], [1120, 335], [1280, 275]], '#4d7a6a', false);
  ctx.fillStyle = '#38604e';
  ctx.fillRect(0, VIEW.surfaceY - 16, VIEW.width, 18);
  for (let x = 8; x < VIEW.width; x += 34) pineTree(ctx, x + ((x * 7) % 13), VIEW.surfaceY - 8, 26 + ((x * 11) % 22));
}

function ridge(ctx, points, color, snow) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.surfaceY);
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.lineTo(VIEW.width, VIEW.surfaceY);
  ctx.closePath();
  ctx.fill();
  if (!snow) return;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const [x, y] of points) {
    if (y > 215) continue;
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 44); ctx.lineTo(x, y); ctx.lineTo(x + 34, y + 44);
    ctx.lineTo(x + 12, y + 32); ctx.lineTo(x, y + 46); ctx.lineTo(x - 14, y + 30);
    ctx.closePath(); ctx.fill();
  }
}

function pineTree(ctx, x, baseY, h) {
  ctx.fillStyle = '#2c4f3e';
  for (let i = 0; i < 3; i++) {
    const w = h * (0.62 - i * 0.15);
    const y = baseY - i * h * 0.3;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y); ctx.lineTo(x, y - h * 0.55); ctx.lineTo(x + w / 2, y);
    ctx.closePath(); ctx.fill();
  }
}

export function drawWaterBody(ctx, state) {
  const spot = spotById(state.spotId);
  ctx.fillStyle = gradient(ctx, VIEW.surfaceY, VIEW.height, [[0, spot.waterTop], [0.45, '#2a7288'], [1, spot.waterDeep]]);
  ctx.fillRect(0, VIEW.surfaceY, VIEW.width, VIEW.height - VIEW.surfaceY);

  // Sun glitter path and moving surface sparkles.
  ctx.fillStyle = 'rgba(255,236,180,0.20)';
  const sunX = lerp(180, 1100, dayProgress(state.minutes));
  ctx.beginPath();
  ctx.moveTo(sunX - 26, VIEW.surfaceY);
  ctx.lineTo(sunX + 26, VIEW.surfaceY);
  ctx.lineTo(sunX + 110, VIEW.height);
  ctx.lineTo(sunX - 110, VIEW.height);
  ctx.closePath(); ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 42; i++) {
    const x = ((i * 173 + state.time * (14 + (i % 5) * 4)) % 1320) - 20;
    const y = VIEW.surfaceY + 6 + (i % 6) * 9;
    const w = 16 + (i % 4) * 10;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
  }
  // Underwater light rays.
  ctx.fillStyle = 'rgba(255,255,230,0.07)';
  for (let i = 0; i < 6; i++) {
    const x = 340 + i * 165 + Math.sin(state.time * 0.4 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.surfaceY); ctx.lineTo(x + 46, VIEW.surfaceY);
    ctx.lineTo(x + 130, VIEW.height); ctx.lineTo(x + 30, VIEW.height);
    ctx.closePath(); ctx.fill();
  }

  drawLakebed(ctx, state);
  drawSpotDressing(ctx, state);
}

function drawLakebed(ctx, state) {
  ctx.fillStyle = '#c9b183';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  ctx.lineTo(0, 742);
  for (let x = 0; x <= VIEW.width; x += 80) {
    ctx.lineTo(x, 742 + Math.sin(x * 0.012 + 2) * 16 + (x > 900 ? 22 : 0));
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(120,95,60,0.5)';
  for (let i = 0; i < 36; i++) {
    const x = (i * 97) % VIEW.width;
    ctx.beginPath(); ctx.ellipse(x, 762 + (i % 4) * 9, 12 + (i % 5) * 5, 5, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Swaying weed strands.
  ctx.strokeStyle = 'rgba(52,120,84,0.8)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 16; i++) {
    const x = 300 + i * 62;
    const sway = Math.sin(state.time * 1.3 + i * 1.7) * 12;
    ctx.beginPath();
    ctx.moveTo(x, 768);
    ctx.quadraticCurveTo(x + sway, 700, x + sway * 1.7, 648 - (i % 4) * 18);
    ctx.stroke();
  }
}

function drawSpotDressing(ctx, state) {
  if (state.spotId === 'reed') {
    for (let i = 0; i < 26; i++) {
      const x = 880 + i * 15 + ((i * 29) % 9);
      const h = 120 + ((i * 41) % 90);
      const sway = Math.sin(state.time * 1.1 + i) * 7;
      ctx.strokeStyle = i % 3 ? '#3e7d4e' : '#5da05e';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x, VIEW.surfaceY + 66);
      ctx.quadraticCurveTo(x + sway, VIEW.surfaceY - h * 0.5, x + sway * 1.6, VIEW.surfaceY - h);
      ctx.stroke();
      ctx.fillStyle = '#7a5a35';
      ctx.beginPath(); ctx.ellipse(x + sway * 1.6, VIEW.surfaceY - h - 8, 5, 15, sway * 0.02, 0, Math.PI * 2); ctx.fill();
    }
  } else if (state.spotId === 'deep') {
    ctx.fillStyle = '#5d6a72';
    for (const [x, y, r] of [[1010, 700, 95], [1140, 660, 70], [920, 740, 60], [1210, 730, 85]]) {
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7d8a92';
      ctx.beginPath(); ctx.ellipse(x - r * 0.25, y - r * 0.3, r * 0.55, r * 0.3, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5d6a72';
    }
  } else if (state.spotId === 'mouth') {
    // River inflow lines sweeping in from the right shore.
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const y = VIEW.surfaceY + 14 + i * 17;
      const off = (state.time * 90 + i * 120) % 420;
      ctx.beginPath();
      ctx.moveTo(1280 - off, y);
      ctx.quadraticCurveTo(1200 - off, y + 8, 1100 - off, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#6a7d72';
    ctx.beginPath(); ctx.ellipse(1246, VIEW.surfaceY - 6, 90, 42, 0, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawDockAndAngler(ctx, state) {
  // Dock planks reaching from the left bank.
  ctx.fillStyle = '#8a6544';
  ctx.fillRect(0, 404, 300, 16);
  ctx.fillStyle = '#a37a52';
  for (let x = 4; x < 296; x += 38) ctx.fillRect(x, 400, 32, 8);
  ctx.fillStyle = '#6e4f33';
  for (const x of [36, 150, 262]) ctx.fillRect(x, 416, 14, 130);
  // Bucket and tackle box on the planks.
  ctx.fillStyle = '#c9534a'; ctx.fillRect(96, 372, 34, 30);
  ctx.fillStyle = '#e8e2d4'; ctx.fillRect(96, 372, 34, 7);
  ctx.fillStyle = '#3d6e8a'; ctx.fillRect(140, 380, 42, 22);
  ctx.fillStyle = '#2c5268'; ctx.fillRect(140, 380, 42, 6);

  const bend = state.phase === 'reeling' ? clamp(state.tension, 0, 1.4) * 46
    : state.phase === 'power' ? state.power * 34 : 8;
  const handX = 252, handY = 322;
  const tipX = VIEW.rodTipX, tipY = VIEW.rodTipY + bend * 0.55;
  state.rodTip = { x: tipX, y: tipY };

  // Angler: boots, trousers, jacket, arms to the rod, hat.
  ctx.strokeStyle = '#33566b'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(218, 348); ctx.lineTo(210, 402); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(228, 348); ctx.lineTo(240, 402); ctx.stroke();
  ctx.fillStyle = '#26343c';
  ctx.fillRect(196, 398, 26, 9); ctx.fillRect(228, 398, 26, 9);
  ctx.fillStyle = '#d97742';
  roundRect(ctx, 202, 282, 44, 72, 14); ctx.fill();
  ctx.fillStyle = '#b85c2e'; ctx.fillRect(202, 330, 44, 10);
  ctx.strokeStyle = '#d97742'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(232, 300); ctx.quadraticCurveTo(252, 308, handX, handY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(226, 306); ctx.quadraticCurveTo(240, 326, 246, 338); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(224, 264, 19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#38604e';
  ctx.beginPath(); ctx.ellipse(224, 250, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
  roundRect(ctx, 206, 228, 36, 24, 8); ctx.fill();
  ctx.fillStyle = '#ffd95e'; ctx.fillRect(206, 244, 36, 6);

  // Rod with a bend that grows with power and line tension.
  ctx.strokeStyle = '#5d4630'; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(238, 344);
  ctx.quadraticCurveTo(288, 292 + bend * 0.3, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(268, 310 + bend * 0.18);
  ctx.quadraticCurveTo(300, 286 + bend * 0.4, tipX, tipY);
  ctx.stroke();
  // Reel spool.
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath(); ctx.arc(250, 338, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d6a72';
  ctx.beginPath(); ctx.arc(250, 338, 4, 0, Math.PI * 2); ctx.fill();
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
