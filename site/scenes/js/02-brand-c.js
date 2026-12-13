/**
 * 02-brand-c — video window 4.367-9.617 s (frames 262-576), Paper mode.
 *
 * Shots (true video time, t = frame / 60):
 *   S1 4.367-4.850  Macro arc: a 12x close-up of the C's upper-left arc draws on counter-clockwise
 *                   at 255 deg/s. Its leading end is soft (variable blur), the hue front races toward
 *                   it and grows from the band's medial line (old hue survives on the rims).
 *   S2 4.867-5.367  Macro terminal: the C's lower terminal alone during a slow push-in (the film
 *                   shows its glyph's crossbar here; the C has none, and a band running out of the
 *                   terminal reads as that crossbar, so the rebuild draws no band). A centre-out
 *                   colour wipe steps around the C wheel every 67 ms; the previous hue lingers as a
 *                   widening rim.
 *   S3 5.383-6.383  Hero C: 150 -> 233 px on `arrive` while its conic turns ~213 deg CCW into rest
 *                   (measured per frame, ~20 deg/frame at the cut, at rest by f369).
 *   S4 6.383-6.483  C -> ring morph in 6 frames (opening closes, crisp and saturated in the C's own
 *                   hue order; the ring's order arrives on the cut at f390).
 *   S5 6.500-7.383  Conic ring spins 342 deg CW and grows R 201 -> 354 on `settle`; 12 orbit
 *                   particles on measured tracks (pop-in births, satellites emerge from their parent).
 *   S6 7.390-7.567  Collapse: ring and particles implode on a measured accelerating curve.
 *   S7 7.583-9.600  Planet + moons: half-dome with a scrolling, initially sheared hue fan, a ball
 *                   defocused on the satellites' side, two satellites per beat; four 500 ms beats
 *                   (green R, red L, blue R, yellow L), each on a hard cut with a leading-side smear
 *                   that recedes outward over ~20 frames; slow camera pull-back across the beats.
 *
 * Rendering: one stage canvas plus padded offscreen buffers (DPR capped at 1.5). Colour fields
 * (S1/S2) are computed per pixel at 1/6 resolution from a hue-wheel LUT and clipped by crisp
 * full-resolution silhouettes, so edges stay sharp and all softness comes from explicit blur.
 * Everything is a pure function of t.
 */
import {
  clamp, lerp, smoothstep, progress, keyframes, monotoneCurve, CONIC_STOPS, sampleStops, parseColor,
  cMarkPath, drawCMark, drawConicRing, ORBIT_PARTICLES,
} from '/assets/energy/energy.js';

const T0 = 262 / 60; // 4.3667
const T1 = 577 / 60; // 9.6167 (first frame of the next shot)
const W = 1920, H = 1080;
const PAD = 240;         // offscreen padding (stage px) so blurs never fade at the frame edge
const FIELD_DIV = 6;     // colour-field resolution divisor (fields are smooth; edges come from crisp masks)
const D2R = Math.PI / 180;

let stage = null;        // stage canvas record
const bufs = {};         // offscreen buffers
// Macro sweeps (S1, S2) use the C mark's own continuous wheel (CONIC_STOPS.cmark), like the hero
// C, the morph and the end mark. The film paints these sweeps with its glyph's four flat
// plateaus (red/blue/green/yellow); at S2 that table drew a blue crossbar-and-stem that reads as
// the G, so the final-gate compliance pass (2026-12-14) dropped it. Cost against the film:
// +15..+65 MAE at 4.367-5.367 (deliberate, see work/build-notes/final-gate.md).
const MACRO_STOPS = CONIC_STOPS.cmark;
let lutCmark = null;     // Uint8Array RGB, 0.1 deg steps over the macro hue table (MACRO_STOPS)
let lutS1 = null;        // the same, circularly smoothed (S1's hue front is continuous, no plateaus)
let field = null;        // {c, g, img, w, h}

/* ------------------------------------------------------------------ helpers */

/** Padded offscreen buffer in stage coordinates (cleared, transform set). */
function buf(name, scale = 1, pad = PAD) {
  const k = stage.k * scale;
  const w = Math.max(1, Math.round((W + 2 * pad) * k)), h = Math.max(1, Math.round((H + 2 * pad) * k));
  let b = bufs[name];
  if (!b) { const c = document.createElement('canvas'); b = bufs[name] = { c, g: c.getContext('2d') }; }
  if (b.c.width !== w || b.c.height !== h) { b.c.width = w; b.c.height = h; }
  b.pad = pad;
  b.k = w / (W + 2 * pad);
  const g = b.g;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.filter = 'none';
  g.clearRect(0, 0, w, h);
  g.setTransform(b.k, 0, 0, b.k, pad * b.k, pad * b.k);
  return b;
}
/** Draw buffer b into a stage-space context (or another buffer). */
function blit(g, b, alpha = 1, op = 'source-over') {
  g.save();
  g.globalAlpha = alpha;
  g.globalCompositeOperation = op;
  g.drawImage(b.c, -b.pad, -b.pad, W + 2 * b.pad, H + 2 * b.pad);
  g.restore();
}
/** Fill the whole (padded) area of buffer b with a style using a composite op (masks). */
function cover(b, style, op) {
  const g = b.g;
  g.save();
  g.globalCompositeOperation = op;
  g.fillStyle = style;
  g.fillRect(-b.pad, -b.pad, W + 2 * b.pad, H + 2 * b.pad);
  g.restore();
}
/** Device-px blur filter string for a buffer. */
const blurF = (b, px) => (px > 0.05 ? `blur(${(px * b.k).toFixed(2)}px)` : 'none');
/** Buffer scale for a blur of `px` stage px: ~`dev` device px of blur, snapped to a power of two
 * (so buffers keep their size from frame to frame instead of reallocating as the blur decays). */
