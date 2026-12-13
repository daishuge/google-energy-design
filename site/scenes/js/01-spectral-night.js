/**
 * 01-spectral-night: video window 0.000-4.367 s (the opening of the film, home-page hero).
 *
 * Shots (true video time, t = frame / 60):
 *   0.000-0.083  pure black
 *   0.083-1.500  spectral aurora: a rainbow strip blooms up from the bottom edge and slides left
 *   1.400-3.250  residual violet haze (the aurora tail at ~10% brightness), gone by 3.25
 *   0.900-1.683  light streak pops on already ~230 px long and draws along the invisible pill
 *   1.633-1.850  the far (top) edge lights up; the "+" de-blurs; "Ask anything" develops
 *   1.850-4.350  comet orbit: a ~50% perimeter comet circles the pill clockwise, slow middle,
 *                accelerating into the cut; the group pulls back to x0.96
 *   4.367        hard cut (next scene)
 *
 * Rendering: one WebGL fragment shader computes the whole light field per pixel (aurora +
 * comet), the plus and the placeholder are DOM on top. The comet is drawn analytically on the
 * pill centreline: for every pixel the nearest centreline point gives an arc position and a
 * signed distance. Colour and brightness along the arc come from the measured perimeter LUT
 * (data/01-spectral-night-lut.json, 0.05 s x 20 px: work/s01-dark-intro/ref/perimeter_lut.json converted
 * from its BT.601 JPEG sampling to BT.709 with tools/fix709.py), resampled between LUT frames
 * with motion compensation (the LUT frames are warped onto the current head position, so the
 * 1100-1700 px/s draw-on and the 1300 px/s exit do not ghost). The cross-section is a fitted
 * two-gaussian core plus an outward-only bloom at two widths (crisp inner edge) and an inner wash;
 * the bloom strengths per arc bin and LUT frame were fitted to the footage
 * (data/01-spectral-night-comet.json). The aurora is rebuilt from its colour measured at three
 * heights (data/01-spectral-night-aurora.json).
 * If WebGL is unavailable a Canvas 2D approximation with the energy.js primitives is drawn.
 *
 * Pure in t: no clocks, no randomness (the dither is a hash of the pixel position).
 */
import { cubicBezier, clamp, smoothstep, keyframes, createAurora, createComet, pillPath, COMET_NIGHT_TRAIL } from '/assets/energy/energy.js';

const T_START = 0;
const T_END = 4.367;
const T_LAST = 4.35; // last dark frame (261); content holds this pose until the cut
const W = 1920, H = 1080;

/* ---------------------------------------------------------------- measured constants */

// Pill centreline (stroke-peak fit). Arc lengths use the LUT parameterisation (cap radius 92.5)
// so that arc positions match the perimeter LUT; distances use the measured radius 91.7.
const GEO = { cx1: 516.6, cx2: 1399.6, cy: 540.0, r: 91.7, ra: 92.5 };
const ARC_L = GEO.cx2 - GEO.cx1;
const PERIM = 2 * ARC_L + 2 * Math.PI * GEO.ra; // 2347.2
const ARC_STEP = 2;                              // px of arc per texel
const ARC_N = Math.ceil(PERIM / ARC_STEP);       // 1174

// Comet / pill transform (the s01 report fit, the frame the LUT was measured in):
// translateX +443 -> 0 over 0.90-3.40 s, cubic-bezier(.1,.8,.05,1); pull-back scale keys about (960,538).
const slideComet = cubicBezier(0.1, 0.8, 0.05, 1);
const SCALE_KEYS = [[0, 1], [2.7, 1], [2.9, 1.0027], [3.1, 1.0], [3.3, 0.996], [3.5, 0.992], [3.7, 0.987], [3.9, 0.981], [4.1, 0.974], [4.3, 0.965], [4.333, 0.964], [4.35, 0.9635]];
const cometTx = (t) => 443 * (1 - slideComet(clamp((t - 0.9) / 2.5)));
const cometScale = (t) => keyframes(t, SCALE_KEYS);

// Plus + placeholder transform, refit to the footage (plus centroid frames 100-261, text ink edges
// frames 176-261): slide +443 -> 0 over 0.90-3.507 s on cubic-bezier(0,.832,.175,1) (rms 0.24 px);
// pull-back scale from the per-frame text width (smoothed), about (927.7, 538); it ends with a fast
// push in the last five frames. The pill itself keeps the report transform above (its right cap
// matches that one at the last frame, not this one).
const slideText = cubicBezier(0, 0.832, 0.175, 1);
const textTx = (t) => 443 * (1 - slideText(clamp((t - 0.9) / 2.607)));
const TEXT_SCALE_KEYS = [[0, 1], [2.933, 1.0005], [2.983, 0.9999], [3.033, 0.9994], [3.083, 0.9988], [3.133, 0.9981], [3.183, 0.9973],
  [3.233, 0.9964], [3.283, 0.9953], [3.333, 0.9941], [3.383, 0.9931], [3.433, 0.9921], [3.483, 0.991], [3.533, 0.9897], [3.583, 0.9885],
  [3.633, 0.9875], [3.683, 0.9862], [3.733, 0.9848], [3.783, 0.9832], [3.833, 0.9817], [3.883, 0.9802], [3.933, 0.9787], [3.983, 0.9772],
  [4.033, 0.9756], [4.083, 0.9738], [4.133, 0.9719], [4.183, 0.9701], [4.233, 0.9678], [4.267, 0.9669], [4.283, 0.9658], [4.3, 0.9638],
  [4.317, 0.9606], [4.333, 0.9564], [4.35, 0.9503]];
const textScale = (t) => keyframes(t, TEXT_SCALE_KEYS);
const TEXT_ORIGIN = [927.7, 538];

