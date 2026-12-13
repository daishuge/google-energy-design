/**
 * energy.js — Google Energy Design primitives (MIT).
 *
 * One dependency-free ES module. Every drawing primitive is a deterministic
 * function of its inputs: pass a time and you always get the same pixels, so
 * scenes can be seeked, frozen and screenshot-compared.
 *
 * Conventions
 * - Time is in SECONDS. Primitives take LOCAL time (seconds since the effect
 *   started); scenes convert video time with `t - start`.
 * - Coordinates are logical stage px (the stage is 1920x1080). Canvas
 *   factories expect a 2D context whose transform already maps stage px to
 *   device px (stage.js `ctx.canvas()` does this).
 * - Angles in public APIs are DEGREES. CSS convention for conic things:
 *   0deg = 12 o'clock, increasing clockwise on screen.
 * - `render(t)` never clears the canvas; clear it yourself in update().
 * - No Date.now(), no Math.random(): randomness comes from seeded hashes.
 */

/* ======================================================================
 * 1. Scalar math
 * ==================================================================== */

/** Clamp x into [a, b] (default [0, 1]). */
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);

/** Linear interpolation a -> b by t (unclamped). */
export const lerp = (a, b, t) => a + (b - a) * t;

/** Inverse lerp: where x sits between a and b (unclamped). */
export const invLerp = (a, b, x) => (a === b ? (x < a ? 0 : 1) : (x - a) / (b - a));

/** Hermite smoothstep of x between edges e0 and e1, clamped to [0, 1]. */
export function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

/** Positive modulo (result in [0, m)). */
export const mod = (x, m) => ((x % m) + m) % m;

/** Degrees to radians. */
export const rad = (deg) => (deg * Math.PI) / 180;

/** Exponential approach 1 - e^(-t/tau) (0 for t <= 0). The film's "settle" family. */
export const expDecay = (t, tau) => (t <= 0 ? 0 : 1 - Math.exp(-t / tau));

/** Bell curve 0 -> 1 -> 0 over [0, 1] (sin^2), handy for blur peaks. */
export const bell = (p) => (p <= 0 || p >= 1 ? 0 : Math.sin(Math.PI * p) ** 2);

/**
 * Mix two values by t. Numbers lerp, arrays lerp element-wise, colour strings
 * mix in OKLab (see mixOklab), objects mix key by key.
 * @param {*} a @param {*} b @param {number} t
 */
export function mix(a, b, t) {
  if (typeof a === 'number') return a + (b - a) * t;
  if (typeof a === 'string') return mixOklab(a, b, t);
  if (Array.isArray(a)) return a.map((v, i) => mix(v, b[i], t));
  if (a && typeof a === 'object') {
    const o = {};
    for (const k in a) o[k] = mix(a[k], b[k], t);
    return o;
  }
  return t < 1 ? a : b;
}

/* ======================================================================
 * 2. Easing
 * ==================================================================== */

/**
 * Cubic-bezier evaluator identical to CSS `cubic-bezier(x1, y1, x2, y2)`.
 * Returns f(p) for p in [0, 1]; f.css is the CSS string, f.points the args.
 */
export function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t;
  const sy = (t) => ((ay * t + by) * t + cy) * t;
  const dsx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  const solveX = (x) => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - x;
      if (Math.abs(e) < 1e-7) return t;
      const d = dsx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    let lo = 0, hi = 1;
    t = x;
    for (let i = 0; i < 60; i++) {
      const v = sx(t);
      if (Math.abs(v - x) < 1e-7) break;
      if (x > v) lo = t; else hi = t;
      t = (lo + hi) / 2;
    }
    return t;
  };
  const f = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : sy(solveX(p)));
  f.points = [x1, y1, x2, y2];
  f.css = `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`;
  return f;
}

/**
 * Easing tokens: name -> [x1, y1, x2, y2, durationMs]. Source: tokens.json motion.easing.
 * The five canonical curves come first; the rest are named aliases for set pieces.
 */
export const EASING_TOKENS = Object.freeze({
  settle: [0.12, 0.5, 0.35, 1, 930],
  settleCamera: [0.21, 0.84, 0.48, 0.96, 1200],
  emphasizedDecel: [0.05, 0.7, 0.1, 1, 500],
  push: [0.2, 1, 0.5, 0.9, 550],
  accelerateIntoCut: [0.55, 0, 0.9, 0.45, 333],
  arrive: [0.08, 0.95, 0.6, 1, 870],
  expoOutLong: [0.1, 0.8, 0.05, 1, 2500],
  lightSweep: [0.25, 0.9, 0.55, 1, 1417],
  lift: [0.1, 1, 1, 1, 400],
  pop: [0.2, 1, 0.9, 1, 170],
  slideUp: [0.3, 1, 0.8, 1, 133],
  emphasizedAccel: [0.3, 0, 0.8, 0.15, 380],
  sheet: [0.1, 0.1, 0, 1, 450],
  blurReveal: [0.2, 0, 0, 1, 450],
  rowReveal: [0.45, 0, 0.55, 1, 250],
  cometSweep: [0.1, 0.6, 0.2, 0.8, 720],
  cometDraw: [0.3, 0.4, 0.4, 0.8, 550],
  lineupSettle: [0.05, 0.2, 0.1, 1, 1100],
  dollyIn: [0, 0.2, 0.3, 1, 800],
  blobStretch: [0.2, 0.1, 0.05, 1, 333],
  collapse: [0.55, 0, 1, 0.45, 170],
  exitRecede: [0.6, 0, 1, 1, 150],
  tiltSettle: [0.2, 0, 0, 1, 420],
  pillWiden: [0.7, 0, 0.15, 1.05, 450],
  // Approximate cubic-bezier of the measured s03 camera pan (max error 0.09). EASE.cameraPanMeasured
  // is the exact curve (monotone cubic through CAMERA_PAN_SAMPLES); use it, or its .css linear().
  cameraPanMeasured: [0.25, 0.56, 0, 1, 1150],
});

/**
 * Measured camera-pan progress (s03 tracked camera, frames 206-270; both pans identical within .01):
 * [seconds since onset, progress]. A soft ~50 ms lead-in, then a critically damped settle
 * (t50 ~ 165 ms, 90% at 417 ms, no overshoot, 1 at 1.15 s). Drives EASE.cameraPanMeasured.
 */
export const CAMERA_PAN_SAMPLES = Object.freeze([
  [0, 0], [0.017, 0.015], [0.05, 0.048], [0.083, 0.11], [0.117, 0.24], [0.15, 0.41], [0.183, 0.55],
  [0.217, 0.65], [0.25, 0.72], [0.283, 0.78], [0.317, 0.835], [0.35, 0.87], [0.383, 0.893], [0.417, 0.91],
  [0.483, 0.935], [0.583, 0.956], [0.75, 0.976], [0.95, 0.99], [1.15, 1],
]);

/** The five canonical easing names (00-overview decision #11). */
export const CANONICAL_EASINGS = Object.freeze(['settle', 'settleCamera', 'emphasizedDecel', 'push', 'accelerateIntoCut']);

/** Linear easing (identity). */
export const linear = (p) => clamp(p);
linear.css = 'linear';

/**
 * Evaluators for every easing token plus `linear`, e.g. EASE.settle(0.5).
 * Each function also carries .css (CSS string) and .duration (ms).
 * @type {Record<string, (p:number)=>number>}
 */
export const EASE = (() => {
  const o = { linear };
  for (const [k, v] of Object.entries(EASING_TOKENS)) {
    const f = cubicBezier(v[0], v[1], v[2], v[3]);
    f.duration = v[4];
    o[k] = f;
  }
  // Exact measured curve (not a bezier): monotone cubic through the s03 samples, p = t / 1.15 s.
  const D = CAMERA_PAN_SAMPLES[CAMERA_PAN_SAMPLES.length - 1][0];
  const pan = monotoneCurve(CAMERA_PAN_SAMPLES.map(([t, v]) => [t / D, v]));
  const f = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : pan(p));
  f.duration = EASING_TOKENS.cameraPanMeasured[4];
  f.points = EASING_TOKENS.cameraPanMeasured.slice(0, 4); // approximate bezier (fallback only)
  f.css = linearCSS(f, 30);
  o.cameraPanMeasured = f;
  return Object.freeze(o);
})();

/**
 * CSS `linear()` string sampling an easing function at `samples + 1` evenly spaced points
 * (for live, non-scene pages; scenes evaluate the function itself).
 * @param {(p:number)=>number} f @param {number} [samples=24]
 */
export function linearCSS(f, samples = 24) {
  const pts = [];
  for (let i = 0; i <= samples; i++) {
    const p = i / samples;
    pts.push(`${+f(p).toFixed(4)} ${+(p * 100).toFixed(2)}%`);
  }
  return `linear(${pts.join(', ')})`;
}

/** Durations in seconds for each easing token (EASE_DURATION.settle === 0.93). */
export const EASE_DURATION = Object.freeze(Object.fromEntries(Object.entries(EASING_TOKENS).map(([k, v]) => [k, v[4] / 1000])));

/**
 * Resolve an ease spec to a function: undefined -> linear, a function -> itself,
 * a token name -> EASE[name], a 4-number array -> cubicBezier, 'hold' -> step at the end.
 * @param {string|Function|number[]|undefined} e
 */
export function resolveEase(e) {
  if (!e) return linear;
  if (typeof e === 'function') return e;
  if (Array.isArray(e)) return cubicBezier(e[0], e[1], e[2], e[3]);
  if (e === 'hold') return (p) => (p >= 1 ? 1 : 0);
  const f = EASE[e];
  if (!f) throw new Error(`energy.js: unknown easing "${e}"`);
  return f;
}

/**
 * Eased progress of t through the window [t0, t1], clamped to [0, 1].
 * @param {number} t @param {number} t0 @param {number} t1 @param {string|Function|number[]} [ease]
 */
export function progress(t, t0, t1, ease) {
  const p = t1 === t0 ? (t < t0 ? 0 : 1) : clamp((t - t0) / (t1 - t0));
  return resolveEase(ease)(p);
}

/**
 * Keyframe interpolation. frames = [[time, value, ease?], ...] sorted by time.
 * The ease on entry i shapes the segment that ENDS at entry i ("arrive at value
 * by time with ease"). Values may be numbers, arrays, colour strings or objects.
 * Before the first key the first value holds; after the last, the last value.
 * Use ease 'hold' for a hard cut (value jumps at the key time).
 * @param {number} t @param {Array<[number, *, (string|Function|number[])?]>} frames
 */
export function keyframes(t, frames) {
  const n = frames.length;
  if (!n) return undefined;
  if (t <= frames[0][0]) return frames[0][1];
  if (t >= frames[n - 1][0]) return frames[n - 1][1];
  let i = 1;
  while (i < n && frames[i][0] < t) i++;
  const [ta, va] = frames[i - 1];
  const [tb, vb, e] = frames[i];
  const p = tb === ta ? 1 : (t - ta) / (tb - ta);
  return mix(va, vb, resolveEase(e)(p));
}

/**
 * Monotone cubic interpolation (Fritsch-Carlson) through measured samples. The curve passes
 * exactly through every sample, is C1 (no kinks, unlike linear keyframes) and never overshoots
 * between samples (unlike Catmull-Rom or eased keyframes), so per-frame measurements of cameras,
 * devices and fronts can drive a scene directly. Build once (module scope), evaluate per frame.
 * @param {Array<[number, number|number[]]>} samples [[t, value], ...] sorted by t; values are numbers
 *   or equal-length number arrays (each channel is interpolated independently). Duplicate times act
 *   as a hard step (the later sample wins from that time on).
 * @param {{extrapolate?:'hold'|'linear'}} [o] outside the sample range: 'hold' (default) keeps the
 *   end values; 'linear' continues along the end tangents.
 * @returns {(t:number)=>(number|number[])} f, with f.domain = [firstT, lastT]
 * @example const camX = monotoneCurve([[28.2, 0], [28.25, 31], [28.3, 70], [28.5, 96]]); camX(t)
 */
export function monotoneCurve(samples, o = {}) {
  const n = samples.length;
  if (!n) throw new Error('energy.js: monotoneCurve needs at least one sample');
  const domain = [samples[0][0], samples[n - 1][0]];
  if (Array.isArray(samples[0][1])) {
    const chans = samples[0][1].map((_, c) => monotoneCurve(samples.map(([t, v]) => [t, v[c]]), o));
    const f = (t) => chans.map((g) => g(t));
    f.domain = domain;
    return f;
  }
  const xs = samples.map((p) => p[0]), ys = samples.map((p) => +p[1]), lin = o.extrapolate === 'linear';
  if (n === 1) { const f = () => ys[0]; f.domain = domain; return f; }
  const d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) { const h = xs[i + 1] - xs[i]; d.push(h > 0 ? (ys[i + 1] - ys[i]) / h : 0); }
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b;
    if (h > 9) { const k = 3 / Math.sqrt(h); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
  }
  const f = (t) => {
    if (t <= xs[0]) return lin ? ys[0] + m[0] * (t - xs[0]) : ys[0];
    if (t >= xs[n - 1]) return lin ? ys[n - 1] + m[n - 1] * (t - xs[n - 1]) : ys[n - 1];
    let lo = 0, hi = n - 1; // largest i with xs[i] <= t (then xs[i + 1] > t)
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (xs[mid] <= t) lo = mid; else hi = mid; }
    const i = lo, h = xs[i + 1] - xs[i], s = (t - xs[i]) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * ys[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * ys[i + 1] + (s3 - s2) * h * m[i + 1];
  };
  f.domain = domain;
  return f;
}

/* ======================================================================
 * 3. Springs (closed form)
 * ==================================================================== */

/** Spring presets from tokens.json motion.spring (omega rad/s, zeta damping ratio, delay s). */
export const SPRING = Object.freeze({
  cameraPan: { omega: 12, zeta: 1.1, delay: 0.05 },
  heroGrow: { omega: 8.6, zeta: 0.95, delay: 0 },
  heroShrink: { omega: 20, zeta: 1.4, delay: 0 },
  shapeStretch: { omega: 22, zeta: 0.57, delay: 0 },
  bubbleDrift: { omega: 6.3, zeta: 1.0, delay: 0 },
});

/**
 * Closed-form damped spring step response from 0 to 1.
 * @param {number} t seconds since release
 * @param {{omega:number, zeta:number, delay?:number, v0?:number}|string} spec preset name or params; v0 = initial velocity in units/s
 * @returns {number} position (overshoots above 1 when zeta < 1)
 */
export function springStep(t, spec) {
  const s = typeof spec === 'string' ? SPRING[spec] : spec;
  if (!s) throw new Error(`energy.js: unknown spring "${spec}"`);
  const w = s.omega, z = s.zeta, v0 = s.v0 || 0;
  t -= s.delay || 0;
  if (t <= 0) return 0;
  if (Math.abs(z - 1) < 1e-6) return 1 + (-1 + (v0 - w) * t) * Math.exp(-w * t);
  if (z < 1) {
    const wd = w * Math.sqrt(1 - z * z);
    return 1 + Math.exp(-z * w * t) * (-Math.cos(wd * t) + ((v0 - z * w) / wd) * Math.sin(wd * t));
  }
  const r = Math.sqrt(z * z - 1);
  const r1 = -w * (z - r), r2 = -w * (z + r);
  const c1 = (v0 + r2) / (r1 - r2), c2 = -1 - c1;
  return 1 + c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t);
}

/**
 * Spring evaluator bound to a preset: returns f(t) = springStep(t, spec).
 * @param {{omega:number, zeta:number, delay?:number, v0?:number}|string} spec
 */
export const spring = (spec) => (t) => springStep(t, spec);

/**
 * Spring from `from` to `to`, released at time t0.
 * @param {number} t @param {number} t0 @param {number} from @param {number} to @param {object|string} spec
 */
export const springTo = (t, t0, from, to, spec) => from + (to - from) * springStep(t - t0, spec);

/**
 * CSS `linear()` approximation of a spring (for live, non-scene pages).
 * @param {object|string} spec @param {number} [duration=1.1] seconds @param {number} [samples=24]
 */
export function springLinearCSS(spec, duration = 1.1, samples = 24) {
  const pts = [];
  for (let i = 0; i <= samples; i++) {
    const p = i / samples;
    pts.push(`${+springStep(p * duration, spec).toFixed(4)} ${+(p * 100).toFixed(2)}%`);
  }
  return `linear(${pts.join(', ')})`;
}

/* ======================================================================
 * 4. Seeded randomness and noise (deterministic)
 * ==================================================================== */

