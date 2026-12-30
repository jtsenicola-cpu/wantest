/* Vingilot, Eärendil's swan-prowed flying sky-ship in the "rough brush" style, with the Silmaril blazing like a star at the bow.
 * Three dedicated camera angles with full rough-brush texture, varied line weights, carved swan prow, and cloaked Eärendil:
 *   vingilotSide  — swooping 3/4 side profile (facing right; flip:-1 turns it left)
 *   vingilotFront — banked 3/4 front approach sailing into the storm (swan prow, mast & pennant project cleanly outside the sail!)
 *   vingilotDive  — steep diving attack angle from upper-left with blazing star-wake
 * From The Silmarillion, Ch. 24: white timbers, silver-gold sails, swan-like prow, Silmaril shining on Eärendil's brow. */
import { INK, noise, closed, tools, bough, supple, rnd } from '../runtime/rough-brush.js';
import { glow } from '../runtime/rough-sites.js';

const soft = q => supple(supple(q));

function starBeam(c, T, x, y, r, t, bright = 1) {
  if (bright <= 0) return;
  const f = 1 + 0.08 * Math.sin(t * 7) + 0.05 * noise(t * 9, 2);
  glow(c, x, y, r * 3.4 * f, '#d8ecff', 0.85 * bright);
  glow(c, x, y, r * 1.4 * f, '#ffffff', 0.95 * bright);
  for (const [len, w, ang] of [[r * 2.2, r * 0.20, 0], [r * 1.9, r * 0.18, Math.PI / 2], [r * 1.15, r * 0.12, Math.PI / 4], [r * 1.15, r * 0.12, -Math.PI / 4]]) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    T.fill(closed([
      [x - ca * len * f, y - sa * len * f],
      [x - sa * w, y + ca * w],
      [x + ca * len * f, y + sa * len * f],
      [x + sa * w, y - ca * w],
    ]), '#ffffff');
  }
}

/** Eärendil braced at the bow: consistent scale across all 3 views, clear neck, draped shoulders, tapered hand, torn cloak! */
function captainAtProw(c, T, x, y, s, t, bright = 1, flip = 1) {
  c.save();
  c.translate(x, y);
  c.scale(s * flip, s);
  const w = 14 * Math.sin(t * 6.5);
  const cloak = closed(soft([
    [-6, -96], [-28, -88], [-64, -66 + w * 0.3], [-122, -32 + w * 0.7],
    [-168, -4 + w], [-138, 16 + w * 0.7], [-98, 0 + w * 0.4], [-58, 14], [-18, -12], [-6, -96]
  ]));
  T.line(cloak, 6.5, INK);
  T.fill(cloak, '#7f9cb6');
  T.inside(cloak, () => {
    T.stain(-180, -100, 190, 130, 0.7);
    T.ink([[-22, -80], [-74, -48 + w * 0.4], [-138, -6 + w * 0.8]], 3.2, '#3d5368', { dry: 0.45 });
    T.ink([[-18, -60], [-62, -26 + w * 0.3], [-108, -4 + w * 0.5]], 2.4, '#c8dced', { dry: 0.45 });
  });
  const legs = closed(soft([[-14, -42], [14, -42], [24, 6], [9, 8], [0, -22], [-14, 6], [-26, 4], [-14, -42]]));
  T.line(legs, 6, INK);
  T.fill(legs, '#465466');
  const torso = closed(soft([[-19, -94], [19, -92], [14, -38], [-14, -38], [-19, -94]]));
  T.line(torso, 6, INK);
  T.fill(torso, '#dfe8ee');
  T.ink([[-15, -46], [0, -42], [15, -46]], 5, '#d9b255', { dry: 0 });
  // Clear visible neck
  const neck = closed([[-6, -110], [6, -110], [8, -90], [-8, -90]]);
  T.line(neck, 4.5, INK);
  T.fill(neck, '#ebd2b4');
  // Head & silver-winged helm
  const head = closed(soft([[-14, -124], [-6, -138], [10, -136], [16, -122], [12, -108], [-6, -108], [-14, -124]]));
  T.line(head, 5.5, INK);
  T.fill(head, '#ebd2b4');
  const helm = closed(soft([[-16, -124], [-12, -142], [6, -144], [18, -130], [6, -128], [-8, -122]]));
  T.line(helm, 4.5, INK);
  T.fill(helm, '#cdd8e2');
  // Tapered forward arm & gripping hand
  const arm = bough(soft([[14, -86, 8.5], [38, -96, 6.2], [58, -108, 4.2]]));
  T.line(arm, 5, INK);
  T.fill(arm, '#dfe8ee');
  const hand = new Path2D();
  hand.arc(62, -110, 5.5, 0, 7);
  T.line(hand, 3.5, INK);
  T.fill(hand, '#ebd2b4');
  starBeam(c, T, 36, -132, 20, t, bright);
  c.restore();
}

