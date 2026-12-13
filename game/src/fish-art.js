// Drawing a fish from its species record. One painter serves the ambient
// silhouettes under the surface, the fish on the line, and the trophy
// leap — only size, palette alpha and angle change.

const SHAPE_PROFILES = {
  minnow: { depth: 0.30, tail: 0.22, nose: 0.55 },
  perch:  { depth: 0.44, tail: 0.24, nose: 0.42 },
  trout:  { depth: 0.38, tail: 0.26, nose: 0.5 },
  pike:   { depth: 0.30, tail: 0.22, nose: 0.72 },
  catfish:{ depth: 0.42, tail: 0.26, nose: 0.34 },
  eel:    { depth: 0.24, tail: 0.12, nose: 0.4 },
  king:   { depth: 0.46, tail: 0.3, nose: 0.44 },
};

// Draw centred at (x, y), head pointing +x before rotation. `size` is the
// body length in pixels. `ghost` renders a flat underwater silhouette.
export function drawFish(ctx, species, x, y, size, angle, flip, ghost) {
  const p = SHAPE_PROFILES[species.shape] || SHAPE_PROFILES.trout;
  const half = size / 2;
  const depth = size * p.depth;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle || 0);
  if (flip) ctx.scale(-1, 1);

  const body = ghost ? 'rgba(10,34,52,0.55)' : species.body;
  const belly = ghost ? 'rgba(10,34,52,0.35)' : species.belly;
  const fin = ghost ? 'rgba(10,34,52,0.5)' : species.fin;

  // Tail fin, forked for the king, rounded for the catfish.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-half * 0.82, 0);
  ctx.lineTo(-half - size * p.tail, -depth * 0.48);
  ctx.quadraticCurveTo(-half - size * p.tail * 0.12, 0, -half - size * p.tail, depth * 0.48);
  ctx.closePath();
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-half * 0.35, -depth * 0.42);
  ctx.quadraticCurveTo(0, -depth * 0.82, half * 0.45, -depth * 0.4);
  ctx.quadraticCurveTo(0, -depth * 0.55, -half * 0.35, -depth * 0.42);
  ctx.fill();

  // Body: a tapered almond, nose at +half.
  const grad = ctx.createLinearGradient(0, -depth / 2, 0, depth / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(half, 0);
  ctx.bezierCurveTo(half * p.nose, -depth * 0.62, -half * 0.55, -depth * 0.55, -half * 0.9, 0);
  ctx.bezierCurveTo(-half * 0.55, depth * 0.55, half * p.nose, depth * 0.62, half, 0);
  ctx.fill();

  if (!ghost) {
    drawMarkings(ctx, species, half, depth, size);
    // Pectoral fin.
    ctx.fillStyle = species.fin;
    ctx.beginPath();
    ctx.moveTo(half * 0.28, depth * 0.18);
    ctx.quadraticCurveTo(half * 0.02, depth * 0.72, -half * 0.22, depth * 0.6);
    ctx.quadraticCurveTo(half * 0.05, depth * 0.3, half * 0.28, depth * 0.18);
    ctx.fill();
    // Gill curve and eye.
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = Math.max(1, size * 0.016);
    ctx.beginPath();
    ctx.arc(half * 0.52, 0, depth * 0.34, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#10151c';
    ctx.beginPath();
    ctx.arc(half * 0.72, -depth * 0.14, Math.max(1.6, size * 0.035), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(half * 0.74, -depth * 0.19, Math.max(0.7, size * 0.013), 0, Math.PI * 2);
    ctx.fill();
    // Mouth, where the hook sits.
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.arc(half * 0.94, depth * 0.05, size * 0.045, 0.4, 2.4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMarkings(ctx, species, half, depth, size) {
  ctx.save();
  // Clip to the body almond so stripes and spots stay on the fish.
  ctx.beginPath();
  ctx.moveTo(half, 0);
  ctx.bezierCurveTo(half * 0.45, -depth * 0.62, -half * 0.55, -depth * 0.55, -half * 0.9, 0);
  ctx.bezierCurveTo(-half * 0.55, depth * 0.55, half * 0.45, depth * 0.62, half, 0);
  ctx.clip();
  ctx.fillStyle = species.mark;
  if (species.shape === 'perch' || species.shape === 'king') {
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 4; i++) {
      const sx = half * (0.35 - i * 0.32);
      ctx.beginPath();
      ctx.moveTo(sx, -depth * 0.6);
      ctx.lineTo(sx - size * 0.07, depth * 0.6);
      ctx.lineTo(sx - size * 0.16, depth * 0.6);
      ctx.lineTo(sx - size * 0.09, -depth * 0.6);
      ctx.fill();
    }
  } else if (species.shape === 'trout' || species.shape === 'eel') {
    const dots = species.shape === 'eel' ? 16 : 22;
    for (let i = 0; i < dots; i++) {
      const fx = Math.sin(i * 12.9898) * 43758.5453;
      const fy = Math.sin(i * 78.233) * 12543.123;
      const px = -half * 0.8 + (fx - Math.floor(fx)) * half * 1.55;
      const py = ((fy - Math.floor(fy)) - 0.5) * depth * 0.8;
      ctx.globalAlpha = species.shape === 'eel' ? 0.95 : 0.6;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1, size * 0.02), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.shape === 'pike') {
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(-half * 0.7 + i * half * 0.28, (i % 2 ? -1 : 1) * depth * 0.16,
        size * 0.05, depth * 0.12, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.shape === 'minnow') {
    ctx.globalAlpha = 0.65;
    ctx.fillRect(-half * 0.9, -depth * 0.09, half * 1.85, depth * 0.18);
  }
  ctx.restore();

  if (species.shape === 'catfish') {
    // The lantern whiskers: two glowing barbels.
    ctx.save();
    ctx.strokeStyle = species.mark;
    ctx.lineWidth = Math.max(1.4, size * 0.02);
    ctx.shadowColor = species.mark;
    ctx.shadowBlur = size * 0.12;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(half * 0.9, side * depth * 0.08);
      ctx.quadraticCurveTo(half * 1.25, side * depth * 0.5, half * 1.05, side * depth * 0.95);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (species.shape === 'king') {
    // A small crown of fin rays — the cove's royalty.
    ctx.save();
    ctx.fillStyle = species.fin;
    for (let i = 0; i < 3; i++) {
      const cx = half * (0.55 - i * 0.16);
      ctx.beginPath();
      ctx.moveTo(cx, -depth * 0.42);
      ctx.lineTo(cx + size * 0.03, -depth * 0.85);
      ctx.lineTo(cx + size * 0.09, -depth * 0.4);
      ctx.fill();
    }
    ctx.restore();
  }
}

// Where the hook catches: just ahead of the mouth, for line endpoints.
export function mouthPoint(x, y, size, angle, flip) {
  const dir = flip ? -1 : 1;
  const mx = Math.cos(angle || 0) * (size / 2) * dir;
  const my = Math.sin(angle || 0) * (size / 2) * dir;
  return { x: x + mx, y: y + my };
}