// Plus icon: 45.3 px, 4.0 px stroke, centred on (about) the left cap's arc centre; rest centre refit to the footage.
const PLUS = { cx: 515.5, cy: 539.3, size: 45.3, stroke: 4.0 };
// Placeholder: Google Sans Flex 400 (opsz 20), cap height 32.3 px -> 45.1 px; ink box at rest x 588.2-844.1,
// cap top 522.4, baseline 555.3. Font and position live in css/01-spectral-night.css.
const TEXT = { copy: 'Ask anything' };
// Neutral copy for branding surfaces (home hero, social card): ?copy=c. The scene page itself keeps
// the film's placeholder, which is the subject of the study. Whitelisted, never free text from the URL.
const COPY_VARIANTS = { c: 'Ask C' };

// Reveal timing, fitted per glyph to the footage. Opacity and blur have separate curves:
//   opacity = g((t - start) / dur),        g = cubic-bezier(.81,.034,.496,.5) (fitted, shared)
//   blur    = 10px * (1 - (t - b0) / (b1 - b0)), clamped to [0, 10]
// Every letter starts brightening at about the same time (1.12-1.25 s) and later letters take longer,
// so the word develops left to right like a widening soft wipe. The blur schedule was fitted to the
// footage's per-glyph blur (gradient/peak ratio inverted through our own rendering of known blur, on
// frames where the glyph is bright enough to measure); each glyph is fully sharp at b1 = 2.19 (A) ...
// 3.00 (g), within 0.05 s of the s01 report's full-brightness times (A 2.15 ... g 2.95). The opacity
// ease and start/dur were then fitted jointly to the measured per-letter peak brightness through the
// rendered blur attenuation (rms 0.01-0.03 of full brightness, also in the dim start).
// Tools: work/scenes/01-spectral-night/tools/{blurcal,srcblur,revfit2,revfit3}.py. "n" takes its
// neighbours' opacity timing: its peak window catches their blurred light.
const GLYPH_EASE = cubicBezier(0.81, 0.034, 0.496, 0.5);
const GLYPH_TIMES = [[1.126, 1.013], [1.151, 0.945], [1.164, 1.016], [1.15, 1.115], [1.134, 1.189], [1.118, 1.262], [1.226, 1.096], [1.234, 1.144], [1.21, 1.29], [1.254, 1.213], [1.145, 1.569]];
// Sub-pixel x nudges per glyph (px): at wght 330 "h" sits ~0.4 px right and "i" ~0.4 px left of the
// footage's glyph centroids (mean over 3.0-4.0 s), the tail "ng" ~0.2 px left.
const GLYPH_NUDGE = [0, 0, 0, 0, 0, 0, 0, -0.4, 0.4, 0.2, 0.2];
const GLYPH_BLUR = [[1.302, 2.185], [1.465, 2.251], [1.453, 2.302], [1.559, 2.426], [1.801, 2.47], [1.607, 2.571], [1.797, 2.606], [1.736, 2.717], [1.661, 2.74], [1.859, 2.825], [1.592, 3.001]];
// Plus: opacity and blur on one progress, e = cubic-bezier(.4,0,.2,1), blur = 10px * (1 - e)
// (calibrated against the measured plus brightness).
const REVEAL_EASE = cubicBezier(0.4, 0, 0.2, 1);
const PLUS_TIME = [1.496, 0.651];
const BLUR_MAX = 10;
// Blur is never set per frame as a CSS radius: small fractional blur radii are quantised by
// Chromium's software compositor (the blur snaps between box sizes, which reads as letters popping
// sharp). Instead the type is stacked in layers with fixed blur radii and each glyph's opacity is
// split between the two layers that bracket its current blur (weights interpolated in sigma^2, so
// the mixture keeps the target second moment). Layers add (plus-lighter inside an isolated group),
// so the sum equals one glyph blurred by about `blur` at the given opacity.
const BLUR_LEVELS = [0, 1, 1.6, 2.4, 3.4, 4.8, 6.8, 10];

// Aurora: the WebGL path uses the measured three-height table (data/01-spectral-night-aurora.json).
// The 2D fallback uses energy.js createAurora (AURORA_STOPS, red stop 4099 -> -205 on lightSweep)
// with this envelope.
const AUR_TEX = 480; // aurora row texture: 4 stage px per texel
const AUR_ROWS = 5;   // rows: h 12, 150, 290 as measured, then h 150 and 290 smoothed across columns
const AUR_SMOOTH = 12; // texels (48 px): gaussian sigma of the smoothed rows used for the upward decay
// Brightness envelope: measured peak value / 205, then the violet haze (~0.11) holds to 2.5 and
// fades linearly to 0 by 3.25.
const AURORA_ENV = [[0.083, 0], [0.1, 0.38], [0.167, 0.81], [0.233, 0.97], [0.27, 1], [0.37, 1], [0.5, 0.956], [0.6, 0.907],
  [0.7, 0.84], [0.8, 0.75], [0.9, 0.644], [1.0, 0.53], [1.1, 0.42], [1.2, 0.3], [1.3, 0.2], [1.37, 0.135], [1.5, 0.11], [2.5, 0.11], [3.25, 0]];

// Comet tuning on top of the data
const TAPER = 0.6;        // extra core narrowing at the head tip (width / (1 + TAPER))
const TAPER_LEN = 150;    // px over which the head taper relaxes
const LUT_GAIN = 1.0;     // brightness gain applied to the LUT colours
const DRAWON_TAIL = 36;   // pinned tail arc during the draw-on (threshold crossing)
const FLARE_LEAD = 0;     // px: optional along-arc lead of the bloom hue (0 = centred blur)
// Pop-on needle (frames 54-59): the streak first appears as a crisp needle (core FWHM ~4 px over the
// whole visible length at 0.900, over the leading ~90 px at 0.933, only at the tip by 0.967) and only
// then grows its fat core. The needle narrows the core (x NEEDLE_NARROW) and drops most of the broad
// core gaussian; the core keeps its peak. NEEDLE_LEN: px behind the head over which the needle holds
// (full to half the length, then easing out), per video time.
const NEEDLE_NARROW = 1.7;
const NEEDLE_BROAD = 0.85;
// Brightness correction over the pop-on (median source/rebuild peak ratio along the streak per frame;
// the 0.05 s LUT frames miss the quick brightening between 0.900 and 0.967).
const POP_GAIN = [[0.9, 0.95], [0.917, 1.04], [0.933, 1.08], [0.95, 1.05], [0.967, 1.02], [0.983, 1.0]];
const NEEDLE_LEN = [[0.89, 400], [0.9, 400], [0.917, 220], [0.933, 130], [0.95, 80], [0.967, 50], [0.983, 30], [1.0, 0]];
// needle weight along the rest of the streak (the line stays crisp inside its glow for a few frames)
const NEEDLE_BASE = [[0.9, 1], [0.917, 0.75], [0.933, 0.5], [0.95, 0.25], [0.967, 0]];

