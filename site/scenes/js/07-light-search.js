/**
 * 07-light-search — video window 27.800-30.917 s (set piece SP14, analysis/s07-search-mode.md).
 *
 * Shots (true video time):
 *   A 27.800-28.217  light homepage: "Cameron" wordmark and search bar lift (2:1 parallax, `lift`),
 *                    arrow cursor becomes a hand on the "C Mode" chip at 27.883, the chip's conic
 *                    edge glow fades in, header/footer dim from 28.133.
 *   B 28.217-28.783  macro push x1.77 -> x3.0 (`push`, 550 ms) onto the chip with a decaying perspective
 *                    keystone (left side receding); the glow arc rotates ~90deg counter-clockwise.
 *   C 28.783-29.283  light phone "Hi Jordan" (gradient name); the input card slides up 198 px in
 *                    133 ms, a thin comet runs over its top edge and collapses into a crisp rim; phone dollies out.
 *   D 29.283-29.750  soft input card: comet sweeps clockwise (~1.1 laps, expo-out), fill tints
 *                    #FDFDFD -> #ECEDF2, +, mic and the blue send pop in, caret.
 *   E 29.750-30.917  voice capture: + becomes stop (1 frame), mic fades, the dotted track (measured level
 *                    table, 07-light-search-voice.js) grows from two seeds, bars burst at 29.833 and scroll
 *                    left at 320 px/s; camera x1.08 then pull-back; the edge light fades in place to a
 *                    crisp rim; perspective exit.
 *
 * Technique: DOM for type, chips and icons; one stage-level canvas between a "back" and a "front"
 * DOM layer draws the outer edge light (keyed conic hue maps, moving arc mask, blurred passes) with
 * the same 2D camera matrix as the CSS transforms; canvases above the chip, the phone card and inside
 * the soft-card group draw the inner bleed, the crisp rim and the voice track. Shot B adds a CSS
 * perspective keystone on the three layers. update(t) is a pure function of t; mount() pre-paints
 * one frame per shot so the first play has no hitch at the cuts.
 */
import { clamp, lerp, smoothstep, mod, rad, EASE, cubicBezier, mixOklab, parseColor, roundedRectPath, loadIcon, el, EDGE_LIGHT_SOURCE } from '/assets/energy/energy.js';
import { VOICE as VT, FRAMES } from './07-light-search-voice.js';

/* ------------------------------------------------------------------ timing */
const T0 = 27.8;
const T1 = 30.917;
// Cuts sit on the 60 fps grid: stage.js snaps every seek to round(t * 60) / 60, so a literal
// 28.217 would put frame 1693 (28.21667) on the wrong side of the cut.
const CUT_B = 1693 / 60; // macro push (28.21667)
const CUT_C = 28.783;   // phone (soft cut)
const CUT_D = 29.283;   // soft card
const VOICE = 29.75;    // state change (no cut)
const BURST = 29.833;   // first waveform bars

const easeDolly = cubicBezier(0.2, 1, 0.9, 0.9);   // phone dolly-out (E11 fit)
const easeTint = cubicBezier(0.2, 1, 0.9, 1);      // fill tint

/* ------------------------------------------------------------------ helpers */
const deg = (r) => (r * 180) / Math.PI;
const prog = (t, a, b, e) => { const p = clamp((t - a) / (b - a)); return e ? e(p) : p; };

/** Monotone cubic (Fritsch-Carlson) through [[x, y], ...]; holds outside the range. */
function monotone(pts) {
  const n = pts.length, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b;
    if (h > 9) { const s = 3 / Math.sqrt(h); m[i] = s * a * d[i]; m[i + 1] = s * b * d[i]; }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], u = (x - xs[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * m[i + 1];
  };
}

/** Colour keyframes [[t, '#hex'], ...] mixed in OKLab. */
function colorKeys(keys) {
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) return mixOklab(keys[i - 1][1], keys[i][1], (t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]));
    }
    return keys[keys.length - 1][1];
  };
}

/* 2D affine matrices [a, b, c, d, e, f] (CSS matrix order). */
const I2 = [1, 0, 0, 1, 0, 0];
const mul = (A, B) => [
  A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1],
  A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
  A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5],
];
const tr = (x, y) => [1, 0, 0, 1, x, y];
const scaleAbout = (s, cx, cy) => [s, 0, 0, s, cx * (1 - s), cy * (1 - s)];
const cssM = (M) => `matrix(${M.map((v) => +v.toFixed(5)).join(',')})`;

/* ------------------------------------------------------------------ edge light */

/**
 * Conic LUT over a NORMALISED angle (atan2(dx/hw, -dy/hh), CSS degrees): 360 x [r, g, b, a].
 * table rows: [deg, colour, alpha?]. On wide cards this spreads the hues the way the film does
 * (red top centre, yellow at the top-right corner, green down the right edge).
 */
function buildLut(table) {
  const rows = [...table].sort((a, b) => a[0] - b[0]);
  const ext = [[rows[rows.length - 1][0] - 360, rows[rows.length - 1][1], rows[rows.length - 1][2] ?? 1], ...rows.map((r) => [r[0], r[1], r[2] ?? 1]), [rows[0][0] + 360, rows[0][1], rows[0][2] ?? 1]];
  const lut = [];
  for (let a = 0; a < 360; a++) {
    let i = 1;
    while (ext[i][0] < a) i++;
    const p = ext[i - 1], q = ext[i], f = (a - p[0]) / (q[0] - p[0] || 1);
    const c = parseColor(mixOklab(p[1], q[1], f));
    lut.push([Math.round(c[0]), Math.round(c[1]), Math.round(c[2]), lerp(p[2], q[2], f)]);
  }
  return lut;
}

/* Light-card hue map (normalised angles). Colours are BT.709: energy.js EDGE_LIGHT_SOURCE, which is
   the BT.601 edge-light-source token set converted with tools/fix709.py (foundation v2). */
const ELS = EDGE_LIGHT_SOURCE;
const CARD_TABLE = [
  [10, ELS.red], [29, ELS.orange], [41, ELS.yellow], [58, ELS.green], [98, ELS.green],
  [120, ELS.cyan], [142, ELS.blue], [328, ELS.blue], [343, ELS.violet], [356, ELS.magenta],
];
/* Keyed hue maps. The film's light-card hue map is not a rigid rotation: along the top edge the warm
   stops (red, orange) and the cool ones behind them (blue, violet, magenta) move clockwise with the
   comet head, while green stays on the right edge and blue returns at the bottom-right corner.
   Each key lists the stop angles (normalised degrees, same rows and colours as CARD_TABLE); maps
   between keys interpolate the angles. Measured with hue scans along the top edge (BT.709 frames). */
const CARD_COLORS = CARD_TABLE.map((r) => r[1]);
/** LUTs for u = 0, 0.1 .. keys.length - 1 (index = round(u * 10)). */
function keyedLuts(keys) {
  const out = [];
  for (let j = 0; j <= (keys.length - 1) * 10; j++) {
    const u = j / 10, k = Math.min(keys.length - 2, Math.floor(u)), f = u - k;
    out.push(buildLut(CARD_COLORS.map((c, r) => [mod(lerp(keys[k][r], keys[k + 1][r], f), 360), c])));
  }
  return out;
}
// Phone card (shot C): red at the top centre at 28.883 (normalised -2..5 deg), at about 20 deg by
// 29.15 and about 38 deg (top-right corner) by 29.267.
const PCARD_KEYS = [
  [2, 13, 27, 44, 95, 118, 138, 333, 342, 352],
  [20, 36, 46, 56, 95, 118, 138, 348, 358, 370],
  [38, 48, 55, 63, 95, 118, 138, 352, 366, 382],
];
const pcardHueKey = monotone([[28.883, 0], [29.15, 1], [29.267, 2]]);
// Soft card (shot E): red stop at 10 -> 30 -> 39 deg at 29.683 / 30.0 / 30.2.
const CARD_E_KEYS = [
  CARD_TABLE.map((r) => r[0]),
  [30, 45, 54, 66, 98, 115, 130, 340, 355, 366],
  [39, 50, 57, 68, 98, 115, 130, 360, 368, 378],
];
/* Mode-chip hover arc, relative to the red stop (rotates with --from); alpha masks the gap.
   The lilac is the scene's BT.601 #B06FD8 converted with fix709. */