/** Integer hash -> [0, 1). Same inputs always give the same output. */
export function hash(n, seed = 0) {
  let x = (Math.imul(n | 0, 0x9e3779b1) ^ Math.imul(seed | 0, 0x85ebca6b)) >>> 0;
  x ^= x >>> 16; x = Math.imul(x, 0x7feb352d) >>> 0;
  x ^= x >>> 15; x = Math.imul(x, 0x846ca68b) >>> 0;
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** 2D integer hash -> [0, 1). */
export const hash2 = (i, j, seed = 0) => hash(Math.imul(i | 0, 73856093) ^ Math.imul(j | 0, 19349663), seed);

/** Seeded PRNG (mulberry32). Returns a function producing [0, 1) values in sequence. */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth 1D value noise in [0, 1]. */
export function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i, seed), hash(i + 1, seed), u);
}

/** Smooth 2D value noise in [0, 1]. */
export function noise2(x, y, seed = 0) {
  const i = Math.floor(x), j = Math.floor(y);
  const fx = x - i, fy = y - j;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(i, j, seed), b = hash2(i + 1, j, seed), c = hash2(i, j + 1, seed), d = hash2(i + 1, j + 1, seed);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

/** Fractal 2D value noise (octaves summed, normalised to [0, 1]). */
export function fbm2(x, y, octaves = 3, seed = 0) {
  let s = 0, amp = 0.5, norm = 0, f = 1;
  for (let o = 0; o < octaves; o++) {
    s += amp * noise2(x * f, y * f, seed + o * 17);
    norm += amp; amp *= 0.5; f *= 2.03;
  }
  return s / norm;
}

/* ======================================================================
 * 5. Colour (sRGB <-> OKLab)
 * ==================================================================== */

/**
 * Parse '#rgb', '#rgba', '#rrggbb', '#rrggbbaa', 'rgb(r,g,b)' or 'rgba(r,g,b,a)'.
 * @returns {number[]} [r, g, b, a] with r,g,b in 0..255 and a in 0..1
 */
export function parseColor(c) {
  if (Array.isArray(c)) return c.length === 4 ? c : [...c, 1];
  c = String(c).trim();
  if (c[0] === '#') {
    let h = c.slice(1);
    if (h.length <= 4) h = [...h].map((ch) => ch + ch).join('');
    const n = parseInt(h.slice(0, 6), 16);
    const a = h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, a];
  }
  const m = c.match(/rgba?\(([^)]+)\)/i);
  if (m) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
    return [p[0], p[1], p[2], p[3] === undefined ? 1 : p[3]];
  }
  if (c === 'transparent') return [0, 0, 0, 0];
  throw new Error(`energy.js: cannot parse colour "${c}"`);
}

/** [r,g,b(,a)] 0..255 -> '#rrggbb' (or 'rgba(...)' when a < 1). */
export function toHex(rgba) {
  const [r, g, b, a = 1] = rgba;
  const c = (v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0');
  if (a < 0.999) return `rgba(${Math.round(clamp(r, 0, 255))},${Math.round(clamp(g, 0, 255))},${Math.round(clamp(b, 0, 255))},${+clamp(a).toFixed(3)})`;
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

/** Colour with a new alpha, returned as an rgba() string. */
export function withAlpha(c, a) {
  const [r, g, b] = parseColor(c);
  return `rgba(${r},${g},${b},${+clamp(a).toFixed(4)})`;
}

const toLin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };

/** sRGB colour -> [L, a, b, alpha] in OKLab. */
export function toOklab(c) {
  const [R, G, B, A] = parseColor(c);
  const r = toLin(R), g = toLin(G), b = toLin(B);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    A,
  ];
}

