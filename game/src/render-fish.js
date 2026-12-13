// Drawing fish on canvas. One painter, shaped by the species table: body
// profile, tail, fins, then a pattern pass (stripes, spots, scales, patches,
// whiskers, eel body, sturgeon plates) so each species reads at a glance.

function bodyPath(ctx, len, tall, pattern) {
  const half = len / 2;
  const depth = pattern === 'eel' ? tall * 0.34 : tall;
  ctx.beginPath();
  ctx.moveTo(-half, 0);
  ctx.quadraticCurveTo(-half * 0.25, -depth, half * 0.55, -depth * 0.72);
  ctx.quadraticCurveTo(half * 1.02, -depth * 0.18, half, 0);
  ctx.quadraticCurveTo(half * 1.02, depth * 0.3, half * 0.5, depth * 0.78);
  ctx.quadraticCurveTo(-half * 0.3, depth, -half, 0);
  ctx.closePath();
}

function paintPattern(ctx, species, len, tall, seedPhase) {
  const half = len / 2;
  ctx.save();
  bodyPath(ctx, len, tall, species.pattern);
  ctx.clip();
  // Pale belly along the lower half.
  ctx.fillStyle = species.belly;
  ctx.beginPath();
  ctx.ellipse(half * 0.1, tall * 0.85, half * 1.05, tall * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = species.accent;
  ctx.strokeStyle = species.accent;
  if (species.pattern === 'stripes') {
    for (let i = 0; i < 5; i++) {
      const x = -half * 0.55 + i * len * 0.19;
      ctx.beginPath();
      ctx.moveTo(x, -tall);
      ctx.quadraticCurveTo(x + len * 0.05, 0, x, tall);
      ctx.lineWidth = len * 0.055;
      ctx.stroke();
    }
  } else if (species.pattern === 'spots') {
    for (let i = 0; i < 26; i++) {
      const px = -half + ((i * 37 + seedPhase * 13) % 100) / 100 * len;
      const py = -tall * 0.7 + ((i * 53) % 100) / 100 * tall * 1.25;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(2, len * 0.022), 0, Math.PI * 2);
      ctx.fill();
    }
    // The blush band along the flank, trout and salmon style.
    ctx.globalAlpha = 0.55;
    ctx.fillRect(-half, -tall * 0.16, len, tall * 0.34);
    ctx.globalAlpha = 1;
  } else if (species.pattern === 'scales') {
    ctx.lineWidth = Math.max(1.5, len * 0.012);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        const x = -half * 0.8 + col * len * 0.14 + (row % 2) * len * 0.07;
        const y = -tall * 0.55 + row * tall * 0.36;
        ctx.beginPath();
        ctx.arc(x, y, len * 0.075, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (species.pattern === 'patches') {
    const blobs = [[-0.45, -0.3, 0.3], [0.05, 0.25, 0.36], [0.5, -0.35, 0.26], [-0.05, -0.55, 0.22]];
    for (const [bx, by, br] of blobs) {
      ctx.beginPath();
      ctx.ellipse(bx * half * 1.4, by * tall, br * half, br * tall * 0.9, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'plates') {
    for (let i = 0; i < 6; i++) {
      const x = -half * 0.75 + i * len * 0.16;
      ctx.beginPath();
      ctx.moveTo(x, -tall * 0.95);
      ctx.lineTo(x + len * 0.07, -tall * 0.35);
      ctx.lineTo(x - len * 0.05, -tall * 0.35);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

// Draw one fish centred at x,y, nose pointing right when flip is 1.
export function drawFish(ctx, species, x, y, lengthPx, angle, flip, wiggle, alpha = 1) {
  const len = lengthPx;
  const tall = len * (species.pattern === 'eel' ? 0.16 : 0.30);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip, 1);
  const tailSwing = Math.sin(wiggle) * len * 0.06;

  // Tail fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.lineTo(-len * 0.72, -tall * 0.95 + tailSwing);
  ctx.quadraticCurveTo(-len * 0.6, tailSwing * 0.5, -len * 0.72, tall * 0.95 + tailSwing);
  ctx.closePath();
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -tall * 0.82);
  ctx.quadraticCurveTo(len * 0.05, -tall * 1.55, len * 0.3, -tall * 0.7);
  ctx.quadraticCurveTo(len * 0.02, -tall * 0.62, -len * 0.18, -tall * 0.82);
  ctx.fill();

  // Body.
  bodyPath(ctx, len, tall, species.pattern);
  ctx.fillStyle = species.body;
  ctx.fill();
  paintPattern(ctx, species, len, tall, species.id.length * 7);

  // Pectoral fin, flapping with the wiggle.
  ctx.fillStyle = species.fin;
  ctx.save();
  ctx.translate(len * 0.18, tall * 0.35);
  ctx.rotate(0.5 + Math.sin(wiggle * 1.7) * 0.35);
  ctx.beginPath();
  ctx.ellipse(len * 0.09, 0, len * 0.11, tall * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Gill curve and eye.
  ctx.strokeStyle = species.accent;
  ctx.lineWidth = Math.max(1.5, len * 0.014);
  ctx.beginPath();
  ctx.arc(len * 0.26, 0, tall * 0.72, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(len * 0.37, -tall * 0.28, Math.max(2.5, len * 0.045), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14242c';
  ctx.beginPath(); ctx.arc(len * 0.385, -tall * 0.28, Math.max(1.4, len * 0.026), 0, Math.PI * 2); ctx.fill();

  // Catfish whiskers.
  if (species.pattern === 'whiskers') {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = Math.max(1.5, len * 0.012);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, tall * 0.12 * s);
      ctx.quadraticCurveTo(len * 0.66, tall * 0.4 * s, len * 0.8, tall * 0.18 * s + tailSwing * 0.3);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Pixel length for an individual fish, from its centimetres.
export function fishPixelLength(individual, scale = 1) {
  return (46 + individual.lengthCm * 1.55) * scale;
}