const YGREEN = mixOklab(ELS.yellow, ELS.green, 0.5), TEAL = mixOklab(ELS.green, ELS.cyan, 0.5);
/* Mode-chip hover arc (review fix), [deg from the red stop, colour, alpha], measured 3-4 px inside
   the chip edge on the BT.709 frames. Shot A (28.2): a compact arc, red at the bottom centre, yellow
   and green at the lower left, strongest blue on the left cap, nothing past the red stop except a
   faint pink. Shot B (28.767, push done): the arc has opened, red on the right cap, yellow along the
   bottom right, teal/green strongest at the lower left, blue on the left cap, and only a faint
   magenta-to-blue rim above the red stop. The two keys have the same rows and are blended. */
const PILL_A = [
  [-45, ELS.blue, 0], [-30, ELS.magenta, 0], [-19, ELS.magenta, 0.22], [-6, ELS.magenta, 0.35], [0, ELS.red, 0.45], [10, ELS.orange, 0.45],
  [27, ELS.yellow, 0.45], [38, YGREEN, 0.5], [56, ELS.green, 0.65], [70, TEAL, 0.85], [81, ELS.blue, 1], [130, ELS.blue, 1],
  [145, ELS.blue, 0.4], [164, ELS.blue, 0.12], [180, ELS.blue, 0],
];
const PILL_B = [
  [-75, ELS.blue, 0], [-60, ELS.blue, 0.2], [-20, ELS.magenta, 0.33], [-10, ELS.magenta, 0.4], [0, ELS.red, 0.5], [19, ELS.orange, 0.5],
  [45, ELS.yellow, 0.6], [65, YGREEN, 0.6], [85, ELS.green, 0.85], [120, TEAL, 1], [130, ELS.cyan, 1], [143, ELS.blue, 0.75],
  [165, ELS.blue, 0.3], [183, ELS.blue, 0.1], [200, ELS.blue, 0],
];
/** LUTs blending two equal-row tables (angle, colour by row, alpha) for k = 0, 0.1 .. 1. */
function blendLuts(A, B) {
  return Array.from({ length: 11 }, (_, j) => buildLut(A.map((r, i) => [mod(lerp(r[0], B[i][0], j / 10), 360), r[1], lerp(r[2], B[i][2], j / 10)])));
}

let SCR = null;
function scratch(w, h) {
  if (!SCR) { const c = document.createElement('canvas'); SCR = { c, g: c.getContext('2d') }; }
  if (SCR.c.width < w || SCR.c.height < h) { SCR.c.width = Math.max(w, SCR.c.width); SCR.c.height = Math.max(h, SCR.c.height); }
  return SCR;
}

/**
 * Draw an edge light onto canvas record cv (stage-px canvas at 0,0) under 2D matrix M.
 * spec: {path (PathSampler), cx, cy, hw, hh, from (deg), lut, samples [{s, a, f}], passes
 *        [{width, blur, alpha, weight?(f), clip?: 'inside'|'outside'}], shape (Path2D)}
 */
function drawEdge(cv, M, spec) {
  if (!spec.samples || spec.samples.length < 2) return;
  const k = cv.k, D = M.map((v) => v * k), sc = Math.hypot(D[0], D[1]);
  const base = [];
  for (const q of spec.samples) {
    const p = spec.path.pointAt(q.s);
    let rel = mod(deg(Math.atan2((p.x - spec.cx) / spec.hw, -(p.y - spec.cy) / spec.hh)) - (spec.from || 0) + 180, 360) - 180;
    if (spec.spread) rel = clamp(rel / spec.spread, -180, 180);   // < 1 compresses the hue map around its red stop
    const ang = mod(Math.round(rel), 360);
    const col = spec.lut[ang];
    base.push({ x: p.x, y: p.y, nx: p.nx, ny: p.ny, a: q.a * col[3], col, f: q.f });
  }
  const W = cv.canvas.width, H = cv.canvas.height, sg = scratch(W, H).g, g = cv.g;
  for (const ps of spec.passes) {
    const off = ps.offset || 0, pts = [];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const b of base) {
      const px = b.x + b.nx * off, py = b.y + b.ny * off;
      const X = D[0] * px + D[2] * py + D[4], Y = D[1] * px + D[3] * py + D[5];
      pts.push({ X, Y, a: b.a, col: b.col, f: b.f });
      if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
    }
    const pad = (3 * ps.blur + ps.width) * sc + 4;
    const bx = Math.max(0, Math.floor(x0 - pad)), by = Math.max(0, Math.floor(y0 - pad));
    const bw = Math.min(W, Math.ceil(x1 + pad)) - bx, bh = Math.min(H, Math.ceil(y1 + pad)) - by;
    if (bw <= 0 || bh <= 0) continue;
    sg.setTransform(1, 0, 0, 1, 0, 0);
    sg.clearRect(bx, by, bw, bh);
    sg.lineCap = 'butt';
    sg.lineJoin = 'round';
    sg.lineWidth = Math.max(0.5, ps.width * sc);
    let any = false;
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i];
      const al = ((p.a + q.a) / 2) * (ps.weight ? ps.weight(q.f) : 1);
      if (al <= 0.004) continue;
      any = true;
      sg.strokeStyle = `rgba(${q.col[0]},${q.col[1]},${q.col[2]},${Math.min(1, al).toFixed(3)})`;
      sg.beginPath(); sg.moveTo(p.X, p.Y); sg.lineTo(q.X, q.Y); sg.stroke();
    }
    if (!any) continue;
    g.save();
    if (ps.clip && spec.shape) {
      g.setTransform(D[0], D[1], D[2], D[3], D[4], D[5]);
      if (ps.clip === 'inside') g.clip(spec.shape);
      else { const p2 = new Path2D(); p2.rect(-1e4, -1e4, 3e4, 3e4); p2.addPath(spec.shape); g.clip(p2, 'evenodd'); }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = clamp(ps.alpha * (spec.alpha ?? 1));
    if (ps.blur > 0) g.filter = `blur(${(ps.blur * sc).toFixed(2)}px)`;
    g.drawImage(SCR.c, bx, by, bw, bh, bx, by, bw, bh);
    g.restore();
  }
}

/** Comet samples between tail and head (arc px): tail fades in over tailFade of the length. */
function cometSamples(tail, head, o = {}) {
  const len = head - tail;
  if (len <= 1) return [];
  const step = o.step ?? 3, n = Math.max(2, Math.ceil(len / step)), out = [];
  const tf = o.tailFade ?? 0.35, hf = o.headFade ?? 14, gain = o.gain ?? 1;
  for (let i = 0; i <= n; i++) {
    const s = tail + (len * i) / n, f = i / n;
    out.push({ s, f, a: gain * smoothstep(0, tf, f) * smoothstep(0, hf, head - s + 1) });
  }
  return out;
}