/** [L, a, b, alpha] OKLab -> '#rrggbb' (gamut-clipped). */
export function fromOklab([L, A, B, alpha = 1]) {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const enc = (v) => { v = clamp(v, 0, 1); return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055); };
  return toHex([
    enc(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    enc(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    enc(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    alpha,
  ]);
}

/**
 * Mix two colours in OKLab (perceptually even, no grey dip between near hues).
 * @param {string} a @param {string} b @param {number} t 0 = a, 1 = b
 * @returns {string} hex (rgba() if alpha < 1)
 */
export function mixOklab(a, b, t) {
  if (t <= 0) return toHex(parseColor(a));
  if (t >= 1) return toHex(parseColor(b));
  return fromOklab(mix(toOklab(a), toOklab(b), t));
}

/** Alias of mixOklab. */
export const mixColor = mixOklab;

/**
 * OKLCH -> hex. L 0..1, C ~0..0.37, H degrees.
 * @param {number} L @param {number} C @param {number} H @param {number} [alpha=1]
 */
export const oklch = (L, C, H, alpha = 1) => fromOklab([L, C * Math.cos(rad(H)), C * Math.sin(rad(H)), alpha]);

/**
 * Sample a list of colour stops [[pos, colour], ...] (pos ascending) at x, OKLab-mixed.
 * @param {Array<[number,string]>} stops @param {number} x
 */
export function sampleStops(stops, x) {
  if (x <= stops[0][0]) return toHex(parseColor(stops[0][1]));
  const n = stops.length;
  if (x >= stops[n - 1][0]) return toHex(parseColor(stops[n - 1][1]));
  let i = 1;
  while (stops[i][0] < x) i++;
  const [a, ca] = stops[i - 1], [b, cb] = stops[i];
  return mixOklab(ca, cb, b === a ? 1 : (x - a) / (b - a));
}

/* ======================================================================
 * 6. Hue wheel and conic gradients
 * ==================================================================== */

/** Opaque-fill spectrum (tokens color.spectrum). Use for glyphs, icons, particles. */
export const SPECTRUM = Object.freeze({
  blue: '#3286FF', sky: '#1B9EDC', teal: '#06A7BD', green: '#0DBC5E', lime: '#8CDC3E',
  yellow: '#FECC03', orange: '#FF8222', red: '#FB423C', pink: '#FA4A60', magenta: '#F667C9',
  violet: '#B975F1', periwinkle: '#6681FF',
});

/** Satellite tints (lighter neighbours for small particles). */
export const SPECTRUM_SATELLITE = Object.freeze({
  cyan: '#39D8F6', mint: '#1DCC8B', lemon: '#FEEA1E', chartreuse: '#E5F460',
  rose: '#FE618B', orchid: '#FB5FA8', lavender: '#9C9DFE', iris: '#637EFF',
});

/** Rendered light on black (tokens color.spectrumLight). Use for aurora, night comet. */
export const SPECTRUM_LIGHT = Object.freeze({
  navy: '#153569', teal: '#0A6C64', green: '#11904B', lime: '#9AB228', yellow: '#D0A90E',
  orange: '#CF870F', red: '#C13530', magenta: '#A84478', violet: '#7053B2', blue: '#3357B4',
  cometHead: '#3C86C5', cometCyan: '#2FA1B4', cometGreen: '#3B9E69', cometAmber: '#9B6F1D',
  cometRed: '#934B40', cometMagenta: '#824864', cometTail: '#464D7F',
});

/** Edge-light sources on white (tokens color.edgeLightSource), drawn at 45-70% behind opaque fills. */
export const EDGE_LIGHT_SOURCE = Object.freeze({
  blue: '#458DFB', violet: '#9D7DF7', magenta: '#EE79A7', red: '#FC7768',
  orange: '#FFA435', yellow: '#F9CD35', green: '#28B47A', cyan: '#2FB6C5',
});

/**
 * Named conic stop tables [[deg, colour], ...], CSS angles (0 = top, clockwise).
 * - ring: settled conic ring (tokens gradient.spectrumConic), hue order green->blue->magenta->red->yellow clockwise.
 * - cmark: the C mark at rest: one continuous wheel, hue rising clockwise (coral at the lower terminal,
 *   then orange, yellow, lime, green, teal, sky, blue at the top, periwinkle at the upper terminal), the
 *   violet/magenta/pink bridge parked in the opening at 52..128deg. No flat plateaus: four flat
 *   red/yellow/green/blue arcs in G order read as Google's G (changed 2026-12-14, QA compliance).
 * - edge: light-card edge light (tokens gradient.edgeLightConic).
 * - night: rendered light ring for comets on black (spectrumLight order).
 */
export const CONIC_STOPS = Object.freeze({
  ring: [[0, '#1EC15B'], [15, '#0DBC5E'], [45, '#06A7BD'], [60, '#1B9EDC'], [75, '#3493F5'], [90, '#3A8EFF'], [120, '#6681FF'], [135, '#B975F1'], [150, '#F667C9'], [165, '#FA4A60'], [195, '#FB423C'], [225, '#FF5A32'], [240, '#FF8222'], [255, '#FEBC07'], [270, '#FECC03'], [300, '#FFD80D'], [315, '#E2DC1B'], [330, '#8CDC3E'], [345, '#51CE4F'], [360, '#1EC15B']],
  cmark: [[0, '#3286FF'], [40, '#6681FF'], [64, '#B975F1'], [90, '#F667C9'], [116, '#FA4A60'], [150, '#FF8222'], [195, '#FECC03'], [240, '#8CDC3E'], [270, '#0DBC5E'], [310, '#06A7BD'], [340, '#1B9EDC'], [360, '#3286FF']],
  edge: [[0, '#FC7768'], [35, '#FFA435'], [60, '#F9CD35'], [95, '#28B47A'], [130, '#2FB6C5'], [160, '#458DFB'], [250, '#458DFB'], [300, '#9D7DF7'], [330, '#EE79A7'], [360, '#FC7768']],
  night: [[0, '#3C86C5'], [40, '#2FA1B4'], [80, '#11904B'], [120, '#9AB228'], [150, '#D0A90E'], [180, '#CF870F'], [215, '#C13530'], [250, '#A84478'], [285, '#7053B2'], [320, '#3357B4'], [360, '#3C86C5']],
});

/**
 * The continuous hue wheel: four plateaus (blue 0deg, green 90, yellow 180, red 270)
 * joined by bright bridges (sky/teal, lime, orange, pink/magenta/violet/periwinkle).
 * Interpolation is OKLab between adjacent stops, so it never passes through grey.
 * @param {number} angleDeg wheel angle; plateau centres at 0/90/180/270
 * @param {{plateau?:number}} [opts] plateau width in degrees (default 50; bridges = 90 - plateau)
 * @returns {string} hex colour
 */
export function spectrum(angleDeg, opts = {}) {
  return sampleStops(spectrumStops(opts), mod(angleDeg, 360));
}

const _wheelCache = new Map();
/**
 * Stop table of the hue wheel for spectrum(): [[deg, hex], ...] covering 0..360.
 * @param {{plateau?:number}} [opts]
 */
export function spectrumStops({ plateau = 50 } = {}) {
  if (_wheelCache.has(plateau)) return _wheelCache.get(plateau);
  const P = plateau, h = P / 2, B = 90 - P, S = SPECTRUM;
  const st = [
    [0, S.blue], [h, S.blue], [h + B / 3, S.sky], [h + (2 * B) / 3, S.teal],
    [90 - h, S.green], [90 + h, S.green], [90 + h + B / 2, S.lime],
    [180 - h, S.yellow], [180 + h, S.yellow], [180 + h + B / 2, S.orange],
    [270 - h, S.red], [270 + h, S.red],
    [270 + h + B / 5, S.pink], [270 + h + (2 * B) / 5, S.magenta], [270 + h + (3 * B) / 5, S.violet], [270 + h + (4 * B) / 5, S.periwinkle],
    [360 - h, S.blue], [360, S.blue],
  ];
  _wheelCache.set(plateau, st);
  return st;
}

/**
 * Build a CSS conic-gradient string.
 * @param {object} [o]
 * @param {number} [o.from=0] rotation in degrees (CSS `from`)
 * @param {'ring'|'cmark'|'edge'|'night'|'wheel'|Array<[number,string]>} [o.stops='ring'] stop table; 'wheel' samples spectrum()
 * @param {'cw'|'ccw'} [o.direction='cw'] 'ccw' mirrors the hue order
 * @param {string} [o.at='50% 50%'] centre position
 * @param {number} [o.step=0] if > 0, resample every `step` degrees (smooth OKLab blends)
 * @param {number} [o.plateau=50] for stops 'wheel'
 * @returns {string} e.g. "conic-gradient(from 30deg at 50% 50%, #...)"
 */
export function conicGradientCSS(o = {}) {
  const { from = 0, stops = 'ring', direction = 'cw', at = '50% 50%', step = 0, plateau = 50 } = o;
  let table = Array.isArray(stops) ? stops : stops === 'wheel' ? spectrumStops({ plateau }) : CONIC_STOPS[stops];
  if (!table) throw new Error(`energy.js: unknown conic stops "${stops}"`);
  if (step > 0 || stops === 'wheel') {
    const s = step > 0 ? step : 5, out = [];
    for (let a = 0; a <= 360 + 1e-9; a += s) out.push([a, sampleStops(table, a)]);
    table = out;
  }
  if (direction === 'ccw') table = table.map(([d, c]) => [360 - d, c]).reverse();
  return `conic-gradient(from ${+from.toFixed(3)}deg at ${at}, ${table.map(([d, c]) => `${c} ${+d.toFixed(3)}deg`).join(', ')})`;
}

/**
 * Canvas conic gradient with CSS angle conventions (0 = top, clockwise).
 * Gotcha (Chrome): a canvas conic gradient can rasterise a 1 px hairline along its START angle when
 * the stops differ there (start and end colours, or alpha masks). Park the seam where it cannot be
 * seen: for masks and partial fills, start the gradient 180deg away from the area of interest and
 * rotate the stop table to match (s02 `conicMask`); for full rings make the 0 and 360 stops equal.
 * @param {CanvasRenderingContext2D} ctx @param {number} cx @param {number} cy
 * @param {number} fromDeg rotation @param {Array<[number,string]>|string} stops table or CONIC_STOPS key
 * @param {{mirror?:boolean}} [o] mirror = reverse hue direction
 */
export function conicCanvasGradient(ctx, cx, cy, fromDeg, stops = 'ring', o = {}) {
  const table = typeof stops === 'string' ? CONIC_STOPS[stops] : stops;
  if (o.mirror) {
    const g = ctx.createConicGradient(rad(-fromDeg - 90), cx, cy);
    for (const [d, c] of table) g.addColorStop(clamp((360 - d) / 360), c);
    return g;
  }
  const g = ctx.createConicGradient(rad(fromDeg - 90), cx, cy);
  for (const [d, c] of table) g.addColorStop(clamp(d / 360), c);
  return g;
}

/* ======================================================================
 * 7. Paths (sampled polylines with arc-length lookup)
 * ==================================================================== */

/**
 * Polyline with arc-length parameterisation. Build with the helpers below.
 * pointAt(s) returns {x, y, angle (radians, tangent), nx, ny (outward normal for clockwise paths)}.
 */
export class PathSampler {
  /** @param {{x:number,y:number}[]} points @param {boolean} [closed=true] */
  constructor(points, closed = true) {
    this.points = points;
    this.closed = closed;
    const pts = closed ? [...points, points[0]] : points;
    this._pts = pts;
    this._cum = [0];
    for (let i = 1; i < pts.length; i++) this._cum.push(this._cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    /** total length in px */
    this.length = this._cum[this._cum.length - 1];
    let cx = 0, cy = 0;
    for (const p of points) { cx += p.x; cy += p.y; }
    /** centroid of the vertices */
    this.center = { x: cx / points.length, y: cy / points.length };
  }
  /** Point at arc length s (px). Closed paths wrap; open paths clamp. */
  pointAt(s) {
    const L = this.length, cum = this._cum, pts = this._pts;
    s = this.closed ? mod(s, L) : clamp(s, 0, L);
    let lo = 0, hi = cum.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
    const a = pts[lo], b = pts[hi], seg = cum[hi] - cum[lo] || 1, f = (s - cum[lo]) / seg;
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, angle, nx: Math.sin(angle), ny: -Math.cos(angle) };
  }
  /** Path2D of the polyline (closed paths are closed). */
  toPath2D() {
    const p = new Path2D();
    this.points.forEach((q, i) => (i ? p.lineTo(q.x, q.y) : p.moveTo(q.x, q.y)));
    if (this.closed) p.closePath();
    return p;
  }
  /** SVG path data of the polyline. */
  toSVG() {
    return this.points.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(2)} ${q.y.toFixed(2)}`).join('') + (this.closed ? 'Z' : '');
  }
}

/**
 * Pill (stadium) path, clockwise on screen, starting at the bottom-right tangent point
 * and running right->left along the bottom first (the s01 arc parameterisation).
 * @param {number} cx @param {number} cy @param {number} w @param {number} h @param {{step?:number}} [o]
 */
export function pillPath(cx, cy, w, h, o = {}) {
  const r = h / 2, half = Math.max(0, w / 2 - r);
  return roundedRectPath(cx - w / 2, cy - h / 2, w, h, r, { ...o, start: o.start || 'bottom-right', _pill: half });
}

/**
 * Rounded-rectangle path, clockwise on screen.
 * @param {number} x @param {number} y @param {number} w @param {number} h @param {number} r corner radius
 * @param {{step?:number, start?:'top-left'|'bottom-right'}} [o] start = tangent point where arc length 0 sits
 */
export function roundedRectPath(x, y, w, h, r, o = {}) {
  const step = o.step || 2;
  r = Math.min(r, w / 2, h / 2);
  const pts = [];
  const line = (x0, y0, x1, y1) => {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let i = 0; i < n; i++) pts.push({ x: x0 + ((x1 - x0) * i) / n, y: y0 + ((y1 - y0) * i) / n });
  };
  const arc = (cx, cy, a0, a1) => {
    const n = Math.max(2, Math.ceil((Math.abs(a1 - a0) * r) / step));
    for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }); }
  };
  const L = x + r, R = x + w - r, T = y + r, B = y + h - r, P = Math.PI;
  if ((o.start || 'top-left') === 'bottom-right') {
    line(R, y + h, L, y + h); arc(L, B, P / 2, P); line(x, B, x, T); arc(L, T, P, 1.5 * P);
    line(L, y, R, y); arc(R, T, -P / 2, 0); line(x + w, T, x + w, B); arc(R, B, 0, P / 2);
  } else {
    line(L, y, R, y); arc(R, T, -P / 2, 0); line(x + w, T, x + w, B); arc(R, B, 0, P / 2);
    line(R, y + h, L, y + h); arc(L, B, P / 2, P); line(x, B, x, T); arc(L, T, P, 1.5 * P);
  }
  return new PathSampler(pts, true);
}

/**
 * Ellipse path.
 * @param {number} cx @param {number} cy @param {number} rx @param {number} ry
 * @param {{rotation?:number, startDeg?:number, ccw?:boolean, step?:number}} [o] rotation/startDeg in degrees (CSS: 0 = top, cw)
 */
export function ellipsePath(cx, cy, rx, ry, o = {}) {
  const rot = rad(o.rotation || 0), step = o.step || 2;
  const n = Math.max(24, Math.ceil((2 * Math.PI * Math.max(rx, ry)) / step));
  const pts = [], dir = o.ccw ? -1 : 1, a0 = rad((o.startDeg || 0) - 90);
  for (let i = 0; i < n; i++) {
    const a = a0 + (dir * 2 * Math.PI * i) / n;
    const ex = rx * Math.cos(a), ey = ry * Math.sin(a);
    pts.push({ x: cx + ex * Math.cos(rot) - ey * Math.sin(rot), y: cy + ex * Math.sin(rot) + ey * Math.cos(rot) });
  }
  return new PathSampler(pts, true);
}

/** Path through explicit points. @param {{x:number,y:number}[]} points @param {boolean} [closed=false] */
export const polylinePath = (points, closed = false) => new PathSampler(points, closed);

/**
 * Sample an SVG path string into a PathSampler (browser only; uses an SVGPathElement).
 * @param {string} d @param {{step?:number, closed?:boolean}} [o]
 */
export function svgPathSampler(d, o = {}) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  el.setAttribute('d', d);
  const L = el.getTotalLength(), step = o.step || 2, pts = [];
  for (let s = 0; s < L; s += step) { const p = el.getPointAtLength(s); pts.push({ x: p.x, y: p.y }); }
  return new PathSampler(pts, o.closed ?? /z\s*$/i.test(d));
}

/* ======================================================================
 * 8. Canvas utilities
 * ==================================================================== */

/** Current device-px-per-stage-px scale of a context's transform. */
export const ctxScale = (ctx) => { const m = ctx.getTransform(); return Math.hypot(m.a, m.b) || 1; };

const _buffers = new WeakMap();
function scratch(ctx, key, w, h, k) {
  let map = _buffers.get(ctx);
  if (!map) _buffers.set(ctx, (map = {}));
  let c = map[key];
  const W = Math.max(1, Math.ceil(w * k)), H = Math.max(1, Math.ceil(h * k));
  if (!c) map[key] = c = document.createElement('canvas');
  // Size depends only on the current request (bucketed to 128 px), never on history, so the
  // same time always rasterises through an identically sized buffer (determinism).
  const BW = Math.ceil(W / 128) * 128, BH = Math.ceil(H / 128) * 128;
  if (c.width !== BW || c.height !== BH) { c.width = BW; c.height = BH; }
  const g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, c.width, c.height);
  return { c, g, W, H };
}

const _axisBuf = {};
const _canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const _fit = (tgt, key, w, h) => {
  const c = tgt[key] || (tgt[key] = _canvas(w, h));
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, w, h);
  g.imageSmoothingEnabled = true;
  return { c, g };
};

/**
 * Directional (axis-aligned) blur by squeeze-and-stretch resampling: the source is squeezed along
 * each axis, then stretched back with bilinear upscaling. A smear of s px gives roughly a gaussian of
 * sigma ~ s along that axis only. Cheap, deterministic, no filters (canvas
 * `filter: url(#feGaussianBlur stdDeviation="x 0")` does not blur in current Chromium, and `blur()`
 * is isotropic). Used for J2 / K directional smears (s09 parade).
 * quality:
 *  - 'high' (default): the squeeze is a chain of exact 2:1 bilinear halvings per axis (each one a
 *    2-px box filter) plus one final fractional step, so nothing leaks into the other axis.
 *  - 'mipmap': one squeeze with imageSmoothingQuality 'high' (the s09 local version). Chrome then
 *    picks a mipmap level from the LARGER reduction, which also blurs the other axis a little; use it
 *    only to reproduce s09.
 *  - 'low': one bilinear squeeze (fastest; aliases for smears above ~2 px).
 * The result is padded by ceil(3 s) px on each blurred side so the smear never clips.
 * @param {CanvasImageSource & {width:number, height:number}} src canvas (or bitmap) to smear
 * @param {number} sx horizontal smear in SOURCE px (0 = none) @param {number} sy vertical smear in SOURCE px
 * @param {{quality?:'high'|'mipmap'|'low', target?:object}} [o] target = an object that keeps your own
 *   buffers between calls (pass {}). Without it the result lives in a shared module buffer: draw it
 *   before the next axisBlur call.
 * @returns {{canvas:HTMLCanvasElement, ex:number, ey:number, width:number, height:number}}
 *   the source sits at (ex, ey) inside canvas; the content spans width x height px from the origin.
 */
export function axisBlur(src, sx, sy, o = {}) {
  const q = o.quality || 'high', tgt = o.target || _axisBuf;
  sx = Math.max(0, sx || 0); sy = Math.max(0, sy || 0);
  const kx = Math.max(1, sx * 2), ky = Math.max(1, sy * 2);
  const ex = Math.ceil(sx * 3), ey = Math.ceil(sy * 3);
  const TW = src.width + ex * 2, TH = src.height + ey * 2;
  const dw = Math.max(1, Math.round(TW / kx)), dh = Math.max(1, Math.round(TH / ky));
  let small;
  if (q === 'high') {
    // padded copy, then halve each axis separately (exact 0.5 scale = 2-px box), then the last step
    let w = TW, h = TH, ping = 0;
    let cur = _fit(tgt, 'a', TW, TH);
    cur.g.drawImage(src, ex, ey);
    const step = (nw, nh) => {
      const nxt = _fit(tgt, ping ? 'a' : 'b', Math.ceil(nw), Math.ceil(nh));
      nxt.g.imageSmoothingQuality = 'low';
      nxt.g.drawImage(cur.c, 0, 0, w, h, 0, 0, nw, nh);
      cur = nxt; w = nw; h = nh; ping ^= 1;
    };
    while (w / 2 >= dw) step(w / 2, h);
    while (h / 2 >= dh) step(w, h / 2);
    if (w !== dw || h !== dh) step(dw, dh);
    small = cur.c;
  } else {
    const sm = _fit(tgt, 'small', dw, dh);
    sm.g.imageSmoothingQuality = q === 'mipmap' ? 'high' : 'low';
    sm.g.drawImage(src, ex * (dw / TW), ey * (dh / TH), src.width * (dw / TW), src.height * (dh / TH));
    small = sm.c;
  }
  const out = _fit(tgt, 'out', TW, TH);
  out.g.imageSmoothingQuality = q === 'mipmap' ? 'high' : 'low';
  out.g.drawImage(small, 0, 0, dw, dh, 0, 0, TW, TH);
  return { canvas: out.c, ex, ey, width: TW, height: TH };
}

/**
 * Draw `src` into the destination rect (x, y, w, h) of ctx (current transform applies) with a
 * directional smear given in DESTINATION units (stage px for stage canvases).
 * @param {CanvasRenderingContext2D} ctx @param {CanvasImageSource & {width:number, height:number}} src
 * @param {number} x @param {number} y @param {number} w @param {number} h
 * @param {number} sx horizontal smear (dest px) @param {number} sy vertical smear (dest px)
 * @param {object} [o] axisBlur options
 */
export function drawAxisBlur(ctx, src, x, y, w, h, sx, sy, o = {}) {
  const kx = src.width / w, ky = src.height / h;
  if ((sx || 0) * kx < 0.05 && (sy || 0) * ky < 0.05) { ctx.drawImage(src, x, y, w, h); return; }
  const r = axisBlur(src, (sx || 0) * kx, (sy || 0) * ky, o);
  ctx.drawImage(r.canvas, 0, 0, r.width, r.height, x - r.ex / kx, y - r.ey / ky, r.width / kx, r.height / ky);
}

/* ======================================================================
 * 9. Aurora strip (B1 spectral-aurora)
 * ==================================================================== */

/** Aurora hue strip, positions in stage px relative to the red stop (s01, measured). */
export const AURORA_STOPS = Object.freeze([
  [-2000, 'rgba(21,53,105,0)'], [-1700, '#17426F'], [-1500, '#0A6C64'], [-1190, '#11904B'], [-950, '#9AB228'],
  [-700, '#D0A90E'], [-360, '#CF870F'], [-180, '#CB5322'], [0, '#C13530'], [120, '#BF3743'], [330, '#A84478'],
  [520, '#7053B2'], [700, '#3357B4'], [950, '#1D4996'], [1200, '#153569'], [1500, 'rgba(21,53,105,0)'],
]);

/**
 * Spectral aurora: a horizontal rainbow strip along the bottom edge with
 * exponential vertical falloff, sliding right->left (s01 0.083-1.50 by default).
 * Local t = 0 is the first lit frame (video 0.083 s).
 * Respects the context transform: it fills the logical rect (0, 0, width, height) of the current
 * transform (translate / scale; rotation works but the blur stays axis-aligned in device px).
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} [o]
 * @param {number} [o.width=1920] @param {number} [o.height=1080]
 * @param {number} [o.xFrom=4099] red-stop x at t=0 @param {number} [o.xTo=-205] red-stop x at end
 * @param {number} [o.duration=1.417] slide seconds @param {string} [o.ease='lightSweep']
 * @param {number} [o.falloff=215] px, I = exp(-h/falloff)
 * @param {Array<[number,number]>} [o.envelope] [[t, opacity]] brightness keys (default measured)
 * @param {number} [o.blur=20] px @param {Array<[number,string]>} [o.stops=AURORA_STOPS]
 * @param {string} [o.composite='screen']
 * @returns {{render:(t:number, params?:{opacity?:number, x?:number})=>void}}
 */
export function createAurora(ctx, o = {}) {
  const W = o.width ?? 1920, H = o.height ?? 1080;
  const stops = o.stops || AURORA_STOPS;
  const env = o.envelope || [[0, 0], [0.017, 0.38], [0.084, 0.81], [0.15, 0.97], [0.187, 1], [0.317, 1], [0.417, 0.96], [0.617, 0.84], [0.817, 0.64], [1.017, 0.42], [1.217, 0.2], [1.287, 0.13, 'emphasizedAccel'], [1.6, 0]];
  const ease = resolveEase(o.ease || 'lightSweep');
  const dur = o.duration ?? 1.417, xFrom = o.xFrom ?? 4099, xTo = o.xTo ?? -205, fall = o.falloff ?? 215;
  const span0 = stops[0][0], span1 = stops[stops.length - 1][0];
  return {
    render(t, params = {}) {
      const a = params.opacity ?? keyframes(t, env);
      if (a <= 0.001) return;
      const x = params.x ?? lerp(xFrom, xTo, ease(clamp(t / dur)));
      const k = ctxScale(ctx);
      const { c, g } = scratch(ctx, 'aurora', W, H, k);
      g.setTransform(k, 0, 0, k, 0, 0);
      const grad = g.createLinearGradient(x + span0, 0, x + span1, 0);
      for (const [p, col] of stops) grad.addColorStop((p - span0) / (span1 - span0), col);
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'destination-in';
      const v = g.createLinearGradient(0, H, 0, H - fall * 4.6);
      for (let i = 0; i <= 10; i++) v.addColorStop(i / 10, `rgba(0,0,0,${Math.exp(-(i / 10) * 4.6).toFixed(4)})`);
      g.fillStyle = v;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over';
      ctx.save();
      ctx.globalCompositeOperation = o.composite || 'screen';
      ctx.globalAlpha = clamp(a);
      ctx.filter = `blur(${(o.blur ?? 20) * k}px)`;
      // Drawn through the caller's transform into the logical rect (0, 0, W, H), so a translated or
      // scaled context places the strip correctly (the scratch already holds k device px per px).
      ctx.drawImage(c, 0, 0, W * k, H * k, 0, 0, W, H);
      ctx.restore();
    },
  };
}

/* ======================================================================
 * 10. Comet stroke (A1 comet-border, A4 light-streak, I1 lasso)
 * ==================================================================== */

/** Night comet colour profile, f = 0 tail -> 1 head (s01 2.6-3.6 average, measured). */
export const COMET_NIGHT_TRAIL = Object.freeze([[0, '#464D7F'], [0.12, '#694F7D'], [0.23, '#824864'], [0.33, '#934B40'], [0.38, '#9B6F1D'], [0.43, '#3B9E69'], [0.48, '#2FA1B4'], [0.58, '#397ABE'], [0.72, '#3C86C5'], [0.88, '#3F89CE'], [1, '#4BA5DF']]);

/** Light-mode lasso trail (s08 31.4-31.9): oldest -> head. */
export const COMET_LASSO_TRAIL = Object.freeze([[0, '#2C6FCD'], [0.55, '#2A85E1'], [0.82, '#9FA5FC'], [1, '#F8F8FA']]);

/** Neutral comet ramp for the signature hero pill (components A1 Neutral): tail -> head. */
export const COMET_NEUTRAL_TRAIL = Object.freeze([[0, '#FFC66B'], [0.35, '#FF8FB1'], [0.7, '#9B8CFF'], [1, '#7CC4FF']]);

/**
 * Comet stroke renderer: a fixed-length arc of light travelling along a path.
 * Two colour models (00-overview decision #3):
 * - 'conic': hue fixed to angle around `center` (default path centroid), revealed by the moving arc (border light).
 * - 'trail': colour follows the stroke from tail (f=0) to head (f=1) (drawn strokes, lasso).
 * Four additive passes: core, halo, outward flare (clipped outside `shape`), inner wash (clipped inside).
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} o
 * @param {PathSampler} o.path
 * @param {'conic'|'trail'} [o.model='trail']
 * @param {Array<[number,string]>} [o.trail=COMET_NIGHT_TRAIL] for model 'trail' (f 0 tail -> 1 head)
 * @param {Array<[number,string]>|string} [o.conic='night'] for model 'conic' (CONIC_STOPS key or table)
 * @param {{x:number,y:number}} [o.center] conic centre
 * @param {number} [o.core=4] core width px
 * @param {number} [o.tipWidth=1] width at the head tip; tapers to core over `taper` px
 * @param {number} [o.taper=150]
 * @param {number} [o.fade=60] both ends fade over this many px of arc
 * @param {{width:number, blur:number, alpha:number}} [o.halo={width:10,blur:6,alpha:.5}]
 * @param {{width:number, blur:number, alpha:number}|null} [o.flare={width:40,blur:28,alpha:.9}] outward only when shape given
 * @param {{width:number, blur:number, alpha:number}|null} [o.wash={width:30,blur:24,alpha:.25}] inside only (needs shape)
 * @param {Path2D|null} [o.shape] closed shape for flare/wash clipping (default: path.toPath2D() if closed)
 * @param {string} [o.composite='lighter'] use 'source-over' on light grounds
 * @param {(f:number)=>number} [o.profile] brightness along the comet (f 0 tail -> 1 head)
 * @param {number} [o.step=3] sample spacing px
 * @param {(arc:number, f:number)=>(string|number[])} [o.colorAt] data-driven colour field: colour of
 *   the sample at arc length `arc` (px along the path) and stroke fraction f (0 tail -> 1 head);
 *   overrides the model's colour. Return a CSS colour or [r, g, b] (0..255; faster).
 * @param {(arc:number, f:number)=>(string|number[])} [o.glowAt] same for the blurred passes
 *   (halo, flare, wash); defaults to colorAt (or the model colour).
 * Passes: the core is skipped when `core` <= 0.3 (a pure-glow comet, s03 sweep). Every blurred pass
 * is rasterised into a buffer padded by 3 sigma + half its width beyond the samples on all sides and
 * drawn with the clip padded the same way, so glows never end in a hard edge near the head or tail.
 * @returns {{render:(state:{head:number,length:number,alpha?:number,from?:number,tail?:number})=>void}}
 *   head = arc-length px of the head; length = comet length px (or pass tail explicitly); from = conic rotation deg
 */
export function createComet(ctx, o) {
  const path = o.path;
  const model = o.model || 'trail';
  const trail = o.trail || COMET_NIGHT_TRAIL;
  const conicTable = typeof o.conic === 'object' ? o.conic : CONIC_STOPS[o.conic || 'night'];
  const lut = [];
  for (let i = 0; i < 360; i++) lut.push(parseColor(sampleStops(conicTable, i)));
  const trailLut = [];
  for (let i = 0; i <= 100; i++) trailLut.push(parseColor(sampleStops(trail, i / 100)));
  const center = o.center || path.center;
  const shape = o.shape === undefined ? (path.closed ? path.toPath2D() : null) : o.shape;
  const core = o.core ?? 4, tip = o.tipWidth ?? 1, taper = o.taper ?? 150, fade = o.fade ?? 60, step = o.step ?? 3;
  const halo = o.halo === undefined ? { width: 10, blur: 6, alpha: 0.5 } : o.halo;
  const flare = o.flare === undefined ? { width: 40, blur: 28, alpha: 0.9 } : o.flare;
  const wash = o.wash === undefined ? { width: 30, blur: 24, alpha: 0.25 } : o.wash;
  const composite = o.composite || 'lighter';
  const profile = o.profile || (() => 1);
  const rgbOf = (c) => (Array.isArray(c) ? c : parseColor(c));
  const colorAt = o.colorAt, glowAt = o.glowAt || o.colorAt;

  function samples(state) {
    const head = state.head, tail = state.tail ?? head - state.length;
    const len = head - tail;
    if (len <= 0) return null;
    const n = Math.max(2, Math.ceil(len / step));
    const from = state.from || 0, out = [];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i <= n; i++) {
      const s = tail + (len * i) / n, p = path.pointAt(s), f = i / n;
      const dHead = head - s, dTail = s - tail;
      const a = smoothstep(0, fade, dTail) * smoothstep(0, fade * 0.5, dHead + fade * 0.25) * profile(f);
      let col;
      if (colorAt) col = rgbOf(colorAt(s, f));
      else if (model === 'conic') {
        const ang = mod(Math.round((Math.atan2(p.x - center.x, -(p.y - center.y)) * 180) / Math.PI - from), 360);
        col = lut[ang];
      } else col = trailLut[Math.round(f * 100)];
      const gcol = glowAt && glowAt !== colorAt ? rgbOf(glowAt(s, f)) : col;
      const w = lerp(tip, core, smoothstep(0, taper, dHead));
      out.push({ x: p.x, y: p.y, a, col, gcol, w, f });
      x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
    }
    return { pts: out, box: [x0, y0, x1, y1] };
  }

  function stroke(g, pts, widthMul, widthAdd, alphaMul, glow) {
    g.lineCap = 'round';
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], al = ((a.a + b.a) / 2) * alphaMul;
      if (al <= 0.003) continue;
      const c = glow ? b.gcol : b.col;
      g.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${al.toFixed(3)})`;
      g.lineWidth = b.w * widthMul + widthAdd;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
  }

  return {
    render(state) {
      const s = samples(state);
      if (!s) return;
      const alpha = state.alpha ?? 1;
      if (alpha <= 0) return;
      const k = ctxScale(ctx);
      const pass = (spec, clip) => {
        const isCore = spec === 'core';
        // per-pass padding: half the stroke width plus 3 sigma of blur, plus a safety margin
        const pad = (isCore ? core : spec.width) / 2 + (isCore ? 0 : 3 * (spec.blur || 0)) + 8;
        const bx = s.box[0] - pad, by = s.box[1] - pad, bw = s.box[2] - s.box[0] + 2 * pad, bh = s.box[3] - s.box[1] + 2 * pad;
        const { c, g } = scratch(ctx, 'comet', bw, bh, k);
        g.setTransform(k, 0, 0, k, -bx * k, -by * k);
        if (isCore) stroke(g, s.pts, 1, 0, 1, false);
        else stroke(g, s.pts, 0, spec.width, 1, true);
        ctx.save();
        if (clip === 'outside' && shape) {
          const p = new Path2D();
          const m = isCore ? 0 : 3 * (spec.blur || 0); // clip rect padded beyond the blurred output
          p.rect(bx - m, by - m, bw + 2 * m, bh + 2 * m);
          p.addPath(shape);
          ctx.clip(p, 'evenodd');
        } else if (clip === 'inside' && shape) ctx.clip(shape);
        ctx.globalCompositeOperation = composite;
        ctx.globalAlpha = alpha * (isCore ? 1 : spec.alpha);
        if (!isCore && spec.blur) ctx.filter = `blur(${spec.blur * k}px)`;
        ctx.drawImage(c, 0, 0, bw * k, bh * k, bx, by, bw, bh);
        ctx.restore();
      };
      if (flare) pass(flare, shape ? 'outside' : null);
      if (wash && shape) pass(wash, 'inside');
      if (halo) pass(halo, null);
      if (core > 0.3) pass('core', null);
    },
  };
}

/* ======================================================================
 * 11. Edge light (A2 edge-light-conic) — state math for the CSS component
 * ==================================================================== */

/**
 * Edge-light state at local time t for the light-mode sweep:
 * fade-in -> head runs `laps` laps in `duration` (cometSweep) with a lagging tail
 * -> retract -> crisp rim lingers then fades. Feed the result to applyEdgeLight().
 * @param {number} t local seconds since the sweep starts
 * @param {object} [o]
 * @param {number} [o.from=0] start angle (deg, CSS)
 * @param {number} [o.laps=1.13] @param {number} [o.duration=0.72] @param {string} [o.ease='cometSweep']
 * @param {number} [o.tailLag=0.5] tail lag in laps (0.4-0.6)
 * @param {number} [o.retract=0.16] seconds @param {number} [o.rimHold=0.0] @param {number} [o.rimFade=0.45]
 * @returns {{head:number, len:number, intensity:number, rim:number}} angles in degrees
 */
export function edgeLightAt(t, o = {}) {
  const from = o.from ?? 0, laps = o.laps ?? 1.13, dur = o.duration ?? 0.72, lag = o.tailLag ?? 0.5;
  const ret = o.retract ?? 0.16, rimHold = o.rimHold ?? 0, rimFade = o.rimFade ?? 0.45;
  const e = resolveEase(o.ease || 'cometSweep');
  if (t < 0) return { head: from, len: 0, intensity: 0, rim: 0 };
  const p = e(clamp(t / dur));
  const headLaps = laps * p;
  const tailLaps = Math.max(0, headLaps - lag * smoothstep(0, 0.35, p));
  let len = (headLaps - tailLaps) * 360;
  let intensity = smoothstep(0, 0.08, t);
  let rim = 0;
  if (t > dur) {
    const r = clamp((t - dur) / ret);
    len *= 1 - r;
    intensity *= 1 - r;
    rim = 1 - clamp((t - dur - ret - rimHold) / rimFade);
  } else rim = smoothstep(0.6, 1, p);
  return { head: from + headLaps * 360, len: Math.min(len, 359.9), intensity, rim };
}

/**
 * Write an edge-light state onto an element as CSS custom properties
 * (--ge-edge-head, --ge-edge-len, --ge-edge-intensity, --ge-edge-rim) used by .ge-edge-light.
 * @param {HTMLElement} el @param {{head:number,len:number,intensity:number,rim:number}} s
 */
export function applyEdgeLight(el, s) {
  el.style.setProperty('--ge-edge-head', `${s.head.toFixed(2)}deg`);
  el.style.setProperty('--ge-edge-len', `${s.len.toFixed(2)}deg`);
  el.style.setProperty('--ge-edge-intensity', s.intensity.toFixed(4));
  el.style.setProperty('--ge-edge-rim', s.rim.toFixed(4));
}

/* ======================================================================
 * 12. Halftone fields (B2 sparkle, B3 dot)
 * ==================================================================== */

/**
 * Halftone sparkle field (Ember mode): 45deg lattice of concave 4-point stars,
 * size modulated by a warped noise light field, darker behind the hero, hue drift per shot.
 * The film needs more contrast than the defaults on some shots (large bright patches with
 * near-touching stars and large empty blobs, s04): raise `hi` down to ~.66, add `shadow`.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} [o]
 * @param {number} [o.width=1920] @param {number} [o.height=1080]
 * @param {number} [o.pitch=22.5] nearest-neighbour pitch (stage px)
 * @param {number} [o.span=0.75] max star span as a fraction of pitch
 * @param {number} [o.valley=0.13] quadratic control factor (0.13 ~ superellipse n 0.6)
 * @param {number} [o.warpAmp=10] @param {number} [o.warpLen=550]
 * @param {number} [o.fieldScale=450] light-field blob size px @param {number} [o.fieldSpeed=30] px/s
 * @param {number} [o.lo=0.32] @param {number} [o.hi=0.78] light-field smoothstep edges (s04: .3 / .66)
 * @param {number} [o.octaves=3] light-field fbm octaves
 * @param {{scale:number, lo:number, hi:number, speed?:number}|null} [o.shadow] optional very low-frequency
 *   multiplier that carves large empty blobs: I *= smoothstep(lo, hi, fbm(x / scale, y / scale - t speed))
 * @param {{x:number,y:number,r:number,dark:number, sx?:number, inner?:number}|null} [o.hole] darkening behind the hero
 *   (default centre, r 420, 55%); sx = horizontal stretch of the hole, inner = full-dark radius fraction (0.35)
 * @param {string[]} [o.colors] hue drift keys (default texture.halftoneSparkle.hue)
 * @param {number} [o.drift=1] seconds for one full drift
 * @param {string|null} [o.bottomTint='#493C74'] colour the bottom rows lean toward (null = none)
 * @param {[number,number,number]} [o.bottomRamp=[0.5, 1, 0.45]] tint smoothstep edges over the height and max amount
 *   (s04: [0.35, 1, 0.6])
 * @param {number} [o.bands=6] horizontal colour bands for the tint ramp
 * @param {Array<[number,number]>} [o.gain] [[t, gain]] default ramp 0.45 -> 1 over 0.5 s
 * @param {number} [o.seed=7]
 * @returns {{render:(t:number, params?:{drift?:number, gain?:number, color?:string, tint?:number, offsetX?:number, offsetY?:number, scale?:number})=>void}}
 *   params.color replaces the drift colour for this render; params.tint scales the bottom tint (0..1, ramp it in)
 */
export function createHalftoneSparkle(ctx, o = {}) {
  const W = o.width ?? 1920, H = o.height ?? 1080, pitch = o.pitch ?? 22.5, span = o.span ?? 0.75;
  const c = o.valley ?? 0.13, wa = o.warpAmp ?? 10, wl = o.warpLen ?? 550, fs = o.fieldScale ?? 450, fv = o.fieldSpeed ?? 30;
  const lo = o.lo ?? 0.32, hi = o.hi ?? 0.78, oct = o.octaves ?? 3, shadow = o.shadow || null;
  const hole = o.hole === undefined ? { x: W / 2, y: H / 2, r: 420, dark: 0.55 } : o.hole;
  const colors = o.colors || ['#3D1816', '#612630', '#6C3862', '#4D3C70'];
  const drift = o.drift ?? 1, bottom = o.bottomTint === undefined ? '#493C74' : o.bottomTint, seed = o.seed ?? 7;
  const ramp = o.bottomRamp || [0.5, 1, 0.45];
  const gainKeys = o.gain || [[0, 0.45], [0.5, 1, 'settle']];
  const BANDS = o.bands ?? 6;
  return {
    render(t, params = {}) {
      const dp = params.drift ?? clamp(t / drift);
      const base = params.color ?? keyframes(dp, colors.map((col, i) => [i / (colors.length - 1), col]));
      const gain = params.gain ?? keyframes(t, gainKeys), tint = params.tint ?? 1;
      const sc = params.scale ?? 1, ox = params.offsetX ?? 0, oy = params.offsetY ?? 0;
      const ang = rad(45), ca = Math.cos(ang), sa = Math.sin(ang), P = pitch * sc;
      const paths = Array.from({ length: BANDS }, () => new Path2D());
      const diag = Math.hypot(W, H) / 2 + P * 2, n = Math.ceil(diag / P);
      const cx = W / 2 + ox, cy = H / 2 + oy;
      const hIn = hole ? hole.inner ?? 0.35 : 0, hsx = hole ? hole.sx ?? 1 : 1;
      for (let i = -n; i <= n; i++) {
        for (let j = -n; j <= n; j++) {
          let x = cx + (i * ca - j * sa) * P, y = cy + (i * sa + j * ca) * P;
          if (x < -P || x > W + P || y < -P || y > H + P) continue;
          x += wa * Math.sin(y / wl + t * 0.7 + seed);
          y += wa * Math.cos((x / wl) * 1.13 + t * 0.5);
          let I = smoothstep(lo, hi, fbm2(x / fs + seed, y / fs - (t * fv) / fs, oct, seed));
          if (shadow) I *= smoothstep(shadow.lo, shadow.hi, fbm2(x / shadow.scale + 3.1, y / shadow.scale - t * (shadow.speed ?? 0.04), 2, seed + 101));
          if (hole) I *= 1 - hole.dark * (1 - smoothstep(hole.r * hIn, hole.r, Math.hypot((x - hole.x) / hsx, y - hole.y)));
          const r = (span * P * I * gain) / 2;
          if (r < 0.35) continue;
          const b = Math.min(BANDS - 1, Math.max(0, Math.floor((y / H) * BANDS)));
          const p = paths[b], k = c * r;
          p.moveTo(x, y - r);
          p.quadraticCurveTo(x + k, y - k, x + r, y);
          p.quadraticCurveTo(x + k, y + k, x, y + r);
          p.quadraticCurveTo(x - k, y + k, x - r, y);
          p.quadraticCurveTo(x - k, y - k, x, y - r);
        }
      }
      for (let b = 0; b < BANDS; b++) {
        ctx.fillStyle = bottom ? mixOklab(base, bottom, smoothstep(ramp[0], ramp[1], (b + 0.5) / BANDS) * ramp[2] * tint) : base;
        ctx.fill(paths[b]);
      }
    },
  };
}

/**
 * Halftone dot field (Teal mode): staggered round dots (lattice +-9.5, 8 stage px)
 * forming warped ribbons that hug the frame edges and fade behind the hero.
 * Film variant (s06): the dot POSITIONS bend like cloth (`warp` ~26 px, rows no longer straight),
 * the size follows sinusoidal ribbons (`field: 'ribbon'`) and the dots live only inside soft
 * elliptical `regions` measured per shot.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} [o]
 * @param {number} [o.width=1920] @param {number} [o.height=1080]
 * @param {number} [o.dx=19] horizontal pitch @param {number} [o.dy=8] row pitch (odd rows offset dx/2)
 * @param {number} [o.maxR=3.2] max dot radius (s06: 2.9)
 * @param {string} [o.color='#265656'] @param {string[]} [o.hueDrift] optional drift colours over `drift` s
 * @param {number} [o.drift=4]
 * @param {number} [o.edge=0.6] 0 = uniform, 1 = only near the frame edges (default 0 when regions are used)
 * @param {{x:number,y:number,r:number}|null} [o.hole] fade-out zone behind the hero (default null when regions are used)
 * @param {number} [o.warp=0] dot position displacement px (s06: 26)
 * @param {'noise'|'ribbon'} [o.field='noise'] size field: fbm noise, or the s06 sinusoidal ribbons I = .3 + .7 band
 * @param {Array<{x:number,y:number,rx:number,ry:number,g?:number}>|null} [o.regions] soft elliptical masks:
 *   weight = max over regions of g (1 - smoothstep(soft0, 1, d)), d = elliptical distance; dots outside all are skipped
 * @param {number} [o.regionSoft=0.3] inner edge of the region falloff
 * @param {number} [o.seed=3] (s06 uses fractional seeds 1.3 / 4.1 / 2.6 with field 'ribbon')
 * @returns {{render:(t:number, params?:{gain?:number, offsetX?:number, offsetY?:number, scale?:number, regions?:Array, color?:string})=>void}}
 *   params.regions / params.color override per render (region gains are usually animated)
 */
export function createHalftoneDots(ctx, o = {}) {
  const W = o.width ?? 1920, H = o.height ?? 1080, dx = o.dx ?? 19, dy = o.dy ?? 8, maxR = o.maxR ?? 3.2;
  const color = o.color || '#265656', seed = o.seed ?? 3, drift = o.drift ?? 4;
  const warp = o.warp ?? 0, ribbon = o.field === 'ribbon', soft0 = o.regionSoft ?? 0.3;
  return {
    render(t, params = {}) {
      const gain = params.gain ?? 1, sc = params.scale ?? 1, oy = params.offsetY ?? 0, ox = params.offsetX ?? 0;
      const regions = params.regions || o.regions || null;
      // with regions the masks replace the default edge ribbons and hero hole (unless set explicitly)
      const edge = o.edge ?? (regions ? 0 : 0.6);
      const hole = o.hole === undefined ? (regions ? null : { x: W / 2, y: H / 2, r: 380 }) : o.hole;
      const boxes = regions ? regions.map((r) => [r.x - r.rx - 40, r.x + r.rx + 40, r.y - r.ry - 40, r.y + r.ry + 40]) : null;
      const DX = dx * sc, DY = dy * sc, path = new Path2D();
      const rows = Math.ceil(H / DY) + 2, cols = Math.ceil(W / DX) + 2;
      const m = warp > 0 ? Math.ceil(warp / DY) + 1 : 1, mc = warp > 0 ? Math.ceil(warp / DX) + 1 : 1;
      for (let j = -m; j < rows + m - 1; j++) {
        const y0 = j * DY + mod(oy, DY * 2);
        const off = (j & 1) * DX * 0.5;
        for (let i = -mc; i < cols + mc - 1; i++) {
          const x0 = i * DX + off + mod(ox, DX);
          let w = 1;
          if (regions) {
            let inside = false;
            for (const b of boxes) if (x0 > b[0] && x0 < b[1] && y0 > b[2] && y0 < b[3]) { inside = true; break; }
            if (!inside) continue;
            w = 0;
            for (const r of regions) {
              const ux = (x0 - r.x) / r.rx, uy = (y0 - r.y) / r.ry, d = Math.sqrt(ux * ux + uy * uy);
              if (d < 1) w = Math.max(w, (r.g ?? 1) * (1 - smoothstep(soft0, 1, d)));
            }
            if (w < 0.03) continue;
          }
          let px = x0, py = y0, I;
          if (warp > 0) {
            px = x0 + warp * Math.sin(y0 / 170 + x0 / 430 + 0.3 * t + seed);
            py = y0 + warp * Math.cos(x0 / 210 - y0 / 520 + 0.25 * t + seed * 0.7);
          }
          if (ribbon) {
            const band = 0.5 + 0.5 * Math.sin((px * 0.6 + py * 0.8) / 46 + 1.6 * Math.sin(py / 230 - px / 310 + 0.4 * t + seed));
            I = 0.3 + 0.7 * band;
          } else {
            const qx = x0 + 12 * Math.sin(y0 / 180 + 0.3 * t), qy = y0 + 12 * Math.cos(x0 / 220 + 0.25 * t);
            I = smoothstep(0.35, 0.9, fbm2(qx / 420 + 0.03 * t + seed, qy / 420, 3, seed));
          }
          I *= w;
          if (edge) {
            const ex = Math.min(x0, W - x0) / (W * 0.5), ey = Math.min(y0, H - y0) / (H * 0.5);
            I *= lerp(1, 1 - smoothstep(0.15, 0.85, Math.min(ex, ey)), edge);
          }
          if (hole) I *= smoothstep(hole.r * 0.6, hole.r * 1.25, Math.hypot(x0 - hole.x, y0 - hole.y));
          const r = maxR * sc * I * gain;
          if (r < (warp > 0 ? 0.45 : 0.3)) continue;
          path.moveTo(px + r, py);
          path.arc(px, py, r, 0, Math.PI * 2);
        }
      }
      ctx.fillStyle = params.color || (o.hueDrift ? keyframes(clamp(t / drift), o.hueDrift.map((c, i) => [i / (o.hueDrift.length - 1), c])) : color);
      ctx.fill(path);
    },
  };
}

/* ======================================================================
 * 13. Keyline grid (B4)
 * ==================================================================== */

/**
 * Full-bleed construction hairlines tangent to element bounding boxes.
 * @param {Array<{x:number,y:number,w:number,h:number}>} rects stage px
 * @param {{width?:number,height?:number,color?:string,hColor?:string,sides?:string, baseline?:number|null}} [o]
 *   sides: which edges get lines, any of 'ltrb' (default 'ltr' + shared baseline if given)
 * @returns {{v:number[], h:number[]}} unique x and y positions (rounded to 0.5 px for crisp 1 px lines)
 */
export function keylines(rects, o = {}) {
  const sides = o.sides || 'ltr', v = new Set(), h = new Set();
  const snap = (x) => Math.round(x - 0.5) + 0.5;
  for (const r of rects) {
    if (sides.includes('l')) v.add(snap(r.x));
    if (sides.includes('r')) v.add(snap(r.x + r.w));
    if (sides.includes('t')) h.add(snap(r.y));
    if (sides.includes('b')) h.add(snap(r.y + r.h));
  }
  if (o.baseline != null) h.add(snap(o.baseline));
  return { v: [...v].sort((a, b) => a - b), h: [...h].sort((a, b) => a - b) };
}

/**
 * Draw keylines on a canvas.
 * @param {CanvasRenderingContext2D} ctx @param {Array<{x:number,y:number,w:number,h:number}>} rects
 * @param {{width?:number,height?:number,color?:string,hColor?:string,sides?:string,baseline?:number,alpha?:number}} [o]
 */
export function drawKeylines(ctx, rects, o = {}) {
  const W = o.width ?? 1920, H = o.height ?? 1080, { v, h } = keylines(rects, o);
  const k = ctxScale(ctx);
  ctx.save();
  ctx.globalAlpha = o.alpha ?? 1;
  ctx.lineWidth = 1 / k;
  ctx.strokeStyle = o.color || 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  for (const x of v) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
  ctx.stroke();
  ctx.strokeStyle = o.hColor || 'rgba(232,228,255,0.22)';
  ctx.beginPath();
  for (const y of h) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke();
  ctx.restore();
}

/**
 * Keylines as SVG markup (use inside .ge-keyline-grid, which sits under surfaces).
 * @param {Array<{x:number,y:number,w:number,h:number}>} rects @param {object} [o] same as drawKeylines
 */
export function keylineSVG(rects, o = {}) {
  const W = o.width ?? 1920, H = o.height ?? 1080, { v, h } = keylines(rects, o);
  const lines = [
    ...v.map((x) => `<line x1="${x}" y1="0" x2="${x}" y2="${H}"/>`),
    ...h.map((y) => `<line class="h" x1="0" y1="${y}" x2="${W}" y2="${y}"/>`),
  ];
  return `<svg class="ge-keyline-grid" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${lines.join('')}</svg>`;
}

/**
 * Convert element boxes to stage px (undoing the stage's CSS scale).
 * @param {Element[]} els @param {HTMLElement} stageRoot the 1920x1080 stage element
 */
export function rectsInStage(els, stageRoot) {
  const r0 = stageRoot.getBoundingClientRect(), s = r0.width / (stageRoot.offsetWidth || 1920);
  return els.map((el) => { const r = el.getBoundingClientRect(); return { x: (r.left - r0.left) / s, y: (r.top - r0.top) / s, w: r.width / s, h: r.height / s }; });
}

/* ======================================================================
 * 14. Text: typewriter with accent trail (C5), blur reveal (G3), caret (C4)
 * ==================================================================== */

/**
 * Caret visibility at local time t: solid while typing and for `hold` s after the
 * last key, then blinks on/off (00-overview decision #20).
 * @param {number} t @param {number} lastKey local time of the last keystroke (-Infinity if none)
 * @param {{hold?:number, on?:number, off?:number}} [o] defaults 0.5 / 0.53 / 0.53
 * @returns {number} 1 visible, 0 hidden
 */
export function caretOn(t, lastKey = -Infinity, o = {}) {
  const hold = o.hold ?? 0.5, on = o.on ?? 0.53, off = o.off ?? 0.53;
  const d = t - lastKey;
  if (d <= hold) return 1;
  return mod(d - hold, on + off) < off ? 0 : 1;
}

/**
 * Typewriter with accent trail: one char every `cadence` s; each new glyph starts in
 * `accent` and decays to `ink` over `decay` s. Optional caret element follows the text.
 * Spaces are typed like characters. Builds spans once; setTime(t) only edits styles.
 * @param {HTMLElement} el container (its text is replaced)
 * @param {object} o
 * @param {string} o.text
 * @param {number} [o.cadence=0.05] @param {number} [o.decay=0.42]
 * @param {string|((t:number)=>string)} [o.accent='#A34856'] colour or function of local t
 * @param {string} [o.ink='#989698'] @param {string} [o.ease] decay ease (default cubic-bezier(.3,0,.4,1))
 * @param {boolean} [o.caret=true] @param {number} [o.stopAt] local time the caret disappears
 * @param {number} [o.caretHold=0.5] solid caret time after the last key before blinking (s04 measured 0.467)
 * @param {{on?:number, off?:number}} [o.caretBlink] blink phases (default 0.53 / 0.53)
 * @param {number} [o.epsilon=0.001] seconds of tolerance: a keystroke counts from `epsilon` before
 *   its nominal time, so a t a hair below a keystroke frame (float error, or a 3-decimal timestamp
 *   such as 16.033 for frame 962 = 16.0333) never drops the glyph. Keep it below half a frame.
 * @returns {{setTime:(t:number)=>void, count:(t:number)=>number, duration:number, spans:HTMLElement[], caret:HTMLElement|null}}
 */
export function createTypewriter(el, o) {
  const text = o.text, cad = o.cadence ?? 0.05, decay = o.decay ?? 0.42, ink = o.ink || '#989698';
  const ease = resolveEase(o.ease || [0.3, 0, 0.4, 1]);
  el.textContent = '';
  const spans = [...text].map((ch) => {
    const s = document.createElement('span');
    s.className = 'ge-tw-char';
    s.textContent = ch;
    el.appendChild(s);
    return s;
  });
  let caret = null;
  if (o.caret !== false) {
    caret = document.createElement('span');
    caret.className = 'ge-caret';
    caret.setAttribute('aria-hidden', 'true');
    el.appendChild(caret);
  }
  const eps = o.epsilon ?? 0.001;
  const blink = { hold: o.caretHold ?? 0.5, on: o.caretBlink?.on, off: o.caretBlink?.off };
  const count = (t) => (t + eps >= 0 ? clamp(Math.floor((t + eps) / cad) + 1, 0, spans.length) : 0);
  return {
    spans, caret, count, duration: spans.length * cad,
    setTime(t) {
      const n = count(t);
      const acc = typeof o.accent === 'function' ? o.accent(t) : o.accent || '#A34856';
      for (let i = 0; i < spans.length; i++) {
        const s = spans[i];
        if (i >= n) { s.style.visibility = 'hidden'; s.style.position = 'absolute'; continue; }
        s.style.visibility = ''; s.style.position = '';
        const age = t - i * cad;
        s.style.color = mixOklab(acc, ink, ease(clamp(age / decay)));
      }
      if (caret) {
        const last = n > 0 ? Math.min(t, (Math.min(n, spans.length) - 1) * cad) : -Infinity;
        const typingDone = n >= spans.length ? (spans.length - 1) * cad : t;
        caret.style.opacity = o.stopAt != null && t >= o.stopAt ? '0' : String(caretOn(t, n >= spans.length ? typingDone : last, blink));
      }
    },
  };
}

/**
 * Blur-reveal text: letters (68 ms stagger, 450 ms) or words (50 ms, 350 ms) develop
 * from blur(10px) and low opacity to sharp. Optional ink shift colour keys.
 * Measured variants (all optional): per-unit [start, duration] timing (s01 hero placeholder: all
 * letters start together and later letters take longer; s08 greeting: explicit word times), a
 * pre-roll ghost before each unit's start, per-line ink lag and per-line extra rise.
 * Units are plain inline spans by default, so kerning survives (inline-block breaks kerning);
 * `filter` and `opacity` work on inline spans. A rise uses `position: relative; top` on inline
 * units, or a transform when display is 'inline-block'.
 * @param {HTMLElement} el container (its text is replaced; '\n' starts a new line). Each line is
 *   wrapped in a span.ge-reveal-line (inline), units are span.ge-reveal-unit.
 * @param {object} o
 * @param {string} o.text
 * @param {'letter'|'word'} [o.mode='letter']
 * @param {number} [o.stagger] default 0.068 letter / 0.05 word
 * @param {number} [o.duration] default 0.45 letter / 0.35 word
 * @param {number} [o.lineGap=0.085] extra delay per line break (stagger timing only)
 * @param {Array<[number,number]>|((i:number, unit:{text:string, line:number, index:number})=>[number,number])} [o.timing]
 *   explicit [start, duration] per unit (local s), as an array (one entry per unit, spaces excluded)
 *   or a function; replaces stagger/duration/lineGap
 * @param {number} [o.blur=10] start blur px @param {number} [o.fromOpacity=0]
 * @param {number} [o.rise=0] start offset px (positive = below), eased with the unit
 * @param {number|((i:number)=>number)} [o.ghost=0] pre-roll seconds: the unit fades in from 0 to
 *   fromOpacity (still fully blurred) during this many seconds before its start (s08: 0.25, fromOpacity .3)
 * @param {'inline'|'inline-block'} [o.display='inline']
 * @param {string|Function|number[]} [o.ease='blurReveal'] (s01 hero placeholder: [.4, 0, .2, 1])
 * @param {Array<[number,string]>} [o.ink] optional [[t, colour]] ink keys (local t)
 * @param {number[]|((line:number, t:number)=>number)} [o.inkLag] per-line delay (s) of the ink keys,
 *   e.g. s08 line 2 trails line 1 by up to 0.14 s; without it the ink is set on the whole block
 * @param {Array<Array<[number,number]>|null>} [o.lineRise] per-line extra rise keyframes [[t, px], ...]
 *   (local t; px positive = below), added to the unit rise (s08: lower lines travel further)
 * @returns {{setTime:(t:number)=>void, units:HTMLElement[], lines:HTMLElement[], starts:number[], durations:number[], duration:number}}
 */
export function createBlurReveal(el, o) {
  const mode = o.mode || 'letter';
  const stagger = o.stagger ?? (mode === 'word' ? 0.05 : 0.068);
  const dur = o.duration ?? (mode === 'word' ? 0.35 : 0.45);
  const lineGap = o.lineGap ?? 0.085, blur = o.blur ?? 10, op0 = o.fromOpacity ?? 0, rise = o.rise ?? 0;
  const ease = resolveEase(o.ease || 'blurReveal');
  const block = o.display === 'inline-block';
  el.textContent = '';
  const units = [], starts = [], durs = [], unitLine = [], lines = [];
  let k = 0, lineDelay = 0;
  o.text.split('\n').forEach((line, li) => {
    if (li) { el.appendChild(document.createElement('br')); lineDelay += lineGap; }
    const ln = document.createElement('span');
    ln.className = 'ge-reveal-line';
    el.appendChild(ln);
    lines.push(ln);
    const parts = mode === 'word' ? line.split(/(\s+)/) : [...line];
    for (const part of parts) {
      if (!part) continue;
      if (mode === 'word' && /^\s+$/.test(part)) { ln.appendChild(document.createTextNode(part)); continue; }
      const s = document.createElement('span');
      s.className = 'ge-reveal-unit';
      s.textContent = part;
      if (block) { s.style.display = 'inline-block'; if (part === ' ') s.style.whiteSpace = 'pre'; }
      else if (rise || o.lineRise) s.style.position = 'relative';
      ln.appendChild(s);
      let st = k * stagger + lineDelay, du = dur;
      if (Array.isArray(o.timing)) [st, du] = o.timing[k] || [st, du];
      else if (typeof o.timing === 'function') [st, du] = o.timing(k, { text: part, line: li, index: k });
      units.push(s); starts.push(st); durs.push(du); unitLine.push(li);
      k++;
    }
  });
  const total = Math.max(0, ...starts.map((st, i) => st + durs[i]));
  const ghostOf = (i) => (typeof o.ghost === 'function' ? o.ghost(i) : o.ghost || 0);
  return {
    units, lines, starts, durations: durs, duration: total,
    setTime(t) {
      for (let i = 0; i < units.length; i++) {
        const p = ease(clamp((t - starts[i]) / durs[i]));
        const s = units[i].style, gh = ghostOf(i);
        const pre = gh > 0 ? clamp((t - starts[i] + gh) / gh) : 1;
        s.opacity = String(lerp(op0, 1, p) * (t < starts[i] ? pre : 1));
        s.filter = p >= 1 ? '' : `blur(${(blur * (1 - p)).toFixed(2)}px)`;
        const lr = o.lineRise && o.lineRise[unitLine[i]] ? keyframes(t, o.lineRise[unitLine[i]]) : 0;
        const dy = rise * (1 - p) + lr;
        if (rise || o.lineRise) {
          if (block) s.transform = dy ? `translateY(${dy.toFixed(2)}px)` : '';
          else s.top = dy ? `${dy.toFixed(2)}px` : '';
        }
      }
      if (o.ink) {
        if (o.inkLag) lines.forEach((ln, li) => {
          const lag = typeof o.inkLag === 'function' ? o.inkLag(li, t) : o.inkLag[li] || 0;
          ln.style.color = keyframes(t - lag, o.ink);
        });
        else el.style.color = keyframes(t, o.ink);
      }
    },
  };
}

/**
 * Word-by-word pop (user transcript / AI answer): words appear instantly, no tween.
 * @param {HTMLElement} el
 * @param {object} o
 * @param {string} [o.text] words separated by whitespace (cadence timing)
 * @param {number} [o.cadence=0.15] seconds per word (0.15 user, 0.11 AI)
 * @param {number} [o.jitter=0] +-jitter s deterministic variation @param {number} [o.seed=11]
 * @param {Array<[string, number]>} [o.words] explicit [word, localTime] pairs instead of text +
 *   cadence (the film's cadences are irregular, e.g. s08 user 150/117/150/183/133/167 ms). A word may
 *   hold several words ('What date'); words starting with , . ; : ! ? get no leading space.
 * @param {'left'|'right'} [o.anchor='left'] 'right' keeps the right edge fixed while words pop in
 *   (s08 user bubble): sets text-align: right; for a shrink-wrapped box, position it with CSS `right`.
 *   With `words`, each word carries its own leading space, so hidden words never leave a gap.
 * @param {number} [o.epsilon=0.001] a word shows from `epsilon` s before its time (frame-grid safety)
 * @returns {{setTime:(t:number)=>void, times:number[], spans:HTMLElement[], duration:number}}
 */
export function createWordPop(el, o) {
  const cad = o.cadence ?? 0.15, jit = o.jitter ?? 0, seed = o.seed ?? 11, eps = o.epsilon ?? 0.001;
  el.textContent = '';
  if (o.anchor === 'right') el.style.textAlign = 'right';
  const spans = [], times = [];
  let t = 0;
  if (o.words) {
    o.words.forEach(([w, wt], i) => {
      const s = document.createElement('span');
      s.textContent = (i && !/^[,.;:!?]/.test(w) ? ' ' : '') + w;
      el.appendChild(s);
      spans.push(s);
      times.push(wt);
    });
    t = times.length ? times[times.length - 1] : 0;
  } else {
    for (const w of o.text.split(/(\s+)/)) {
      if (!w) continue;
      if (/^\s+$/.test(w)) { if (spans.length) el.appendChild(document.createTextNode(w)); continue; }
      const s = document.createElement('span');
      s.textContent = w;
      el.appendChild(s);
      spans.push(s);
      times.push(t);
      t += cad + (hash(spans.length, seed) * 2 - 1) * jit;
    }
  }
  return {
    times, spans, duration: t,
    setTime(tt) { spans.forEach((s, i) => { s.style.display = tt + eps >= times[i] ? '' : 'none'; }); },
  };
}

/* ======================================================================
 * 15. Waveforms (C6 voice track, C7 waveform glyph)
 * ==================================================================== */

/**
 * Bar heights for a small waveform glyph, jittering +-20% toward deterministic targets at ~`hz`.
 * @param {number} t local seconds
 * @param {{base?:number[], hz?:number, amount?:number, seed?:number}} [o] base heights (px or 0..1), default watch 5-bar 12/40/50/26/10
 * @returns {number[]}
 */
export function waveGlyphHeights(t, o = {}) {
  const base = o.base || [12, 40, 50, 26, 10], hz = o.hz ?? 7, amt = o.amount ?? 0.2, seed = o.seed ?? 5;
  return base.map((b, i) => b * (1 + amt * (noise1(t * hz + i * 3.7, seed + i) * 2 - 1)));
}

/**
 * Measured s07 voice-track fronts (29.833-30.917): after the burst, bars and dashes spread LEFT into
 * the cells that crossed the playhead before the burst. [seconds after voiceStart, px left of the
 * cell that sat under the playhead at the burst (track coordinates, i.e. fixed to the cells)].
 */
export const VOICE_TRACK_FRONTS = Object.freeze({
  bar: [[0, 0], [0.017, 37], [0.05, 49], [0.15, 79], [0.317, 116], [0.65, 133], [0.967, 149], [1.084, 151]],
  dash: [[0, 0], [0.017, 177], [0.15, 211], [0.317, 226], [0.65, 241], [0.967, 259], [1.084, 262]],
});

/** Voice-track bar gradient, top -> bottom (s07, BT.709). */
export const VOICE_BAR_STOPS = Object.freeze([[0, '#BD95F6'], [0.28, '#5A82F4'], [0.5, '#447FF3'], [0.75, '#5583F1'], [1, '#7C88EC']]);

/**
 * Voice waveform track (light mode): a row of cells that morph dot -> dash -> bar with
 * amplitude, scrolling left at a constant speed. Deterministic amplitude by default.
 * Film model (s07, all defaults): dots grow from two seeds; at `voiceStart` the cells at the
 * playhead burst into bars; cells that crossed the playhead earlier are lit by a bar front and a
 * wider dash front spreading left (VOICE_TRACK_FRONTS); the next cells right of the playhead are
 * pre-lit by the burst; fresh dashes are blue and age to lilac.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} o
 * @param {number} o.x left edge @param {number} o.y centre line @param {number} o.width @param {number} o.height card-relative max bar height
 * @param {number} [o.pitch=27.5] cell pitch @param {number} [o.speed=270] px/s scroll
 * @param {number} [o.seedGrow=0.1] dots grow from the seeds over about this many s
 * @param {number[]} [o.seeds=[0.088, 0.913]] seed positions, fractions of the width (s07: 660 and 1250 in 597-1312)
 * @param {number} [o.playhead=0.81] playhead position, fraction of the width (s07: 1175 in 597-1312)
 * @param {number} [o.voiceStart=0.083] local time the bars start bursting
 * @param {number} [o.scrollStart] local time the cells start scrolling (default voiceStart; s07: 0)
 * @param {{bar:Array<[number,number]>, dash:Array<[number,number]>}|null} [o.fronts=VOICE_TRACK_FRONTS]
 *   left-spreading fronts; null = cells that crossed before the burst stay dots
 * @param {{bar?:number, dash?:number, speed?:number, fade?:number}|null} [o.preLight] burst pre-light of
 *   the next cells right of the playhead: bars within `bar` px (34), a short dash flash within `dash` px
 *   (80), lit from voiceStart + distance / `speed` (900 px/s), bar boost fading with `fade` s (0.3); null = off
 * @param {(cellIndex:number, t:number)=>number} [o.amplitude] 0..1 per cell (default deterministic noise)
 * @param {number} [o.fade=0.08] edge fade fraction
 * @param {number} [o.barWidth=25] @param {Array<[number,string]>} [o.barStops=VOICE_BAR_STOPS] bar gradient top -> bottom
 * @param {[string,string]} [o.dashColors=['#3B78EE', '#A69AF4']] fresh -> aged dash colour (ages over 0.25-0.9 s)
 * @param {[string,string]} [o.dotColors=['#C8D0E7', '#7086C0']] edge -> centre dot colour
 * @returns {{render:(t:number)=>void}}
 */
export function createVoiceTrack(ctx, o) {
  const pitch = o.pitch ?? 27.5, speed = o.speed ?? 270, fadeF = o.fade ?? 0.08, grow = o.seedGrow ?? 0.1, vs = o.voiceStart ?? 0.083;
  const ss = o.scrollStart ?? vs, seeds = o.seeds || [0.088, 0.913], ph = o.playhead ?? 0.81;
  const amp = o.amplitude || ((i) => clamp(Math.pow(noise1(i * 0.45, 9), 1.6) * 1.35 * (0.55 + 0.45 * noise1(i * 0.11, 4))));
  const fr = o.fronts === undefined ? VOICE_TRACK_FRONTS : o.fronts;
  const barF = fr && fr.bar ? monotoneCurve(fr.bar) : null, dashF = fr && fr.dash ? monotoneCurve(fr.dash) : null;
  const pre = o.preLight === undefined ? {} : o.preLight;
  const preBar = pre?.bar ?? 34, preDash = pre?.dash ?? 80, preSpeed = pre?.speed ?? 900, preFade = pre?.fade ?? 0.3;
  const bw = o.barWidth ?? 25, stops = o.barStops || VOICE_BAR_STOPS;
  const dashC = o.dashColors || ['#3B78EE', '#A69AF4'], dotC = o.dotColors || ['#C8D0E7', '#7086C0'];
  const barGrad = (g, h) => {
    const gr = g.createLinearGradient(0, o.y - h / 2, 0, o.y + h / 2);
    for (const [p, c] of stops) gr.addColorStop(p, c);
    return gr;
  };
  // local time (after voiceStart) at which a front reaches distance d (bisection on the monotone front)
  const reach = (f, d, samples) => {
    const T = samples[samples.length - 1][0];
    if (f(0) >= d) return 0;
    if (f(T) < d) return Infinity;
    let lo = 0, hi = T;
    for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (f(m) >= d) hi = m; else lo = m; }
    return hi;
  };
  const level = (i, t, age) => amp(i, t) * smoothstep(0, 0.067, age) * lerp(0.55, 1, Math.exp(-Math.max(0, age - 0.067) / 0.4));
  return {
    render(t) {
      if (t < 0) return;
      const shift = Math.max(0, t - ss) * speed;
      const first = Math.floor(shift / pitch);
      const n = Math.ceil(o.width / pitch) + 1;
      const P = o.x + o.width * ph;
      const refU = P - o.x + Math.max(0, vs - ss) * speed; // track coordinate under the playhead at the burst
      for (let k = -1; k <= n; k++) {
        const i = first + k;
        const uTrack = i * pitch + pitch / 2; // cell centre, track coordinates (relative to o.x, unscrolled)
        const x = o.x + uTrack - shift;
        if (x < o.x - pitch || x > o.x + o.width + pitch) continue;
        const u = (x - o.x) / o.width;
        const edge = smoothstep(0, fadeF, u) * smoothstep(0, fadeF, 1 - u);
        let seedD = Infinity;
        for (const sd of seeds) seedD = Math.min(seedD, Math.abs(u - sd));
        const born = clamp((t / grow) * 0.5 - seedD * 2 + 0.5) * edge;
        if (born <= 0.01) continue;
        const tau = ss + (uTrack - (P - o.x)) / speed; // time the cell centre crosses the playhead
        let a = 0, dash = -1; // dash >= 0: force a dash of that age
        if (t >= vs) {
          if (tau >= vs && t >= tau) a = level(i, t, t - tau);
          else if (tau < vs && fr) {
            const d = refU - uTrack, dt = t - vs;
            if (barF && d <= barF(dt)) a = Math.max(0.3, level(i, t, dt - reach(barF, d, fr.bar)));
            else if (dashF && d <= dashF(dt)) dash = dt - reach(dashF, d, fr.dash);
          } else if (t < tau && pre) {
            const ahead = x - P, on = vs + Math.max(0, ahead) / preSpeed;
            if (ahead < preBar && t >= on) a = 0.3 + 0.3 * (1 - Math.exp(-(t - on) / 0.04)) * Math.exp(-Math.max(0, t - vs - 0.12) / preFade);
            else if (ahead < preDash && t >= on && t < on + 0.08) dash = t - on;
          }
        }
        ctx.globalAlpha = born;
        if (dash < 0 && a >= 0.12 && a < 0.3) dash = 0;
        if (dash >= 0) {
          const dh = 12 + 7 * smoothstep(0, 0.12, dash);
          ctx.fillStyle = mixOklab(dashC[0], dashC[1], smoothstep(0.25, 0.9, dash));
          roundRectFill(ctx, x - 12, o.y - dh / 2, 24, dh, dh / 2);
        } else if (a < 0.12) {
          ctx.fillStyle = mixOklab(dotC[0], dotC[1], smoothstep(0.2, 0.8, 1 - Math.abs(u - 0.5) * 2));
          ctx.beginPath(); ctx.arc(x, o.y, 6 * born, 0, Math.PI * 2); ctx.fill();
        } else {
          const h = Math.max(20, a * o.height * 0.45);
          ctx.fillStyle = barGrad(ctx, h);
          roundRectFill(ctx, x - bw / 2, o.y - h / 2, bw, h, bw / 2);
        }
      }
      ctx.globalAlpha = 1;
    },
  };
}

function roundRectFill(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  ctx.fill();
}

/* ======================================================================
 * 16. Counters, flash, listening dots, avatar carousel timing
 * ==================================================================== */

/**
 * Integer counter stepping +1 every `tick` s with hard swaps (E6).
 * @param {number} t local seconds @param {{from?:number,to?:number,tick?:number}} [o] tick default 0.07
 */
export function counterValue(t, o = {}) {
  const from = o.from ?? 0, to = o.to ?? 100, tick = o.tick ?? 0.07;
  if (t < 0) return from;
  return Math.min(to, from + Math.floor(t / tick));
}

/**
 * Text counter bound to an element. @param {HTMLElement} el
 * @param {{from?:number,to?:number,tick?:number,format?:(n:number)=>string}} [o] default format "NN% complete"
 * @returns {{setTime:(t:number)=>void}}
 */
export function createCounter(el, o = {}) {
  const fmt = o.format || ((n) => `${n}% complete`);
  let last = null;
  return { setTime(t) { const v = counterValue(t, o); if (v !== last) { el.textContent = fmt(v); last = v; } } };
}

/**
 * Additive flash opacity: 1 -> 0 linearly over `duration` from local t = 0 (A7).
 * @param {number} t @param {number} [duration=0.167]
 */
export const flashAlpha = (t, duration = 0.167) => (t < 0 || t > duration ? 0 : 1 - t / duration);

/**
 * Listening-indicator dot opacities (E7): 3 dots pulse 0.3 -> 1 on a 600 ms loop, staggered 150 ms.
 * @param {number} t @returns {number[]}
 */
export const listeningDots = (t) => [0, 1, 2].map((i) => 0.3 + 0.7 * bell(mod(t - i * 0.15, 0.6) / 0.6));

/**
 * Status-dots suffix (1..3 dots every 200 ms) for "Reviewing your request." style lines.
 * @param {number} t @param {number} [tick=0.2] @returns {string}
 */
export const statusDots = (t, tick = 0.2) => '.'.repeat(1 + (Math.max(0, Math.floor(t / tick)) % 3));

/**
 * Avatar-carousel state (E2): every `step` s a new avatar enters on the left.
 * @param {number} t @param {{step?:number, fade?:number, count?:number}} [o]
 * @returns {{index:number, phase:number, enter:number}} index = number of completed steps; enter = 0..1 fade of the newest
 */
export function avatarCarousel(t, o = {}) {
  const step = o.step ?? 0.3, fade = o.fade ?? 0.06;
  const index = Math.max(0, Math.floor(t / step)), phase = mod(t, step);
  return { index, phase, enter: lerp(0.4, 1, clamp(phase / fade)) };
}

/* ======================================================================
 * 17. Organic morph shapes (E3 loader, D1 shape family)
 * ==================================================================== */

/**
 * Polar shape coefficients r(th) = R(1 + a2 cos2th + a4 cos4th + a8 cos8th + a10 cos10th) (s06, measured).
 * clover: the measured 8th harmonic sits half a harmonic (22.5deg) off the 4th, i.e. a negative a8:
 * round lobes and sharp notches. roundedSquare keeps a positive a8 (soft corners).
 */
export const SHAPE_COEFFS = Object.freeze({
  circle: { a2: 0, a4: 0, a8: 0, a10: 0 },
  cookie: { a2: 0, a4: 0, a8: 0, a10: 0.046 },
  roundedSquare: { a2: 0, a4: 0.095, a8: 0.01, a10: 0 },
  pebble: { a2: 0.08, a4: 0.03, a8: 0, a10: 0 },
  clover: { a2: 0, a4: 0.15, a8: -0.02, a10: 0 },
});

/** Shape names accepted by shapeRadii / shapePath / morphShapePath. */
export const SHAPES = Object.freeze(['circle', 'cookie', 'roundedSquare', 'pebble', 'clover', 'squircle', 'stadium']);

/**
 * Unit radius samples of a shape (N samples over 0..2pi starting at 3 o'clock, clockwise on screen).
 * squircle = superellipse n 4; stadium = pill of aspect `aspect` (width/height, default 1.8), normalised to max radius 1.
 * @param {string|{a2?:number,a4?:number,a8?:number,a10?:number}} shape
 * @param {{samples?:number, aspect?:number, n?:number}} [o]
 * @returns {Float64Array}
 */
export function shapeRadii(shape, o = {}) {
  const N = o.samples ?? 144, r = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const th = (i / N) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
    if (shape === 'squircle') {
      const n = o.n ?? 4;
      r[i] = Math.pow(Math.abs(c) ** n + Math.abs(s) ** n, -1 / n);
    } else if (shape === 'stadium') {
      const a = o.aspect ?? 1.8, hw = 1, hh = 1 / a, rr = hh, cxs = hw - rr;
      // ray from the origin to the stadium boundary: flat top/bottom, else the end-cap circle
      let d;
      const tFlat = Math.abs(s) > 1e-9 ? hh / Math.abs(s) : Infinity;
      if (Math.abs(c * tFlat) <= cxs) d = tFlat;
      else {
        const cx = Math.sign(c) * cxs, b = c * cx, disc = b * b - (cx * cx - rr * rr);
        d = b + Math.sqrt(Math.max(0, disc));
      }
      r[i] = d;
    } else {
      const k = typeof shape === 'string' ? SHAPE_COEFFS[shape] : shape;
      if (!k) throw new Error(`energy.js: unknown shape "${shape}"`);
      r[i] = 1 + (k.a2 || 0) * Math.cos(2 * th) + (k.a4 || 0) * Math.cos(4 * th) + (k.a8 || 0) * Math.cos(8 * th) + (k.a10 || 0) * Math.cos(10 * th);
    }
  }
  return r;
}

function radiiToPath(r, cx, cy, R, rotDeg) {
  const N = r.length, rot = rad(rotDeg || 0), pts = [];
  for (let i = 0; i < N; i++) { const th = (i / N) * Math.PI * 2 + rot; pts.push([cx + R * r[i] * Math.cos(th), cy + R * r[i] * Math.sin(th)]); }
  // Closed Catmull-Rom -> cubic Bezier for a smooth outline.
  let d = `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d + 'Z';
}

/**
 * SVG path data for an organic shape.
 * @param {string|object} shape name in SHAPES or a coefficient object
 * @param {{cx?:number, cy?:number, radius?:number, rotation?:number, samples?:number, aspect?:number}} [o] rotation in degrees
 */
export function shapePath(shape, o = {}) {
  return radiiToPath(shapeRadii(shape, o), o.cx ?? 0, o.cy ?? 0, o.radius ?? 50, o.rotation);
}

/**
 * Interpolated SVG path between two shapes (radius-sample lerp, so any pair morphs cleanly).
 * @param {string|object} a @param {string|object} b @param {number} p 0..1
 * @param {{cx?:number, cy?:number, radius?:number, rotation?:number, samples?:number, aspect?:number}} [o]
 */
export function morphShapePath(a, b, p, o = {}) {
  const ra = shapeRadii(a, o), rb = shapeRadii(b, o), r = new Float64Array(ra.length);
  for (let i = 0; i < r.length; i++) r[i] = lerp(ra[i], rb[i], p);
  return radiiToPath(r, o.cx ?? 0, o.cy ?? 0, o.radius ?? 50, o.rotation);
}

const _spinCurves = new WeakMap();
/**
 * Morph-loader state at local time t from milestone keys (E3): each change morphs in
 * `morph` s (ease-in-out) with +40deg extra spin; idle spin `spin` deg/s.
 * Measured spins are far from uniform (s06: the 4th-harmonic phase moves -40 -> 38deg during the
 * 6 morph frames, then settles), so `spin` also accepts per-frame keyframes or a function, which
 * then give the TOTAL rotation directly (kick is not added).
 * @param {number} t
 * @param {Array<[number,string]>} keys [[time, shapeName], ...] e.g. [[0,'cookie'],[0.4,'roundedSquare'],[0.9,'pebble']]
 * @param {{morph?:number, spin?:number|Array<[number,number]>|((t:number)=>number), kick?:number}} [o]
 *   defaults 0.1 s, 22 deg/s, 40 deg. spin as [[t, deg], ...] is interpolated with monotoneCurve
 *   (held outside the samples); as a function it returns degrees at t.
 * @returns {{from:string, to:string, p:number, rotation:number}} pass to morphShapePath(from, to, p, {rotation})
 */
export function morphLoaderAt(t, keys, o = {}) {
  const m = o.morph ?? 0.1, spin = o.spin ?? 22, kick = o.kick ?? 40;
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1][0] <= t) i++;
  const cur = keys[i], prev = keys[Math.max(0, i - 1)];
  const p = i === 0 ? 1 : smoothstep(0, 1, clamp((t - cur[0]) / m));
  let rot;
  if (typeof spin === 'function') rot = spin(t);
  else if (Array.isArray(spin)) {
    let f = _spinCurves.get(spin);
    if (!f) _spinCurves.set(spin, (f = monotoneCurve(spin)));
    rot = f(t);
  } else {
    rot = t * spin;
    for (let j = 1; j < keys.length; j++) rot += kick * smoothstep(0, 1, clamp((t - keys[j][0]) / m));
  }
  return { from: i === 0 ? cur[1] : prev[1], to: cur[1], p, rotation: rot };
}

