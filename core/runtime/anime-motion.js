/* Real-time CPU-friendly 2D anime motion primitives:
 * - waveMeshPlate: strip-mesh wind/hair/cape/flame ripple deformation (turns static plates into living anime!)
 * - whipCut: directional motion-blur whip-pan transition across cut boundaries
 * - punchZoom: exponential anime snap-zoom & damped impact recoil (replaces slow Ken Burns slideshows)
 * - flameTongues: animated 2-tone cel-shaded roaring anime fire tongues
 * - windStreaks: fast anime wind/blizzard/vertigo speed streaks */

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Exponential anime snap-zoom curve: fast initial punch + smooth settle (never linear slideshow zoom!). */
export function punchZoom(u, { from = 1.0, peak = 1.18, to = 1.08, power = 3.2 } = {}) {
  const cu = clamp01(u);
  if (cu < 0.25) {
    const k = 1 - Math.pow(1 - cu / 0.25, power);
    return from + (peak - from) * k;
  }
  const k = 1 - Math.pow(1 - (cu - 0.25) / 0.75, 2.2);
  return peak + (to - peak) * k;
}

/** Real-time 2D mesh-strip wind & breathing deformation for any loaded plate or chroma-keyed canvas.
 * Slices the image into `slices` horizontal or vertical strips and applies a deterministic traveling sine wave
 * masked to `[maskStart, maskEnd]` so hair, capes, flames, and wings billow continuously at 30fps on CPU! */
export function waveMeshPlate(c, imgOrPlate, {
  x = 540, y = 960, w = null, h = null, scale = 1, a = 0, alpha = 1, anchor = [0.5, 0.5],
  t = 0, axis = 'x', slices = 28, amp = 10, freq = 5.5, waveLen = 2.2,
  maskStart = 0.0, maskEnd = 1.0, breathe = 0.0
} = {}) {
  const img = imgOrPlate?.img ?? imgOrPlate;
  if (!img || !(img.naturalWidth || img.width)) return false;
  const nw = img.naturalWidth || img.width, nh = img.naturalHeight || img.height;
  const dw = w ?? (h ? h * (nw / nh) : nw);
  const dh = h ?? (w ? w * (nh / nw) : nh);
  const ox = -dw * anchor[0], oy = -dh * anchor[1];
  const br = breathe ? 1 + Math.sin(t * 2.8) * breathe : 1;

  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  c.rotate(a);
  c.scale(scale, scale * br);
  c.imageSmoothingQuality = 'high';

  const n = Math.max(4, slices | 0);
  if (axis === 'x') {
    // Horizontal strips displaced along X (ideal for rising flames, cape bottom, vertical vertigo, hair!)
    const sh = nh / n, dsh = dh / n;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n;
      const m = f < maskStart || f > maskEnd
        ? 0
        : Math.sin(Math.PI * ((f - maskStart) / Math.max(0.01, maskEnd - maskStart)));
      const dx = Math.sin(f * Math.PI * waveLen - t * freq) * amp * m;
      c.drawImage(img, 0, i * sh, nw, sh + 1, ox + dx, oy + i * dsh, dw, dsh + 1.2);
    }
  } else {
    // Vertical strips displaced along Y (ideal for wind-whipped horizontal capes, wings, and flowing hair!)
    const sw = nw / n, dsw = dw / n;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n;
      const m = f < maskStart || f > maskEnd
        ? 0
        : Math.sin(Math.PI * ((f - maskStart) / Math.max(0.01, maskEnd - maskStart)));
      const dy = Math.sin(f * Math.PI * waveLen - t * freq) * amp * m;
      c.drawImage(img, i * sw, 0, sw + 1, nh, ox + i * dsw, oy + dy, dsw + 1.2, dh);
    }
  }
  c.restore();
  return true;
}

/** Animated 2-tone cel-shaded roaring anime flame tongues (additive glow + crisp flickering tips). */
export function flameTongues(c, x, y, width, height, t, { count = 7, colOuter = '#ff4e12', colInner = '#ffd258', alpha = 0.72, seed = 1 } = {}) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= alpha;
  for (let i = 0; i < count; i++) {
    const h0 = Math.sin(i * 47.3 + seed * 13.1) * 43758.5453;
    const r = h0 - Math.floor(h0);
    const fx = x + (i / Math.max(1, count - 1) - 0.5) * width;
    const phase = t * (7.5 + r * 5.0) + i * 1.9;
    const fh = height * (0.62 + 0.38 * Math.sin(phase));
    const sway = Math.sin(phase * 0.8) * (18 + r * 26);
    const fw = (width / count) * (0.75 + r * 0.5);

    // Outer molten orange tongue
    c.fillStyle = colOuter;
    c.beginPath();
    c.moveTo(fx - fw * 0.6, y);
    c.quadraticCurveTo(fx - fw * 0.35 + sway * 0.4, y - fh * 0.55, fx + sway, y - fh);
    c.quadraticCurveTo(fx + fw * 0.35 + sway * 0.4, y - fh * 0.45, fx + fw * 0.6, y);
    c.closePath();
    c.fill();

    // Inner bright yellow-white core
    c.fillStyle = colInner;
    c.beginPath();
    c.moveTo(fx - fw * 0.28, y);
    c.quadraticCurveTo(fx - fw * 0.12 + sway * 0.3, y - fh * 0.35, fx + sway * 0.65, y - fh * 0.65);
    c.quadraticCurveTo(fx + fw * 0.12 + sway * 0.3, y - fh * 0.30, fx + fw * 0.28, y);
    c.closePath();
    c.fill();
  }
  c.restore();
}

/** Fast directional anime wind / blizzard / abyss-vertigo speed streaks. */
export function windStreaks(c, t, {
  count = 26, angle = 0.22, speed = 1400, lenMin = 90, lenMax = 260,
  col = 'rgba(210, 232, 255, 0.36)', lineWidth = 2.6, W = 1080, H = 1920, seed = 1
} = {}) {
  c.save();
  c.strokeStyle = col;
  c.lineCap = 'round';
  const cos = Math.cos(angle), sin = Math.sin(angle);
  for (let i = 0; i < count; i++) {
    const h0 = Math.sin(i * 91.7 + seed * 31.3) * 43758.5453;
    const r0 = h0 - Math.floor(h0);
    const h1 = Math.sin(i * 43.9 + seed * 17.1) * 43758.5453;
    const r1 = h1 - Math.floor(h1);
    const len = lenMin + (lenMax - lenMin) * r0;
    const travel = (t * speed * (0.7 + r1 * 0.65) + r0 * 2400) % 2400 - 240;
    const px = ((r1 * (W + 400) - 200) + cos * travel % (W + 400) + (W + 400)) % (W + 400) - 200;
    const py = ((r0 * (H + 400) - 200) + sin * travel % (H + 400) + (H + 400)) % (H + 400) - 200;
    c.lineWidth = lineWidth * (0.55 + r1 * 0.8);
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(px + cos * len, py + sin * len);
    c.stroke();
  }
  c.restore();
}

/** Short 4-frame anime whip-pan / energy-flash transition overlay at cut boundaries. */
export function whipCut(c, progress, { dir = 1, col = 'rgba(255, 225, 170, 0.32)', W = 1080, H = 1920 } = {}) {
  const p = clamp01(progress);
  if (p <= 0 || p >= 1) return;
  const k = Math.sin(p * Math.PI);
  c.save();
  c.globalCompositeOperation = 'lighter';
  const g = c.createLinearGradient(dir > 0 ? 0 : W, 0, dir > 0 ? W : 0, 0);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.5, col);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.globalAlpha = k * 0.75;
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.restore();
}