/* ------------------------------------------------------------------ geometry (stage px) */
// Shot A (27.800 positions; bar/pill lift -53, logo -27)
const BAR = { x: 327, y: 620, w: 1265, h: 97 };
const PILL = { x: 1398, y: 634, w: 182, h: 68 };
const PILL_C = { x: PILL.x + PILL.w / 2, y: PILL.y + PILL.h / 2 };
const LIFT_BAR = -53, LIFT_LOGO = -27;
const CAM_B = { cx: 962, cy: 543, px: PILL_C.x, py: PILL_C.y + LIFT_BAR };
// Shot C (at 29.267, phone scale 1)
const PHONE = { x: 512, w: 895, bottom: 950, bezel: 26, r: 104 };
const PCARD = { x: 566, y: 675, w: 791, h: 223, r: 59 };
const PHONE_O = { x: 959.5, y: 478 };   // fits bezel width + bottom (frames 1668-1756)
const GREET_O = { x: 959.5, y: 257 };
const GREET_SIZE = 61.6;
// greeting drift correction (px): the film's line sits 1-3 px higher between 28.833 and 29.15
const greetDy = monotone([[28.817, 0], [28.85, -2], [28.95, -3], [29.05, -3], [29.15, -2], [29.267, 0]]);   // the greeting drifts on its own origin
// Shot D/E
const SOFT = { x: 406, y: 379, w: 1108, h: 311, r: 83 };
const SOFT_C = { x: SOFT.x + SOFT.w / 2, y: SOFT.y + SOFT.h / 2 };

/* ------------------------------------------------------------------ curves */
// Glow rotation on the chip (normalised angle of the red stop).
// review fix: red stop measured at 185 (bottom centre) at 28.2 and 97 (right cap) at 28.767
const pillRedA = monotone([[27.8, 157], [27.917, 166], [28.017, 173], [28.117, 179], [CUT_B, 185]]);
const pillRedB = (t) => lerp(185, 97, EASE.push(prog(t, CUT_B, CUT_B + 0.55)));
const pillKey = (t) => (t < CUT_B ? 0 : EASE.push(prog(t, CUT_B, CUT_B + 0.45)));
// the hover arc is compact on the homepage and opens up during the push
// review fix: barely visible until 27.95, then a thin rim that builds to full by the cut
const pillGlow = monotone([[27.8, 0], [27.85, 0.03], [27.9, 0.08], [27.95, 0.2], [28.05, 0.46], [28.133, 0.72], [28.2, 0.95], [CUT_B, 1], [28.4, 1]]);
// Review fix (E08): the film's shot B has no roll. Its bar edges diverge to the right with the centre
// line level at y 543 (keystone: the left side recedes), decaying to parallel by 28.667. The old
// -1.29 deg roll was this keystone read from the top edge alone. rotateY (deg, perspective 600 px
// about the chip centre) from the bar-height ratio between x 20 and x 600 on frames 1693-1720.
const keyB = monotone([[CUT_B, 11.0], [28.233, 9.3], [28.267, 7.1], [28.3, 5.3], [28.333, 4.1], [28.367, 3.7], [28.417, 2.5], [28.483, 1.3], [28.533, 1.05], [28.6, 0.4], [28.667, 0]]);
// extra scale about the chip centre: the film's push starts larger than the 1.77x camera here. Bar
// heights alone ask for 1.2x at the cut, the chip width for less; 1.12 gives the lowest MAE over
// 28.217-28.483 (swept 1.0 / 1.06 / 1.12 / 1.2). Converges by 28.6.
const keyScaleB = monotone([[CUT_B, 1.12], [28.267, 1.08], [28.3, 1.055], [28.417, 1.025], [28.483, 1.012], [28.6, 1.0]]);
// Cursor (page px). Shot A: arrow tip 1447,717 -> hand 1451,635 on `lift`; shot B hand parks lower right.
const handBX = (t) => lerp(1485, 1563, EASE.push(prog(t, CUT_B, CUT_B + 0.45)));
const handBY = (t) => lerp(634, 632, EASE.push(prog(t, CUT_B, CUT_B + 0.45)));
// Phone card comet (index units of 72 per lap, 0 = start of top edge).
// measured phone width scale (frames 1728-1756) and card slide (placeholder top 930 -> 725)
const phoneScale = monotone([[CUT_C, 1.15], [28.8, 1.134], [28.817, 1.116], [28.833, 1.104], [28.85, 1.0905], [28.883, 1.0715], [28.917, 1.058], [28.95, 1.047], [28.983, 1.037], [29.05, 1.0246], [29.117, 1.0145], [29.183, 1.0067], [29.25, 1.0], [CUT_D, 1.0]]);
// review fix: the film card overshoots ~5 px above its rest line at 28.9 (placeholder text top)
const cardDy = monotone([[CUT_C, 169], [28.8, 109], [28.817, 67], [28.833, 36], [28.85, 17], [28.867, 3], [28.883, -4], [28.9, -5], [28.933, -4], [28.967, -2], [29.0, -1], [29.033, 0]]);
const cardTopExt = monotone([[CUT_C, 30], [28.8, 29], [28.817, 22], [28.833, 15.5], [28.85, 10], [28.867, 5.5], [28.883, 2], [28.9, 1], [28.917, 0]]);
const cardRowK = monotone([[CUT_C, 0.55], [28.8, 0.62], [28.817, 0.78], [28.833, 0.9], [28.85, 0.98], [28.867, 1.025], [28.883, 1.055], [28.9, 1.06], [28.917, 1.06], [28.95, 1.04], [28.983, 1.03], [29.05, 1.01], [29.15, 1.0]]);
// review fix: the head reaches the right edge by 28.95 and the bottom-right corner by 29.05
const pHead = monotone([[CUT_C, 9], [28.85, 17], [28.883, 22.5], [28.95, 30], [29.05, 35], [29.15, 37], [CUT_D, 39]]);
const pTail = monotone([[CUT_C, -12], [28.9, -9], [29.0, -4], [29.1, 3], [29.2, 9], [CUT_D, 12]]);
// Soft card comet (index units of 72 per lap).
// review fix: the visible tip decelerates from about 174 px/frame (leftmost blue on frames 1757-1761)
const sHead = monotone([[CUT_D, 55], [29.3, 60], [29.317, 63], [29.333, 64.8], [29.35, 66.5], [29.367, 68.5], [29.417, 78], [29.483, 85], [29.55, 90], [29.683, 96.5], [29.833, 102], [30.0, 106], [30.15, 107.5], [30.25, 108]]);
const sTail = monotone([[CUT_D, 18], [29.333, 33], [29.417, 43], [29.55, 55], [29.683, 65], [29.85, 70], [30.0, 73], [30.083, 75], [30.25, 76]]);
// Soft card camera: entry settle, voice push, pull-back.
// Entry squash/stretch (measured card edges, frames 1757-1781): left edge pinned at 406.
const softW = monotone([[CUT_D, 1168], [29.3, 1154], [29.317, 1140], [29.333, 1130], [29.35, 1125], [29.367, 1116], [29.383, 1112], [29.417, 1108]]);
const softTop = monotone([[CUT_D, 386], [29.3, 376], [29.317, 366], [29.333, 360], [29.35, 354], [29.367, 350], [29.383, 348], [29.417, 352], [29.45, 359], [29.483, 367], [29.533, 374], [29.583, 377.5], [29.65, 379]]);
const softBot = monotone([[CUT_D, 644], [29.3, 646], [29.317, 650], [29.333, 654], [29.35, 658], [29.367, 664], [29.383, 669], [29.417, 678], [29.45, 681], [29.483, 684], [29.533, 687], [29.583, 688.5], [29.65, 690]]);
// Voice push and pull-back (send width / card edges, frames 1785-1853).
const softScale = monotone([
  [CUT_D, 1.0], [29.733, 1.0], [29.767, 1.03], [29.8, 1.06], [29.85, 1.08], [29.95, 1.08], [30.0, 1.06], [30.1, 0.99], [30.3, 0.952], [30.5, 0.928],
  // review fix (exit): the film keeps its size until 30.867, then shrinks (x-extent 0.83 / 0.75 of rest)
  [30.65, 0.915], [30.8, 0.905], [30.85, 0.903], [30.867, 0.9], [30.883, 0.8], [30.9, 0.75], [30.917, 0.68],
]);
// Shot E fades (review fix, chroma sums above the top edge and beside the right edge): the halo
// falls to about half by 30.15, the crisp rim fades linearly to zero at about 30.48.
const haloFadeE = monotone([[29.95, 1], [30.0, 0.8], [30.1, 0.55], [30.2, 0.36], [30.3, 0.18], [30.4, 0.06], [30.48, 0]]);
const rimFadeE = monotone([[30.05, 1], [30.48, 0]]);
// Hue map rotation (normalised degrees, clockwise): measured red-stop position along the top edge,
// 0 up to the poster frame, +14 at 29.85, +20 at 30.0, +29 at 30.2.
const softHueKey = monotone([[29.683, 0], [29.85, 0.65], [30.0, 1], [30.2, 2]]);   // 0..2 over CARD_E_KEYS
// Pull-back: the film's card body and controls sit up to 4.5 px lower than a pure scale about the
// card centre while the voice track keeps its line (send button and card edges, frames 1800-1850).
const softDy = monotone([[29.95, 0], [30.1, 1.5], [30.2, 3], [30.35, 3.8], [30.6, 4.5], [30.85, 4.5]]);
const haloGain = monotone([[CUT_D, 1.0], [29.33, 1.0], [29.417, 1.05], [29.5, 0.95], [29.683, 0.8], [29.8, 0.58], [29.95, 0.45], [30.083, 0.26], [30.25, 0.15]]);
// Fill keys measured at the card centre on BT.709 compare.py frames (the analysis keys
// #FEFEFE/#F8F8FA/#F0F4F5/#EDF1F4/#ECF0F3 read 2-3 levels too green).
const softFill = colorKeys([[CUT_D, '#FDFDFD'], [29.35, '#F8F7FA'], [29.417, '#F1F2F5'], [29.55, '#EDEEF3'], [29.617, '#ECEDF2']]);
// send pop-in: measured pill width 86 (29.500) -> 134 (29.667), no overshoot; starts as a small dot
// review fix: the old table put the analysis widths (sampled every 1/30 s) on a 1/60 s grid; these
// are the per-frame widths (blue-pill extent on frames 1769-1781)
const sendW = monotone([[29.45, 0], [29.483, 62], [29.5, 86], [29.517, 101], [29.533, 109], [29.55, 117], [29.567, 121], [29.583, 125], [29.6, 129], [29.617, 130], [29.667, 134]]);
// review fix (exit): the right side recedes from about 30.7 (card height ratio x 1250 / x 700:
// .986 .968 .951 .931 .917 .887 at 30.733 .. 30.9), and the blur is heavy by 30.9 (35 px edge spread)
const exitRotY = monotone([[30.65, 0], [30.7, 1.4], [30.733, 2.6], [30.767, 3.6], [30.8, 5.8], [30.833, 8.8], [30.867, 12.4], [30.883, 15.5], [30.9, 19.5], [30.917, 23]]);
const exitBlur = monotone([[30.867, 0], [30.883, 5], [30.9, 13], [30.917, 18]]);