/* ======================================================================
 * 18. Conic ring + orbit particles (J4)
 * ==================================================================== */

/**
 * Draw the conic energy ring.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{cx:number, cy:number, outer:number, inner?:number, angle?:number, stops?:string|Array, mirror?:boolean, alpha?:number}} o
 *   inner default 0.55 * outer; angle = conic rotation deg (CSS, cw positive)
 */
export function drawConicRing(ctx, o) {
  const inner = o.inner ?? o.outer * 0.55;
  ctx.save();
  ctx.globalAlpha = o.alpha ?? 1;
  ctx.fillStyle = conicCanvasGradient(ctx, o.cx, o.cy, o.angle || 0, o.stops || 'ring', { mirror: o.mirror });
  ctx.beginPath();
  ctx.arc(o.cx, o.cy, o.outer, 0, Math.PI * 2);
  ctx.arc(o.cx, o.cy, inner, 0, Math.PI * 2, true);
  ctx.fill('evenodd');
  ctx.restore();
}

/** Measured ring particle layout (s02 f440): CSS angle (deg), size factor of R, colour. 4 groups x (1 big + 2 small). */
export const ORBIT_PARTICLES = Object.freeze([
  { angle: 77, size: 0.2, color: '#378CFF', group: 0, rank: 0 }, { angle: 87, size: 0.12, color: '#637EFF', group: 0, rank: 1 }, { angle: 113, size: 0.12, color: '#9C9DFE', group: 0, rank: 2 },
  { angle: 356, size: 0.2, color: '#41CA50', group: 1, rank: 0 }, { angle: 24, size: 0.12, color: '#1DCC8B', group: 1, rank: 1 }, { angle: 36, size: 0.12, color: '#39D8F6', group: 1, rank: 2 },
  { angle: 288, size: 0.2, color: '#FCD207', group: 2, rank: 0 }, { angle: 301, size: 0.12, color: '#FEEA1E', group: 2, rank: 1 }, { angle: 311, size: 0.12, color: '#E5F460', group: 2, rank: 2 },
  { angle: 191, size: 0.2, color: '#FB413C', group: 3, rank: 0 }, { angle: 161, size: 0.12, color: '#FE618A', group: 3, rank: 1 }, { angle: 150, size: 0.12, color: '#FB5FA8', group: 3, rank: 2 },
]);