/** Carved swan-neck & golden beak prow rising gracefully from (x, y) */
function swanProw(T, x, y, s = 1, flip = 1) {
  const Z = (u, v) => [x + u * s * flip, y + v * s];
  const neck = closed(soft([
    Z(-22, 26), Z(8, -14), Z(38, -68), Z(68, -114), Z(96, -132),
    Z(124, -124), Z(146, -108), Z(112, -106), Z(88, -94), Z(62, -44), Z(34, 24), Z(-22, 26)
  ]));
  T.line(neck, 10 * s, INK);
  T.fill(neck, '#f2f5ef');
  T.inside(neck, () => {
    T.stain(x - 60 * s, y - 160 * s, 240 * s, 210 * s, 0.55);
    T.ink([Z(4, -6), Z(42, -68), Z(88, -118)], 4 * s, '#d9b255', { dry: 0.3 });
    T.ink([Z(26, 10), Z(56, -44), Z(88, -98)], 3.2 * s, '#7e94aa', { dry: 0.45 });
  });
  const beak = closed([Z(118, -122), Z(154, -110), Z(118, -104)]);
  T.line(beak, 4.5 * s, INK);
  T.fill(beak, '#e2bd62');
  const eye = new Path2D();
  eye.arc(...Z(102, -116), 3.8 * s, 0, 7);
  T.fill(eye, INK);
}

/** Swooping 3/4 side profile of Vingilot (facing right, ~560 wide at s=1). */
export function vingilotSide(c, x, y, { s = 1, a = 0, flip = 1, t = 0, nib = 1, bright = 1 } = {}) {
  const T = tools(c, nib);
  const billow = 14 * Math.sin(t * 5.2);
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(s * flip, s);

  glow(c, -40, -50, 300, '#c8e4ff', 0.45 * bright);
  for (let i = 0; i < 6; i++) {
    const wy = -38 + i * 24;
    T.ink([[-200, wy], [-350 - i * 22, wy + 12 * Math.sin(t * 6 + i)], [-520 - i * 35, wy - 8]], 4 + (i % 2) * 3.5, i % 2 ? '#e6f4ff90' : '#ffffff70', { dry: 0.65, k: i });
  }

  T.ink([[-12, 10], [-14, -170], [-10, -355]], 12, INK, { dry: 0.15 });
  T.ink([[-12, 10], [-14, -170], [-10, -355]], 6, '#d9b86c', { dry: 0.1 });
  const pen = closed(soft([[-10, -352], [-84, -338 + billow * 0.6], [-162, -318 + billow], [-86, -312 + billow * 0.5], [-10, -326]]));
  T.line(pen, 6, INK);
  T.fill(pen, '#e5c166');
  T.ink([[-10, -305], [190, -55]], 3, '#f2e8cc', { dry: 0.35 });
  T.ink([[-10, -305], [-215, -45]], 3, '#f2e8cc', { dry: 0.35 });

  const sail = closed(soft([
    [-112, -274], [4, -288], [118, -260],
    [142 + billow, -150], [124 + billow * 0.7, -58],
    [18 + billow * 0.5, -74], [-88, -56], [-98 + billow * 0.4, -158], [-112, -274]
  ]));
  T.line(sail, 11, INK);
  T.fill(sail, '#f5f7f0');
  T.inside(sail, () => {
    T.stain(-160, -310, 360, 290, 0.65);
    T.fill(closed([[-130, -290], [-16, -290], [-8, -40], [-130, -40]]), '#b4c6d888');
    for (const [x0, x1] of [[-62, -48], [14, 30], [74, 90]]) {
      T.ink([[x0, -276], [x1 + billow * 0.5, -160], [x0 + 8, -64]], 3.6, '#7e94aa', { dry: 0.55 });
    }
    for (let i = 0; i < 20; i++) {
      const sx = -90 + rnd(i + 3) * 200, sy = -250 + rnd(i + 9) * 180;
      T.ink([[sx, sy], [sx + 20, sy + 12]], 2.2, '#7c92a8', { dry: 0.55, k: i });
    }
  });
  T.ink([[-122, -276], [4, -288], [128, -260]], 12, INK, { dry: 0.1 });
  T.ink([[-118, -276], [4, -288], [124, -260]], 5.5, '#e2bd62', { dry: 0.1 });

  const hull = closed(soft([
    [-238, -64], [-196, -34], [-115, -24], [65, -24], [174, -36],
    [198, 14], [122, 50], [-12, 60], [-148, 46], [-216, 12], [-238, -64]
  ]));
  T.line(hull, 13, INK);
  T.fill(hull, '#edf2eb');
  T.inside(hull, () => {
    T.stain(-250, -80, 500, 160, 0.75);
    T.fill(closed([[-250, 8], [260, 8], [260, 80], [-250, 80]]), '#a4b8ca');
    T.ink([[-220, -12], [0, 4], [190, -14]], 6, '#d9b255', { dry: 0.3 });
    T.ink([[-200, 18], [0, 32], [172, 16]], 4, '#5a7086', { dry: 0.5 });
    for (let i = 0; i < 10; i++) {
      T.ink([[-155 + i * 34, -10], [-182 + i * 32, 28]], 3.2, '#5a7086', { dry: 0.45, k: i });
    }
  });

  swanProw(T, 168, -28, 1.05, 1);
  captainAtProw(c, T, 134, -26, 0.72, t, bright, 1);
  c.restore();
}