/* ------------------------------------------------------------------ voice track */
// The track is driven by a measured level table (07-light-search-voice.js): for every film frame
// and every cell, the half-max width/height and the peak chroma of the blob on the BT.709 frames.
// Kind and colour follow from those numbers (bar >= 19 px tall, dash >= 17 px wide, else dot), so
// the envelope, the burst, the left-spreading dash run and the reveal from two seeds are the film's.
// In a product the same renderer takes live microphone levels per cell instead of the table.
// Bar gradient measured down the centre of tall film bars (frame 1830, BT.709): lilac cap, blue
// body deepening below the middle, violet foot. Kept local: VOICE_BAR_STOPS (energy.js) is lighter.
const BAR_STOPS = [[0, '#C896F0'], [0.08, '#A88DF6'], [0.17, '#7085F5'], [0.3, '#5883F4'], [0.5, '#467DF3'], [0.7, '#2D72F3'], [0.82, '#3373F2'], [0.92, '#6A7FF5'], [1, '#8C88E2']];
// dash colour by peak chroma (fresh blue -> aged lilac) and dot colour by peak chroma, both
// measured as blob-centre colours on the same frames (pk = max - min channel, card fill pk 6)
const DASH_RAMP = [[92, '#A59DF9'], [115, '#7E8BF1'], [139, '#6885F3'], [153, '#597FF2'], [184, '#3878F0'], [200, '#3274F2']];
const DOT_RAMP = [[23, '#D2D6E9'], [40, '#B4BCD8'], [55, '#9EAAD5'], [83, '#92AAE5']];
const rampColor = (ramp, pk) => {
  if (pk <= ramp[0][0]) return ramp[0][1];
  for (let j = 1; j < ramp.length; j++) if (pk <= ramp[j][0]) return mixOklab(ramp[j - 1][1], ramp[j][1], (pk - ramp[j - 1][0]) / (ramp[j][0] - ramp[j - 1][0]));
  return ramp[ramp.length - 1][1];
};

/** Cell values [w, h, pk] at table frame f (0 outside the table or for absent cells). */
function cellAt(f, i) {
  const row = FRAMES[clamp(f - VT.F0, 0, FRAMES.length - 1)];
  if (f < VT.F0 || row.length < 4) return null;
  const k = 1 + (i - row[0]) * 3;
  if (k < 1 || k + 2 > row.length - 1) return null;
  return row[k + 1] > 0 ? [row[k], row[k + 1], row[k + 2]] : null;
}

function drawTrack(g, t, yOff) {
  const n = t * 60, f0 = Math.floor(n + 1e-6), fr = n - f0;
  if (f0 + 1 < VT.F0) return;
  const shift = VT.SPEED * Math.max(0, t - VT.START);
  const y = VT.Y + yOff;
  const iMin = Math.floor((560 + shift - VT.PHASE) / VT.PITCH), iMax = Math.ceil((1340 + shift - VT.PHASE) / VT.PITCH);
  for (let i = iMin; i <= iMax; i++) {
    const a = cellAt(f0, i), b = fr > 1e-6 ? cellAt(f0 + 1, i) : a;
    if (!a && !b) continue;
    const A = a || [b[0], 0, 6], B = b || [a[0], 0, 6];
    const w = lerp(A[0], B[0], fr), pk = lerp(A[2], B[2], fr);
    // half-max heights read about 6% short of the bars' full extent on the soft film frames
    let h = lerp(A[1], B[1], fr);
    if (h >= 19) h *= 1.06;
    if (h < 2.5) continue;
    const x = i * VT.PITCH + VT.PHASE - shift;
    // shape class from the measured extents: tall or thin-vertical = bar, wide = dash, round = dot
    const vert = h >= 19 || (h >= 8 && h > 1.4 * Math.max(w, 1));
    const horiz = !vert && (w === 0 || w >= 17 || (pk > 110 && w >= 0.9 * h));
    // small blobs read lighter on the blurred film frames than they are: restore the peak chroma
    const pe = 6 + (pk - 6) * clamp(9 / Math.max(1, Math.min(w || 22, h)), 1, 2.5);
    if (vert) {
      // bar: the measured width is the thin-bar growth at the burst; merged neighbours report 0
      const bw = w > 0 ? clamp(w + 1, 3, 25) : 25;
      const gr = g.createLinearGradient(0, y - h / 2, 0, y + h / 2);
      for (const [o, c] of BAR_STOPS) gr.addColorStop(o, c);
      g.globalAlpha = clamp((pe - 6) / 100);
      g.fillStyle = gr;
      rrect(g, x - bw / 2, y - h / 2, bw, h, bw / 2);
    } else if (horiz) {
      // half-max widths of small dashes read 4-6 px narrow on the blurred film frames
      const dw = w > 0 ? clamp(w + 5, 8, 25) : 22, dh = Math.max(4, h);
      g.globalAlpha = clamp((pe - 6) / 86);
      g.fillStyle = rampColor(DASH_RAMP, pe);
      rrect(g, x - dw / 2, y - dh / 2, dw, dh, dh / 2);
    } else {
      const d = clamp((Math.max(w, 3) + h) / 2, 3, 14);
      g.globalAlpha = clamp((pe - 6) / 17);
      g.fillStyle = rampColor(DOT_RAMP, pe);
      g.beginPath(); g.arc(x, y, d / 2, 0, Math.PI * 2); g.fill();
    }
  }
  g.globalAlpha = 1;
}