/**
 * Measured orbit-particle timing (s02 f408-454), per hue group (ORBIT_PARTICLES group order: blue,
 * green, yellow, red). born = local birth time (s after the ring shot starts at 6.50 s: blue f408,
 * red f410, yellow f411, green f412); spin = clockwise degrees travelled from birth to rest.
 */
export const ORBIT_TIMING = Object.freeze({ born: [0.3, 0.367, 0.35, 0.333], spin: [91, 60, 65, 75], splitAfter: [0.07, 0.18] });

/**
 * Orbit-particle positions at local time t (t = 0 at ring start, s02 6.50 s).
 * Big discs are born from the rim per hue group, already moving, and travel `spin` degrees
 * clockwise onto an orbit of `orbit` x R with the ring's `settle` curve, which starts at each
 * group's own birth (before birth the motion is extrapolated along the curve's initial slope, so
 * ghost positions for streaks continue backwards smoothly). Satellites split off their big disc
 * `splitAfter` s after the parent's birth and slide to their rest offsets in `splitDur` s.
 * Returns draw-ready particles (all measured defaults, s02 f408-454).
 * @param {number} t
 * @param {object} o
 * @param {number} o.cx @param {number} o.cy @param {number} o.R ring outer radius at rest
 * @param {number} [o.orbit=1.21] rest orbit radius / R @param {number} [o.orbitFrom=1.06] radius / R at birth
 * @param {number|number[]} [o.born] birth time, one number or per group (default ORBIT_TIMING.born)
 * @param {number|number[]} [o.spin] CW travel deg, one number or per group (default ORBIT_TIMING.spin);
 *   `spinFrom` is accepted as an alias
 * @param {[number,number]} [o.splitAfter=[0.07, 0.18]] satellite (rank 1, 2) birth after the parent
 * @param {number} [o.splitDur=0.35] satellite slide to its rest offset
 * @param {[number,number]} [o.split] legacy: absolute satellite times assuming born 0.3 (converted to splitAfter = split - 0.3)
 * @param {number} [o.duration=0.93] settle duration @param {number} [o.collapse=0] 0..1 implosion progress
 * @param {boolean} [o.ghost=false] also return not-yet-born particles (positions extrapolated; for streaks)
 * @returns {Array<{x:number,y:number,r:number,color:string,stretch:number,angle:number,alpha:number,key:string,group:number,rank:number}>}
 *   angle = tangent (rad); stretch = tangential stretch from angular speed (use 1 when drawing streaks)
 */