/** Banked 3/4 front approach of Vingilot — swan neck, beak, mast & pennant project CLEANLY OUTSIDE the sail silhouette! */
export function vingilotFront(c, x, y, { s = 1, a = 0, bank = 0.14, t = 0, nib = 1, bright = 1 } = {}) {
  const T = tools(c, nib);
  const billow = 14 * Math.sin(t * 5.6);
  c.save();
  c.translate(x, y);
  c.rotate(a + bank);
  c.scale(s, s);

  glow(c, -20, -110, 340, '#cfe8ff', 0.65 * bright);

  // Tall mast projecting HIGH above the sail + streaming gold pennant
  T.ink([[42, -10], [36, -220], [30, -375]], 12, INK, { dry: 0.15 });
  T.ink([[42, -10], [36, -220], [30, -375]], 6, '#d9b86c', { dry: 0.1 });
  const pen = closed(soft([[30, -372], [-64, -356 + billow * 0.6], [-162, -330 + billow], [-72, -324 + billow * 0.4], [30, -342]]));
  T.line(pen, 6, INK);
  T.fill(pen, '#e5c166');

  // 3/4 angled sail shifted slightly RIGHT so the swan neck & Eärendil project clearly in open air on the LEFT!
  const sail = closed(soft([
    [-92, -246], [42, -274], [206, -226],
    [238 + billow, -108], [192 + billow * 0.6, -24],
    [40, -56], [-86 - billow * 0.3, -38], [-116 - billow * 0.5, -132], [-92, -246]
  ]));
  T.line(sail, 11, INK);
  T.fill(sail, '#f5f7f0');
  T.inside(sail, () => {
    T.stain(-140, -290, 420, 280, 0.65);
    T.fill(closed([[52, -290], [260, -290], [260, 0], [66, 0]]), '#b4c6d884');
    for (const u of [-42, 32, 108, 168]) {
      T.ink([[u, -256], [u * 1.06, -135], [u * 0.94, -38]], 3.6, '#7e94aa', { dry: 0.55 });
    }
    for (let i = 0; i < 18; i++) {
      const sx = -85 + rnd(i + 5) * 280, sy = -230 + rnd(i + 11) * 180;
      T.ink([[sx, sy], [sx + 16, sy + 12]], 2.2, '#7c92a8', { dry: 0.55, k: i });
    }
  });
  T.ink([[-106, -246], [42, -274], [220, -226]], 12, INK, { dry: 0.1 });
  T.ink([[-102, -246], [42, -274], [216, -226]], 5.5, '#e2bd62', { dry: 0.1 });

  // Banked 3/4 white hull extending forward-left into the projecting swan prow (zero gap!)
  const hull = closed(soft([
    [-168, -22], [-118, 46], [-10, 78], [122, 46], [176, -18],
    [104, -34], [0, -40], [-104, -32], [-168, -22]
  ]));
  T.line(hull, 13, INK);
  T.fill(hull, '#edf2eb');
  T.inside(hull, () => {
    T.stain(-190, -50, 380, 150, 0.75);
    T.fill(closed([[8, -50], [190, -50], [190, 95], [8, 95]]), '#a6bace');
    T.ink([[-155, -8], [-8, 22], [160, -8]], 6, '#d9b255', { dry: 0.3 });
    T.ink([[-12, -38], [-12, 78]], 6, '#5a7086', { dry: 0.3 });
  });

  // Swan neck & golden beak projecting BOLDLY out to the left, completely clear of the sail silhouette!
  swanProw(T, -138, -14, 1.15, -1);
  // Cloaked Eärendil at the EXACT same 0.72 hull scale, standing clearly in front of the sail!
  captainAtProw(c, T, -92, -24, 0.72, t, bright * 1.15, -1);
  c.restore();
}

/** Steep diving attack view of Vingilot plunging diagonally down-right with blazing star-comet wake! */
export function vingilotDive(c, x, y, { s = 1, a = 0.52, t = 0, nib = 1, bright = 1.2 } = {}) {
  const T = tools(c, nib);
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(s, s);
  for (let i = 0; i < 8; i++) {
    const wy = -70 + i * 20;
    T.ink([[-40, wy], [-320 - i * 40, wy * 0.7], [-680 - i * 60, wy * 0.4]], 7 + (i % 3) * 4, i % 2 ? '#ffffffb0' : '#bde0ff88', { dry: 0.55, k: i });
  }
  vingilotSide(c, 0, 0, { s: 1, a: 0, flip: 1, t, nib, bright });
  starBeam(c, T, 255, -135, 34, t, bright);
  c.restore();
}