function rrect(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  g.fill();
}

/* ------------------------------------------------------------------ SVG bits */
const plusSVG = (size, stroke, color) => {
  const c = size / 2, h = size / 2 - stroke / 2;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><path d="M${c} ${c - h}V${c + h}M${c - h} ${c}H${c + h}" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" fill="none"/></svg>`;
};
// Plain magnifier (neutral "C Mode" icon; no spark on the lens, final-gate compliance pass).
const modeIconSVG = () => '<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><circle cx="11.6" cy="11.6" r="8.6" stroke="#141414" stroke-width="3.4" fill="none"/><path d="M18 18L25.6 25.6" stroke="#141414" stroke-width="3.6" stroke-linecap="round"/></svg>';
// Cursor sprites (review fix): arrow core about 12x24 px with a 2.6 px white outline; pointer hand
// narrower (0.65 width/height) with a long index finger and finger gaps reaching half way down.
const ARROW_SVG = '<svg viewBox="-3 -3 24 34" width="24" height="34" aria-hidden="true"><path d="M0 0V23.2L5.4 17.9L9.3 26.8L12.9 25.2L9.1 16.5H16.6Z" fill="#000" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/></svg>';
const HAND_SVG = '<svg viewBox="0 0 22 34" width="22" height="34" aria-hidden="true"><path d="M6.5 3.2C6.5 2.1 7.4 1.2 8.5 1.2S10.5 2.1 10.5 3.2V10.4C10.5 9.3 11.3 8.4 12.3 8.4S14 9.3 14 10.4V12.4C14 11.4 14.8 10.5 15.75 10.5S17.5 11.4 17.5 12.4V14.6C17.5 13.6 18.3 12.8 19.25 12.8S21 13.6 21 14.6V22.5C21 27.8 17.6 32 12.6 32H11.4C8.6 32 6.4 30.8 4.8 28.6L1.4 23.2C.8 22.3 1 21.1 1.9 20.5S4 20.1 4.7 20.9L6.5 23Z" fill="#fff" stroke="#111" stroke-width="1.45" stroke-linejoin="round"/><path d="M10.5 10.6V16.6M14 12.6V16.8M17.5 14.8V17.2" stroke="#111" stroke-width="1.3" stroke-linecap="round"/></svg>';

// Footer sprout (generic): a short stem with two small leaves, one green; 28x32 px box like the
// film's footer glyph. Final-gate compliance pass: the footer and header copy are our own, not
// the film page's, and there is no Labs flask in the header.
const SPROUT_SVG = '<svg viewBox="0 0 28 32" width="28" height="32" aria-hidden="true"><path d="M14 30V15" stroke="#1F793C" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M14 17C14 9 8.5 5 2.5 5.5 2.5 12.5 7 17 14 17Z" fill="#1F793C"/><path d="M14 13C14 6.5 18.5 2.5 25.5 2.5 25.5 9.5 21 13 14 13Z" fill="#7BC08E"/></svg>';

/* ------------------------------------------------------------------ state */
let S = null;
const FOOT_LINE = 'Built with light, not noise';
const FOOT_LINE_W = () => FM[400].w(FOOT_LINE) * 22;

/** Font box metrics (fractions of the size) for baseline placement. */
function fontMetrics(weight) {
  const g = document.createElement('canvas').getContext('2d');
  g.font = `${weight} 100px "Google Sans Flex"`;
  const m = g.measureText('Hxg');
  return { A: m.fontBoundingBoxAscent / 100, D: m.fontBoundingBoxDescent / 100, w: (str) => { g.font = `${weight} 100px "Google Sans Flex"`; return g.measureText(str).width / 100; } };
}
let FM = null;
/** top (px) for a line-height:1 box whose baseline must sit at y. */
const topFor = (baseline, size, w = 400) => { const m = FM[w]; return baseline - ((size - (m.A + m.D) * size) / 2 + m.A * size); };
const text = (cls, str, style, baseline, size = 22, w = 400) => el('div', { class: `s07-text ${cls}`, style: { ...style, top: `${topFor(baseline, size, w).toFixed(2)}px` } }, [str]);