const blurScale = (px, dev, lo, hi) => clamp(2 ** Math.round(Math.log2(dev / Math.max(1e-3, px * stage.k))), lo, hi);

/** Hue LUT over a stop table (0..360 deg, 0.1 deg steps). */
function buildLut(stops) {
  const n = 3600, out = new Uint8Array(n * 3);
  for (let i = 0; i < n; i++) {
    const c = parseColor(sampleStops(stops, i / 10));
    out[i * 3] = c[0]; out[i * 3 + 1] = c[1]; out[i * 3 + 2] = c[2];
  }
  return out;
}

/** Circular box-blur (three passes ~ Gaussian, sigma in degrees) of a 0.1-deg RGB LUT. */
function smoothLut(lut, sigma) {
  const n = lut.length / 3, h = Math.max(1, Math.round(sigma * 10 * 0.87)); // 3 box passes of half-width h
  let a = Float32Array.from(lut);
  for (let pass = 0; pass < 3; pass++) {
    const b = new Float32Array(a.length);
    for (let c = 0; c < 3; c++) {
      let acc = 0;
      for (let k = -h; k <= h; k++) acc += a[(((k % n) + n) % n) * 3 + c];
      for (let i = 0; i < n; i++) {
        b[i * 3 + c] = acc / (2 * h + 1);
        acc += a[((i + h + 1) % n) * 3 + c] - a[(((i - h) % n + n) % n) * 3 + c];
      }
    }
    a = b;
  }
  return Uint8Array.from(a, (v) => Math.round(v));
}

/**
 * Colour field: fn(x, y) -> LUT position in degrees (wrapped to 0..360, 0.1 deg resolution),
 * evaluated at 1/FIELD_DIV resolution over the padded area. Default LUT = the C stop table.
 */