/* ---------------------------------------------------------------- module state */

let st = null;

/* ---------------------------------------------------------------- data preparation */

function hexToRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }

function prepareLut(lutJson) {
  const frames = lutJson.frames.map((f) => {
    const cols = f.colors.map(hexToRgb);
    // Remove the background floor (aurora residue in the early frames): 10th percentile per channel.
    const floor = [0, 1, 2].map((c) => { const v = cols.map((x) => x[c]).sort((a, b) => a - b); return v[Math.floor(v.length * 0.1)]; });
    return { t: f.t, cols: cols.map((x) => x.map((v, c) => Math.max(0, v - floor[c]))) };
  });
  return { t0: frames[0].t, dt: 0.05, step: lutJson.arc_step_px, frames };
}

// Sample a per-bin table (117 bins of 20 px, bin centre 20i+10) at arc a, circular.
function sampleBins(row, a, step, nb, out, stride) {
  const P = PERIM;
  a = ((a % P) + P) % P;
  let u = (a - step / 2) / step;
  let i0, i1, f;
  if (u < 0) { // between the last bin and bin 0 across the seam
    const span = P - ((nb - 1) * step + step / 2) + step / 2;
    i0 = nb - 1; i1 = 0; f = (a + P - ((nb - 1) * step + step / 2)) / span;
  } else if (u > nb - 1) {
    const span = P - ((nb - 1) * step + step / 2) + step / 2;
    i0 = nb - 1; i1 = 0; f = (a - ((nb - 1) * step + step / 2)) / span;
  } else { i0 = Math.floor(u); i1 = Math.min(nb - 1, i0 + 1); f = u - i0; }
  for (let c = 0; c < stride; c++) {
    const v0 = stride === 1 ? row[i0] : row[i0][c], v1 = stride === 1 ? row[i1] : row[i1][c];
    out[c] = v0 + (v1 - v0) * f;
  }
  return out;
}

/** Smoothed head arc (threshold crossing) at video time t, from the 60 fps track. */
function headAt(t) {
  const d = st.data, x = t * 60 - d.frame0;
  const i = Math.max(0, Math.min(d.head.length - 2, Math.floor(x)));
  const f = x - i;
  if (x <= 0) return d.head[0];
  if (x >= d.head.length - 1) return d.head[d.head.length - 1];
  return d.head[i] + (d.head[i + 1] - d.head[i]) * f;
}

/**
 * Warp mode between a LUT frame and the current time: draw-on frames stretch about the pinned
 * tail, orbit frames shift rigidly with the head, the top light-up frames crossfade in place.
 */
function warpFor(tk) {
  if (tk <= 1.62) return 'draw';
  if (tk >= 1.83) return 'shift';
  return 'none';
}
function warpArc(a, mode, headNow, headK, centre) {
  // unwrap the arc into the half-perimeter window around the comet centre (seam safe)
  a = centre - PERIM / 2 + ((((a - centre + PERIM / 2) % PERIM) + PERIM) % PERIM);
  if (mode === 'draw') {
    const den = headNow - DRAWON_TAIL;
    if (den < 1) return a;
    return DRAWON_TAIL + (a - DRAWON_TAIL) * (headK - DRAWON_TAIL) / den;
  }
  if (mode === 'shift') return a - (headNow - headK);
  return a;
}

/** Cross-section basis tables (x = -4..8 px) used to normalise each sample to its peak. */
function profileTables(shape) {
  const gs = (x, sg) => Math.exp(-0.5 * (x / sg) * (x / sg));
  const rows = [];
  for (let x = -4; x <= 8; x += 0.5) {
    const xc = x - shape.offset, side = 1 / (1 + Math.exp(-xc / shape.edge));
    const H = shape.core.reduce((acc, [wgt, sg]) => acc + wgt * gs(xc, sg), 0);
    rows.push([H, gs(xc, shape.outer[0]) * side, gs(xc, shape.outer[1]) * side, gs(xc, shape.inner) * (1 - side)]);
  }
  return rows;
}