export function orbitParticles(t, o) {
  const dur = o.duration ?? 0.93, orbitK = o.orbit ?? 1.21, orbit0 = o.orbitFrom ?? 1.06, col = o.collapse ?? 0;
  const per = (v, g, def) => (v == null ? def[g] : Array.isArray(v) ? v[g] : v);
  const spinOpt = o.spin ?? o.spinFrom;
  const splitAfter = o.splitAfter || (o.split ? o.split.map((v) => v - 0.3) : ORBIT_TIMING.splitAfter);
  const splitDur = o.splitDur ?? 0.35;
  const sl = EASE.settle.points[1] / EASE.settle.points[0]; // initial slope of the settle curve
  const settleX = (x) => (x < 0 ? sl * x : EASE.settle(clamp(x)));
  const big = {};
  for (const p of ORBIT_PARTICLES) if (p.rank === 0) big[p.group] = p;
  const out = [];
  const angleAt = (p, tt) => {
    const born = per(o.born, p.group, ORBIT_TIMING.born), spin = per(spinOpt, p.group, ORBIT_TIMING.spin);
    const tb = p.rank === 0 ? born : born + splitAfter[p.rank - 1];
    const e = settleX((tt - born) / dur);
    const b = big[p.group];
    const split = p.rank === 0 ? 1 : clamp(settleX((tt - tb) / splitDur));
    const da = ((((p.angle - b.angle + 180) % 360) + 360) % 360) - 180;
    return { tb, e, angle: b.angle - spin * (1 - e) + da * split };
  };
  for (const p of ORBIT_PARTICLES) {
    const s = angleAt(p, t);
    if (!o.ghost && t < s.tb) continue;
    const s2 = angleAt(p, t + 1 / 60);
    const vel = (s2.angle - s.angle) * 60;
    const rr = o.R * lerp(orbit0, orbitK, clamp(s.e, -0.3, 1)) * lerp(1, 0.76, col);
    const a = rad(s.angle);
    out.push({
      x: o.cx + rr * Math.sin(a), y: o.cy - rr * Math.cos(a), r: ((o.R * p.size) / 2) * lerp(1, 0.7, col),
      color: p.color, stretch: 1 + Math.min(1.3, Math.abs(vel) / 300), angle: a,
      alpha: smoothstep(s.tb - 0.01, s.tb + 0.04, t), key: p.color, group: p.group, rank: p.rank,
    });
  }
  return out;
}