function paintField(fn, lut = lutCmark) {
  const { img, w, h } = field, d = img.data;
  const sx = (W + 2 * PAD) / w, sy = (H + 2 * PAD) / h;
  let o = 0;
  for (let j = 0; j < h; j++) {
    const y = -PAD + (j + 0.5) * sy;
    for (let i = 0; i < w; i++) {
      const x = -PAD + (i + 0.5) * sx;
      let u = fn(x, y) % 360;
      if (u < 0) u += 360;
      const li = ((u * 10) | 0) * 3;
      d[o] = lut[li]; d[o + 1] = lut[li + 1]; d[o + 2] = lut[li + 2]; d[o + 3] = 255;
      o += 4;
    }
  }
  field.g.putImageData(img, 0, 0);
}
/** Paint the current field into buffer b with source-in (colours the existing alpha). */
function applyField(b) {
  const g = b.g;
  g.save();
  g.globalCompositeOperation = 'source-in';
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(field.c, -PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  g.restore();
}

/** Annular sector path (CSS angles, clockwise from a0 to a1). */
function sectorPath(cx, cy, ri, ro, a0, a1) {
  const p = new Path2D();
  const s = (a0 - 90) * D2R, e = (a1 - 90) * D2R;
  p.arc(cx, cy, ro, s, e, false);
  p.arc(cx, cy, ri, e, s, true);
  p.closePath();
  return p;
}

/** Conic mask gradient: weight w(phi) for phi = clockwise degrees from `fromCss`. */
function conicMask(g, cx, cy, fromCss, wfn, step = 3) {
  // the gradient seam is parked opposite `fromCss` (Chrome can show a hairline at a conic's start)
  const gr = g.createConicGradient((fromCss + 180 - 90) * D2R, cx, cy);
  for (let a = 0; a <= 360; a += step) gr.addColorStop(a / 360, `rgba(0,0,0,${clamp(wfn((a + 180) % 360)).toFixed(4)})`);
  return gr;
}

const wrap180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const fr = (n) => n / 60;

/* ------------------------------------------------------------------ S1 macro arc */

// Hue (C stop-table degrees) at the band's medial line, math angle 125 deg, per frame (measured).
const S1_HUE = [[fr(262), 224], [fr(264), 241], [fr(268), 270], [fr(270), 286], [fr(274), 322], [fr(276), 338],
  [fr(278), 345], [fr(280), 351], [fr(282), 356], [fr(286), 386], [fr(290), 424], [fr(292), 436]];

// S1 lead haze: fixed lag (C-table degrees) toward cyan; fades out as the lead leaves the frame
const S1_LEAD_LAG = 30;
const S1_LEAD_W = (t) => 1 - smoothstep(fr(268), fr(276), t);

function drawS1(t) {
  const p = clamp((t - fr(262)) / (fr(291) - fr(262)));
  const cx = lerp(1620, 1650, p), cy = lerp(1230, 1250, p);
  const R = lerp(1362, 1454, p), ri = R * 0.6;
  const lead = 314 - 255 * (t - fr(262)); // CSS deg of the leading end (moves CCW)
  const U = keyframes(t, S1_HUE);
  // leading-side hue slope (the lower-left hue front runs through orange ~4 frames earlier than
  // the C table's yellow plateau allowed; with the smoothed S1 LUT a gentler slope matches)
  const kLead = keyframes(t, [[fr(262), 0.3], [fr(270), 0.3], [fr(278), 0.22], [fr(283), 0.3], [fr(288), 0.8]]);

  // colour field: path-following hue gradient (0.45 wheel deg per geometric deg toward the trailing
  // end) plus a medial lead: the band's centre line is 45 deg ahead of its rims
  paintField((x, y) => {
    const dx = x - cx, dy = cy - y;
    const r = Math.sqrt(dx * dx + dy * dy);
    const css = 90 - Math.atan2(dy, dx) / D2R;
    const dn = clamp((r - ri) / (R - ri));
    const dl = wrap180(css - 325);
    // rims and the leading side lag the medial line; the lag is capped so it never reaches blue
    const body = U + Math.max(-22, (dl < 0 ? kLead : 0.28) * dl + 32 * (Math.sqrt(Math.sin(Math.PI * dn)) - 1));
    // the soft lead itself is a uniform pale cyan haze (the film's lead hue is 175-200 deg, with
    // no rim stripe): within ~30 deg of the leading end the hue blends to a fixed lag across the band
    const wl = 1 - smoothstep(0, 26, wrap180(css - lead));
    return body + (U - S1_LEAD_LAG - body) * wl * S1_LEAD_W(t);
  }, lutS1);

  // leading end: tangential smear (alpha ramp along the arc) + variable blur of the edges
  const M = buf('s1mask', 1, 0);
  const shape = sectorPath(cx, cy, ri, R, lead - 24, 412);
  // signed degrees behind the lead; wraps 90 deg ahead of it (not 180) so the band's far end
  // stays inked to the right frame edge in the last frames (the arc spans > 180 deg there)
  const sg = (a) => (a > 270 ? a - 360 : a);
  const levels = [
    { s: 0, w: (a) => smoothstep(26, 52, sg(a)) },
    { s: 22, w: (a) => smoothstep(3, 14, sg(a)) - smoothstep(26, 52, sg(a)) },
    { s: 64, w: (a) => 1 - smoothstep(3, 14, sg(a)) },
  ];
  for (const L of levels) {
    const b = L.s ? buf('s1lvl', 0.25) : buf('s1lvl0', 1, 0);
    b.g.filter = blurF(b, L.s);
    b.g.fillStyle = '#000';
    b.g.fill(shape);
    b.g.filter = 'none';
    cover(b, conicMask(b.g, cx, cy, lead, L.w, 2), 'destination-in');
    blit(M.g, b, 1, 'lighter');
  }
  cover(M, conicMask(M.g, cx, cy, lead, (a) => smoothstep(-30, 24, sg(a)) ** 2.2, 1), 'destination-in');
  applyField(M);
  blit(stage.g, M);
}

/* ------------------------------------------------------------------ S2 macro terminal + centre-out wipe */

// Core hue (C stop-table deg) per frame, one step every 4 frames (timing measured on the film's wipe).
const S2_HUE = [[fr(291), 250], [fr(292), 258], [fr(294), 285], [fr(296), 309], [fr(298), 348], [fr(300), 387],
  [fr(302), 414], [fr(304), 440], [fr(306), 455], [fr(308), 467], [fr(310), 482], [fr(312), 496],
  [fr(316), 506], [fr(323), 512]];
const S2_LAG = [[fr(292), 2.5 / 60], [fr(300), 2.5 / 60], [fr(308), 5 / 60], [fr(314), 10 / 60], [fr(318), 14 / 60], [fr(322), 18 / 60]];
// rim width (px, exp falloff of the lag): widens so a violet/magenta rim survives to the cut
const S2_RIM = [[fr(292), 50], [fr(304), 60], [fr(314), 95], [fr(322), 110]];
const S2 = { cx: 350, cy: 560, R: 1130, term: 78, ax: 455, ay: 960 };
// No horizontal band: the film's bar here is its glyph's crossbar, and any band joined to (or
// floating beside) the terminal at the C's centre height reads as a G (final gate, 2026-12-14).

function drawS2(t) {
  const lt = t - fr(292);
  const s = 1 + 0.1225 * progress(lt, 0, 0.5, [0.25, 0.35, 0.45, 1]); // slow push-in
  const { cx, cy, R, term, ax, ay } = S2;
  const ri = R * 0.6;
  // per-depth hue: rims lag the core (2.5 frames early, growing to 18 by the end; exp falloff)
  const LAG = keyframes(t, S2_LAG), RIM = keyframes(t, S2_RIM), uLut = new Float32Array(321);
  for (let d = 0; d <= 320; d++) uLut[d] = keyframes(t - LAG * Math.exp(-d / RIM), S2_HUE);

  // depth = distance (screen px) to the nearest edge of the stroke: outer arc, inner arc and the
  // terminal's cut line, so each new hue grows from the stroke's medial axis
  paintField((x, y) => {
    const lx = ax + (x - ax) / s, ly = ay + (y - ay) / s;
    const dx = lx - cx, dy = cy - ly;
    const r = Math.sqrt(dx * dx + dy * dy);
    const css = 90 - Math.atan2(dy, dx) / D2R;
    const dl = (((css - term) % 360) + 360) % 360; // degrees clockwise from the terminal
    const dT = dl < 90 ? r * Math.sin(dl * D2R) * s : 1e4;
    let d = Math.min((R - r) * s, (r - ri) * s, dT);
    d = d < 0 ? 0 : d > 320 ? 320 : d;
    return uLut[d | 0];
  }, lutS1); // smoothed table: lagging rims blend through the wheel without steps

  const S = buf('s2shape');
  const g = S.g;
  g.save();
  g.translate(ax, ay); g.scale(s, s); g.translate(-ax, -ay);
  g.fillStyle = '#000';
  g.fill(new Path2D(cMarkPath({ size: 2 * R, cx, cy, rotation: term - 128 })), 'evenodd');
  g.restore();
  applyField(S);
  blit(stage.g, S);
}

/* ------------------------------------------------------------------ S3-S6 hero C, morph, ring, collapse */

const HERO = { cx: 961, cy: 540 };
const RING = { cx: 960.5, cy: 540.5 };

function heroSize(t) { return 150 + 83 * progress(t, fr(323), fr(323) + 0.867, 'arrive'); }

// Conic offset from rest (CW degrees) per frame, measured by hue-profile cross-correlation at
// mid-stroke against the rest profile (review, f323-369): the gradient turns ~213 deg CCW into rest,
// ~20 deg/frame at the cut and decelerating to 0 by f367-369 (the analysis' 75 deg was wrong).
// Film offsets 213/172/144/123/106/92/80/61/44/31/21 at f323..353; the keys below are those minus
// the measurement's own bias on the C silhouette (one correction pass, so the same metric matches).
const HERO_SPIN = monotoneCurve([[323, 216], [325, 169], [327, 139], [329, 115], [331, 96], [333, 83],
  [335, 71], [339, 55], [343, 40], [349, 28], [353, 19], [357, 12], [361, 6], [365, 3], [367, 1], [369, 0]]);

function drawHero(t) {
  const f = t * 60;
  const size = heroSize(t);
  const angle = f >= 369 ? 0 : HERO_SPIN(Math.max(323, f));
  drawCMark(stage.g, { cx: HERO.cx, cy: HERO.cy, size, angle });
}

function ringAngleAt(t) {
  if (t < 6.5) return -342 - 1500 * (6.5 - t); // extrapolated peak velocity before the ring shot
  return -342 * (1 - progress(t, 6.5, 6.5 + 0.933, 'settle'));
}

// Morph per frame (measured glyph heights 236, 238, 249, 269, 298, 329, 359 over frames 383-389):
// the size accelerates and the opening closes late. Frame 389 is still crisp (edge 10-90 about 2 px)
// and fully saturated in the C's own hue order; the order flips to the ring's on the cut at f390
// with no transitional frame, so there is no RGB crossfade (it went brown/olive, never-grey rule).
const MORPH = [
  [fr(383), { size: 233, gap: 38, blur: 0 }], [fr(384), { size: 235, gap: 38, blur: 0.3 }],
  [fr(385), { size: 246, gap: 36, blur: 0.6 }], [fr(386), { size: 266, gap: 33, blur: 0.8 }],
  [fr(387), { size: 295, gap: 26, blur: 0.8 }], [fr(388), { size: 326, gap: 15, blur: 0.7 }],
  [fr(389), { size: 356, gap: 3, blur: 0.4 }],
];

/**
 * C stop table with the hidden opening squeezed into the current gap: the magenta/violet transition
 * (54..124 deg, parked in the 52..128 opening at rest) is remapped into 90 +/- gap so the closing
 * terminals stay red (upper) and blue (lower) instead of exposing the hidden magenta.
 */
function cmarkStopsForGap(gap) {
  const a0 = Math.max(54, 92 - gap), a1 = Math.min(124, 88 + gap); // identity at the rest gap (38)
  const map = (a) => (a <= 54 ? (a * a0) / 54 : a <= 124 ? a0 + ((a - 54) * (a1 - a0)) / 70
    : a <= 178 ? a1 + ((a - 124) * (178 - a1)) / 54 : a);
  return CONIC_STOPS.cmark.map(([a, c]) => [map(a), c]);
}

function drawMorph(t) {
  const m = keyframes(t, MORPH);
  drawCMark(stage.g, { cx: HERO.cx, cy: HERO.cy, size: m.size, gapHalf: m.gap, blur: m.blur, angle: 0,
    stops: cmarkStopsForGap(m.gap) });
}

// The ring collapses on an accelerating curve measured from the film's outer R (353 at f444,
// 351/341/322/292/241 at f446/448/450/452/454: 2/11/28/55/100% of the drop).
const C0 = 7.39;
const COLLAPSE = monotoneCurve([[443.5, 0], [446, 0.018], [448, 0.107], [450, 0.277], [452, 0.545], [454, 1]]);
const ringGrow = (t) => lerp(201, 354, progress(t, 6.5, 6.5 + 0.93, 'settle'));
const ringR = (t) => ringGrow(t) - 113 * COLLAPSE(t * 60);
const ringInner = (t) => lerp(0.6, 0.55, progress(t, 6.5, 6.5 + 0.93, 'settle'));

// Orbit particles (measured s02 f407-454, per-frame blob centroids). ORBIT_PARTICLES gives the
// rest layout (satellite offsets from their big disc, size factor of R, colour); the big discs
// follow their measured tracks (math degrees, CCW from +x, by frame), so speed and rest angle
// come straight from the film: born already moving (blue f407, red f409, yellow f411, green
// f412), fastest at birth, still creeping during the collapse. Orbit radius = 1.2 x ring R.
const P_TRACK = [
  [[407, 106.5], [409, 94.0], [411, 81.5], [413, 70.5], [415, 61.2], [417, 52.4], [420, 41.0], [422, 35.0],
    [424, 30.0], [426, 25.6], [428, 21.8], [430, 18.8], [432, 16.6], [436, 15.2], [440, 13.0], [444, 11.3],
    [448, 10.6], [454, 10.0]], // blue (centroids before f434 corrected for the merged inner satellite)
  [[412, 152.0], [413, 148.6], [414, 144.8], [415, 141.0], [416, 137.2], [417, 133.4], [418, 130.0],
    [420, 123.7], [422, 118.3], [424, 113.6], [426, 109.5], [428, 106.0], [430, 102.9], [432, 100.3],
    [434, 98.1], [436, 96.3], [438, 94.8], [440, 93.5], [444, 91.9], [448, 91.2], [454, 90.6]], // green
  [[411, 226.8], [412, 222.6], [413, 218.1], [414, 213.7], [415, 209.3], [416, 205.2], [418, 197.0],
    [420, 190.0], [422, 184.5], [424, 179.8], [426, 175.8], [428, 172.8], [430, 170.8], [432, 168.2],
    [434, 166.0], [436, 164.1], [440, 161.4], [444, 159.8], [448, 159.0], [454, 158.4]], // yellow (f418-428 de-merged)
  [[409, 337.6], [410, 332.4], [411, 327.2], [412, 321.8], [413, 316.7], [417, 299.4], [418, 295.8],
    [420, 289.5], [422, 284.0], [424, 279.2], [426, 275.1], [428, 271.5], [430, 268.5], [432, 265.8],
    [434, 263.6], [436, 261.7], [438, 260.2], [440, 259.0], [444, 257.3], [448, 256.6], [454, 255.8]], // red
].map((tr) => ({ born: tr[0][0], css: monotoneCurve(tr.map(([f, m]) => [f, 90 - m]), { extrapolate: 'linear' }) }));
// Satellites emerge from under their big disc already ~45% of the way to their rest offset
// (blue/green/yellow 5 frames after the parent's birth, red 8), then ease out with tau 11 frames.
// Red's pair is visible from 6 frames (still close to the parent). The inner (rank 1) satellite
// starts later; blue's stays hidden under its parent until about f434.
const P_SAT_DELAY = [5, 5, 5, 8];
const P_SAT_SHOW = [5, 5, 5, 6];
const P_SAT1 = [14, 2, 2, 1];
const satSplit = (lf) => (lf < 0 ? 0 : lf < 5 ? (0.45 * lf) / 5 : 1 - 0.55 * Math.exp(-(lf - 5) / 11));
const P_BIG = Object.fromEntries(ORBIT_PARTICLES.filter((o) => o.rank === 0).map((o) => [o.group, o]));
const P_SIZE = 0.945; // ORBIT_PARTICLES sizes are ~5% larger than the film's discs (71.5 / 43 px)

/** Particle states at time t (pure). `ghost` = also return not-yet-born particles (for trails). */
function particlesAt(t, ghost = false) {
  const f = t * 60;
  const grow = ringGrow(t), cf = ringR(t) / grow; // collapse factor of the ring
  const out = [];
  for (const o of ORBIT_PARTICLES) {
    const tr = P_TRACK[o.group];
    const g = o.group, d1 = o.rank === 1 ? P_SAT1[g] : 0;
    const delay = o.rank === 0 ? 0 : P_SAT_SHOW[g] + d1;
    const lf = f - tr.born; // frames since the parent's birth
    // ghosts (trail samples) may reach 0.3 frame before birth, never further: streaks grow from
    // nothing at birth and a satellite's trail never links back to its parent
    if (lf < delay - (ghost ? 0.3 : 0)) continue;
    const big = P_BIG[o.group];
    const split = o.rank === 0 ? 0 : satSplit(lf - P_SAT_DELAY[g] - d1 + 5);
    const angle = tr.css(f) + wrap180(o.angle - big.angle) * split;
    // particles lag the ring's implosion (r keeps ~20% of the ring's relative shrink)
    const rr = 1.2 * grow * (1 - 0.8 * (1 - cf));
    const a = angle * D2R;
    // pop in opaque; green (and every satellite) starts pale for about a frame
    const pale = o.rank > 0 || o.group === 1;
    out.push({
      key: o.color, x: RING.cx + rr * Math.sin(a), y: RING.cy - rr * Math.cos(a),
      r: (354 * o.size * P_SIZE) / 2 * lerp(1, 0.86, 1 - cf), color: o.color, rank: o.rank,
      alpha: pale ? clamp(0.3 + 0.7 * (lf - delay)) : 1,
    });
  }
  return out;
}

function drawRing(t) {
  const g = stage.g;
  const R = ringR(t);
  drawConicRing(g, { cx: RING.cx, cy: RING.cy, outer: R, inner: R * ringInner(t), angle: ringAngleAt(t) });
  // particles: motion streaks sampled from their own past positions (about 2.5 frames of travel,
  // 1 frame while imploding), so fast particles smear and slow ones read as clean discs.
  // Satellites are drawn under the big discs (they emerge from beneath them).
  const heads = particlesAt(t).sort((p, q) => q.rank - p.rank);
  const alphaOf = Object.fromEntries(heads.map((q) => [q.key, q.alpha]));
  const N = 14, span = (t > C0 ? 1.1 : 2.6) / 60;
  for (let i = N; i >= 1; i--) {
    const fade = 0.42 * (1 - i / (N + 1)) ** 1.1;
    for (const q of particlesAt(t - (span * i) / N, true)) {
      const al = alphaOf[q.key];
      if (!al || (q.rank > 0 && i > N * 0.4)) continue; // satellites: short trails (no bridge to the parent)
      g.globalAlpha = al * fade;
      g.fillStyle = q.color;
      g.beginPath(); g.arc(q.x, q.y, q.r, 0, Math.PI * 2); g.fill();
    }
  }
  for (const q of heads) {
    g.globalAlpha = q.alpha;
    g.fillStyle = q.color;
    g.beginPath(); g.arc(q.x, q.y, q.r, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
}

/* ------------------------------------------------------------------ S7 planet + moons */

const DOME = { cx: 955, cy: 1442, R: 720, ax: 955, ay: 587, ballX: 955, ballY: 497, ballD: 180, satD: 84, orbit: 932 };
// Measured end-of-beat dome rows (y = 1060, x = 440..1560 step 140) + hue-wheel extensions.
// Colours are BT.709 (compare.py truth): the original BT.601 JPEG samples were converted with
// tools/fix709.py and checked against compare.py source frames (balls and rows within ~4 levels).
// The fill is a conic gradient about the dome centre (bands fan out radially); scrolling = rotation.
const BEATS = [
  { f0: 455, dir: 1, ball: '#41CA50', zEnd: 1.076, shift: -49,
    trail: [62, 2.3], lead: [88, 6, 0, 1], smear: [40, 0, 6, 20],
    outer: { c: '#39D8F6', A: 35.5, fb: -7.55 }, inner: { c: '#1DCC8B', A: 25, fb: 5.4 },
    ext: [['#FE911A', '#FEB506', '#FECC03'], ['#318FFA', '#3286FF', '#5583FF']],
    row: ['#DFDB1C', '#ADDC31', '#78D845', '#40CA52', '#12BE5F', '#0BBC60', '#07B093', '#09A6C4', '#19A0D1'] },
  { f0: 488, dir: -1, ball: '#FB413C', zEnd: 1.034, shift: 48,
    trail: [18, 7], lead: [30, 12, 0, 1], smear: [65, 30, 6, 12],
    outer: { c: '#FB5FA8', A: 35.5, fb: -19.2 }, inner: { c: '#FE618B', A: 25, fb: -5.5 },
    ext: [['#258BF4', '#3286FF', '#7B75F7'], ['#FFB20C', '#FEC505', '#FECC03']],
    row: ['#CA72E7', '#F068C8', '#FB4F72', '#FB423E', '#FB423C', '#FB4D36', '#FB662B', '#FF8120', '#FE9815'] },
  { f0: 517, dir: 1, ball: '#388CFF', zEnd: 1.011, shift: -49,
    trail: [13, 5], lead: [15, 8, 0, 1], smear: [84, 0, 9, 9],
    outer: { c: '#9C9DFE', A: 35.5, fb: -7 }, inner: { c: '#637FFF', A: 20, fb: 6.6 },
    ext: [['#0DBC5E', '#0DBA64', '#09B48A'], ['#F85E91', '#FA4A60', '#FB423C']],
    row: ['#03ACAA', '#0DA4C8', '#1C9EDC', '#3492F8', '#368BFF', '#4D82FF', '#A576F6', '#DC6EDE', '#F57CC8'] },
  { f0: 548, dir: -1, ball: '#FCD307', zEnd: 1.0, shift: 50,
    trail: [14, 6], lead: [28, 6, 0, 1], smear: [75, 0, 6, 12],
    outer: { c: '#D9F151', A: 28, fb: -4 }, inner: { c: '#FEEA1E', A: 19, fb: 0.3 },
    ext: [['#09B194', '#0DBC5E', '#1DC15B'], ['#FE662C', '#FB4F37', '#FB423C']],
    row: ['#4BCE52', '#70D744', '#B6DB2E', '#F9D90E', '#FDD208', '#FECA02', '#FEB707', '#FD9916', '#F9892E'] },
];
// Conic stop tables about the dome centre (hue bands fan out radially and converge below the
// frame; verified on four beats: band lines tilt toward the dome centre). Measured row -> CSS angle.
for (const b of BEATS) {
  const yb = DOME.ay + (1060 - DOME.ay) / b.zEnd;
  const ang = (x) => Math.atan2(DOME.ax + (x - DOME.ax) / b.zEnd - DOME.cx, DOME.cy - yb) / D2R;
  // the x = 1560 sample sits on the anti-aliased rim (mixed with white), so it is dropped
  const pts = b.row.slice(0, 8).map((c, i) => [ang(440 + 140 * i), c]);
  const step = (pts[7][0] - pts[0][0]) / 7;
  const left = b.ext[0].map((c, i) => [pts[0][0] - step * (3 - i), c]);
  const right = b.ext[1].map((c, i) => [pts[7][0] + step * (i + 1), c]);
  b.stops = [...left, ...pts, ...right];
}
function domeConic(g, b, rot) {
  const gr = g.createConicGradient((-270 + rot) * D2R, DOME.cx, DOME.cy); // starts at CSS -180 (south)
  const st = b.stops;
  gr.addColorStop(0, st[0][1]);
  for (const [a, c] of st) gr.addColorStop(clamp((a + 180) / 360), c);
  gr.addColorStop(1, st[st.length - 1][1]);
  return gr;
}
// Hue-fan scroll progress over frames since the cut, measured on all four beats by inverting the
// stop table at 30 fixed points (work/scenes/02-brand-c/rt/fit_scroll.py): fastest at the cut,
// then an ease-out (about 1 - e^(-lf/9)), settled by the end of the beat.
const SCROLL = monotoneCurve([[0, 0], [1, 0.09], [2, 0.18], [3, 0.29], [4, 0.37], [5, 0.43], [6, 0.48],
  [8, 0.56], [10, 0.64], [12, 0.7], [14, 0.75], [16, 0.8], [18, 0.84], [20, 0.88], [22, 0.9], [24, 0.93],
  [26, 0.95], [28, 0.97], [30, 0.985], [32, 1]]);

const zoomAt = (f) => 1 + 0.179 * (Math.exp(-(f - 455) / 45) - Math.exp(-121 / 45));
const satAngle = (s, lf) => (lf < s.fb ? 0 : s.A * (1 - Math.exp(-(lf - s.fb) / 14)));

/*
 * Dome smear after each cut (measured 10-90 edge widths along the dome normal at CSS -60..60 deg,
 * work/scenes/02-brand-c/rt/domeedge.py): the soft zone covers the leading side and recedes
 * outward as the beat goes on. Local blur sigma = SMEAR_SIG * E(lf) * smoothstep(a, a + 76, theta),
 * theta = CSS angle toward the satellites' side, a = -31 + 2.4 lf; E holds for 3 frames, then
 * decays with tau 22 frames (least-squares fit to 4 beats x 10 frames x 4 angles, rt/fit_smear.py;
 * widths ~125 px at the cut, still ~40 px 20 frames in).
 * Rendered as a crossfade of 4 blur levels (0, .25, .55, 1 x sigma) with conic masks, so the
 * blur varies continuously: no crisp contour survives inside the soft zone.
 */
const SMEAR_SIG = 56;
const BAND_TILT = 50, BAND_TAU = 16, TILT_COMP = 0.46;
const SMEAR_LV = [0, 0.25, 0.55, 1];
const smearE = (lf) => (lf < 3 ? 1 : Math.exp(-(lf - 3) / 22)) * (1 - smoothstep(29, 34, lf));
const smearFrom = (lf) => -31 + 2.4 * lf;
/** Level j weight for normalised local blur v (0..1): hat functions over SMEAR_LV. */
function levelW(j, v) {
  const L = SMEAR_LV, x = L[j];
  if (j > 0 && v <= x && v >= L[j - 1]) return (v - L[j - 1]) / (x - L[j - 1]);
  if (j < L.length - 1 && v >= x && v <= L[j + 1]) return (L[j + 1] - v) / (L[j + 1] - x);
  return v === x ? 1 : 0;
}

function drawDome(t) {
  const f = t * 60;
  let bi = BEATS.length - 1;
  while (bi > 0 && f < BEATS[bi].f0 - 0.5) bi--;
  const b = BEATS[bi];
  const lf = Math.max(0, f - b.f0); // frames since the cut
  const Z = zoomAt(f);
  // the first beat lands low and tilts up (the dome travels further than the ball: parallax)
  const land = bi === 0 ? Math.exp(-lf / 2.4) : 0;
  const cam = (g, dy) => { g.translate(DOME.ax, DOME.ay + dy); g.scale(Z, Z); g.translate(-DOME.ax, -DOME.ay); };

  // dome: conic hue fan about its centre, rotating toward the satellites' side
  const tilt = -BAND_TILT * b.dir * Math.exp(-lf / BAND_TAU);
  // the twist about the top point also turns the fan's lower half back by about 0.3 x tilt
  // (re-measured with rt/fit_scroll.py), so the conic rotation compensates
  const rot = b.shift * (1 - SCROLL(lf)) + TILT_COMP * tilt;
  const dyD = 70 * land;
  // right after the cut the hue bands are tilted (they lean toward the satellites' side and run
  // near-parallel across the dome top, rt/bandtilt.py), then straighten into the radial fan:
  // modelled as a horizontal shear of the hue pattern about the dome's top row (the fan's
  // convergence point slides far off to the side, so the bands read as parallel diagonals)
  const paintDome = (g) => {
    g.save();
    cam(g, dyD);
    g.beginPath(); g.arc(DOME.cx, DOME.cy, DOME.R, 0, Math.PI * 2); // path fixed before the twist
    const ty = DOME.cy - DOME.R;
    const k = -Math.tan(tilt * D2R);
    g.transform(1, 0, k, 1, -k * ty, 0); // shear about the top row
    g.fillStyle = domeConic(g, b, rot);
    g.fill();
    g.restore();
  };
  const sig = SMEAR_SIG * smearE(lf);
  if (sig < 0.5) {
    paintDome(stage.g);
  } else {
    // variable leading-side blur: weighted sum of blur levels (masks sum to 1 at every angle)
    const ccx = DOME.ax + (DOME.cx - DOME.ax) * Z, ccy = DOME.ay + dyD + (DOME.cy - DOME.ay) * Z;
    const a0 = smearFrom(lf);
    const v = (phi) => smoothstep(a0, a0 + 76, b.dir * (phi > 180 ? phi - 360 : phi));
    const A = buf('domeA', 1, 0);
    paintDome(A.g);
    cover(A, conicMask(A.g, ccx, ccy, 0, (phi) => levelW(0, v(phi))), 'destination-in');
    for (let j = 1; j < SMEAR_LV.length; j++) {
      const sj = sig * SMEAR_LV[j];
      // low-res buffer sized so the blur is ~6 device px: cheap and smooth when upscaled
      const B = buf(`domeB${j}`, blurScale(sj, 6, 1 / 16, 0.5));
      B.g.filter = blurF(B, sj);
      paintDome(B.g);
      B.g.filter = 'none';
      cover(B, conicMask(B.g, ccx, ccy, 0, (phi) => levelW(j, v(phi))), 'destination-in');
      blit(A.g, B, 1, 'lighter'); // premultiplied sum = exact crossfade
    }
    blit(stage.g, A);
  }

  const g = stage.g;
  // big ball: a disc that settles from a larger landing size, defocused on the satellites' travel
  // side only (crossfade of a crisp and a blurred layer along x, so no crisp contour survives
  // inside the soft half); the trailing edge is crisp after 2-3 frames. The blurred layer carries
  // a faint fringe in the outer satellite's hue, as in the film.
  const [T0, tT] = b.trail, [l1, t1, l2, t2] = b.lead, [w0, wS, hold, tW] = b.smear;
  const W = (w0 * (lf < hold ? 1 : Math.exp(-(lf - hold) / tW)) + wS * Math.exp(-lf / 1.5)) * (1 - smoothstep(18, 26, lf));
  const trail = T0 * Math.exp(-lf / tT);
  const lead = l1 * Math.exp(-lf / t1) + l2 * Math.exp(-lf / t2);
  const r = DOME.ballD / 2 + (trail + lead) / 2 / Z;
  const bx = DOME.ballX + (b.dir * (lead - trail)) / 2 / Z, by = DOME.ballY;
  const iso = 4.5 * Math.exp(-lf / 1.6); // brief defocus of the whole ball right at the cut
  const sb = W / 2.4; // blur sigma whose 10-90 edge width is W (stage px)
  const ballPath = (gg, rr) => {
    gg.save(); cam(gg, 42 * land); gg.beginPath(); gg.arc(bx, by, rr, 0, Math.PI * 2); gg.restore();
  };
  // screen-space x of the ball centre and radius, for the crossfade mask
  const sx = DOME.ax + (bx - DOME.ax) * Z, sr = r * Z;
  const lmask = (gg) => {
    const gr = gg.createLinearGradient(sx - b.dir * 0.35 * sr, 0, sx + b.dir * 0.85 * sr, 0);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
    return gr;
  };
  if (sb < 0.6) {
    g.filter = iso > 0.3 ? `blur(${(iso * stage.k).toFixed(2)}px)` : 'none';
    g.fillStyle = b.ball; ballPath(g, r); g.fill();
    g.filter = 'none';
  } else {
    const A = buf('ballA', 1, 0);
    A.g.filter = iso > 0.3 ? blurF(A, iso) : 'none';
    A.g.fillStyle = b.ball; ballPath(A.g, r); A.g.fill();
    A.g.filter = 'none';
    cover(A, lmask(A.g), 'destination-out');
    const B = buf('ballB', blurScale(sb, 5, 1 / 8, 0.5));
    B.g.filter = blurF(B, sb);
    const fr0 = clamp(sb / 12) * 0.55;
    if (fr0 > 0.01) { B.g.globalAlpha = fr0; B.g.fillStyle = b.outer.c; ballPath(B.g, r + sb * 0.45 / Z); B.g.fill(); B.g.globalAlpha = 1; }
    B.g.fillStyle = b.ball; ballPath(B.g, r); B.g.fill();
    B.g.filter = 'none';
    cover(B, lmask(B.g), 'destination-in');
    blit(A.g, B, 1, 'lighter');
    blit(g, A);
  }
  g.save();
  cam(g, 42 * land);
  // satellites in front; a newborn satellite is still defocused for a few frames
  for (const sat of [b.outer, b.inner]) {
    if (lf < sat.fb) continue;
    const d = satAngle(sat, lf);
    const a = (90 - b.dir * d) * D2R;
    const rr = DOME.orbit + Math.max(0, d - 30) * 1.6;
    const sb = 26 * Math.exp(-(lf - sat.fb) / 3.5);
    g.filter = sb > 0.3 ? `blur(${(sb * stage.k).toFixed(2)}px)` : 'none';
    g.fillStyle = sat.c;
    g.beginPath();
    g.arc(DOME.cx + rr * Math.cos(a), DOME.cy - rr * Math.sin(a), DOME.satD / 2, 0, Math.PI * 2);
    g.fill();
  }
  g.filter = 'none';
  g.restore();
}

/* ------------------------------------------------------------------ scene */

function render(t) {
  stage.clear();
  const n = Math.round(t * 60);
  if (n < 292) drawS1(t);
  else if (n < 323) drawS2(t);
  else if (n < 384) drawHero(t);
  else if (n < 390) drawMorph(t);
  else if (n < 455) drawRing(t);
  else drawDome(t);
}



export default {
  id: '02-brand-c',
  title: 'Brand C',
  t0: T0,
  t1: T1 - 1 / 60, // frame 576; frame 577 (9.617) is already the next shot
  mode: 'paper',
  poster: 7.35,

  async mount(root, ctx) {
    // backing store capped at 1.5 device px per stage px (the harness default)
    stage = ctx.canvas({ maxPixelRatio: 1.5 });
    if (!lutCmark) lutCmark = buildLut(MACRO_STOPS);
    if (!lutS1) lutS1 = smoothLut(lutCmark, 9);
    const fw = Math.ceil((W + 2 * PAD) / FIELD_DIV), fh = Math.ceil((H + 2 * PAD) / FIELD_DIV);
    const c = document.createElement('canvas');
    c.width = fw; c.height = fh;
    const g = c.getContext('2d');
    field = { c, g, img: g.createImageData(fw, fh), w: fw, h: fh };
    // warm-up: draw one frame of every shot (and the blur levels of an S7 cut) once, so buffers
    // are allocated and GPU paths compiled before playback reaches them; update() redraws anyway
    // (yielding between them: as a /film preload this used to block playback for ~270 ms in one task)
    for (const w of [4.4, 4.9, 5.5, 6.45, 6.9, 7.5, 7.583, 7.65, 7.75, 8.2]) {
      if (!stage) return; // unmounted meanwhile
      render(w);
      if (ctx.yield) await ctx.yield();
    }
    if (!stage) return;
    stage.clear();
  },

  update(t) {
    render(t);
  },

  unmount() {
    stage = null;
    field = null;
    for (const k of Object.keys(bufs)) delete bufs[k];
  },
};

// exported for the caption/debug page only (no side effects)
export const SHOTS = [
  { id: 'S1', t0: fr(262), t1: fr(291) }, { id: 'S2', t0: fr(292), t1: fr(322) },
  { id: 'S3', t0: fr(323), t1: fr(383) }, { id: 'S4', t0: fr(384), t1: fr(389) },
  { id: 'S5', t0: fr(390), t1: fr(444) }, { id: 'S6', t0: fr(444), t1: fr(454) },
  { id: 'S7', t0: fr(455), t1: fr(576) },
];
