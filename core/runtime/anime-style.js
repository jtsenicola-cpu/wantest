/* Clean 2D anime / Castlevania-style rendering & compositing primitives for Canvas 2D:
 *   1. Crisp, thin, zero-wobble tapered anime linework (2-4px dark-colored ink, no rough-brush jitter)
 *   2. 2-tone / 3-tone hard cel-shading + directional rim-light
 *   3. Painted matte backdrop compositing with depth-of-field blur & atmospheric mist
 *   4. Additive bloom, radial anime speed lines, and chromatic-aberration impact flashes */
import { drawPlate } from './rough-plate.js';
import { rimLight, groundContact, volumetricBeam } from './rough-light.js';

export { rimLight, groundContact, volumetricBeam };

/** Build a smooth Path2D from an array of [x, y] points (closed by default). */
export function polyPath(pts, close = true) {
  const p = new Path2D();
  if (!pts.length) return p;
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]);
  if (close) p.closePath();
  return p;
}

/** Draw a clean, thin-lined, 2-tone hard cel-shaded anime shape with optional rim-light edge. */
export function celShape(c, pts, {
  base = '#9cb0c6',
  shadow = '#4b5e76',
  rim = null,
  ink = '#0c1018',
  lineWidth = 3,
  shadowShift = [18, 12],
  rimShift = [-5, -3],
} = {}) {
  const p = pts instanceof Path2D ? pts : polyPath(pts, true);
  c.save();
  // 1. Base flat anime cel fill
  c.fillStyle = base;
  c.fill(p);
  // 2. Hard-edged cel shadow plane clipped inside the shape
  if (shadow) {
    c.save();
    c.clip(p);
    c.translate(shadowShift[0], shadowShift[1]);
    c.fillStyle = shadow;
    c.fill(p);
    c.restore();
  }
  // 3. Optional razor-sharp bright anime rim highlight along the lit edge
  if (rim) {
    c.save();
    c.clip(p);
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = rim;
    c.lineWidth = lineWidth * 1.8;
    c.lineJoin = 'round';
    c.translate(rimShift[0], rimShift[1]);
    c.stroke(p);
    c.restore();
  }
  // 4. Crisp, thin, zero-wobble anime outline
  if (lineWidth > 0) {
    c.strokeStyle = ink;
    c.lineWidth = lineWidth;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.stroke(p);
  }
  c.restore();
}

/** Draw a painted matte background plate with optional depth-of-field blur, camera zoom/pan, atmospheric tint & vignette. */
export function animeBackdrop(c, plate, {
  W = 1080, H = 1920, zoom = 1.04, panX = 0, panY = 0,
  blur = 0, tint = '#0d1524', tintAlpha = 0.14, vignette = 0.55,
} = {}) {
  c.save();
  if (blur > 0) c.filter = `blur(${blur}px)`;
  const ok = drawPlate(c, plate, {
    x: W / 2 + panX, y: H / 2 + panY,
    w: W * zoom, h: H * zoom,
    tint, tintAlpha, vignette,
  });
  c.restore();
  return ok;
}

/** Pure additive-blend anime bloom glow (for eyes, Silmarils, magic blades & clash sparks). */
export function animeBloom(c, x, y, r, col = '#56ccff', alpha = 0.85) {
  if (r <= 0 || alpha <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.22, col);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= alpha;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}

/** Crisp tapered radial anime speed lines converging around a focal point (cx, cy). */
export function speedLines(c, cx, cy, r0, r1, { count = 36, col = '#dff4ff', alpha = 0.45, seed = 1 } = {}) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= alpha;
  c.fillStyle = col;
  for (let i = 0; i < count; i++) {
    const h = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
    const rnd = h - Math.floor(h);
    const a = (i / count) * Math.PI * 2 + rnd * 0.14;
    const w = 0.008 + rnd * 0.016;
    const inner = r0 * (0.85 + rnd * 0.35);
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    c.lineTo(cx + Math.cos(a - w) * r1, cy + Math.sin(a - w) * r1);
    c.lineTo(cx + Math.cos(a + w) * r1, cy + Math.sin(a + w) * r1);
    c.closePath();
    c.fill();
  }
  c.restore();
}

/** Crisp 4-point anime star-flare (like Ringil's clash flash at 00:09 in the Castlevania Fingolfin clip!). */
export function starFlare(c, x, y, len, { col = '#4fc3ff', core = '#ffffff', a = 0.25, alpha = 1 } = {}) {
  if (len <= 0 || alpha <= 0) return;
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= alpha;
  for (const [ang, l, w] of [[0, len, len * 0.045], [Math.PI / 2, len * 0.72, len * 0.038]]) {
    c.save();
    c.rotate(ang);
    const p = polyPath([[-l, 0], [0, -w], [l, 0], [0, w]]);
    c.shadowColor = col;
    c.shadowBlur = 28;
    c.fillStyle = col;
    c.fill(p);
    c.fillStyle = core;
    c.fill(polyPath([[-l * 0.75, 0], [0, -w * 0.45], [l * 0.75, 0], [0, w * 0.45]]));
    c.restore();
  }
  c.restore();
}