export default {
  id: '07-light-search',
  title: 'Light search',
  t0: T0,
  t1: T1,
  mode: 'light',
  poster: 29.683,

  async mount(root, ctx) {
    FM = { 400: fontMetrics(400), 500: fontMetrics(500) };
    const [mic, cam, arrowUp, apps] = await Promise.all(['mic_fill', 'photo_camera', 'arrow_upward', 'apps'].map((n) => loadIcon(n)));
    const icon = (svg, cls, size, x, y, color) => el('div', { class: `s07-icon ${cls}`, html: svg, style: { left: `${x}px`, top: `${y}px`, '--ge-icon-size': `${size}px`, color } });

    root.classList.add('s07-root');
    const back = el('div', { class: 's07-layer s07-back' });
    const glowHost = el('div', { class: 's07-layer s07-glowhost' });
    const front = el('div', { class: 's07-layer s07-front' });
    root.append(back, glowHost, front);

    /* --- shot A/B: page */
    const header = el('div', { class: 's07-header' }, [
      text('s07-chrome', 'Docs', { left: '24px' }, 57),
      text('s07-chrome', 'Pricing', { left: '113px' }, 57),
      // shifted 76 px right into the slot the film's Labs flask used (no flask here)
      text('s07-chrome s07-right', 'Mail', { right: `${1920 - 1626}px` }, 57),
      text('s07-chrome', 'Images', { left: '1667px' }, 57),
      icon(apps, 's07-hicon', 36, 1773, 31, '#444746'),
      el('img', { class: 's07-avatar', src: '/assets/img/alaska-mountains.webp', alt: '' }),
    ]);
    const footer = el('div', { class: 's07-footer' }, [
      text('s07-foot', 'Help', { left: '24px' }, 1053.5),
      text('s07-foot', 'Blog', { left: '102px' }, 1053.5),
      text('s07-foot', 'Status', { left: '180px' }, 1053.5),
      // sprout + centre line, centred on the frame (icon 28 px, 18 px gap)
      el('div', { class: 's07-icon s07-leaf', html: SPROUT_SVG, style: { left: `${(960 - (46 + FOOT_LINE_W()) / 2).toFixed(1)}px`, top: '1028px' } }),
      text('s07-foot', FOOT_LINE, { left: `${(960 - (46 + FOOT_LINE_W()) / 2 + 46).toFixed(1)}px` }, 1053.5),
      text('s07-foot', 'Privacy', { left: '1611px' }, 1053.5),
      text('s07-foot', 'Terms', { left: '1719px' }, 1053.5),
      text('s07-foot s07-right', 'Contact', { right: '24px' }, 1053.5),
    ]);
    // "Cameron" wordmark: as wide as the film's 498 px mark (+4%), baseline on the film's 502 px
    const wmSize = Math.min(163, 518 / FM[500].w('Cameron'));
    const wordmark = el('div', { class: 's07-wordmark' }, [el('span', { class: 'ge-wordmark' }, ['Cameron'])]);
    wordmark.style.fontSize = `${wmSize.toFixed(2)}px`;
    wordmark.style.top = `${topFor(502, wmSize, 500).toFixed(2)}px`;
    const bar = el('div', { class: 's07-bar' }, [
      el('div', { class: 's07-bar__plus', html: plusSVG(30, 3.8, '#2E2E2E') }),
      el('div', { class: 's07-bar__caret' }),
    ]);
    const page = el('div', { class: 's07-layer s07-page' }, [header, wordmark, bar, footer]);
    back.append(page);

    const pill = el('div', { class: 's07-pill' }, [
      el('span', { class: 's07-pill__icon', html: modeIconSVG() }),
      el('span', { class: 's07-pill__label' }, ['C Mode']),
    ]);
    const pillLayer = el('div', { class: 's07-layer s07-pilllayer' }, [pill]);
    const arrow = el('div', { class: 's07-cursor s07-cursor--arrow', html: ARROW_SVG });
    const hand = el('div', { class: 's07-cursor s07-cursor--hand', html: HAND_SVG });
    const cursorLayer = el('div', { class: 's07-layer s07-cursorlayer' }, [arrow, hand]);
    const pillCvHost = el('div', { class: 's07-layer s07-glowhost' });
    front.append(pillLayer, pillCvHost, cursorLayer);

    /* --- shot C: phone */
    const nameGrad = el('span', { class: 's07-name s07-name--grad' }, ['Jordan']);
    const nameInk = el('span', { class: 's07-name s07-name--ink' }, ['Jordan']);
    // review fix: 61.6 px (the film's line is 257 px wide at rest, 63 px gave 263); the name's
    // gradient runs top -> bottom over the glyphs (cap top 378, baseline 424 at rest)
    const gTop = topFor(424, GREET_SIZE, 500);
    nameGrad.style.backgroundImage = `linear-gradient(180deg, #4C8CEB ${(386 - gTop).toFixed(1)}px, #9A93EC ${(424 - gTop).toFixed(1)}px)`;
    const greet = el('div', { class: 's07-greet', style: { top: `${gTop.toFixed(2)}px`, fontSize: `${GREET_SIZE}px` } }, [el('span', { class: 's07-hi' }, ['Hi ']), el('span', { class: 's07-namewrap' }, [nameGrad, nameInk])]);
    const phone = el('div', { class: 's07-phone' }, [el('div', { class: 's07-phone__screen' })]);
    const phoneLayer = el('div', { class: 's07-layer s07-phonelayer' }, [phone]);
    const greetLayer = el('div', { class: 's07-layer s07-greetlayer' }, [greet]);
    back.append(phoneLayer, greetLayer);
    const pcard = el('div', { class: 's07-pcard' }, [
      text('s07-pcard__ph', 'Ask anything', { left: `${619 - PCARD.x}px` }, 748 - PCARD.y, 33),
      el('div', { class: 's07-pcard__row' }, [
        el('div', { class: 's07-pcard__add', html: plusSVG(31, 3.4, '#090909') }),
        icon(mic, 's07-pcard__mic', 48, 1183 - PCARD.x, 813 - PCARD.y, '#090909'),
        icon(cam, 's07-pcard__cam', 48, 1268 - PCARD.x, 811 - PCARD.y, '#090909'),
      ]),
    ]);
    const pcardLayer = el('div', { class: 's07-layer s07-pcardlayer' }, [pcard]);
    front.append(pcardLayer);

    /* --- shot D/E: soft card group (CSS camera + perspective exit) */
    const soft = el('div', { class: 's07-soft' });
    const de = el('div', { class: 's07-layer s07-de' }, [soft]);
    const addChip = el('div', { class: 's07-chip' }, [
      el('div', { class: 's07-chip__plus', html: plusSVG(44, 6.4, '#0A0E10') }),
      el('div', { class: 's07-chip__stop' }),
    ]);
    const smic = icon(mic, 's07-smic', 72, 1233, 570, '#0C0D0F');
    const send = el('div', { class: 's07-send', html: arrowUp, style: { '--ge-icon-size': '66px' } });
    const caret = el('div', { class: 's07-caret' });
    front.append(de);

    // stage canvases (backing scale capped at 1.5 by stage.js); every draw sets its own transform
    const glow = ctx.canvas({ parent: glowHost, className: 'ge-stage-canvas s07-canvas' });
    // above the opaque chip: the inner half of its edge light (same camera matrix as the glow canvas)
    const pillCv = ctx.canvas({ parent: pillCvHost, className: 'ge-stage-canvas s07-canvas' });
    // above the phone card (inside its layer: same camera and screen clip) for the bleed and rim
    const pcardCv = ctx.canvas({ parent: pcardLayer, className: 'ge-stage-canvas s07-canvas' });
    const frontCv = ctx.canvas({ parent: de, className: 'ge-stage-canvas s07-canvas' });
    de.append(addChip, smic, send, caret);

    const sp = roundedRectPath(SOFT.x, SOFT.y, SOFT.w, SOFT.h, SOFT.r, { start: 'top-left', step: 2 });
    const pp = roundedRectPath(PILL.x, PILL.y, PILL.w, PILL.h, PILL.h / 2, { start: 'top-left', step: 1.5 });
    const cp = roundedRectPath(PCARD.x, PCARD.y, PCARD.w, PCARD.h, PCARD.r, { start: 'top-left', step: 2 });

    S = {
      layers: [back, glowHost, front], page, header, footer, wordmark, bar, pillLayer, pill, cursorLayer, arrow, hand,
      phoneLayer, greetLayer, phone, greet, nameInk, nameGrad, pcardLayer, pcard, prow: pcard.querySelector('.s07-pcard__row'), pph: pcard.querySelector('.s07-pcard__ph'),
      de, soft, addChip, smic, send, caret, glow, frontCv, pcardCv, pillCv,
      paths: { soft: sp, pill: pp, pcard: cp },
      shapes: { soft: sp.toPath2D(), pill: pp.toPath2D(), pcard: cp.toPath2D() },
      lut: { card: buildLut(CARD_TABLE), pcard: keyedLuts(PCARD_KEYS), pill: blendLuts(PILL_A, PILL_B), cardE: keyedLuts(CARD_E_KEYS) },
    };
    // Warm-up (review fix: first-play hitches of 55-85 ms on the hard cuts into shots B and D). Draw
    // one frame of every shot while the stage is nearly transparent, so layers are rasterised, glyphs
    // cached and canvas filters compiled before playback. update() stays pure; the stage renders the
    // real frame right after mount.
    root.style.opacity = '0.01';
    const frame = () => new Promise((res) => { let done = false; const fin = () => { if (!done) { done = true; res(); } }; requestAnimationFrame(() => requestAnimationFrame(fin)); setTimeout(fin, 120); });
    for (const wt of [27.9, CUT_B, 28.5, 28.85, 29.2, CUT_D, 29.6, 29.9, 30.3, 30.9]) { this.update(wt); await frame(); }
    root.style.opacity = '';
  },

  update(t) {
    const s = S;
    const inAB = t < CUT_C, inC = t >= CUT_C && t < CUT_D, inDE = t >= CUT_D;
    // only the active shot's canvases are visible, so only they need clearing (the others are
    // cleared before they are drawn again); the stage glow canvas is shared by all shots
    s.glow.clear();
    if (inAB) s.pillCv.clear();
    if (inC) s.pcardCv.clear();
    if (inDE) s.frontCv.clear();
    s.page.style.display = inAB ? '' : 'none';
    s.pillLayer.style.display = inAB ? '' : 'none';
    s.pillCv.canvas.style.display = inAB ? '' : 'none';
    s.cursorLayer.style.display = inAB ? '' : 'none';
    s.phoneLayer.style.display = inC ? '' : 'none';
    s.greetLayer.style.display = inC ? '' : 'none';
    s.pcardLayer.style.display = inC ? '' : 'none';
    s.de.style.display = inDE ? '' : 'none';
    const kb = inAB && t >= CUT_B ? keyB(t) : 0;
    const kt = kb > 0.001 ? `translate(962px,543px) perspective(600px) rotateY(${(-kb).toFixed(3)}deg) scale(${keyScaleB(t).toFixed(4)}) translate(-962px,-543px)` : '';
    for (const l of s.layers) l.style.transform = kt;
    if (inAB) updateAB(t, s);
    else if (inC) updateC(t, s);
    else updateDE(t, s);
  },

  unmount() { S = null; },
};