/** Fill the arc textures (colour + taper, glow ratios + peak normalisation) for video time t. */
function buildArcs(t) {
  const L = st.lut, G = st.data.glow, nb = L.frames[0].cols.length;
  const nF = L.frames.length;
  const kf = (t - L.t0) / L.dt;
  let k0 = Math.floor(kf), w = kf - k0;
  if (k0 < 0) { k0 = 0; w = 0; }
  if (k0 >= nF - 1) { k0 = nF - 1; w = 0; }
  const k1 = Math.min(nF - 1, k0 + 1);
  const t0k = L.t0 + k0 * L.dt, t1k = L.t0 + k1 * L.dt;
  const hNow = headAt(t), h0 = headAt(t0k), h1 = headAt(t1k);
  let m0 = warpFor(t0k), m1 = warpFor(t1k);
  if (m0 !== m1) { m0 = 'none'; m1 = 'none'; }
  if (t < L.t0) m0 = m1 = 'draw';
  const drawOn = t < 1.75;
  const colA = [0, 0, 0], colB = [0, 0, 0], g = [0];
  const arc = st.arcBytes, shape = st.shapeBytes, tab = st.profTab;
  const ch = ['r1', 'r2', 'ri'].map((key) => [G[key][k0], G[key][k1]]);
  const rv = [0, 0, 0];
  const centre = drawOn ? (DRAWON_TAIL + hNow) / 2 : hNow - 630;
  const nLen = t < 1.0 ? keyframes(t, NEEDLE_LEN) : 0;
  const nBase = t < 1.0 ? keyframes(t, NEEDLE_BASE) : 0;
  const gain = LUT_GAIN * keyframes(t, POP_GAIN);
  for (let j = 0; j < ARC_N; j++) {
    const a = j * ARC_STEP;
    const aU = centre - PERIM / 2 + ((((a - centre + PERIM / 2) % PERIM) + PERIM) % PERIM);
    const a0 = warpArc(a, m0, hNow, h0, centre), a1 = warpArc(a, m1, hNow, h1, centre);
    sampleBins(L.frames[k0].cols, a0, L.step, nb, colA, 3);
    sampleBins(L.frames[k1].cols, a1, L.step, nb, colB, 3);
    const o = j * 4;
    const m0c = colA[0] + (colB[0] - colA[0]) * w, m1c = colA[1] + (colB[1] - colA[1]) * w, m2c = colA[2] + (colB[2] - colA[2]) * w;
    // nothing ahead of the head, nothing behind the pinned tail during the draw-on, and the
    // residual LUT floor is suppressed so the idle outline stays invisible
    let mask = smoothstep(3, 12, Math.max(m0c, m1c, m2c)) * (1 - smoothstep(hNow + 50, hNow + 90, aU));
    if (drawOn) mask *= smoothstep(DRAWON_TAIL - 70, DRAWON_TAIL - 30, aU);
    const kk = mask * gain;
    arc[o] = clamp(Math.round(m0c * kk), 0, 255);
    arc[o + 1] = clamp(Math.round(m1c * kk), 0, 255);
    arc[o + 2] = clamp(Math.round(m2c * kk), 0, 255);
    // head taper: 1 at the tip -> 0 TAPER_LEN behind it
    const dh = hNow - aU;
    const tp = dh < -40 || dh > TAPER_LEN ? 0 : 1 - clamp(dh / TAPER_LEN);
    arc[o + 3] = Math.round(tp * 255);
    // pop-on needle weight (stored in the alpha of blurred row 1, see blurArcRows)
    st.needle[j] = nLen > 0 && dh > -40 ? Math.max(1 - smoothstep(0.5 * nLen, nLen, dh), nBase) : 0;
    for (let c = 0; c < 3; c++) {
      sampleBins(ch[c][0], a0, G.arcStep, nb, g, 1); const va = g[0];
      sampleBins(ch[c][1], a1, G.arcStep, nb, g, 1); const vb = g[0];
      rv[c] = (va + (vb - va) * w) / 100;
    }
    // the LUT stores the profile peak: normalise the model so that its maximum is 1
    let peak = 0;
    for (let i = 0; i < tab.length; i++) {
      const r = tab[i], v = r[0] + rv[0] * r[1] + rv[1] * r[2] + rv[2] * r[3];
      if (v > peak) peak = v;
    }
    shape[o] = clamp(Math.round((rv[0] / 8) * 255), 0, 255);
    shape[o + 1] = clamp(Math.round((rv[1] / 4) * 255), 0, 255);
    shape[o + 2] = clamp(Math.round((rv[2] / 3) * 255), 0, 255);
    shape[o + 3] = clamp(Math.round((1 / Math.max(1, peak)) * 255), 0, 255);
  }
  blurArcRows(arc);
}

/**
 * Rows 1-3 of the arc texture: the colour blurred along the arc with the flare/wash sigmas.
 * A gaussian glow of a line light is separable, so at distance d from the line each glow term
 * sees the colour convolved along the arc with the same sigma (this rounds the comet ends and
 * mixes neighbouring hues in the bloom exactly as a blur would).
 */
function blurArcRows(arc) {
  const ks = st.arcKernels;
  for (let r = 0; r < ks.length; r++) {
    const k = ks[r], half = (k.length - 1) / 2, base = (r + 1) * ARC_N * 4;
    const lead = r < 2 ? Math.round(FLARE_LEAD / ARC_STEP) : 0;
    for (let j = 0; j < ARC_N; j++) {
      let s0 = 0, s1 = 0, s2 = 0;
      for (let q = 0; q < k.length; q++) {
        let jj = j + q - half + lead;
        if (jj < 0) jj += ARC_N; else if (jj >= ARC_N) jj -= ARC_N;
        const w = k[q], o = jj * 4;
        s0 += arc[o] * w; s1 += arc[o + 1] * w; s2 += arc[o + 2] * w;
      }
      const o = base + j * 4;
      arc[o] = Math.round(s0); arc[o + 1] = Math.round(s1); arc[o + 2] = Math.round(s2);
      arc[o + 3] = r === 0 ? Math.round(st.needle[j] * 255) : 255;
    }
  }
}

function gaussKernel(sigmaPx) {
  const sg = sigmaPx / ARC_STEP, half = Math.ceil(sg * 2.5), k = [];
  let sum = 0;
  for (let q = -half; q <= half; q++) { const w = Math.exp(-0.5 * (q / sg) * (q / sg)); k.push(w); sum += w; }
  return k.map((w) => w / sum);
}

/**
 * Aurora bottom row for video time t from the measured row table (stored every 2-4 frames),
 * motion compensated: each stored row is shifted by the strip's travel to time t before blending.
 * Returns false when the aurora is dark.
 */