/**
 * Motion streaks for orbit particles: discs sampled from each particle's own past positions
 * (s02: 12 samples over ~2 frames of travel, 1.1 frames while imploding), fading toward the past.
 * Fast particles smear, slow ones read as clean discs. Draw before the heads.
 * @param {number} t @param {object} o orbitParticles options
 * @param {{span?:number, n?:number, fade?:number, power?:number}} [so] span s (default 2/60), samples (12),
 *   peak alpha (0.32), falloff exponent (1.3)
 * @returns {Array<{x:number,y:number,r:number,color:string,alpha:number,stretch:number,angle:number}>} oldest first
 */
export function orbitParticleStreaks(t, o, so = {}) {
  const span = so.span ?? 2 / 60, N = so.n ?? 12, peak = so.fade ?? 0.32, pw = so.power ?? 1.3;
  const alphaOf = {};
  for (const q of orbitParticles(t, o)) alphaOf[q.key] = q.alpha;
  const out = [];
  for (let i = N; i >= 1; i--) {
    const fade = peak * (1 - i / (N + 1)) ** pw;
    for (const q of orbitParticles(t - (span * i) / N, { ...o, ghost: true })) {
      const al = alphaOf[q.key];
      if (!al) continue;
      out.push({ ...q, alpha: al * fade, stretch: 1 });
    }
  }
  return out;
}

/**
 * Draw particles from orbitParticles() (or orbitParticleStreaks()) as tangentially stretched discs.
 * @param {CanvasRenderingContext2D} ctx @param {ReturnType<typeof orbitParticles>} ps
 * @param {{stretch?:boolean}} [o] stretch = false draws round discs (use with streaks)
 */