/* ------------------------------------------------------------------ shot A/B */
function updateAB(t, s) {
  const lp = EASE.lift(prog(t, T0, T0 + 0.4));
  const liftBar = LIFT_BAR * lp, liftLogo = LIFT_LOGO * lp;
  let cam = I2;
  if (t >= CUT_B) {
    const sc = lerp(1.77, 3.0, EASE.push(prog(t, CUT_B, CUT_B + 0.55)));
    const c = sc, sn = 0;
    cam = [c, sn, -sn, c, CAM_B.cx - c * CAM_B.px + sn * CAM_B.py, CAM_B.cy - sn * CAM_B.px - c * CAM_B.py];
  }
  s.page.style.transform = cssM(cam);
  s.wordmark.style.transform = `translateY(${liftLogo.toFixed(2)}px)`;
  s.bar.style.transform = `translateY(${liftBar.toFixed(2)}px)`;
  const dim = t >= CUT_B ? 0 : t < 28.133 ? 1 : Math.max(0, 1 - (t - 28.133) * 7.1);
  s.wordmark.style.visibility = t >= CUT_B ? 'hidden' : '';
  s.header.style.opacity = dim.toFixed(3);
  s.footer.style.opacity = dim.toFixed(3);
  const pillM = mul(cam, tr(0, liftBar));
  s.pillLayer.style.transform = cssM(pillM);
  s.cursorLayer.style.transform = cssM(cam);

  // cursor: arrow until 27.883 (1-frame swap), hand afterwards
  let cx, cy;
  if (t < CUT_B) {
    const cp = EASE.lift(prog(t, T0, T0 + 0.4));
    cx = lerp(1447, 1451, cp); cy = lerp(717, 635, cp);
  } else { cx = handBX(t); cy = handBY(t); }
  const isHand = t >= 27.883 - 1e-6;
  const handScale = 1.14;
  s.arrow.style.display = isHand ? 'none' : '';
  s.hand.style.display = isHand ? '' : 'none';
  s.arrow.style.transform = `translate(${(cx - 0.5).toFixed(2)}px,${(cy - 3.5).toFixed(2)}px) scale(1.12)`;
  // the film hand sits about 4 page px higher than the arrow's hotspot path in shot A
  const hy = t < CUT_B ? cy - 4 : cy;
  s.hand.style.transform = `translate(${cx.toFixed(2)}px,${hy.toFixed(2)}px) scale(${(handScale * 1.1).toFixed(3)},${handScale}) translate(-8.5px,-1.2px)`;

  // chip hover glow (review fix): it straddles the edge. A thin outer part sits behind the opaque
  // chip; an inner bleed (wider on the homepage, 6-9 px, about 3 page px at the 3x macro) and a
  // soft line on the edge are drawn above it. No broad outer halo.
  const from = t < CUT_B ? pillRedA(t) : pillRedB(t);
  const inten = pillGlow(t), k = pillKey(t);
  const path = s.paths.pill, L = path.length, samples = [];
  for (let x = 0; x < L; x += 2) samples.push({ s: x, f: 1, a: inten });
  samples.push({ s: L, f: 1, a: inten });
  const geo = { path, cx: PILL_C.x, cy: PILL_C.y, hw: PILL.w / 2, hh: PILL.h / 2, from, lut: s.lut.pill[Math.round(k * 10)], samples, shape: s.shapes.pill };
  // the outer part spills downward (film: long falloff under the bottom edge, none on the left cap
  // or the top), so it is drawn shifted down by a few page px and hidden by the chip elsewhere
  drawEdge(s.glow, mul(pillM, tr(0, lerp(1.5, 3.5, k))), { ...geo, passes: [
    { width: lerp(8, 6, k), offset: lerp(4, 2.5, k), blur: lerp(6, 4, k), alpha: lerp(0.24, 0.2, k) },
  ] });
  drawEdge(s.glow, pillM, { ...geo, passes: [
    { width: 3, offset: 1.2, blur: lerp(1.6, 0.9, k), alpha: lerp(0.28, 0.35, k) },
  ] });
  drawEdge(s.pillCv, pillM, { ...geo, passes: [
    { width: lerp(9, 4.5, k), offset: -lerp(3, 1.8, k), blur: lerp(3, 1.2, k), alpha: lerp(0.34, 0.42, k), clip: 'inside' },
    { width: 2.2, offset: -0.6, blur: lerp(1, 0.6, k), alpha: lerp(0.32, 0.4, k), clip: 'inside' },
  ] });
}

/* ------------------------------------------------------------------ shot C */
function updateC(t, s) {
  const sp = phoneScale(t);
  const Mp = scaleAbout(sp, PHONE_O.x, PHONE_O.y);
  s.phoneLayer.style.transform = cssM(Mp);
  s.greetLayer.style.transform = cssM(mul(tr(0, greetDy(t)), scaleAbout(sp, GREET_O.x, GREET_O.y)));
  const dy = cardDy(t), Mc = mul(tr(0, dy), Mp);
  s.pcardLayer.style.transform = cssM(Mc);
  // the card arrives squashed and over-stretches before settling (gap placeholder -> controls row)
  const stretch = 92 * (cardRowK(t) - 1);
  // review fix: while it slides, the film card's top edge runs ahead of its content (top padding
  // +22 px at 28.817, gone by 28.917; glow-to-white edge vs placeholder text top)
  const ext = cardTopExt(t);
  s.pcard.style.top = `${(PCARD.y - ext).toFixed(2)}px`;
  s.pcard.style.height = `${(PCARD.h + stretch + ext).toFixed(2)}px`;
  s.pph.style.transform = `translateY(${ext.toFixed(2)}px)`;
  s.prow.style.transform = `translateY(${(stretch + ext).toFixed(2)}px)`;
  // the phone screen clips the card while it slides up (screen bottom 924, radius 78, phone space)
  s.pcardLayer.style.clipPath = `inset(-2000px ${1920 - 1381}px ${(1080 - 924 + dy / sp).toFixed(2)}px 538px round 78px)`;

  // greeting: opacity 28.783 -> 28.85, then the name's gradient develops out of black (100 ms)
  s.greet.style.opacity = prog(t, CUT_C - 0.022, 28.84).toFixed(3);   // about one frame earlier (review)
  s.nameInk.style.opacity = (1 - prog(t, 28.84, 28.92)).toFixed(3);

  // comet over the card's top edge into the top-right corner and down the right edge. Review fix:
  // the film's comet is a thin streak that peaks mid-arc and tapers to a yellow-green tip; from
  // about 29.1 its halo collapses and only a crisp rim hugging the card remains (pink top, yellow
  // corner, green right edge, blue bottom-right). Halo behind the card, bleed and rim on top.
  let path = s.paths.pcard, shape = s.shapes.pcard;
  if (ext > 0.05 || Math.abs(stretch) > 0.05) {
    path = roundedRectPath(PCARD.x, PCARD.y - ext, PCARD.w, PCARD.h + stretch + ext, PCARD.r, { start: 'top-left', step: 2 });
    shape = path.toPath2D();
  }
  const L = path.length, idx = L / 72;
  const head = pHead(t) * idx, tail = Math.min(pTail(t) * idx, head - 4);
  const fade = lerp(0.5, 1, prog(t, CUT_C, 28.86));
  const samples = cometSamples(tail, head, { tailFade: 0.3, headFade: 60, gain: fade });
  const settle = prog(t, 28.98, 29.17), halo = 1 - 0.85 * settle;
  const taper = (f) => smoothstep(0.12, 0.45, f) * (1 - 0.7 * smoothstep(0.6, 1, f));
  const rimW = (f) => lerp(taper(f), 0.55 + 0.45 * smoothstep(0, 0.5, f), settle);
  const geo = { path, cx: PCARD.x + PCARD.w / 2, cy: PCARD.y + PCARD.h / 2, hw: PCARD.w / 2, hh: PCARD.h / 2, from: 0, lut: s.lut.pcard[Math.round(pcardHueKey(t) * 10)], samples, shape };
  drawEdge(s.glow, Mc, { ...geo, passes: [
    // broad cool cloud on the tail (left cap), a soft streak and a near-edge line
    { width: 24, offset: 12, blur: 20, alpha: 0.45 * halo, weight: (f) => 0.12 + 1.2 * (1 - smoothstep(0.1, 0.45, f)) },
    { width: 8, offset: 5, blur: 5, alpha: 0.62 * halo, weight: taper },
    { width: 3, offset: 1, blur: 1.5, alpha: 0.35, weight: rimW },
  ] });
  drawEdge(s.pcardCv, I2, { ...geo, passes: [
    { width: 14, offset: -6, blur: 6, alpha: 0.42 * halo, clip: 'inside', weight: taper },
    { width: 2.4, offset: -0.6, blur: 0.6, alpha: 0.42, clip: 'inside', weight: rimW },
  ] });
}