function buildAurora(t) {
  const A = st.aurora, n = t * 60, F = A.frames;
  if (n < F[0] || n > F[F.length - 1]) return false;
  let i0 = 0;
  while (i0 < F.length - 2 && F[i0 + 1] <= n) i0++;
  const i1 = Math.min(F.length - 1, i0 + 1);
  const w = F[i1] === F[i0] ? 0 : clamp((n - F[i0]) / (F[i1] - F[i0]));
  const x0 = A.x[i0], x1 = A.x[i1], xt = x0 + (x1 - x0) * w;
  const nb = A.rows[0][0].length, bin = A.bin, nh = A.heights.length;
  const vf = st.aurF; // AUR_ROWS rows x AUR_TEX x 3, in 0-255 levels (not rounded)
  const samp = (row, x, c) => {
    const u = clamp((x - bin / 2) / bin, 0, nb - 1), j = Math.floor(u), f = u - j, j1 = Math.min(nb - 1, j + 1);
    return row[j][c] + (row[j1][c] - row[j][c]) * f;
  };
  for (let k = 0; k < AUR_TEX; k++) {
    const x = ((k + 0.5) * W) / AUR_TEX;
    const xa = x + (x0 - xt), xb = x + (x1 - xt);
    const inA = xa >= 0 && xa < W, inB = xb >= 0 && xb < W;
    const wb = inA && inB ? w : inB ? 1 : 0;
    for (let r = 0; r < nh; r++) {
      const ra = A.rows[i0][r], rb = A.rows[i1][r], o = (r * AUR_TEX + k) * 3;
      for (let c = 0; c < 3; c++) {
        const va = samp(ra, xa, c), vb = samp(rb, xb, c);
        vf[o + c] = clamp(va + (vb - va) * wb, 0, 255);
      }
    }
  }
  // Smoothed copies of the h 150 / 290 rows: the field above h 290 is extrapolated from them, and
  // per-column structure there would otherwise grow into vertical streaks toward the top.
  const kern = st.aurKernel, half = (kern.length - 1) / 2;
  for (let r = 1; r <= 2; r++) {
    for (let k = 0; k < AUR_TEX; k++) {
      let s0 = 0, s1 = 0, s2 = 0;
      for (let q = 0; q < kern.length; q++) {
        const o = (r * AUR_TEX + clamp(k + q - half, 0, AUR_TEX - 1)) * 3, wq = kern[q];
        s0 += vf[o] * wq; s1 += vf[o + 1] * wq; s2 += vf[o + 2] * wq;
      }
      const o = ((r + 2) * AUR_TEX + k) * 3;
      vf[o] = s0; vf[o + 1] = s1; vf[o + 2] = s2;
    }
  }
  // 16-bit encoding (rows 0-4 integer part, rows 5-9 fraction): 8-bit rows quantise the faint upper
  // field into 25-30 px vertical bands. Linear texture filtering stays exact on the split.
  const out = st.aurBytes;
  for (let r = 0; r < AUR_ROWS; r++) {
    for (let k = 0; k < AUR_TEX; k++) {
      const i = (r * AUR_TEX + k) * 3, oh = (r * AUR_TEX + k) * 4, ol = ((r + AUR_ROWS) * AUR_TEX + k) * 4;
      for (let c = 0; c < 3; c++) {
        const v = vf[i + c], hi = Math.floor(v);
        out[oh + c] = hi; out[ol + c] = Math.round((v - hi) * 255);
      }
      out[oh + 3] = 255; out[ol + 3] = 255;
    }
  }
  return true;
}

/* ---------------------------------------------------------------- WebGL */