export function drawOrbitParticles(ctx, ps, o = {}) {
  const st = o.stretch !== false;
  for (const p of ps) {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    if (st) ctx.scale(p.stretch, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

/* ======================================================================
 * 19. Spark (the AI glyph: 6-point plus-sparkle with rounded tips)
 * ==================================================================== */

/**
 * Spark shape presets (sparkPath / sparkSVG `preset`). default = the library spark; bold = fuller
 * tips and shallower valleys (s03 / s09 builds); plump = rounder, for small badges (s05 build).
 */
export const SPARK_PRESETS = Object.freeze({
  default: Object.freeze({ short: 0.66, valley: 0.27, concave: 1.8, round: 0.14 }),
  bold: Object.freeze({ short: 0.84, valley: 0.42, concave: 1.25, round: 0.2 }),
  plump: Object.freeze({ short: 0.78, valley: 0.4, concave: 1.25, round: 0.18 }),
});

/**
 * SVG path data of the spark: six rounded tips at 60deg steps, the vertical pair long
 * (1.0) and the four diagonals shorter (`short`), smooth concave valleys. Never a 4-point star.
 * Built as a polar curve: r = valley + (len - valley) * (1 - soft|sin 3th|)^concave, where soft|x|
 * rounds the tip with radius `round`. Concave flanks, rounded tips.
 * @param {{size?:number, cx?:number, cy?:number, preset?:'default'|'bold'|'plump', short?:number, valley?:number, concave?:number, round?:number, rotation?:number, samples?:number}} [o]
 *   size = full height (long tips touch the box); valley = valley radius / R (default 0.27); short default 0.66;
 *   concave = flank curvature exponent (default 1.8); round = tip rounding (default 0.14);
 *   preset = a SPARK_PRESETS entry supplying those four (explicit values still win)
 */
export function sparkPath(o = {}) {
  const pr = SPARK_PRESETS[o.preset || 'default'];
  if (!pr) throw new Error(`energy.js: unknown spark preset "${o.preset}"`);
  const size = o.size ?? 24, cx = o.cx ?? size / 2, cy = o.cy ?? size / 2, R = size / 2;
  const short = o.short ?? pr.short, valley = o.valley ?? pr.valley, cc = o.concave ?? pr.concave, eps = o.round ?? pr.round, N = o.samples ?? 240;
  const norm = 1 / (1 - Math.hypot(0, eps) + eps);
  const r = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const fromTop = (i / N) * Math.PI * 2 + Math.PI / 2; // sample 0 sits at 3 o'clock
    const len = short + (1 - short) * Math.cos(fromTop) ** 8;
    const sx = Math.sin(3 * fromTop), soft = Math.hypot(sx, eps) - eps;
    r[i] = valley + (len - valley) * Math.max(0, (1 - soft) * norm) ** cc;
  }
  return radiiToPath(r, cx, cy, R, o.rotation || 0);
}

/**
 * Spark as SVG markup.
 * @param {{size?:number, fill?:string, title?:string, className?:string, preset?:'default'|'bold'|'plump', short?:number, valley?:number, concave?:number, round?:number, rotation?:number}} [o]
 *   fill default 'currentColor' (use a mono colour or a 2-3 stop ramp you define yourself)
 */
export function sparkSVG(o = {}) {
  const s = o.size ?? 24;
  const label = o.title ? `<title>${o.title}</title>` : '';
  return `<svg class="${o.className || 'ge-spark'}" viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" style="--ge-spark-default:${s}px" ${o.title ? 'role="img"' : 'aria-hidden="true"'}>${label}<path d="${sparkPath({ ...o, size: s })}" fill="${o.fill || 'currentColor'}"/></svg>`;
}

/* ======================================================================
 * 20. The C mark (original monogram, conic-glyph technique)
 * ==================================================================== */

/**
 * C mark geometry (fractions of the outer radius R; CSS angles, 0 = top, clockwise).
 * The opening faces east (90deg), from 52deg to 128deg; the magenta/violet bridge hides there at rest.
 */
export const CMARK = Object.freeze({ inner: 0.6, gapCenter: 90, gapHalf: 38, corner: 0.06, restSize: 232 });

/**
 * SVG path data of the C silhouette (crisp, radial terminals with small fillets).
 * @param {{size?:number, cx?:number, cy?:number, inner?:number, gapHalf?:number, gapCenter?:number, corner?:number, rotation?:number}} [o]
 *   size = outer diameter (default 232). gapHalf in degrees (0 closes the ring). rotation turns the silhouette.
 */
export function cMarkPath(o = {}) {
  const size = o.size ?? CMARK.restSize, R = size / 2, cx = o.cx ?? R, cy = o.cy ?? R;
  const ri = R * (o.inner ?? CMARK.inner), gh = o.gapHalf ?? CMARK.gapHalf, gc = (o.gapCenter ?? CMARK.gapCenter) + (o.rotation || 0);
  const rc = Math.min(R * (o.corner ?? CMARK.corner), (R - ri) * 0.45);
  const P = (aDeg, r) => [cx + r * Math.sin(rad(aDeg)), cy - r * Math.cos(rad(aDeg))];
  const f = (v) => v.toFixed(3);
  if (gh <= 0.01) {
    // closed ring (two circles, even-odd)
    const top = P(0, R), bot = P(180, R), ti = P(0, ri), bi = P(180, ri);
    return `M${f(top[0])} ${f(top[1])}A${f(R)} ${f(R)} 0 1 1 ${f(bot[0])} ${f(bot[1])}A${f(R)} ${f(R)} 0 1 1 ${f(top[0])} ${f(top[1])}Z` +
      `M${f(ti[0])} ${f(ti[1])}A${f(ri)} ${f(ri)} 0 1 0 ${f(bi[0])} ${f(bi[1])}A${f(ri)} ${f(ri)} 0 1 0 ${f(ti[0])} ${f(ti[1])}Z`;
  }
  const a1 = gc + gh, a2 = gc - gh + 360; // visible arc runs clockwise from a1 to a2
  const dO = (Math.asin(rc / (R - rc)) * 180) / Math.PI, dI = (Math.asin(rc / (ri + rc)) * 180) / Math.PI;
  const lineO = (R - rc) * Math.cos(rad(dO)), lineI = (ri + rc) * Math.cos(rad(dI));
  const large = a2 - a1 - 2 * dO > 180 ? 1 : 0, largeI = a2 - a1 - 2 * dI > 180 ? 1 : 0;
  const s0 = P(a1, lineO), o0 = P(a1 + dO, R), o1 = P(a2 - dO, R), e0 = P(a2, lineO);
  const e1 = P(a2, lineI), i0 = P(a2 - dI, ri), i1 = P(a1 + dI, ri), s1 = P(a1, lineI);
  return `M${f(s0[0])} ${f(s0[1])}` +
    `A${f(rc)} ${f(rc)} 0 0 1 ${f(o0[0])} ${f(o0[1])}` +
    `A${f(R)} ${f(R)} 0 ${large} 1 ${f(o1[0])} ${f(o1[1])}` +
    `A${f(rc)} ${f(rc)} 0 0 1 ${f(e0[0])} ${f(e0[1])}` +
    `L${f(e1[0])} ${f(e1[1])}` +
    `A${f(rc)} ${f(rc)} 0 0 1 ${f(i0[0])} ${f(i0[1])}` +
    `A${f(ri)} ${f(ri)} 0 ${largeI} 0 ${f(i1[0])} ${f(i1[1])}` +
    `A${f(rc)} ${f(rc)} 0 0 1 ${f(s1[0])} ${f(s1[1])}Z`;
}

let _cmarkId = 0;
/**
 * C mark as standalone SVG markup: the conic wheel is approximated by thin overlapping
 * wedges clipped to the crisp C silhouette, so it renders anywhere (img, inline, file).
 * For live animation prefer drawCMark (canvas) or the .ge-cmark CSS component.
 * @param {{size?:number, angle?:number, spin?:number, wedge?:number, title?:string, id?:string, className?:string, gapHalf?:number}} [o]
 *   angle = conic rotation from rest (deg, cw positive; 0 = rest, bridge hidden in the opening);
 *   spin = rotation of the whole mark (silhouette + colours) in degrees; wedge = wedge step (default 2deg)
 * @returns {string}
 */
export function cMarkSVG(o = {}) {
  const size = o.size ?? CMARK.restSize, R = size / 2, angle = o.angle || 0, spin = o.spin || 0, step = o.wedge ?? 2;
  const id = o.id || `ge-cmark-${++_cmarkId}`;
  const Rw = R * 1.08, f = (v) => v.toFixed(2), wedges = [];
  for (let a = 0; a < 360; a += step) {
    const c = sampleStops(CONIC_STOPS.cmark, mod(a + step / 2 - angle, 360));
    const a0 = rad(a - 0.35 + spin), a1 = rad(a + step + 0.35 + spin);
    wedges.push(`<path d="M${f(R)} ${f(R)}L${f(R + Rw * Math.sin(a0))} ${f(R - Rw * Math.cos(a0))}L${f(R + Rw * Math.sin(a1))} ${f(R - Rw * Math.cos(a1))}Z" fill="${c}"/>`);
  }
  const label = o.title ? `<title>${o.title}</title>` : '';
  return `<svg class="${o.className || 'ge-cmark-svg'}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" ${o.title ? 'role="img"' : 'aria-hidden="true"'}>${label}` +
    `<defs><clipPath id="${id}"><path d="${cMarkPath({ size, rotation: spin, gapHalf: o.gapHalf })}" clip-rule="evenodd"/></clipPath></defs>` +
    `<g clip-path="url(#${id})" shape-rendering="crispEdges">${wedges.join('')}</g></svg>`;
}

/**
 * Draw the C mark on a canvas with a true conic gradient (crisp silhouette).
 * @param {CanvasRenderingContext2D} ctx
 * @param {{cx:number, cy:number, size?:number, angle?:number, spin?:number, gapHalf?:number, inner?:number, alpha?:number, blur?:number, mirror?:boolean, stops?:string|Array}} o
 *   size = outer diameter; angle = conic rotation from rest (cw +); spin = whole-mark rotation;
 *   gapHalf = opening half-angle (38 rest, 0 = closed ring); blur = motion/defocus blur px (0 for rest)
 */
export function drawCMark(ctx, o) {
  const size = o.size ?? CMARK.restSize;
  const d = cMarkPath({ size, cx: o.cx, cy: o.cy, gapHalf: o.gapHalf, inner: o.inner, rotation: o.spin || 0 });
  ctx.save();
  ctx.globalAlpha = o.alpha ?? 1;
  if (o.blur > 0.05) ctx.filter = `blur(${o.blur * ctxScale(ctx)}px)`;
  ctx.fillStyle = conicCanvasGradient(ctx, o.cx, o.cy, (o.angle || 0) + (o.spin || 0), o.stops || 'cmark', { mirror: o.mirror });
  ctx.fill(new Path2D(d), 'evenodd');
  ctx.restore();
}

/**
 * Measured glyph -> ring morph (s02 frames 383-389, 7 frames at p = 0, 1/6 .. 1): [p, sizeFraction,
 * gapHalf / CMARK.gapHalf, blur px, ring weight]. The growth is back-loaded (glyph heights 236, 238,
 * 249, 269, 298, 329, 359), the opening stays open until ~80% and closes to 3deg on the last frame,
 * the blur stays light (<= 2 px) and the ring hue order shows only on the last frame (0.4).
 */
export const CMARK_MORPH_FRAMES = Object.freeze([
  [0, 0, 1, 0, 0], [1 / 6, 0.0163, 1, 0.3, 0], [2 / 6, 0.1057, 0.9474, 0.7, 0], [3 / 6, 0.2683, 0.8684, 1, 0],
  [4 / 6, 0.5041, 0.6842, 1, 0], [5 / 6, 0.7561, 0.3947, 1.2, 0], [1, 1, 0.0789, 2, 0.4],
]);
const _morphCurve = monotoneCurve(CMARK_MORPH_FRAMES.map(([p, ...v]) => [p, v]));

/**
 * Glyph -> ring morph parameters at progress p (0 = C at rest size, 1 = last morph frame before
 * the ring shot), s02 6.383-6.483, from the measured per-frame table CMARK_MORPH_FRAMES:
 * the size grows back-loaded (232 -> 356), the opening closes late (38 -> 3deg), a light blur
 * peaks at 2 px on the last frame and the ring's hue order crossfades in only at the end (0.4).
 * @param {number} p 0..1 (6 frames in the film)
 * @param {{fromSize?:number, toSize?:number, blur?:number, ring?:number}} [o] blur = peak px (2),
 *   ring = final ring weight (0.4)
 * @returns {{size:number, gapHalf:number, inner:number, blur:number, ring:number}}
 */
export function cMarkMorph(p, o = {}) {
  p = clamp(p);
  const [sz, gap, bl, rg] = _morphCurve(p);
  const from = o.fromSize ?? CMARK.restSize, to = o.toSize ?? 356;
  return {
    size: from + (to - from) * sz,
    gapHalf: CMARK.gapHalf * gap,
    inner: CMARK.inner,
    blur: (bl * (o.blur ?? 2)) / 2,
    ring: (rg * (o.ring ?? 0.4)) / 0.4,
  };
}

/**
 * Draw one frame of the C -> ring morph (uses cMarkMorph).
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} p 0..1
 * @param {{cx:number, cy:number, angle?:number, ringAngle?:number, fromSize?:number, toSize?:number, blur?:number, ring?:number}} o
 *   ringAngle = conic rotation of the ring-order layer (s02 extrapolates the ring spin: -342 - 1500 (6.5 - t))
 */
export function drawCMarkMorph(ctx, p, o) {
  const m = cMarkMorph(p, o);
  const base = { cx: o.cx, cy: o.cy, size: m.size, gapHalf: m.gapHalf, inner: m.inner, blur: m.blur };
  if (m.ring < 1) drawCMark(ctx, { ...base, angle: o.angle || 0, alpha: 1 });
  if (m.ring > 0) drawCMark(ctx, { ...base, stops: 'ring', angle: o.ringAngle || 0, alpha: m.ring });
}

/**
 * Convenience C mark factory.
 * - format 'svg' (default): returns SVG markup (string).
 * - format 'canvas': returns {canvas, render(angle, spin)} drawing on its own canvas.
 * @param {{size?:number, angle?:number, spin?:number, format?:'svg'|'canvas', pixelRatio?:number, title?:string}} [o]
 */
export function cMark(o = {}) {
  const size = o.size ?? CMARK.restSize;
  if ((o.format || 'svg') === 'svg') return cMarkSVG(o);
  const pr = o.pixelRatio ?? (typeof devicePixelRatio === 'number' ? devicePixelRatio : 1);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.ceil(size * pr);
  canvas.style.width = canvas.style.height = `${size}px`;
  const g = canvas.getContext('2d');
  const render = (angle = o.angle || 0, spin = o.spin || 0) => {
    g.setTransform(pr, 0, 0, pr, 0, 0);
    g.clearRect(0, 0, size, size);
    drawCMark(g, { cx: size / 2, cy: size / 2, size, angle, spin });
  };
  render();
  return { canvas, render };
}

/* ======================================================================
 * 21. Small DOM helpers
 * ==================================================================== */

/**
 * Create an element: el('div', {class: 'ge-slab', style: {width: '200px'}, '--ge-h': '56px'}, [children]).
 * Keys starting with '--' become CSS custom properties; 'style' may be an object; 'html' sets innerHTML.
 * @param {string} tag @param {object} [attrs] @param {Array<Node|string>|string} [children]
 */
export function el(tag, attrs = {}, children = []) {
  const svgTags = /^(svg|path|g|circle|rect|line|defs|clipPath|linearGradient|radialGradient|stop|mask|use|ellipse|polygon|polyline|text|filter|feGaussianBlur)$/;
  const e = svgTags.test(tag) ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'style' && typeof v === 'object') {
      for (const [sk, sv] of Object.entries(v)) {
        if (sk.startsWith('--')) e.style.setProperty(sk, sv);
        else e.style[sk] = sv;
      }
    }
    else if (k.startsWith('--')) e.style.setProperty(k, v);
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'text') e.textContent = v;
    else e.setAttribute(k === 'className' ? 'class' : k, v === true ? '' : v);
  }
  for (const c of [].concat(children)) if (c != null) e.append(c);
  return e;
}

/**
 * Set several CSS custom properties / styles on an element in one call.
 * @param {HTMLElement} e @param {Record<string, string|number>} vars e.g. {'--ge-glow': .5, opacity: 1}
 */
export function setVars(e, vars) {
  for (const [k, v] of Object.entries(vars)) {
    if (k.startsWith('--')) e.style.setProperty(k, String(v));
    else e.style[k] = v;
  }
}

const _iconCache = new Map();
/** Default icon folder: the icons/ directory next to this module (works outside the site too). */
export const ICON_BASE = new URL('./icons/', import.meta.url).href;

/**
 * Load a Material Symbols Rounded icon fetched with tools/fetch-icon.py from
 * <ICON_BASE><name>.svg (the icons/ folder next to energy.js) and return inline SVG markup
 * (fill = currentColor).
 * @param {string} name e.g. 'mic' or 'mic_fill' @param {{size?:number, base?:string}} [o] base = another folder URL (ending in '/')
 * @returns {Promise<string>}
 */
export async function loadIcon(name, o = {}) {
  const base = o.base || ICON_BASE;
  const key = base + name;
  if (!_iconCache.has(key)) _iconCache.set(key, fetch(`${key}.svg`).then((r) => { if (!r.ok) throw new Error(`icon ${name}: ${r.status}`); return r.text(); }));
  let svg = await _iconCache.get(key);
  const s = o.size ?? 24;
  svg = svg.replace(/<svg([^>]*)>/, (m, a) => `<svg${a.replace(/\s(width|height|fill|class)="[^"]*"/g, '')} width="${s}" height="${s}" fill="currentColor" class="ge-icon" aria-hidden="true">`);
  return svg;
}

/** Library version. */
export const VERSION = '0.2.0';