/* ------------------------------------------------------------------ shot D/E */
function updateDE(t, s) {
  const sc = softScale(t), dy = softDy(t);
  const M = mul(tr(0, dy), scaleAbout(sc, SOFT_C.x, SOFT_C.y));
  const ry = t > 30.65 ? exitRotY(t) : 0, bl = t > 30.867 ? exitBlur(t) : 0;
  s.de.style.transform = `translate(${SOFT_C.x}px,${(SOFT_C.y + dy).toFixed(3)}px) perspective(1600px) rotateY(${ry.toFixed(3)}deg) scale(${sc.toFixed(5)}) translate(${-SOFT_C.x}px,${-SOFT_C.y}px)`;
  s.de.style.filter = bl > 0.05 ? `blur(${bl.toFixed(2)}px)` : '';
  s.de.style.opacity = t > 30.9 ? (1 - prog(t, 30.9, T1) * 0.6).toFixed(3) : '1';

  // card geometry: squash/stretch entry with the left edge pinned, then settled
  const gw = softW(t), gt = softTop(t), gb = softBot(t), gh = gb - gt;
  const settled = t >= 29.66;
  s.soft.style.width = `${gw.toFixed(2)}px`;
  s.soft.style.top = `${gt.toFixed(2)}px`;
  s.soft.style.height = `${gh.toFixed(2)}px`;
  let path = s.paths.soft, shape = s.shapes.soft;
  if (!settled) {
    path = roundedRectPath(SOFT.x, gt, gw, gh, Math.min(SOFT.r, gh / 2), { start: 'top-left', step: 2 });
    shape = path.toPath2D();
  }
  // card body: entry wash (left half washed out), fill tint, pillow shading
  const wash = prog(t, CUT_D, 29.33);
  const a0 = lerp(14, -40, wash), a1 = lerp(52, -2, wash);
  s.soft.style.webkitMaskImage = s.soft.style.maskImage = wash < 1 ? `linear-gradient(90deg, rgba(0,0,0,.25) ${a0}%, #000 ${a1}%)` : '';
  s.soft.style.backgroundColor = softFill(t);
  const pillow = 1 - prog(t, 29.33, 29.6);
  s.soft.style.boxShadow = `0 8px 24px rgba(40,60,90,.06), inset 0 -10px 24px rgba(120,140,180,${(0.1 * pillow).toFixed(3)}), inset -6px 0 18px rgba(120,140,180,${(0.06 * pillow).toFixed(3)})`;

  // controls: pop at 29.50 (send 0.64 -> 1 on `pop`), mic darkens, caret at 29.55
  const sw = sendW(t);
  s.send.style.opacity = sw > 1 ? '1' : '0';
  s.send.style.transform = `scale(${(sw / 134).toFixed(4)})`;
  s.addChip.style.opacity = prog(t, 29.433, 29.5).toFixed(3);
  const voice = t >= VOICE - 1e-6;
  s.addChip.classList.toggle('is-stop', voice);
  const micIn = prog(t, 29.5, 29.567), micOut = 1 - prog(t, VOICE - 0.017, BURST - 0.017);   // fade one frame earlier (review)
  s.smic.style.opacity = (t < 29.5 ? 0 : micIn * micOut).toFixed(3);
  s.smic.style.filter = micIn < 1 ? `opacity(1) brightness(${(1 + 3 * (1 - micIn)).toFixed(2)})` : '';
  s.caret.style.opacity = (t < 29.55 ? 0 : 1 - prog(t, VOICE, 29.8)).toFixed(3);

  // edge light: halo behind the card (stage canvas, same camera), bleed + rim on top of the body.
  // Shot E (review fix): the lit arc no longer retracts along the path. It keeps its extent (top-left
  // corner -> bottom-right corner), its hue map turns clockwise with the head (red stop at top
  // centre-right by 30.0) and it fades in place: the halo first, then a crisp rim that hugs the
  // top, top-right, right and bottom-right edges until about 30.48.
  const L = path.length, idx = L / 72;
  const head = sHead(t) * idx, tail = Math.min(sTail(t) * idx, head - 4);
  const samples = cometSamples(tail, head, { tailFade: 0.3, headFade: 16 });
  const rimFlat = prog(t, 29.8, 30.0);
  const hF = haloFadeE(t), rF = rimFadeE(t);
  // shot D entry (review fix): the head is a thin needle that dims toward its tip, the band under the
  // bottom edge is light and the tail is a broad diffuse cloud; blends into the settled look by 29.48
  const entry = 1 - prog(t, 29.383, 29.483);
  const needle = (f) => 1 - 0.8 * smoothstep(0.78, 1, f);
  const geo = { path, cx: SOFT.x + gw / 2, cy: gt + gh / 2, hw: gw / 2, hh: gh / 2, from: 0, lut: s.lut.cardE[Math.round(softHueKey(t) * 10)], shape };
  if (samples.length && rF > 0) {
    drawEdge(s.glow, M, { ...geo, samples, passes: [
      { width: 40, offset: 26, blur: lerp(34, 44, entry), alpha: 0.9 * haloGain(t) * hF * lerp(1, 0.8, entry), weight: (f) => lerp(1 - 0.85 * smoothstep(0.3, 0.85, f), (0.35 + 0.65 * smoothstep(0.15, 0.45, f)) * (1 - 0.5 * smoothstep(0.5, 1, f)), entry) },
      { width: 16, offset: 8, blur: 11, alpha: 0.7 * haloGain(t) * lerp(hF, rF, 0.5) * lerp(1, 0.4, entry), weight: (f) => lerp(1, needle(f), entry) },
      { width: 5, offset: 1.5, blur: 3, alpha: 0.8 * rF * lerp(1, 0.75, entry), weight: (f) => lerp(0.35 + 0.65 * smoothstep(0.3, 1, f), 0.25 + 0.75 * smoothstep(0.35, 0.8, f), rimFlat) * lerp(1, needle(f), entry) },
    ] });
    drawEdge(s.frontCv, I2, { ...geo, samples, passes: [
      { width: 26, offset: -9, blur: 10, alpha: 0.32 * haloGain(t) * hF, clip: 'inside' },
      // soft band straddling the edge (film: 6-9 px, peak on the edge), from the voice state on
      { width: 7, offset: -2, blur: 2.4, alpha: 0.4 * rimFlat * rF, clip: 'inside', weight: (f) => smoothstep(0.25, 0.75, f) },
      { width: 2.4, blur: 0.6, alpha: 0.85 * rF, weight: (f) => lerp(0.3 + 0.7 * smoothstep(0.2, 1, f), 0.25 + 0.75 * smoothstep(0.35, 0.8, f), rimFlat) * lerp(1, needle(f), entry) },
    ] });
  }

  // voice track (group coords; the group carries the camera)
  const g = s.frontCv.g, k = s.frontCv.k;
  g.save();
  g.setTransform(k, 0, 0, k, 0, 0);
  g.filter = `blur(${(0.55 * k).toFixed(2)}px)`;
  drawTrack(g, t, -dy / sc);
  g.restore();
}