const VERT = `attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`;
const FRAG = `
precision highp float;
uniform vec2 uSize;
uniform float uK;
uniform vec4 uXf;      // comet tx, scale, origin x, origin y
uniform float uComet;
uniform float uAurA;
uniform sampler2D uArc;
uniform sampler2D uShape;
uniform sampler2D uStrip;
uniform vec3 uCoreW;
uniform vec3 uCoreS;
uniform vec4 uGlow;    // outer sigma (near), outer sigma (far), inner sigma, edge softness
uniform float uOffset; // centre offset of the cross-section
uniform float uTaper;
const float CX1 = ${GEO.cx1.toFixed(2)};
const float CX2 = ${GEO.cx2.toFixed(2)};
const float CY = ${GEO.cy.toFixed(2)};
const float R = ${GEO.r.toFixed(3)};
const float RA = ${GEO.ra.toFixed(3)};
const float L = ${ARC_L.toFixed(2)};
const float PI = 3.14159265358979;
const float ARCN = ${ARC_N.toFixed(1)};
const float ARCSTEP = ${ARC_STEP.toFixed(1)};
const float NEEDLE_NARROW = ${NEEDLE_NARROW.toFixed(3)};
const float NEEDLE_BROAD = ${NEEDLE_BROAD.toFixed(3)};
const float AH0 = 12.0;
const float AH1 = 150.0;
const float AH2 = 290.0;
float gs(float d, float s) { return exp(-0.5 * d * d / (s * s)); }
// aurora row r (0-4) at u, in 0-255 levels: integer part in rows 0-4, fraction in rows 5-9
vec3 aurRow(float u, float r) {
  vec3 hi = texture2D(uStrip, vec2(u, (r + 0.5) / 10.0)).rgb;
  vec3 lo = texture2D(uStrip, vec2(u, (r + 5.5) / 10.0)).rgb;
  return hi * 255.0 + lo;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uK;
  vec3 col = vec3(0.0);
  if (uAurA > 0.0) {
    // measured rows at three heights, interpolated per channel in log(v + 1)
    float u = p.x / 1920.0;
    vec3 c0 = log(aurRow(u, 0.0) + 1.0);
    vec3 c1 = log(aurRow(u, 1.0) + 1.0);
    vec3 c2 = log(aurRow(u, 2.0) + 1.0);
    vec3 c1s = log(aurRow(u, 3.0) + 1.0);
    vec3 c2s = log(aurRow(u, 4.0) + 1.0);
    float h = 1080.0 - p.y;
    c2 = min(c2, c1);
    vec3 lc = h < AH1 ? mix(c0, c1, (h - AH0) / (AH1 - AH0))
      : h < AH2 ? mix(c1, c2, (h - AH1) / (AH2 - AH1))
      : mix(c2, min(c2s, c1s), smoothstep(AH2, AH2 + 120.0, h)) + min(c2s - c1s, vec3(0.0)) * ((h - AH2) / (AH2 - AH1));
    // above h 290 the log-linear continuation only extrapolates; the footage reaches black by
    // h ~1000-1040 at every column, so fade the field out over h 900-1065
    col += max(exp(lc) - 1.0, 0.0) / 255.0 * (1.0 - smoothstep(900.0, 1065.0, h));
  }
  if (uComet > 0.0) {
    vec2 q = (p - uXf.zw) / uXf.y + uXf.zw - vec2(uXf.x, 0.0);
    float a; float d;
    if (q.x >= CX1 && q.x <= CX2) {
      if (q.y >= CY) { a = CX2 - q.x; d = q.y - (CY + R); }
      else { a = L + PI * RA + (q.x - CX1); d = (CY - R) - q.y; }
    } else if (q.x < CX1) {
      vec2 v = q - vec2(CX1, CY);
      float th = atan(v.y, v.x);
      if (th < 0.0) th += 2.0 * PI;
      a = L + RA * (th - 0.5 * PI);
      d = length(v) - R;
    } else {
      vec2 v = q - vec2(CX2, CY);
      float th = atan(v.y, v.x);
      a = 2.0 * L + PI * RA + RA * (th + 0.5 * PI);
      d = length(v) - R;
    }
    d *= uXf.y;
    float tu = (a / ARCSTEP + 0.5) / ARCN;
    vec4 c = texture2D(uArc, vec2(tu, 0.125));
    vec4 cb1a = texture2D(uArc, vec2(tu, 0.375));
    vec3 cb1 = cb1a.rgb;
    float nw = cb1a.a;
    vec3 cb2 = texture2D(uArc, vec2(tu, 0.625)).rgb;
    vec3 cbi = texture2D(uArc, vec2(tu, 0.875)).rgb;
    vec4 sh = texture2D(uShape, vec2(tu, 0.5));
    float r1 = sh.r * 8.0;
    float r2 = sh.g * 4.0;
    float ri = sh.b * 3.0;
    float x = d - uOffset;
    float xc = x * max(1.0 + uTaper * c.a, 1.0 + (NEEDLE_NARROW - 1.0) * nw);
    float wb = uCoreW.y * (1.0 - NEEDLE_BROAD * nw);
    float Hc = (uCoreW.x * gs(xc, uCoreS.x) + wb * gs(xc, uCoreS.y) + uCoreW.z * gs(xc, uCoreS.z))
      * (uCoreW.x + uCoreW.y + uCoreW.z) / (uCoreW.x + wb + uCoreW.z);
    float side = 1.0 / (1.0 + exp(-x / uGlow.w));
    // near the line the bloom keeps the line's own hue (the LUT is the peak colour); further out it
    // takes the along-arc blurred hue
    vec3 b1 = mix(c.rgb, cb1, smoothstep(0.0, 24.0, x));
    vec3 b2 = mix(c.rgb, cb2, smoothstep(0.0, 48.0, x));
    vec3 bi = mix(c.rgb, cbi, smoothstep(0.0, 24.0, -x));
    vec3 lit = c.rgb * Hc + (b1 * (r1 * gs(x, uGlow.x)) + b2 * (r2 * gs(x, uGlow.y))) * side + bi * (ri * gs(x, uGlow.z) * (1.0 - side));
    col += lit * sh.a;
  }
  float n = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453);
  col += (n - 0.5) / 255.0;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

function initGL(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader compile failed');
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link failed');
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const tex = (unit, w, data, h = 1) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    return t;
  };
  const u = {};
  for (const n of ['uSize', 'uK', 'uXf', 'uComet', 'uAurA', 'uArc', 'uShape', 'uStrip', 'uCoreW', 'uCoreS', 'uGlow', 'uOffset', 'uTaper']) u[n] = gl.getUniformLocation(prog, n);
  const texArc = tex(0, ARC_N, null, 4);
  const texShape = tex(1, ARC_N, null);
  const texAur = tex(2, AUR_TEX, null, 2 * AUR_ROWS);
  gl.uniform1i(u.uArc, 0);
  gl.uniform1i(u.uShape, 1);
  gl.uniform1i(u.uStrip, 2);
  return { gl, prog, u, texArc, texShape, texAur, buf };
}

/* ---------------------------------------------------------------- DOM */

function buildDom(root, copy = TEXT.copy) {
  const group = document.createElement('div');
  group.className = 's01-group';
  group.style.transformOrigin = `${TEXT_ORIGIN[0]}px ${TEXT_ORIGIN[1]}px`;

  // Plus: one copy per blur level, stacked in an isolated additive group.
  const ns = 'http://www.w3.org/2000/svg';
  const pad = 30; // room for the blur
  const box = PLUS.size + 2 * pad;
  const plus = document.createElement('div');
  plus.className = 's01-plus s01-stack';
  plus.style.left = `${PLUS.cx - box / 2}px`;
  plus.style.top = `${PLUS.cy - box / 2}px`;
  const c = box / 2, h = PLUS.size / 2 - PLUS.stroke / 2;
  const plusLayers = BLUR_LEVELS.map((lv) => {
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 's01-layer');
    svg.setAttribute('viewBox', `0 0 ${box} ${box}`);
    svg.setAttribute('width', String(box));
    svg.setAttribute('height', String(box));
    svg.setAttribute('aria-hidden', 'true');
    if (lv > 0) svg.style.filter = `blur(${lv}px)`;
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', `M${c} ${c - h}V${c + h}M${c - h} ${c}H${c + h}`);
    path.setAttribute('stroke', '#fff');
    path.setAttribute('stroke-width', String(PLUS.stroke));
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('fill', 'none');
    svg.appendChild(path);
    plus.appendChild(svg);
    return svg;
  });

  // Placeholder: identical inline-span copies of the line (kerning intact), one per blur level.
  const text = document.createElement('div');
  text.className = 's01-text s01-stack';
  text.setAttribute('role', 'img');
  text.setAttribute('aria-label', copy);
  const textLayers = BLUR_LEVELS.map((lv) => {
    const layer = document.createElement('div');
    layer.className = 's01-layer s01-line';
    layer.setAttribute('aria-hidden', 'true');
    if (lv > 0) layer.style.filter = `blur(${lv}px)`;
    const spans = [];
    for (const ch of copy) {
      if (ch === ' ') { layer.appendChild(document.createTextNode(' ')); continue; }
      const s = document.createElement('span');
      s.textContent = ch;
      const nudge = copy === TEXT.copy ? GLYPH_NUDGE[spans.length] : 0;
      if (nudge) s.style.left = `${nudge}px`;
      layer.appendChild(s);
      spans.push(s);
    }
    text.appendChild(layer);
    return { el: layer, spans };
  });
  group.append(plus, text);
  root.appendChild(group);
  const nGlyph = textLayers[0].spans.length, nT = GLYPH_TIMES.length;
  // glyph -> fitted timing row; other copies spread the measured rows over their glyphs
  const timing = Array.from({ length: nGlyph }, (_, i) => (nGlyph === nT ? i : Math.round((i * (nT - 1)) / Math.max(1, nGlyph - 1))));
  return { group, plus, plusLayers, text, textLayers, nGlyph, timing };
}

/** Plus reveal: opacity and blur on one eased progress (calibrated against the plus brightness). */
function plusState(t) {
  const e = REVEAL_EASE(clamp((t - PLUS_TIME[0]) / PLUS_TIME[1]));
  return { opacity: e, blur: BLUR_MAX * (1 - e) };
}

/** Glyph reveal: eased opacity, and a blur that reaches 0 at its own sharp time. */
function glyphState(t, i) {
  const [s, d] = GLYPH_TIMES[i], [b0, b1] = GLYPH_BLUR[i];
  return { opacity: GLYPH_EASE(clamp((t - s) / d)), blur: BLUR_MAX * (1 - clamp((t - b0) / (b1 - b0))) };
}

/** Split opacity across the two fixed blur levels that bracket `blur`. Writes weights into out. */
function levelWeights(opacity, blur, out) {
  out.fill(0);
  const L = BLUR_LEVELS, b = clamp(blur, 0, L[L.length - 1]);
  let k = 0;
  while (k < L.length - 2 && b > L[k + 1]) k++;
  const f = clamp((b * b - L[k] * L[k]) / (L[k + 1] * L[k + 1] - L[k] * L[k]));
  out[k] = opacity * (1 - f);
  out[k + 1] = opacity * f;
  return out;
}

/** Show one fixed-blur layer at weight w (hidden when it contributes nothing). */
function setLayer(el, w) {
  el.style.opacity = w.toFixed(4);
  el.style.visibility = w > 0.0005 ? '' : 'hidden';
}

/* ---------------------------------------------------------------- 2D fallback */

function initFallback(ctx, before = null) {
  const layer = ctx.canvas({ className: 'ge-stage-canvas s01-light' });
  // created late (WebGL context lost after mount): keep it under the DOM text, where the GL canvas is
  if (before && before.parentNode) before.parentNode.insertBefore(layer.canvas, before);
  const aurora = createAurora(layer.g, { envelope: AURORA_ENV.map(([tt, v]) => [tt - 0.083, v]) });
  const path = pillPath((GEO.cx1 + GEO.cx2) / 2, GEO.cy, ARC_L + 2 * GEO.r, 2 * GEO.r, { step: 3 });
  const comet = createComet(layer.g, { path, model: 'trail', trail: COMET_NIGHT_TRAIL });
  return { layer, aurora, comet, path };
}

function renderFallback(t) {
  const f = st.fallback, g = f.layer.g;
  f.layer.clear();
  g.save();
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H);
  g.restore();
  f.aurora.render(t - 0.083);
  if (t >= 0.9) {
    const s = cometScale(t), tx = cometTx(t);
    g.save();
    g.translate(960, 538); g.scale(s, s); g.translate(-960 + tx, -538);
    const head = headAt(t);
    const tail = t < 1.75 ? DRAWON_TAIL : head - 1260;
    f.comet.render({ head, tail });
    g.restore();
  }
}

/* ---------------------------------------------------------------- scene */

function drawLight(tc, ctx) {
  const { gl, u, texArc, texShape } = st.glr;
  const { k, w, h } = sizeCanvas(ctx);
  gl.viewport(0, 0, w, h);
  gl.uniform2f(u.uSize, w, h);
  gl.uniform1f(u.uK, k);
  const aurOn = buildAurora(tc);
  gl.uniform1f(u.uAurA, aurOn ? 1 : 0);
  if (aurOn) {
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, st.glr.texAur);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, AUR_TEX, 2 * AUR_ROWS, gl.RGBA, gl.UNSIGNED_BYTE, st.aurBytes);
  }
  const cometOn = tc >= 53.5 / 60;
  gl.uniform1f(u.uComet, cometOn ? 1 : 0);
  if (cometOn) {
    buildArcs(tc);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texArc);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ARC_N, 4, gl.RGBA, gl.UNSIGNED_BYTE, st.arcBytes);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, texShape);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ARC_N, 1, gl.RGBA, gl.UNSIGNED_BYTE, st.shapeBytes);
    gl.uniform4f(u.uXf, cometTx(tc), cometScale(tc), 960, 538);
    const s = st.data.shape;
    gl.uniform3f(u.uCoreW, s.core[0][0], s.core[1][0], s.core[2][0]);
    gl.uniform3f(u.uCoreS, s.core[0][1], s.core[1][1], s.core[2][1]);
    gl.uniform4f(u.uGlow, s.outer[0], s.outer[1], s.inner, s.edge);
    gl.uniform1f(u.uOffset, s.offset);
    gl.uniform1f(u.uTaper, TAPER);
  }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/**
 * Light field for time tc: WebGL when the context is live, otherwise the 2D fallback. A context
 * lost after mount (driver reset, headless GPU process churn) used to leave the scene lightless
 * until it was restored; now the fallback is built on first need and shown in the GL canvas's place.
 */
function drawField(tc, ctx) {
  const live = !!(st.glr && !st.lost);
  if (live) drawLight(tc, ctx);
  else {
    if (!st.fallback) st.fallback = initFallback(ctx, st.canvas.parentNode ? st.canvas : null);
    renderFallback(tc);
  }
  if (st.canvas.parentNode) st.canvas.style.visibility = live ? '' : 'hidden';
  if (st.fallback) st.fallback.layer.canvas.style.visibility = live ? 'hidden' : '';
}

function sizeCanvas(ctx) {
  // Light field is soft; cap the backing store at the stage size (1920x1080).
  const k = Math.min(1, ctx.pixelRatio || 1);
  const w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
  const c = st.canvas;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  return { k: w / W, w, h };
}

export default {
  id: '01-spectral-night',
  title: 'Spectral night',
  t0: T_START,
  t1: T_END,
  mode: 'night',
  poster: 3.0,

  async mount(root, ctx) {
    const [lutJson, data, aurora] = await Promise.all([
      fetch('/scenes/data/01-spectral-night-lut.json').then((r) => { if (!r.ok) throw new Error(`comet LUT ${r.status}`); return r.json(); }),
      fetch('/scenes/data/01-spectral-night-comet.json').then((r) => { if (!r.ok) throw new Error(`comet data ${r.status}`); return r.json(); }),
      fetch('/scenes/data/01-spectral-night-aurora.json').then((r) => { if (!r.ok) throw new Error(`aurora data ${r.status}`); return r.json(); }),
    ]);
    st = { data, aurora, lut: prepareLut(lutJson), arcBytes: new Uint8Array(ARC_N * 4 * 4), shapeBytes: new Uint8Array(ARC_N * 4), aurBytes: new Uint8Array(AUR_TEX * 4 * 2 * AUR_ROWS), aurF: new Float32Array(AUR_TEX * 3 * AUR_ROWS), needle: new Float32Array(ARC_N) };
    st.profTab = profileTables(data.shape);
    st.aurKernel = (() => { const k = []; let sum = 0; for (let q = -3 * AUR_SMOOTH; q <= 3 * AUR_SMOOTH; q++) { const w = Math.exp(-0.5 * (q / AUR_SMOOTH) ** 2); k.push(w); sum += w; } return k.map((w) => w / sum); })();
    st.arcKernels = [gaussKernel(data.shape.outer[0]), gaussKernel(data.shape.outer[1]), gaussKernel(data.shape.inner)];
    const canvas = document.createElement('canvas');
    canvas.className = 'ge-stage-canvas s01-light';
    Object.assign(canvas.style, { position: 'absolute', left: '0px', top: '0px', width: `${W}px`, height: `${H}px` });
    root.appendChild(canvas);
    st.canvas = canvas;
    let glr = null;
    if (ctx.params.get('gl') !== '0') {
      try { glr = initGL(canvas); } catch (err) { console.warn('[01-spectral-night] WebGL unavailable, using 2D fallback:', err.message); glr = null; }
    }
    if (glr) {
      st.glr = glr;
      // Headless Chromium (and real GPUs on driver resets) can lose the context; keep it restorable
      // and redraw the last pose once it is back (see foundation-v2-fx.md, problem 1).
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (st) st.lost = true; });
      canvas.addEventListener('webglcontextrestored', () => {
        if (!st || st.canvas !== canvas) return;
        st.lost = false;
        try { st.glr = initGL(canvas); } catch (err) { console.warn('[01-spectral-night] WebGL restore failed:', err.message); st.glr = null; }
        if (st.last) drawField(st.last.t, st.last.ctx);
      });
    } else { canvas.remove(); st.fallback = initFallback(ctx); }
    st.dom = buildDom(root, COPY_VARIANTS[ctx.params.get('copy')] || TEXT.copy);
    st.wts = new Float64Array(BLUR_LEVELS.length);
    st.textWts = BLUR_LEVELS.map(() => new Float64Array(st.dom.nGlyph));
  },

  update(t, ctx) {
    const tc = clamp(t, 0, T_LAST);

    /* light field */
    st.last = { t: tc, ctx };
    drawField(tc, ctx);

    /* plus + placeholder */
    const d = st.dom;
    const s = textScale(tc), tx = textTx(tc);
    d.group.style.transform = `scale(${s.toFixed(5)}) translateX(${tx.toFixed(3)}px)`;
    const wts = st.wts;
    const pr = plusState(tc);
    levelWeights(pr.opacity, pr.blur, wts);
    for (let k = 0; k < BLUR_LEVELS.length; k++) setLayer(d.plusLayers[k], wts[k]);
    d.plus.style.visibility = pr.opacity > 0.001 ? '' : 'hidden';
    const tw = st.textWts;
    for (let i = 0; i < d.nGlyph; i++) {
      const r = glyphState(tc, d.timing[i]);
      levelWeights(r.opacity, r.blur, wts);
      for (let k = 0; k < BLUR_LEVELS.length; k++) tw[k][i] = wts[k];
    }
    for (let k = 0; k < BLUR_LEVELS.length; k++) {
      const layer = d.textLayers[k];
      let any = false;
      for (let i = 0; i < d.nGlyph; i++) { layer.spans[i].style.opacity = tw[k][i].toFixed(4); if (tw[k][i] > 0.0005) any = true; }
      layer.el.style.visibility = any ? '' : 'hidden';
    }
  },

  unmount() {
    if (st && st.glr) {
      const ext = st.glr.gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
    }
    if (st && st.canvas) st.canvas.remove();
    st = null;
  },
};
