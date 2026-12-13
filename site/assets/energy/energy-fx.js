/**
 * energy-fx.js — film-grade light primitives for Google Energy Design (MIT).
 *
 * Companion module to energy.js. These are the heavier techniques the scene rebuilds needed to
 * match the film closely, lifted out of the scenes, generalised and documented:
 *
 *   1. underlightTexture   per-pixel under-light for near-black slabs (s05 lineup)
 *   2. createEdgeLight     light-surface edge light for wide cards: offset passes, normalised conic (s07)
 *   3. createColorField    low-res per-pixel hue field, smooth upscale, crisp mask via source-in (s02)
 *   4. createGradientIcon  J2 gradient icons: pre-blurred colour fields clipped by a crisp silhouette (s09)
 *   5. placeDevice         dp-based device placement with tilt about a fixed edge (s08)
 *   6. createStadiumLight  WebGL nearest-point-on-stadium light field for pill comets (s01), 2D fallback
 *   7. cometSection        measured comet cross-section (s01) + createSectionComet / cometSectionOptions
 *
 * Conventions are the same as energy.js: seconds, stage px (1920x1080), CSS degrees for conic
 * things (0 = 12 o'clock, clockwise), no Date.now(), no Math.random(); every render is a pure
 * function of its arguments. Colours are sRGB from a BT.709 decode of the source (see
 * tokens.json $meta.colorSpace); values that came from BT.601-sampled analysis tables were
 * converted with tools/fix709.py and are marked where they differ from the scene literals.
 *
 * Imports are relative (./energy.js) so the module works both on the site
 * (/assets/energy/energy-fx.js) and standalone from the skill folder.
 */
import {
  clamp, lerp, smoothstep, mod, hash2, parseColor, sampleStops, mixOklab,
  roundedRectPath, CONIC_STOPS, SPECTRUM, EDGE_LIGHT_SOURCE, COMET_NIGHT_TRAIL,
} from './energy.js';

export const FX_VERSION = '0.1.0';

const TAU = Math.PI * 2;
const SQRT_2PI = Math.sqrt(2 * Math.PI);
const gauss = (x, s) => Math.exp(-0.5 * (x / s) * (x / s));
const newCanvas = (w = 1, h = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rgbOf = (c) => { const p = parseColor(c); return [p[0], p[1], p[2]]; };
const toPath2D = (p) => (p instanceof Path2D ? p : typeof p === 'string' ? new Path2D(p) : p && p.toPath2D ? p.toPath2D() : p);

/** Abramowitz-Stegun 7.1.26 error function (|error| < 1.5e-7). */
export function erf(x) {
  const s = Math.sign(x); x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x));
}
/** Standard normal CDF. */
export const normalCdf = (z) => 0.5 * (1 + erf(z / Math.SQRT2));

/* ======================================================================
 * 1. Under-light texture (s05 underglow lineup)
 * ==================================================================== */

/**
 * Bottom under-light profile, BT.709: [distance above the bottom edge (px at gs = 1), colour].
 * Source: s05 section 2.3 table (BT.601-sampled, = tokens underglowNight.glowCore family),
 * converted with tools/fix709.py. Scene 05 still uses the unconverted values (UNDERLIGHT_STOPS_S05).
 */
export const UNDERLIGHT_STOPS = Object.freeze([
  [0, '#68A5F8'], [3, '#64A0F5'], [6, '#5A96F2'], [10, '#4E82DE'], [15, '#406BC4'], [20, '#3557A7'],
  [30, '#273D73'], [40, '#1D2F55'], [60, '#172237'], [80, '#141B2A'], [120, '#16151A'],
]);
/** The literal table of scene 05 (BT.601-sampled). Pass it as `stops` for a pixel-identical port. */
export const UNDERLIGHT_STOPS_S05 = Object.freeze([
  [0, '#6EA6F4'], [3, '#6AA1F1'], [6, '#6096EE'], [10, '#5381DA'], [15, '#4469C0'], [20, '#3955A3'],
  [30, '#293C71'], [40, '#1F2E53'], [60, '#182236'], [80, '#151B29'], [120, '#16151A'],
]);
/** Slab body colour (neutral, identical in both decodes). */
export const UNDERLIGHT_SLAB = '#16151A';
/** Side-rim light colour (scene 05, tuned on compare.py frames; kept as is). */
export const UNDERLIGHT_RIM = '#3E6CE2';

/**
 * Measured per-surface parameters from the s05 lineup (scene 05 makeSlab calls).
 * w/h/r are the settled slab sizes in stage px; spread the object into the opts argument.
 */
export const UNDERLIGHT_PRESETS = Object.freeze({
  suggestion: { w: 164, h: 151.5, r: 36, gs: 0.36, rimH: 72, rimHr: 45, rimL: 0.8, rimR: 0.5 },
  image: { w: 261, h: 336.5, r: 46, gs: 0.74, rimH: 165, rimHr: 100, rimR: 0.6 },
  packing: { w: 376, h: 524.5, r: 63, rimH: 270, rimHr: 180, rimL: 1, rimR: 0.65 },
  phone: { w: 454, h: 927.5, r: 101, rimH: 300, rimHr: 190, rimR: 0.6 },
  /** S3 hero card: lit lower-right (left rim 0.45, bottom band 55 % at the left edge). */
  heroCard: { w: 376, h: 524, r: 63, rimH: 150, rimHr: 290, rimL: 0.45, rimR: 0.9, gbL: 0.55 },
});

/** Side-rim falloff vs distance from the side edge: a 14 px band (sigma 12) screened with a sigma-40 tail. */
export const underlightRimProfile = (dx) => 1 - (1 - (1 - normalCdf((dx - 14) / 12))) * (1 - (1 - normalCdf(dx / 40)));

const _ulCache = new Map();
const UL_CACHE_MAX = 48;

/**
 * Per-pixel under-light texture for a rounded slab lit by a strip light below its baseline.
 * The bottom band follows the rounded bottom edge (so the light wraps the corners, which a CSS
 * linear-gradient cut by border-radius cannot do); the side rims climb the left and right edges
 * asymmetrically (separate heights and gains) and are screen-added on top. Pixels outside the
 * rounded rect are transparent (anti-aliased edge), so the canvas can sit inside the slab element.
 *
 * Cached: the same (w, h, r, opts, k) returns the same canvas without re-drawing. Pass
 * opts.target (a canvas) to draw into your own element; it is re-drawn only when the
 * parameters change (the key is stored on the element). Shared cache canvases must not be
 * appended to the DOM twice; use them as drawImage sources or pass a target.
 *
 * @param {number} w slab width (stage px) @param {number} h slab height @param {number} r corner radius
 * @param {object} [o]
 * @param {number} [o.gs=1] bottom-band scale (profile distances are multiplied by gs; small items ~0.36)
 * @param {number} [o.rimH=230] left rim climb height px  @param {number} [o.rimHr=150] right rim climb height px
 * @param {number} [o.rimL=1] left rim gain  @param {number} [o.rimR=0.62] right rim gain
 * @param {number} [o.gbL=1] bottom-band gain at the left edge (ramps to 1 at 75 % of the width)
 * @param {Array<[number,string]>} [o.stops=UNDERLIGHT_STOPS] bottom profile [px above edge, colour]
 * @param {string} [o.slab=UNDERLIGHT_SLAB] body colour  @param {string} [o.rim=UNDERLIGHT_RIM] rim colour
 * @param {HTMLCanvasElement} [o.target] canvas to draw into (else a cached canvas)
 * @param {number} [k=1] backing px per stage px
 * @returns {HTMLCanvasElement} canvas of ceil(w*k) x ceil(h*k) px with style width/height = w/h px
 */
export function underlightTexture(w, h, r, o = {}, k = 1) {
  const { gs = 1, rimH = 230, rimHr = 150, rimL = 1, rimR = 0.62, gbL = 1 } = o;
  const stops = o.stops || UNDERLIGHT_STOPS, slab = o.slab || UNDERLIGHT_SLAB, rim = o.rim || UNDERLIGHT_RIM;
  const key = JSON.stringify([w, h, r, gs, rimH, rimHr, rimL, rimR, gbL, stops, slab, rim, k]);
  if (o.target) {
    if (o.target.dataset.geUnderlight === key) return o.target;
  } else if (_ulCache.has(key)) {
    const c = _ulCache.get(key);
    _ulCache.delete(key); _ulCache.set(key, c); // LRU touch
    return c;
  }
  const W = Math.ceil(w * k), H = Math.ceil(h * k);
  const cv = o.target || newCanvas();
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d');
  const img = g.createImageData(W, H), D = img.data;
  const S = rgbOf(slab), RIM = rgbOf(rim);
  const tab = stops.map(([d, c]) => [d, rgbOf(c)]);
  const under = (d) => {
    if (d <= 0) return tab[0][1];
    for (let i = 1; i < tab.length; i++) {
      if (d <= tab[i][0]) {
        const [d0, c0] = tab[i - 1], [d1, c1] = tab[i], p = (d - d0) / (d1 - d0);
        return [c0[0] + (c1[0] - c0[0]) * p, c0[1] + (c1[1] - c0[1]) * p, c0[2] + (c1[2] - c0[2]) * p];
      }
    }
    return tab[tab.length - 1][1];
  };
  const rimRow = (hB, hMax) => (hB <= 0.2 * hMax ? 1 : Math.max(0, 1 - (hB - 0.2 * hMax) / (0.8 * hMax)));
  for (let py = 0; py < H; py++) {
    const y = (py + 0.5) / k, hB = h - y;
    let inset = 0; // horizontal extent of the rounded rect on this row
    if (y < r) inset = r - Math.sqrt(Math.max(0, r * r - (r - y) * (r - y)));
    else if (y > h - r) inset = r - Math.sqrt(Math.max(0, r * r - (y - (h - r)) ** 2));
    const vL = rimL * rimRow(hB, rimH), vR = rimR * rimRow(hB, rimHr);
    for (let px = 0; px < W; px++) {
      const x = (px + 0.5) / k, dxL = x - inset, dxR = w - inset - x, i4 = (py * W + px) * 4;
      const cov = Math.min(1, Math.max(0, Math.min(dxL, dxR) * k + 0.5));
      if (cov <= 0) { D[i4 + 3] = 0; continue; }
      let yB = h; // bottom edge height in this column (follows the corner arc)
      if (x < r) yB = h - r + Math.sqrt(Math.max(0, r * r - (r - x) * (r - x)));
      else if (x > w - r) yB = h - r + Math.sqrt(Math.max(0, r * r - (x - (w - r)) ** 2));
      let c = under((yB - y) / gs);
      if (gbL < 1) {
        const f = gbL + (1 - gbL) * Math.min(1, x / (0.75 * w));
        c = [S[0] + (c[0] - S[0]) * f, S[1] + (c[1] - S[1]) * f, S[2] + (c[2] - S[2]) * f];
      }
      const a = Math.min(1, (vL > 0 ? vL * underlightRimProfile(dxL) : 0) + (vR > 0 ? vR * underlightRimProfile(dxR) : 0));
      D[i4] = 255 - (255 - c[0]) * (1 - (a * RIM[0]) / 255);
      D[i4 + 1] = 255 - (255 - c[1]) * (1 - (a * RIM[1]) / 255);
      D[i4 + 2] = 255 - (255 - c[2]) * (1 - (a * RIM[2]) / 255);
      D[i4 + 3] = 255 * cov;
    }
  }
  g.putImageData(img, 0, 0);
  cv.style.width = `${w}px`;
  cv.style.height = `${h}px`;
  if (o.target) o.target.dataset.geUnderlight = key;
  else {
    _ulCache.set(key, cv);
    if (_ulCache.size > UL_CACHE_MAX) _ulCache.delete(_ulCache.keys().next().value);
  }
  return cv;
}

/* ======================================================================
 * 2. Edge light for wide light-mode surfaces (s07 light search)
 * ==================================================================== */

/**
 * Light-card hue map over the NORMALISED angle atan2(dx/hw, -dy/hh) (CSS degrees):
 * red at the top centre, yellow at the top-right corner, green down the right edge, blue along
 * the bottom and left. Rows [deg, colour, alpha?]. BT.709 (= EDGE_LIGHT_SOURCE; scene 07 uses
 * the BT.601 literals of the same table).
 */
export const EDGE_CARD_HUES = Object.freeze([
  [10, EDGE_LIGHT_SOURCE.red], [29, EDGE_LIGHT_SOURCE.orange], [41, EDGE_LIGHT_SOURCE.yellow], [58, EDGE_LIGHT_SOURCE.green],
  [98, EDGE_LIGHT_SOURCE.green], [120, EDGE_LIGHT_SOURCE.cyan], [142, EDGE_LIGHT_SOURCE.blue], [328, EDGE_LIGHT_SOURCE.blue],
  [343, EDGE_LIGHT_SOURCE.violet], [356, EDGE_LIGHT_SOURCE.magenta],
]);
/** Chip hover arc relative to its red stop (rotate with `from`); alpha masks the gap (s07 shot A). BT.709. */
export const EDGE_PILL_HUES = Object.freeze([
  [-75, EDGE_LIGHT_SOURCE.blue, 0], [-45, EDGE_LIGHT_SOURCE.blue, 0.5], [-22, '#B47BDB', 0.8], [0, EDGE_LIGHT_SOURCE.red, 1],
  [22, EDGE_LIGHT_SOURCE.orange, 1], [42, EDGE_LIGHT_SOURCE.yellow, 1], [68, EDGE_LIGHT_SOURCE.green, 1], [112, EDGE_LIGHT_SOURCE.green, 1],
  [135, EDGE_LIGHT_SOURCE.cyan, 0.95], [152, EDGE_LIGHT_SOURCE.blue, 0.7], [176, EDGE_LIGHT_SOURCE.blue, 0],
].map(([a, c, al]) => [mod(a, 360), c, al]));

/**
 * Pass presets measured in s07 (stage px; `offset` = outward normal shift, `weight(f)` = per-pass
 * brightness along the comet, f 0 tail -> 1 head; clip 'inside'|'outside' needs a closed shape).
 * - halo: soft-card halo behind the card (red top 50 % at ~17 px, blue tail 50 % at ~35 px).
 * - front: inner bleed + crisp rim drawn ON TOP of the card body.
 * - phoneCard: comet over a small card inside the phone (shot C).
 * - chip: full-ring hover glow on a pill chip (shot A; use EDGE_PILL_HUES + spread).
 * Multiply alpha by your own gain curves (the scene's halo gain calms from 1.45 to 0.15).
 */
export const EDGE_PASSES = Object.freeze({
  halo: [
    { width: 40, offset: 26, blur: 34, alpha: 0.9, weight: (f) => 1 - 0.85 * smoothstep(0.3, 0.85, f) },
    { width: 16, offset: 8, blur: 11, alpha: 0.7 },
    { width: 5, offset: 1.5, blur: 3, alpha: 0.8, weight: (f) => 0.35 + 0.65 * smoothstep(0.3, 1, f) },
  ],
  front: [
    { width: 26, offset: -9, blur: 10, alpha: 0.32, clip: 'inside' },
    { width: 2.6, blur: 0.5, alpha: 0.85, weight: (f) => 0.3 + 0.7 * smoothstep(0.2, 1, f) },
  ],
  phoneCard: [
    { width: 24, offset: 14, blur: 22, alpha: 0.5, weight: (f) => 0.7 + 0.3 * f },
    { width: 10, offset: 5, blur: 9, alpha: 0.55 },
    { width: 3.5, offset: 1, blur: 2.2, alpha: 0.8, weight: (f) => 0.45 + 0.55 * f },
  ],
  chip: [
    { width: 16, offset: 12, blur: 18, alpha: 0.3 },
    { width: 7, offset: 3, blur: 4.5, alpha: 0.42 },
    { width: 3, offset: 0.5, blur: 1.2, alpha: 0.5 },
  ],
});

/**
 * Hue LUT over a table [[deg, colour, alpha?], ...] (any order, wraps at 360): 360 entries of
 * [r, g, b, a] (0..255 rgb, 0..1 alpha), OKLab-mixed between rows.
 * @param {Array<Array>} table @returns {number[][]}
 */
export function buildHueLut(table) {
  const rows = [...table].sort((a, b) => a[0] - b[0]).map((r) => [r[0], r[1], r[2] ?? 1]);
  const first = rows[0], last = rows[rows.length - 1];
  const ext = [[last[0] - 360, last[1], last[2]], ...rows, [first[0] + 360, first[1], first[2]]];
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

/**
 * Comet samples between tail and head (arc px) for createEdgeLight: the tail fades in over
 * `tailFade` of the length, the head over `headFade` px.
 * @param {number} tail @param {number} head
 * @param {{step?:number, tailFade?:number, headFade?:number, gain?:number}} [o]
 * @returns {{s:number, f:number, a:number}[]}
 */
export function edgeSamples(tail, head, o = {}) {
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

/**
 * Uniform samples round a whole closed path (hover rings, lingering rims).
 * @param {PathSampler} path @param {number} [a=1] alpha @param {number} [step=2] @param {number} [s0=0] @param {number} [s1=path.length]
 */
export function edgeRingSamples(path, a = 1, step = 2, s0 = 0, s1 = path.length) {
  const out = [];
  for (let s = s0; s < s1; s += step) out.push({ s, f: 1, a: typeof a === 'function' ? a(s) : a });
  out.push({ s: s1, f: 1, a: typeof a === 'function' ? a(s1) : a });
  return out;
}

const _scratch = new WeakMap();
/** Per-target scratch canvas sized to the target canvas (size depends only on the target). */
function targetScratch(ctx) {
  let s = _scratch.get(ctx);
  if (!s) { const c = newCanvas(); s = { c, g: c.getContext('2d') }; _scratch.set(ctx, s); }
  const W = ctx.canvas.width, H = ctx.canvas.height;
  if (s.c.width !== W || s.c.height !== H) { s.c.width = W; s.c.height = H; }
  return s;
}

/**
 * Light-surface edge light for wide cards and chips (s07): a fixed hue map over the
 * NORMALISED angle atan2(dx/hw, -dy/hh) revealed by a moving comet. On a wide card this puts
 * red at the top centre, yellow at the top-right corner and green down the right edge as the
 * film does (a plain centre angle puts yellow far too early). Each pass strokes the comet
 * offset along the outward normal (the film's halos peak just outside the edge and fall to
 * 50 % 17-35 px out), blurs it, optionally clips it inside/outside the shape, and weights it
 * along the comet (head- or tail-heavy).
 *
 * Draws in the context's CURRENT transform (stage px -> device px) times an optional extra
 * `matrix` (a camera): strokes are rasterised in device px, so widths/blurs scale with zoom.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} o
 * @param {PathSampler} [o.path] clockwise path (default: roundedRectPath from rect, start top-left)
 * @param {{x:number,y:number,w:number,h:number,r?:number}} [o.rect] rounded rect geometry (r default h/2)
 * @param {{cx:number,cy:number,hw:number,hh:number}} [o.frame] hue-map frame (default: rect or path bbox)
 * @param {Array<Array>} [o.hues=EDGE_CARD_HUES] hue table (normalised degrees) or o.lut (buildHueLut output)
 * @param {Array<object>} [o.passes=EDGE_PASSES.halo] [{width, offset?, blur, alpha, weight?(f), clip?}]
 * @param {Path2D} [o.shape] closed shape for clipped passes (default path.toPath2D())
 * @param {string} [o.composite='source-over'] composite op for the passes
 * @param {number} [o.step=2] path sampling step when built from rect
 * @returns {{path:PathSampler, shape:Path2D, lut:number[][], setRect:(rect:object)=>void,
 *   render:(state:object)=>void}}
 *   state: {samples} or {head, tail, tailFade?, headFade?, gain?} in arc px; from (deg, rotates the
 *   hue map), spread (< 1 compresses the map around its 0 stop), alpha, passes (override),
 *   matrix [a,b,c,d,e,f] (extra transform), rect (re-build geometry, cached by value)
 */
export function createEdgeLight(ctx, o = {}) {
  const lut = o.lut || buildHueLut(o.hues || EDGE_CARD_HUES);
  const step = o.step ?? 2;
  let path = o.path || null, shape = o.shape || null, frame = o.frame || null, rectKey = '';
  function setRect(rect) {
    const key = `${rect.x},${rect.y},${rect.w},${rect.h},${rect.r ?? rect.h / 2}`;
    if (key === rectKey) return;
    rectKey = key;
    const r = Math.min(rect.r ?? rect.h / 2, rect.w / 2, rect.h / 2);
    path = roundedRectPath(rect.x, rect.y, rect.w, rect.h, r, { start: 'top-left', step });
    shape = path.toPath2D();
    frame = { cx: rect.x + rect.w / 2, cy: rect.y + rect.h / 2, hw: rect.w / 2, hh: rect.h / 2 };
  }
  if (o.rect) setRect(o.rect);
  if (!path) throw new Error('energy-fx: createEdgeLight needs path or rect');
  if (!shape && path.closed) shape = path.toPath2D();
  if (!frame) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of path.points) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    frame = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, hw: (x1 - x0) / 2 || 1, hh: (y1 - y0) / 2 || 1 };
  }
  const api = {
    get path() { return path; },
    get shape() { return shape; },
    lut,
    setRect,
    render(state = {}) {
      if (state.rect) setRect(state.rect);
      const samples = state.samples || (state.head !== undefined ? edgeSamples(state.tail ?? state.head - (state.length || 0), state.head, state) : null);
      if (!samples || samples.length < 2) return;
      const F = state.frame || frame, from = state.from || 0, spread = state.spread;
      let D = ctx.getTransform();
      if (state.matrix) D = D.multiply(new DOMMatrix(state.matrix));
      const sc = Math.hypot(D.a, D.b) || 1;
      const base = [];
      for (const q of samples) {
        const p = path.pointAt(q.s);
        let rel = mod((Math.atan2((p.x - F.cx) / F.hw, -(p.y - F.cy) / F.hh) * 180) / Math.PI - from + 180, 360) - 180;
        if (spread) rel = clamp(rel / spread, -180, 180);
        const col = lut[mod(Math.round(rel), 360)];
        base.push({ x: p.x, y: p.y, nx: p.nx, ny: p.ny, a: q.a * col[3], col, f: q.f });
      }
      const W = ctx.canvas.width, H = ctx.canvas.height, S = targetScratch(ctx), sg = S.g;
      for (const ps of state.passes || o.passes || EDGE_PASSES.halo) {
        const off = ps.offset || 0, pts = [];
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const b of base) {
          const px = b.x + b.nx * off, py = b.y + b.ny * off;
          const X = D.a * px + D.c * py + D.e, Y = D.b * px + D.d * py + D.f;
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
        ctx.save();
        if (ps.clip && shape) {
          ctx.setTransform(D);
          if (ps.clip === 'inside') ctx.clip(shape);
          else { const p2 = new Path2D(); p2.rect(-1e5, -1e5, 3e5, 3e5); p2.addPath(shape); ctx.clip(p2, 'evenodd'); }
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = o.composite || 'source-over';
        ctx.globalAlpha = clamp(ps.alpha * (state.alpha ?? 1));
        if (ps.blur > 0) ctx.filter = `blur(${(ps.blur * sc).toFixed(2)}px)`;
        ctx.drawImage(S.c, bx, by, bw, bh, bx, by, bw, bh);
        ctx.restore();
      }
    },
  };
  return api;
}

/* ======================================================================
 * 3. Colour fields (s02 brand C)
 * ==================================================================== */

/**
 * Hue LUT for colour fields: RGB bytes at `res` steps per degree over 0..360 of a stop table.
 * @param {Array<[number,string]>|string} [stops='cmark'] table or CONIC_STOPS key
 * @param {number} [res=10] entries per degree (10 = 0.1 deg, scene 02)
 * @returns {Uint8Array & {res:number}}
 */
export function buildFieldLut(stops = 'cmark', res = 10) {
  const table = typeof stops === 'string' ? CONIC_STOPS[stops] : stops;
  const n = 360 * res, out = new Uint8Array(n * 3);
  for (let i = 0; i < n; i++) {
    const c = parseColor(sampleStops(table, i / res));
    out[i * 3] = c[0]; out[i * 3 + 1] = c[1]; out[i * 3 + 2] = c[2];
  }
  out.res = res;
  return out;
}

/**
 * Low-resolution per-pixel hue field. fn(x, y) returns a LUT position in degrees (wrapped to
 * 0..360) for a stage point; the field is evaluated at 1/divisor resolution over the area plus
 * `pad` (so later blurs never pull in the frame edge), then drawn back with high-quality
 * smoothing. Fields are smooth: crisp edges come from the mask you colour with apply()
 * (source-in onto an existing alpha mask), never from the field itself.
 *
 * @param {object} [o]
 * @param {number} [o.x=0] @param {number} [o.y=0] @param {number} [o.width=1920] @param {number} [o.height=1080] area (stage px)
 * @param {number} [o.pad=240] extra stage px evaluated round the area
 * @param {number} [o.divisor=6] stage px per field pixel
 * @param {Uint8Array} [o.lut] buildFieldLut() output (default the C stop table)
 * @returns {{canvas:HTMLCanvasElement, w:number, h:number, rect:{x:number,y:number,w:number,h:number},
 *   paint:(fn:(x:number,y:number)=>number, lut?:Uint8Array)=>void,
 *   apply:(g:CanvasRenderingContext2D, op?:string)=>void, draw:(g:CanvasRenderingContext2D, alpha?:number, op?:string)=>void}}
 */
export function createColorField(o = {}) {
  const X = o.x ?? 0, Y = o.y ?? 0, AW = o.width ?? 1920, AH = o.height ?? 1080, pad = o.pad ?? 240, div = o.divisor ?? 6;
  const rect = { x: X - pad, y: Y - pad, w: AW + 2 * pad, h: AH + 2 * pad };
  const w = Math.max(1, Math.ceil(rect.w / div)), h = Math.max(1, Math.ceil(rect.h / div));
  const canvas = newCanvas(w, h), g = canvas.getContext('2d');
  const img = g.createImageData(w, h);
  let lutDefault = o.lut || null;
  const field = {
    canvas, w, h, rect,
    paint(fn, lut) {
      lut = lut || lutDefault || (lutDefault = buildFieldLut('cmark'));
      const res = lut.res || 10, n = 360 * res, d = img.data, sx = rect.w / w, sy = rect.h / h;
      let off = 0;
      for (let j = 0; j < h; j++) {
        const y = rect.y + (j + 0.5) * sy;
        for (let i = 0; i < w; i++) {
          const x = rect.x + (i + 0.5) * sx;
          let u = fn(x, y) % 360;
          if (u < 0) u += 360;
          const li = Math.min(n - 1, (u * res) | 0) * 3;
          d[off] = lut[li]; d[off + 1] = lut[li + 1]; d[off + 2] = lut[li + 2]; d[off + 3] = 255;
          off += 4;
        }
      }
      g.putImageData(img, 0, 0);
    },
    /** Colour the existing alpha of g (stage-space transform) with the field: source-in by default. */
    apply(tg, op = 'source-in') { field.draw(tg, 1, op); },
    /** Draw the upscaled field into g with an alpha and composite op. */
    draw(tg, alpha = 1, op = 'source-over') {
      tg.save();
      tg.globalCompositeOperation = op;
      tg.globalAlpha = alpha;
      tg.imageSmoothingEnabled = true;
      tg.imageSmoothingQuality = 'high';
      tg.drawImage(canvas, rect.x, rect.y, rect.w, rect.h);
      tg.restore();
    },
  };
  return field;
}

/** Paint a field (function form of field.paint). */
export const paintField = (field, fn, lut) => field.paint(fn, lut);
/** Colour the alpha of g with a field via source-in (function form of field.apply). */
export const applyField = (field, g, op = 'source-in') => field.apply(g, op);
/**
 * One-shot: create and paint a field. @param {(x:number,y:number)=>number} fn
 * @param {Uint8Array} [lut] @param {number} [divisor=6] @param {object} [o] createColorField options
 */
export function colorField(fn, lut, divisor = 6, o = {}) {
  const f = createColorField({ ...o, divisor, lut });
  f.paint(fn, lut);
  return f;
}

/* ======================================================================
 * 4. Gradient icons (J2: s02 E9 / s09 parade)
 * ==================================================================== */

/**
 * Build one blurred colour field in icon-local coordinates (rendered ONCE; drift moves it).
 * spec: { base?: colour, conic?: {cx, cy, from, stops}, blobs?: [{x, y, r, rx?, ry?, c, a?}],
 *         blur (px), extra? (more padding) }. Colours are used as given (pass BT.709 values).
 * @returns {{canvas:HTMLCanvasElement, pad:number, w:number, h:number}}
 */
export function makeIconField(w, h, S, spec) {
  const pad = Math.ceil(spec.blur * 3 + 40 + (spec.extra || 0));
  const W = Math.ceil((w + pad * 2) * S), H = Math.ceil((h + pad * 2) * S);
  const raw = newCanvas(W, H), g = raw.getContext('2d');
  g.setTransform(S, 0, 0, S, pad * S, pad * S);
  if (spec.base) { g.fillStyle = spec.base; g.fillRect(-pad, -pad, w + pad * 2, h + pad * 2); }
  if (spec.conic) {
    const { cx, cy, from = 0, stops } = spec.conic;
    const table = typeof stops === 'string' ? CONIC_STOPS[stops] : stops;
    const cg = g.createConicGradient(((from - 90) * Math.PI) / 180, cx, cy);
    for (const [d, c] of table) cg.addColorStop(clamp(d / 360), c);
    g.fillStyle = cg;
    g.fillRect(-pad, -pad, w + pad * 2, h + pad * 2);
  }
  for (const b of spec.blobs || []) {
    const rx = b.rx ?? b.r, ry = b.ry ?? b.r;
    g.save();
    g.translate(b.x, b.y);
    g.scale(1, ry / rx);
    g.globalAlpha = b.a ?? 1;
    g.fillStyle = b.c;
    g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill();
    g.restore();
  }
  const out = newCanvas(W, H), o = out.getContext('2d');
  o.filter = `blur(${spec.blur * S}px)`;
  o.drawImage(raw, 0, 0);
  raw.width = raw.height = 0;
  return { canvas: out, pad, w, h };
}

/**
 * Paint a field clipped by a crisp silhouette. tf = {dx, dy, rot (deg), cx, cy} moves the
 * pre-blurred field (blur commutes with translation/rotation, so drift stays cheap).
 */
export function paintSoft(g, path, field, tf = null, alpha = 1) {
  g.save();
  g.clip(toPath2D(path));
  g.globalAlpha = alpha;
  if (tf) {
    g.translate((tf.cx || 0) + (tf.dx || 0), (tf.cy || 0) + (tf.dy || 0));
    if (tf.rot) g.rotate((tf.rot * Math.PI) / 180);
    g.translate(-(tf.cx || 0), -(tf.cy || 0));
  }
  g.drawImage(field.canvas, -field.pad, -field.pad, field.w + field.pad * 2, field.h + field.pad * 2);
  g.restore();
}

/** Directional (axis) blur by down/up-sampling: cheap, deterministic, good for short entry smears. */
function axisBlur(src, sx, sy, bufs) {
  const kx = Math.max(1, sx * 2), ky = Math.max(1, sy * 2);
  const ex = Math.ceil(sx * 3), ey = Math.ceil(sy * 3);
  const TW = src.width + ex * 2, TH = src.height + ey * 2;
  const dw = Math.max(1, Math.round(TW / kx)), dh = Math.max(1, Math.round(TH / ky));
  const { small, temp } = bufs;
  if (small.width !== dw || small.height !== dh) { small.width = dw; small.height = dh; }
  const sg = small.getContext('2d');
  sg.setTransform(1, 0, 0, 1, 0, 0);
  sg.clearRect(0, 0, dw, dh);
  sg.imageSmoothingEnabled = true; sg.imageSmoothingQuality = 'high';
  sg.drawImage(src, ex * (dw / TW), ey * (dh / TH), src.width * (dw / TW), src.height * (dh / TH));
  if (temp.width !== TW || temp.height !== TH) { temp.width = TW; temp.height = TH; }
  const tg = temp.getContext('2d');
  tg.setTransform(1, 0, 0, 1, 0, 0);
  tg.clearRect(0, 0, TW, TH);
  tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = 'high';
  tg.drawImage(small, 0, 0, TW, TH);
  return { canvas: temp, ex, ey, TW, TH };
}

/**
 * Gradient icon (J2): blurred colour fields clipped by a crisp Path2D (interior soft, outer
 * edge sharp), depth from an offset flat back layer (never a shadow), pure-white cut-outs,
 * drift by moving the pre-blurred field, and feathered sub-part masks so one part can arrive
 * with a directional smear while the rest of the icon is already in place.
 *
 * Simple form (one field): { w, h, path, field: {base, blobs, conic, blur}, back?: {path, color},
 *   cuts?: [{path, color?='#FFFFFF', stroke?: width}], parts?, drift? }.
 * Full form (several fields, own painter): { w, h, fields: {name: spec}, shapes: {name: path} | () => {...},
 *   paint(g, F, ph, P, helpers), parts?, drift? } where helpers = {soft: paintSoft, flat}.
 * Paths are Path2D, SVG path data strings or PathSamplers, in icon-local px (0,0 = top-left).
 *
 * @param {object} o
 * @param {number} o.w @param {number} o.h icon rest size (icon-local px)
 * @param {number} [o.scale=1.5] backing px per icon px (raise it when the icon is drawn scaled up)
 * @param {number} [o.margin=24] canvas margin round the icon (icon px)
 * @param {Array<{region:Path2D|string|Function, feather?:number, behind?:boolean}>} [o.parts]
 *   sub-part masks (region blurred by `feather` px, default 16); behind = drawn under the body
 * @param {(ph:object)=>Object<string,{dx?:number,dy?:number,rot?:number,cx?:number,cy?:number}>} [o.drift]
 *   field transforms per phase object (simple form: key 'main'); the render cache is keyed by ph
 * @returns {{render:(ph?:object)=>{full:HTMLCanvasElement, main:HTMLCanvasElement, parts:HTMLCanvasElement[], M:number},
 *   draw:(ctx:CanvasRenderingContext2D, st:{cx:number, cy:number, s?:number, rot?:number, alpha?:number, ph?:object,
 *   parts?:Array<{dx?:number, dy?:number, sx?:number, sy?:number}>})=>void, w:number, h:number}}
 *   draw(): cx/cy = stage centre, s = scale, rot = degrees; parts[i] = slide (dx, dy icon px) and
 *   directional blur sigmas (sx, sy icon px) of sub-part i
 */
export function createGradientIcon(o) {
  const w = o.w, h = o.h, S = o.scale ?? 1.5, M = o.margin ?? 24;
  const simple = !o.paint;
  const specs = simple ? { main: o.field } : o.fields;
  const fields = {};
  for (const [k, f] of Object.entries(specs)) fields[k] = makeIconField(w, h, S, f);
  let P;
  if (simple) {
    P = { main: toPath2D(o.path), back: o.back ? toPath2D(o.back.path) : null, cuts: (o.cuts || []).map((c) => ({ ...c, path: toPath2D(c.path) })) };
  } else {
    const raw = typeof o.shapes === 'function' ? o.shapes() : o.shapes || {};
    P = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, toPath2D(v)]));
  }
  const flat = (g, path, colour) => { g.fillStyle = colour; g.fill(toPath2D(path)); };
  const paint = simple
    ? (g, F, ph, PP) => {
      const tf = o.drift ? (o.drift(ph) || {}).main : null;
      if (PP.back) {
        g.save();
        g.translate(o.back.dx || 0, o.back.dy || 0);
        flat(g, PP.back, o.back.color || mixOklab(o.field.base || '#3286FF', '#0A1631', 0.14));
        g.restore();
      }
      paintSoft(g, PP.main, F.main, tf);
      for (const c of PP.cuts) {
        g.save();
        if (c.stroke) {
          g.strokeStyle = c.color || '#FFFFFF'; g.lineWidth = c.stroke; g.lineCap = 'round'; g.lineJoin = 'round';
          g.stroke(c.path);
        } else flat(g, c.path, c.color || '#FFFFFF');
        g.restore();
      }
    }
    : (g, F, ph, PP) => o.paint(g, F, ph, PP, { soft: paintSoft, flat, drift: o.drift ? o.drift(ph) || {} : {} });
  const W = Math.ceil((w + M * 2) * S), H = Math.ceil((h + M * 2) * S);
  const regions = (o.parts || []).map((p) => toPath2D(typeof p.region === 'function' ? p.region() : p.region));
  const masks = regions.map((r, i) => {
    const c = newCanvas(W, H), g = c.getContext('2d');
    const fe = o.parts[i].feather ?? 16;
    g.filter = fe > 0 ? `blur(${fe * S}px)` : 'none';
    g.setTransform(S, 0, 0, S, M * S, M * S);
    g.fillStyle = '#000';
    g.fill(r);
    return c;
  });
  const cv = { full: newCanvas(W, H), main: newCanvas(W, H), parts: regions.map(() => newCanvas(W, H)), M };
  const bufs = { small: newCanvas(), temp: newCanvas() };
  let cacheKey = null;

  function render(ph = {}) {
    const key = o.drift ? JSON.stringify(ph) : 'static';
    if (cacheKey === key) return cv;
    const fg = cv.full.getContext('2d');
    fg.setTransform(1, 0, 0, 1, 0, 0);
    fg.clearRect(0, 0, W, H);
    fg.setTransform(S, 0, 0, S, M * S, M * S);
    paint(fg, fields, ph, P);
    if (regions.length) {
      const mg = cv.main.getContext('2d');
      mg.setTransform(1, 0, 0, 1, 0, 0);
      mg.globalCompositeOperation = 'copy';
      mg.drawImage(cv.full, 0, 0);
      mg.globalCompositeOperation = 'destination-out';
      for (const m of masks) mg.drawImage(m, 0, 0);
      mg.globalCompositeOperation = 'source-over';
      masks.forEach((m, i) => {
        const pg = cv.parts[i].getContext('2d');
        pg.setTransform(1, 0, 0, 1, 0, 0);
        pg.globalCompositeOperation = 'copy';
        pg.drawImage(cv.full, 0, 0);
        pg.globalCompositeOperation = 'destination-in';
        pg.drawImage(m, 0, 0);
        pg.globalCompositeOperation = 'source-over';
      });
    }
    cacheKey = key;
    return cv;
  }

  function draw(ctx, st) {
    const c = render(st.ph || {});
    ctx.save();
    ctx.globalAlpha *= st.alpha ?? 1;
    ctx.translate(st.cx, st.cy);
    if (st.rot) ctx.rotate((st.rot * Math.PI) / 180);
    ctx.scale(st.s ?? 1, st.s ?? 1);
    ctx.translate(-w / 2, -h / 2);
    const ps = st.parts || [];
    const active = ps.some((p) => p && (Math.abs(p.dx || 0) + Math.abs(p.dy || 0) > 0.05 || (p.sx || 0) + (p.sy || 0) > 0.15));
    if (!active || !regions.length) ctx.drawImage(c.full, -M, -M, w + 2 * M, h + 2 * M);
    else {
      const drawPart = (i) => {
        const p = ps[i] || {}, dx = p.dx || 0, dy = p.dy || 0, sx = p.sx || 0, sy = p.sy || 0;
        if (sx + sy <= 0.15) { ctx.drawImage(c.parts[i], -M + dx, -M + dy, w + 2 * M, h + 2 * M); return; }
        const r = axisBlur(c.parts[i], sx * S, sy * S, bufs);
        ctx.drawImage(r.canvas, 0, 0, r.TW, r.TH, -M - r.ex / S + dx, -M - r.ey / S + dy, r.TW / S, r.TH / S);
      };
      const idx = regions.map((_, i) => i);
      idx.filter((i) => o.parts[i].behind).forEach(drawPart);
      ctx.drawImage(c.main, -M, -M, w + 2 * M, h + 2 * M);
      idx.filter((i) => !o.parts[i].behind).forEach(drawPart);
    }
    ctx.restore();
  }

  return { w, h, render, draw, fields, paths: P };
}

const circleD = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const rrectD = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;

/**
 * Ten generic gradient-icon objects on a 100 x 100 grid (from the gallery J2 specimen; colours
 * from SPECTRUM, BT.709). Use with gradientIconPreset(name).
 * Rows: d (silhouette), back (offset back layer), base, blobs [[x, y, r, colour]], cuts.
 * Every preset is one two-colour ramp (base plus blobs of a single second colour) and a plain
 * object silhouette: no product-icon forms (no teardrop map pin with a ring hole, no play
 * triangle, no folded-corner document page) and no four-colour plateau layouts. All sub-paths
 * of a silhouette share one winding, so the nonzero fill is their union.
 */
export const GRADIENT_ICON_PRESETS = Object.freeze({
  chat: { d: 'M24 16h52a14 14 0 0 1 14 14v32a14 14 0 0 1-14 14H48L30 90V76h-6a14 14 0 0 1-14-14V30a14 14 0 0 1 14-14Z', back: 'M34 8h46a12 12 0 0 1 12 12v24h-6V22a8 8 0 0 0-8-8H34Z', base: SPECTRUM.blue, blobs: [[82, 28, 36, SPECTRUM.teal]] },
  cloud: { d: 'M30 78a20 20 0 0 1-3-39.8A26 26 0 0 1 77 36a21 21 0 0 1-2 42Z', base: SPECTRUM.sky, blobs: [[80, 76, 36, SPECTRUM.periwinkle]] },
  envelope: { d: 'M18 22h64a10 10 0 0 1 10 10v38a10 10 0 0 1-10 10H18A10 10 0 0 1 8 70V32a10 10 0 0 1 10-10Z', base: SPECTRUM.orange, blobs: [[14, 24, 38, SPECTRUM.yellow]], cuts: [{ path: 'M18 34 50 57 82 34', stroke: 8 }] },
  // push pin: solid round head on a tapered needle (no hole)
  pin: { d: `${circleD(50, 34, 26)}M45.5 56 48.6 92a1.4 1.4 0 0 0 2.8 0L54.5 56Z`, base: SPECTRUM.magenta, blobs: [[78, 58, 34, SPECTRUM.violet]] },
  // two beamed eighth notes; stems end inside their heads and start inside the beam
  note: { d: 'M15.02 88.24A14 10 -22 1 0 40.98 77.76A14 10 -22 1 0 15.02 88.24ZM61.02 80.24A14 10 -22 1 0 86.98 69.76A14 10 -22 1 0 61.02 80.24ZM33 22V83H40V22ZM79 15V75H86V15ZM33 19V31L86 23V11Z', base: SPECTRUM.teal, blobs: [[84, 12, 36, SPECTRUM.green]] },
  house: { d: 'M44 12a10 10 0 0 1 12 0l30 23a8 8 0 0 1 3 6v39a8 8 0 0 1-8 8H19a8 8 0 0 1-8-8V41a8 8 0 0 1 3-6Z', base: SPECTRUM.yellow, blobs: [[50, 8, 34, SPECTRUM.orange]], cuts: [{ path: rrectD(41, 56, 18, 32, 5) }] },
  calendar: { d: 'M22 18h56a12 12 0 0 1 12 12v48a12 12 0 0 1-12 12H22a12 12 0 0 1-12-12V30a12 12 0 0 1 12-12Z', base: SPECTRUM.periwinkle, blobs: [[86, 20, 36, SPECTRUM.violet]], cuts: [{ path: 'M10 34h80v6H10Z' }, { path: [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => circleD(32 + c * 18, 52 + r * 13, 4.2))).join('') }] },
  picture: { d: 'M20 16h60a12 12 0 0 1 12 12v44a12 12 0 0 1-12 12H20A12 12 0 0 1 8 72V28a12 12 0 0 1 12-12Z', base: SPECTRUM.teal, blobs: [[86, 22, 34, SPECTRUM.sky]], cuts: [{ path: circleD(66, 36, 7) }, { path: 'M16 76 38 48 54 66 64 56 84 76Z' }] },
  heart: { d: 'M50 88C34 77 10 60 10 36a20 20 0 0 1 40-6 20 20 0 0 1 40 6c0 24-24 41-40 52Z', base: SPECTRUM.pink, blobs: [[18, 22, 34, SPECTRUM.magenta]] },
  // clipboard: board with a clip tab behind its top edge, two white bars
  clipboard: { d: rrectD(16, 14, 68, 82, 10), back: rrectD(34, 4, 32, 24, 8), base: SPECTRUM.periwinkle, blobs: [[82, 92, 36, SPECTRUM.violet]], cuts: [{ path: rrectD(30, 50, 40, 7, 3.5) }, { path: rrectD(30, 66, 28, 7, 3.5) }] },
});

/**
 * createGradientIcon options for a preset (100 x 100 icon px; draw with s = size / 100).
 * @param {string} name key of GRADIENT_ICON_PRESETS
 * @param {{blur?:number, scale?:number, parts?:Array, drift?:Function}} [o] blur default 11 (gallery)
 */
export function gradientIconPreset(name, o = {}) {
  const p = GRADIENT_ICON_PRESETS[name];
  if (!p) throw new Error(`energy-fx: unknown gradient icon "${name}"`);
  return {
    w: 100, h: 100, scale: o.scale ?? 3, margin: 12,
    path: p.d,
    field: { base: p.base, blobs: p.blobs.map(([x, y, r, c]) => ({ x, y, r, c })), blur: o.blur ?? 11 },
    back: p.back ? { path: p.back, color: mixOklab(p.base, '#0A1631', 0.14) } : null,
    cuts: p.cuts || [],
    parts: o.parts, drift: o.drift,
  };
}

/* ======================================================================
 * 5. dp device placement (s08 lavender voice)
 * ==================================================================== */

/**
 * Device geometry in dp (1 dp = 1 CSS px inside the device element), E02 proportions:
 * aspect .459, outer radius .105 w, screen radius .083 w, bezel .025 w.
 */
export const DEVICE_DP = Object.freeze({
  w: 434, h: 945.5, r: 45.6, bezel: 10.85,
  screen: Object.freeze({ x: 10.85, y: 10.85, w: 412.3, h: 923.8, r: 36 }),
});

/**
 * CSS transform that places a dp-sized element: its local point (ox, oy) lands on stage (X, Y),
 * then perspective P, rotateX rx, rotateY ry and uniform scale s act about that point. Choose
 * (ox, oy) on the edge that stays fixed in the footage (top edge for a tilt-back, button row or
 * bottom edge for a settle), then every tilt-settle keeps that edge put.
 * @param {{X:number, Y:number, s?:number, ox?:number, oy?:number, rx?:number, ry?:number, P?:number}} o
 * @returns {{transform:string, origin:string}}
 */
export function deviceTransform({ X, Y, s = 1, ox = DEVICE_DP.w / 2, oy = DEVICE_DP.h / 2, rx = 0, ry = 0, P = 2000 }) {
  const f = (v) => `${v.toFixed(2)}px`;
  const tilt = rx || ry ? ` perspective(${P}px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)` : '';
  return { transform: `translate(${f(X - ox)}, ${f(Y - oy)})${tilt} scale(${s.toFixed(5)})`, origin: `${ox}px ${oy}px` };
}

/**
 * Apply deviceTransform to an element (absolutely positioned at left 0 / top 0 of the stage).
 * Bottom-anchored placement: Y = bottom - (DEVICE_DP.h - oy) * s.
 * @param {HTMLElement} el @param {object} o see deviceTransform
 */
export function placeDevice(el, o) {
  const d = deviceTransform(o);
  el.style.transformOrigin = d.origin;
  el.style.transform = d.transform;
  return d;
}

/**
 * Build a dp device (shell, rounded clipped screen, overlay) with inline styles, so it works
 * without scene CSS. Put your screen content into `.screen` in dp.
 * @param {HTMLElement} parent
 * @param {{shell?:string, screen?:string, className?:string}} [o] shell default '#ECF1F5', screen '#FFFFFF'
 * @returns {{el:HTMLElement, shell:HTMLElement, screen:HTMLElement, over:HTMLElement}}
 */
export function createDeviceDP(parent, o = {}) {
  const D = DEVICE_DP, s = D.screen;
  const mk = (css, cls) => { const e = document.createElement('div'); if (cls) e.className = cls; e.style.cssText = css; return e; };
  const el = mk(`position:absolute;left:0;top:0;width:${D.w}px;height:${D.h}px`, o.className || 'ge-device-dp');
  const shell = mk(`position:absolute;inset:0;border-radius:${D.r}px;background:${o.shell || '#ECF1F5'}`);
  const screen = mk(`position:absolute;left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px;border-radius:${s.r}px;overflow:hidden;background:${o.screen || '#FFFFFF'};isolation:isolate;clip-path:inset(0 round ${s.r}px)`);
  const over = mk('position:absolute;inset:0;pointer-events:none');
  el.append(shell, screen, over);
  parent.append(el);
  return { el, shell, screen, over };
}

/* ======================================================================
 * 7. Comet cross-section (s01, measured) — before 6 because the stadium light uses it
 * ==================================================================== */

/**
 * Comet cross-section fitted to 658 measured s01 profiles (rms 4.3 levels), d = px from the
 * centreline, positive OUTSIDE the shape:
 *   I(d) = H(x) + r1 G(x, outer0) S(x) + r2 G(x, outer1) S(x) + ri G(x, inner) (1 - S(x)),
 *   x = d - offset, H = sum core[i][0] G(x, core[i][1]), S = logistic(x / edge), G(x, s) = exp(-x^2 / 2s^2).
 * The core is symmetric; the bloom is outward only (crisp inner edge); a soft wash fills inwards.
 * glow = typical strengths (medians of the nonzero fitted bins; the scene fits them per 20 px
 * arc bin per 0.05 s, range r1 0.04-2.2, r2 0.04-0.9, ri 0.07-1.2). Colours are normalised so
 * the profile MAXIMUM equals the comet colour (the measured LUT stores the peak).
 */
export const COMET_SECTION_S01 = Object.freeze({
  core: Object.freeze([[0.494, 2.247], [0.503, 7.903], [0.003, 80.0]]),
  outer: Object.freeze([22.118, 60.653]),
  inner: 34.1,
  edge: 1.495,
  offset: 0.14,
  glow: Object.freeze({ r1: 0.83, r2: 0.14, ri: 0.31 }),
});

/**
 * Evaluate a measured comet cross-section.
 * @param {object} [section=COMET_SECTION_S01]
 * @param {{r1?:number, r2?:number, ri?:number}} [glow] strengths (default section.glow)
 * @returns {{raw:(d:number)=>number, at:(d:number)=>number, peak:number, peakAt:number,
 *   terms:(d:number)=>{core:number, outer1:number, outer2:number, inner:number}, glow:object, section:object}}
 *   at(d) is peak-normalised (max 1); raw(d) is unnormalised (core sum ~1 at d = offset)
 */
export function cometSection(section = COMET_SECTION_S01, glow = section.glow) {
  const g = { r1: 0.83, r2: 0.14, ri: 0.31, ...section.glow, ...glow };
  const terms = (d) => {
    const x = d - section.offset, S = 1 / (1 + Math.exp(-x / section.edge));
    let core = 0;
    for (const [wt, sg] of section.core) core += wt * gauss(x, sg);
    return { core, outer1: g.r1 * gauss(x, section.outer[0]) * S, outer2: g.r2 * gauss(x, section.outer[1]) * S, inner: g.ri * gauss(x, section.inner) * (1 - S) };
  };
  const raw = (d) => { const t = terms(d); return t.core + t.outer1 + t.outer2 + t.inner; };
  let peak = 0, peakAt = 0;
  for (let d = -12; d <= 16; d += 0.05) { const v = raw(d); if (v > peak) { peak = v; peakAt = d; } }
  return { raw, at: (d) => raw(d) / peak, peak, peakAt, terms, glow: g, section };
}

/**
 * A section with every width multiplied by k (smaller pills / UI scale). Strengths are unchanged.
 * @param {object} section @param {number} k
 */
export function scaleSection(section, k) {
  return {
    ...section,
    core: section.core.map(([wt, sg]) => [wt, sg * k]),
    outer: section.outer.map((sg) => sg * k),
    inner: section.inner * k, edge: section.edge * k, offset: section.offset * k,
  };
}

/**
 * Gaussian terms of a section as stroke passes: [{sigma, amp, side}] with amp peak-normalised.
 * side: 'both' (core), 'outside' (bloom), 'inside' (wash). Terms below `minAmp` are dropped.
 */
export function cometSectionTerms(section = COMET_SECTION_S01, glow = section.glow, minAmp = 0.01) {
  const cs = cometSection(section, glow), g = cs.glow, P = cs.peak, out = [];
  for (const [wt, sg] of section.core) out.push({ sigma: sg, amp: wt / P, side: 'both' });
  out.push({ sigma: section.outer[0], amp: g.r1 / P, side: 'outside' });
  out.push({ sigma: section.outer[1], amp: g.r2 / P, side: 'outside' });
  out.push({ sigma: section.inner, amp: g.ri / P, side: 'inside' });
  return out.filter((t) => t.amp >= minAmp);
}

/**
 * Solve a blurred stroke (crisp width w, canvas blur sigma b, alpha a) whose cross-section
 * approximates amp * G(x, sigma): equal integral (a * w = amp * sigma * sqrt(2 pi)) and equal
 * variance (b^2 + w^2 / 12 = sigma^2), with a <= 1 and w <= 3.3 sigma.
 * @returns {{width:number, blur:number, alpha:number, exact:boolean}}
 */
export function strokeForGaussian(amp, sigma) {
  const I = amp * sigma * SQRT_2PI;
  let w = Math.max(1.2 * sigma, I / 0.95);
  let exact = true;
  if (w > 3.3 * sigma) { w = 3.3 * sigma; exact = false; }
  const blur = Math.sqrt(Math.max(0.01, sigma * sigma - (w * w) / 12));
  return { width: w, blur, alpha: Math.min(1, I / w), exact: exact && I / w <= 1 };
}

/**
 * createComet (energy.js) options that approximate a measured section with its four fixed
 * passes. createComet's `profile` option is brightness ALONG the comet, not across it, and its
 * core pass is a crisp stroke at full alpha, so the mapping is: profile gain g = narrow core
 * amplitude; core width = its integral width; halo = wide core term; flare = the two outward
 * bloom terms merged by moment matching (one pass only); wash = inner term. Alphas are relative
 * to g and capped at 1, so strong blooms are under-represented (see `fit`). Use
 * createSectionComet for the exact multi-pass version.
 * @param {object} [section=COMET_SECTION_S01] @param {object} [glow]
 * @param {(f:number)=>number} [alongProfile] your along-comet profile (multiplied by g)
 * @returns {{core:number, tipWidth:number, halo:object, flare:object, wash:object, profile:(f:number)=>number,
 *   composite:string, fit:{gain:number, flareAmp:number, flareSigma:number, capped:string[]}}}
 */
export function cometSectionOptions(section = COMET_SECTION_S01, glow = section.glow, alongProfile = null) {
  const T = cometSectionTerms(section, glow, 0);
  const narrow = T[0], wide = T[1];
  const gain = narrow.amp;
  const out = T.filter((t) => t.side === 'outside');
  const inn = T.find((t) => t.side === 'inside');
  const I = out.reduce((s, t) => s + t.amp * t.sigma, 0);
  const sig = Math.sqrt(out.reduce((s, t) => s + t.amp * t.sigma * t.sigma * t.sigma, 0) / Math.max(1e-9, I));
  const flareAmp = I / sig;
  const capped = [];
  const rel = (amp, sigma, name) => {
    const s = strokeForGaussian(amp / gain, sigma);
    if (!s.exact) capped.push(name);
    return { width: +s.width.toFixed(2), blur: +s.blur.toFixed(2), alpha: +s.alpha.toFixed(3) };
  };
  const core = +(narrow.sigma * SQRT_2PI).toFixed(2);
  return {
    core, tipWidth: +(core / 1.6).toFixed(2),
    halo: rel(wide.amp, wide.sigma, 'halo'),
    flare: rel(flareAmp, sig, 'flare'),
    wash: inn ? rel(inn.amp, inn.sigma, 'wash') : null,
    profile: alongProfile ? (f) => gain * alongProfile(f) : () => gain,
    composite: 'lighter',
    fit: { gain, flareAmp, flareSigma: sig, capped },
  };
}

/**
 * Comet with an explicit measured cross-section: every gaussian term of the section becomes a
 * blurred stroke pass (strokeForGaussian), clipped outside/inside a closed `shape` for the
 * one-sided bloom and wash, composited additively. Sampling, colour models and the head taper
 * follow energy.js createComet ('trail' stops tail -> head, or 'conic' about a centre, or a
 * colorAt callback for data-driven colour).
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} o
 * @param {PathSampler} o.path
 * @param {object} [o.section=COMET_SECTION_S01] @param {{r1?:number,r2?:number,ri?:number}} [o.glow]
 * @param {'trail'|'conic'} [o.model='trail'] @param {Array<[number,string]>} [o.trail=COMET_NIGHT_TRAIL]
 * @param {Array<[number,string]>|string} [o.conic='night'] @param {{x:number,y:number}} [o.center]
 * @param {(arc:number, f:number)=>(string|number[])} [o.colorAt] colour at arc length `arc` and stroke
 *   fraction f, CSS colour or [r,g,b] 0..255 (overrides the model; same signature as createComet)
 * @param {Path2D|null} [o.shape] closed shape (default path.toPath2D() for closed paths); open paths
 *   draw one-sided terms on both sides at half strength (S = 0.5)
 * @param {number} [o.taper=0.6] extra narrowing at the head tip (width / (1 + taper)) relaxing over taperLen
 * @param {number} [o.taperLen=150] @param {number} [o.fade=60] tail fade px @param {number} [o.headFade=8]
 * @param {number} [o.step=3] @param {string} [o.composite='lighter']
 * @returns {{passes:object[], render:(state:{head:number, length?:number, tail?:number, alpha?:number, from?:number, gain?:number})=>void}}
 */
export function createSectionComet(ctx, o) {
  const path = o.path, model = o.model || 'trail';
  const trailLut = [];
  for (let i = 0; i <= 100; i++) trailLut.push(parseColor(sampleStops(o.trail || COMET_NIGHT_TRAIL, i / 100)));
  const conicTable = typeof o.conic === 'object' ? o.conic : CONIC_STOPS[o.conic || 'night'];
  const conicLut = [];
  if (model === 'conic') for (let i = 0; i < 360; i++) conicLut.push(parseColor(sampleStops(conicTable, i)));
  const center = o.center || path.center;
  const shape = o.shape === undefined ? (path.closed ? path.toPath2D() : null) : o.shape;
  const taper = o.taper ?? 0.6, taperLen = o.taperLen ?? 150, fade = o.fade ?? 60, headFade = o.headFade ?? 8, step = o.step ?? 3;
  const composite = o.composite || 'lighter';
  const passes = cometSectionTerms(o.section || COMET_SECTION_S01, o.glow || (o.section || COMET_SECTION_S01).glow).map((t) => {
    const side = shape ? t.side : 'both', amp = shape || t.side === 'both' ? t.amp : t.amp / 2;
    return { ...t, side, amp, stroke: strokeForGaussian(amp, t.sigma) };
  });
  const scratchBufs = { c: newCanvas() };

  function samples(state) {
    const head = state.head, tail = state.tail ?? head - state.length, len = head - tail;
    if (len <= 0) return null;
    const n = Math.max(2, Math.ceil(len / step)), from = state.from || 0, out = [];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i <= n; i++) {
      const s = tail + (len * i) / n, p = path.pointAt(s), f = i / n, dHead = head - s, dTail = s - tail;
      const a = smoothstep(0, fade, dTail) * smoothstep(-headFade, headFade, dHead);
      let col;
      if (o.colorAt) { col = o.colorAt(s, f); if (!Array.isArray(col)) col = parseColor(col); }
      else if (model === 'conic') col = conicLut[mod(Math.round((Math.atan2(p.x - center.x, -(p.y - center.y)) * 180) / Math.PI - from), 360)];
      else col = trailLut[Math.round(f * 100)];
      const wk = 1 / (1 + taper * (1 - clamp(dHead / taperLen)));
      out.push({ x: p.x, y: p.y, a, col, wk });
      x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
    }
    return { pts: out, box: [x0, y0, x1, y1] };
  }

  return {
    passes,
    render(state) {
      const s = samples(state);
      if (!s) return;
      const alpha = (state.alpha ?? 1) * (state.gain ?? 1);
      if (alpha <= 0) return;
      const m = ctx.getTransform(), k = Math.hypot(m.a, m.b) || 1;
      const maxR = Math.max(...passes.map((p) => 3 * p.stroke.blur + p.stroke.width));
      const bx = s.box[0] - maxR - 8, by = s.box[1] - maxR - 8, bw = s.box[2] - s.box[0] + 2 * maxR + 16, bh = s.box[3] - s.box[1] + 2 * maxR + 16;
      const c = scratchBufs.c;
      const BW = Math.ceil((bw * k) / 128) * 128, BH = Math.ceil((bh * k) / 128) * 128; // bucketed: size never depends on history
      if (c.width !== BW || c.height !== BH) { c.width = BW; c.height = BH; }
      const g = c.getContext('2d');
      for (const ps of passes) {
        const st = ps.stroke;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, BW, BH);
        g.setTransform(k, 0, 0, k, -bx * k, -by * k);
        // butt caps: consecutive segments abut instead of stacking alpha (round caps on 3 px
        // segments overlap ~width/3 times and turn faint tails into hard, over-bright edges)
        g.lineCap = 'butt';
        const core = ps.side === 'both';
        for (let i = 1; i < s.pts.length; i++) {
          const a = s.pts[i - 1], b = s.pts[i], al = ((a.a + b.a) / 2) * st.alpha;
          if (al <= 0.002) continue;
          g.strokeStyle = `rgba(${b.col[0]},${b.col[1]},${b.col[2]},${Math.min(1, al).toFixed(4)})`;
          g.lineWidth = core ? st.width * b.wk : st.width;
          g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
        }
        ctx.save();
        if (ps.side === 'outside' && shape) {
          const p2 = new Path2D(); p2.rect(bx - 1e4, by - 1e4, bw + 2e4, bh + 2e4); p2.addPath(shape); ctx.clip(p2, 'evenodd');
        } else if (ps.side === 'inside' && shape) ctx.clip(shape);
        ctx.globalCompositeOperation = composite;
        ctx.globalAlpha = clamp(alpha);
        if (st.blur > 0.05) ctx.filter = `blur(${(st.blur * k).toFixed(3)}px)`;
        ctx.drawImage(c, 0, 0, Math.ceil(bw * k), Math.ceil(bh * k), bx, by, Math.ceil(bw * k) / k, Math.ceil(bh * k) / k);
        ctx.restore();
      }
    },
  };
}

/* ======================================================================
 * 6. Stadium light field (s01 hero pill comet, WebGL + 2D fallback)
 * ==================================================================== */

const STADIUM_VERT = 'attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }';
const stadiumFrag = (G) => `
precision highp float;
uniform vec2 uSize;     // canvas px
uniform vec3 uView;     // k (canvas px per stage px), stage x of the canvas, stage y of the canvas
uniform vec4 uXf;       // tx, s, ox, oy
uniform float uTy;
uniform sampler2D uArc;
uniform sampler2D uShape;
uniform vec3 uCoreW;
uniform vec3 uCoreS;
uniform vec4 uGlow;     // outer sigma near, outer sigma far, inner sigma, edge
uniform float uOffset;
uniform float uTaper;
uniform vec3 uBg;
uniform float uDither;
const float CX1 = ${G.cx1.toFixed(3)};
const float CX2 = ${G.cx2.toFixed(3)};
const float CY = ${G.cy.toFixed(3)};
const float R = ${G.r.toFixed(3)};
const float RA = ${G.ra.toFixed(3)};
const float L = ${(G.cx2 - G.cx1).toFixed(3)};
const float PI = 3.14159265358979;
const float ARCN = ${G.n.toFixed(1)};
const float ARCSTEP = ${G.step.toFixed(3)};
float gs(float d, float s) { return exp(-0.5 * d * d / (s * s)); }
void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uView.x + uView.yz;
  vec3 col = uBg;
  vec2 q = (p - uXf.zw) / uXf.y + uXf.zw - vec2(uXf.x, uTy);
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
  vec3 cb1 = texture2D(uArc, vec2(tu, 0.375)).rgb;
  vec3 cb2 = texture2D(uArc, vec2(tu, 0.625)).rgb;
  vec3 cbi = texture2D(uArc, vec2(tu, 0.875)).rgb;
  vec4 sh = texture2D(uShape, vec2(tu, 0.5));
  float r1 = sh.r * 8.0; float r2 = sh.g * 4.0; float ri = sh.b * 3.0;
  float x = d - uOffset;
  float xc = x * (1.0 + uTaper * c.a);
  float Hc = uCoreW.x * gs(xc, uCoreS.x) + uCoreW.y * gs(xc, uCoreS.y) + uCoreW.z * gs(xc, uCoreS.z);
  float side = 1.0 / (1.0 + exp(-x / uGlow.w));
  vec3 b1 = mix(c.rgb, cb1, smoothstep(0.0, 24.0, x));
  vec3 b2 = mix(c.rgb, cb2, smoothstep(0.0, 48.0, x));
  vec3 bi = mix(c.rgb, cbi, smoothstep(0.0, 24.0, -x));
  col += (c.rgb * Hc + (b1 * (r1 * gs(x, uGlow.x)) + b2 * (r2 * gs(x, uGlow.y))) * side + bi * (ri * gs(x, uGlow.z) * (1.0 - side))) * sh.a;
  float n = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453);
  col += uDither * (n - 0.5) / 255.0;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

function arcKernel(sigmaPx, step) {
  const sg = sigmaPx / step, half = Math.ceil(sg * 2.5), k = [];
  let sum = 0;
  for (let q = -half; q <= half; q++) { const w = Math.exp(-0.5 * (q / sg) * (q / sg)); k.push(w); sum += w; }
  return k.map((w) => w / sum);
}

/**
 * Light field of a comet running round a stadium (pill), computed per pixel from the
 * nearest point on the pill centreline (s01 hero pill): every pixel gets an arc position a and
 * a signed distance d (positive outside); colour comes from a per-arc texture, brightness from
 * the measured cross-section (cometSection) with outward-only bloom and an inner wash, bloom
 * colours blurred along the arc with their own sigma (a gaussian glow of a line light is
 * separable), and per-arc peak normalisation. Full HD at 60 fps in WebGL; the 2D fallback
 * runs the same maths on the CPU at reduced resolution inside the pill's bounding box.
 *
 * Arc parameterisation (same as energy.js pillPath): a = 0 at the bottom-right tangent point,
 * running right -> left along the bottom, up the left cap, along the top, down the right cap
 * (clockwise on screen). perimeter = 2 (cx2 - cx1) + 2 pi arcRadius.
 *
 * The output is opaque (background colour, default black): composite it over other content
 * with CSS mix-blend-mode: plus-lighter (or screen).
 *
 * @param {HTMLCanvasElement|WebGLRenderingContext} target canvas (or an existing WebGL context)
 * @param {object} o
 * @param {number} o.cx1 @param {number} o.cx2 cap centres x (stage px) @param {number} o.cy
 * @param {number} o.r centreline radius (distance reference) @param {number} [o.arcRadius=r] radius used for arc length
 * @param {object} [o.section=COMET_SECTION_S01] @param {number} [o.arcStep=2] px of arc per texel
 * @param {number} [o.taper=0.6] head-tip core narrowing @param {number} [o.taperLen=150]
 * @param {number} [o.x=0] @param {number} [o.y=0] @param {number} [o.width=1920] @param {number} [o.height=1080]
 *   stage rect covered by the canvas (its pixel size sets k = canvas.width / width)
 * @param {string} [o.background='#000000'] @param {boolean} [o.dither=true]
 * @param {boolean} [o.webgl=true] false forces the 2D path @param {number} [o.fallbackScale=0.5]
 * @param {()=>void} [o.onRestore] called after a lost WebGL context was restored and re-drawn
 *   (call your stage's invalidate() here)
 * @returns {{mode:'webgl'|'2d', canvas:HTMLCanvasElement, perimeter:number, arcN:number, lost:boolean,
 *   settled:(ms?:number)=>Promise<void>, resize:(k:number)=>void, render:(state:object)=>void,
 *   arcBytes:Uint8Array, destroy:()=>void}}
 *   render(state): {head, tail | length, trail?, colorAt?(a, f) -> [r,g,b], gain?, fade?, headFade?,
 *   glow? {r1,r2,ri} | (a, f) => [r1,r2,ri], transform? {tx, ty, s, ox, oy}}; or {arc: Uint8Array(arcN*4)
 *   rgb + taper, glowArc?: Float32Array(arcN*3)} for fully data-driven colour (scene 01 LUT)
 */
export function createStadiumLight(target, o) {
  const isGL = typeof WebGLRenderingContext !== 'undefined' && target instanceof WebGLRenderingContext;
  const canvas = isGL ? target.canvas : target;
  const G = { cx1: o.cx1, cx2: o.cx2, cy: o.cy, r: o.r, ra: o.arcRadius ?? o.r, step: o.arcStep ?? 2 };
  const Ls = G.cx2 - G.cx1, PERIM = 2 * Ls + 2 * Math.PI * G.ra, N = Math.ceil(PERIM / G.step);
  G.n = N;
  const sec = o.section || COMET_SECTION_S01;
  const SW = o.width ?? 1920, SH = o.height ?? 1080, SX = o.x ?? 0, SY = o.y ?? 0;
  const taper = o.taper ?? 0.6, taperLen = o.taperLen ?? 150;
  const bg = rgbOf(o.background || '#000000');
  const dither = o.dither === false ? 0 : 1;
  const arc = new Uint8Array(N * 4 * 4), shapeB = new Uint8Array(N * 4);
  const kernels = [arcKernel(sec.outer[0], G.step), arcKernel(sec.outer[1], G.step), arcKernel(sec.inner, G.step)];
  const core3 = [0, 1, 2].map((i) => sec.core[i] || [0, 1]);
  const profTab = [];
  for (let x = -6; x <= 10; x += 0.5) {
    const xc = x - sec.offset, side = 1 / (1 + Math.exp(-xc / sec.edge));
    profTab.push([core3.reduce((s, [wt, sg]) => s + wt * gauss(xc, sg), 0), gauss(xc, sec.outer[0]) * side, gauss(xc, sec.outer[1]) * side, gauss(xc, sec.inner) * (1 - side)]);
  }
  const peakOf = (r1, r2, ri) => {
    let pk = 0;
    for (const r of profTab) { const v = r[0] + r1 * r[1] + r2 * r[2] + ri * r[3]; if (v > pk) pk = v; }
    return pk;
  };

  let gl = null, glr = null;
  if (isGL) gl = target;
  else if (o.webgl !== false) {
    try { gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false }); } catch (e) { gl = null; }
  }
  if (gl) {
    try { glr = initStadiumGL(gl, G, N); } catch (err) { console.warn('[energy-fx] stadium light: WebGL init failed, using 2D:', err.message); glr = null; gl = null; }
  }
  // Context loss (GPU process restart, too many contexts): keep the arc data, rebuild the GL
  // objects on restore and re-draw the last state. o.onRestore lets the caller re-render too.
  let lastState = null, lost = false;
  const restoreWaiters = [];
  if (glr) {
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
    canvas.addEventListener('webglcontextrestored', () => {
      try { glr = initStadiumGL(gl, G, N); lost = false; } catch (err) { console.warn('[energy-fx] stadium light: restore failed:', err.message); return; }
      if (lastState) api.render(lastState);
      if (o.onRestore) o.onRestore();
      restoreWaiters.splice(0).forEach((f) => f());
    });
  }
  const g2 = glr ? null : canvas.getContext('2d');
  if (!glr && !g2) throw new Error('energy-fx: stadium light canvas already holds a WebGL context; pass a fresh canvas with webgl: false');
  const small = glr ? null : newCanvas();

  function fillArc(state) {
    if (state.arc) { arc.set(state.arc.subarray(0, N * 4), 0); return; }
    const head = state.head, tail = state.tail ?? head - state.length, len = Math.max(1, head - tail);
    const trail = state.trail || COMET_NIGHT_TRAIL;
    const tl = [];
    for (let i = 0; i <= 100; i++) tl.push(parseColor(sampleStops(trail, i / 100)));
    const gain = state.gain ?? 1, fade = state.fade ?? 60, hf = state.headFade ?? 40;
    for (let j = 0; j < N; j++) {
      const a = j * G.step;
      let dh = mod(head - a, PERIM);
      if (dh > PERIM - hf - 2) dh -= PERIM; // slightly ahead of the head
      const o4 = j * 4;
      if (dh > len + 2 || dh < -hf) { arc[o4] = arc[o4 + 1] = arc[o4 + 2] = 0; arc[o4 + 3] = 0; continue; }
      const f = clamp(1 - dh / len);
      const m = gain * smoothstep(0, fade, len - dh) * smoothstep(-hf, 0, dh);
      const c = state.colorAt ? state.colorAt(a, f) : tl[Math.round(f * 100)];
      arc[o4] = clamp(Math.round(c[0] * m), 0, 255);
      arc[o4 + 1] = clamp(Math.round(c[1] * m), 0, 255);
      arc[o4 + 2] = clamp(Math.round(c[2] * m), 0, 255);
      arc[o4 + 3] = Math.round((dh > taperLen ? 0 : 1 - clamp(dh / taperLen)) * 255);
    }
  }
  function fillShape(state) {
    const gl0 = state.glow || sec.glow;
    const constGlow = typeof gl0 !== 'function' && !state.glowArc;
    let cst = null;
    if (constGlow) { const pk = peakOf(gl0.r1, gl0.r2, gl0.ri); cst = [gl0.r1, gl0.r2, gl0.ri, pk]; }
    for (let j = 0; j < N; j++) {
      let r1, r2, ri, pk;
      if (cst) [r1, r2, ri, pk] = cst;
      else {
        if (state.glowArc) { r1 = state.glowArc[j * 3]; r2 = state.glowArc[j * 3 + 1]; ri = state.glowArc[j * 3 + 2]; }
        else [r1, r2, ri] = gl0(j * G.step, 0);
        pk = peakOf(r1, r2, ri);
      }
      const o4 = j * 4;
      shapeB[o4] = clamp(Math.round((r1 / 8) * 255), 0, 255);
      shapeB[o4 + 1] = clamp(Math.round((r2 / 4) * 255), 0, 255);
      shapeB[o4 + 2] = clamp(Math.round((ri / 3) * 255), 0, 255);
      shapeB[o4 + 3] = clamp(Math.round((1 / Math.max(1, pk)) * 255), 0, 255);
    }
  }
  function blurRows() {
    for (let r = 0; r < 3; r++) {
      const k = kernels[r], half = (k.length - 1) / 2, base = (r + 1) * N * 4;
      for (let j = 0; j < N; j++) {
        let s0 = 0, s1 = 0, s2 = 0;
        for (let q = 0; q < k.length; q++) {
          let jj = j + q - half;
          jj = ((jj % N) + N) % N;
          const w = k[q], o4 = jj * 4;
          s0 += arc[o4] * w; s1 += arc[o4 + 1] * w; s2 += arc[o4 + 2] * w;
        }
        const o4 = base + j * 4;
        arc[o4] = Math.round(s0); arc[o4 + 1] = Math.round(s1); arc[o4 + 2] = Math.round(s2); arc[o4 + 3] = 255;
      }
    }
  }

  // CPU twin of the shader (2D fallback)
  const texel = (row, u, out) => { // linear filter, clamp to edge (as the GL texture)
    const x = clamp(u - 0.5, 0, N - 1), i0 = Math.floor(x), i1 = Math.min(N - 1, i0 + 1), f = x - i0;
    const b = row * N * 4, p = b + i0 * 4, q = b + i1 * 4;
    for (let c = 0; c < 4; c++) out[c] = (arc[p + c] + (arc[q + c] - arc[p + c]) * f) / 255;
    return out;
  };
  const texShape = (u, out) => {
    const x = clamp(u - 0.5, 0, N - 1), i0 = Math.floor(x), i1 = Math.min(N - 1, i0 + 1), f = x - i0;
    for (let c = 0; c < 4; c++) out[c] = (shapeB[i0 * 4 + c] + (shapeB[i1 * 4 + c] - shapeB[i0 * 4 + c]) * f) / 255;
    return out;
  };
  function render2D(xf) {
    const k = canvas.width / SW, fs = o.fallbackScale ?? 0.5, kk = k * fs;
    const w = Math.max(1, Math.ceil(canvas.width * fs)), h = Math.max(1, Math.ceil(canvas.height * fs));
    if (small.width !== w || small.height !== h) { small.width = w; small.height = h; }
    const sg = small.getContext('2d');
    const img = sg.createImageData(w, h), D = img.data;
    for (let i = 0; i < w * h; i++) { D[i * 4] = bg[0]; D[i * 4 + 1] = bg[1]; D[i * 4 + 2] = bg[2]; D[i * 4 + 3] = 255; }
    const pad = 3 * Math.max(sec.outer[1], sec.inner) + 10;
    const toStage = (qx, qy) => [(qx + xf.tx - xf.ox) * xf.s + xf.ox, (qy + xf.ty - xf.oy) * xf.s + xf.oy];
    const [ax, ay] = toStage(G.cx1 - G.r - pad, G.cy - G.r - pad), [bx2, by2] = toStage(G.cx2 + G.r + pad, G.cy + G.r + pad);
    const i0 = Math.max(0, Math.floor((ax - SX) * kk)), i1 = Math.min(w, Math.ceil((bx2 - SX) * kk));
    const j0 = Math.max(0, Math.floor((ay - SY) * kk)), j1 = Math.min(h, Math.ceil((by2 - SY) * kk));
    const c = [0, 0, 0, 0], b1 = [0, 0, 0, 0], b2 = [0, 0, 0, 0], bi = [0, 0, 0, 0], sh = [0, 0, 0, 0];
    const [cw0, cw1, cw2] = core3.map((v) => v[0]), [cs0, cs1, cs2] = core3.map((v) => v[1]);
    for (let j = j0; j < j1; j++) {
      for (let i = i0; i < i1; i++) {
        const px = SX + (i + 0.5) / kk, py = SY + (j + 0.5) / kk;
        const qx = (px - xf.ox) / xf.s + xf.ox - xf.tx, qy = (py - xf.oy) / xf.s + xf.oy - xf.ty;
        let a, d;
        if (qx >= G.cx1 && qx <= G.cx2) {
          if (qy >= G.cy) { a = G.cx2 - qx; d = qy - (G.cy + G.r); } else { a = Ls + Math.PI * G.ra + (qx - G.cx1); d = (G.cy - G.r) - qy; }
        } else if (qx < G.cx1) {
          const vx = qx - G.cx1, vy = qy - G.cy;
          let th = Math.atan2(vy, vx); if (th < 0) th += TAU;
          a = Ls + G.ra * (th - 0.5 * Math.PI); d = Math.hypot(vx, vy) - G.r;
        } else {
          const vx = qx - G.cx2, vy = qy - G.cy, th = Math.atan2(vy, vx);
          a = 2 * Ls + Math.PI * G.ra + G.ra * (th + 0.5 * Math.PI); d = Math.hypot(vx, vy) - G.r;
        }
        d *= xf.s;
        const u = a / G.step + 0.5;
        texShape(u, sh);
        if (sh[3] === 0) continue;
        texel(0, u, c);
        if (c[0] + c[1] + c[2] === 0 && d < -60) continue;
        texel(1, u, b1); texel(2, u, b2); texel(3, u, bi);
        const x = d - sec.offset, xc = x * (1 + taper * c[3]);
        const Hc = cw0 * gauss(xc, cs0) + cw1 * gauss(xc, cs1) + cw2 * gauss(xc, cs2);
        const side = 1 / (1 + Math.exp(-x / sec.edge));
        const m1 = smoothstep(0, 24, x), m2 = smoothstep(0, 48, x), mi = smoothstep(0, 24, -x);
        const g1 = sh[0] * 8 * gauss(x, sec.outer[0]) * side, g2b = sh[1] * 4 * gauss(x, sec.outer[1]) * side, gi = sh[2] * 3 * gauss(x, sec.inner) * (1 - side);
        const o4 = (j * w + i) * 4, dn = dither ? hash2(i, j, 11) - 0.5 : 0;
        for (let ch = 0; ch < 3; ch++) {
          const v = c[ch] * Hc + (c[ch] + (b1[ch] - c[ch]) * m1) * g1 + (c[ch] + (b2[ch] - c[ch]) * m2) * g2b + (c[ch] + (bi[ch] - c[ch]) * mi) * gi;
          D[o4 + ch] = clamp(Math.round(bg[ch] + v * sh[3] * 255 + dn), 0, 255);
        }
      }
    }
    sg.putImageData(img, 0, 0);
    g2.save();
    g2.setTransform(1, 0, 0, 1, 0, 0);
    g2.imageSmoothingEnabled = true; g2.imageSmoothingQuality = 'high';
    g2.drawImage(small, 0, 0, canvas.width, canvas.height);
    g2.restore();
  }

  const api = {
    mode: glr ? 'webgl' : '2d',
    canvas, perimeter: PERIM, arcN: N, arcBytes: arc,
    /** Size the backing store to k px per stage px (call from update when the stage scale changes). */
    resize(k) {
      const W = Math.max(1, Math.round(SW * k)), H = Math.max(1, Math.round(SH * k));
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    },
    /** True while the WebGL context is lost (render() is a no-op until it is restored). */
    get lost() { return lost; },
    /**
     * Resolve once the context looks stable: after `ms` without a loss, or when a loss is restored.
     * Some headless Chromium builds lose every WebGL context of a fresh page ~70 ms after creation
     * and restore it ~1 s later; await this in an async mount() so the first screenshot is lit.
     * @param {number} [ms=150] @returns {Promise<void>}
     */
    settled(ms = 150) {
      if (!glr) return Promise.resolve();
      // never hangs: a context that is not restored within 3 s resolves anyway (render stays a no-op)
      return new Promise((res) => setTimeout(() => { if (!lost) res(); else { restoreWaiters.push(res); setTimeout(res, 3000); } }, ms));
    },
    render(state) {
      lastState = state;
      if (lost) return;
      const xf = { tx: 0, ty: 0, s: 1, ox: 960, oy: 540, ...(state.transform || {}) };
      fillArc(state);
      fillShape(state);
      blurRows();
      if (glr) {
        const { u } = glr;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(glr.prog);
        gl.uniform2f(u.uSize, canvas.width, canvas.height);
        gl.uniform3f(u.uView, canvas.width / SW, SX, SY);
        gl.uniform4f(u.uXf, xf.tx, xf.s, xf.ox, xf.oy);
        gl.uniform1f(u.uTy, xf.ty);
        gl.uniform3f(u.uCoreW, core3[0][0], core3[1][0], core3[2][0]);
        gl.uniform3f(u.uCoreS, core3[0][1], core3[1][1], core3[2][1]);
        gl.uniform4f(u.uGlow, sec.outer[0], sec.outer[1], sec.inner, sec.edge);
        gl.uniform1f(u.uOffset, sec.offset);
        gl.uniform1f(u.uTaper, taper);
        gl.uniform3f(u.uBg, bg[0] / 255, bg[1] / 255, bg[2] / 255);
        gl.uniform1f(u.uDither, dither);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, glr.texArc);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, 4, gl.RGBA, gl.UNSIGNED_BYTE, arc);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, glr.texShape);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, 1, gl.RGBA, gl.UNSIGNED_BYTE, shapeB);
        gl.bindBuffer(gl.ARRAY_BUFFER, glr.buf);
        gl.vertexAttribPointer(glr.loc, 2, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      } else render2D(xf);
    },
    destroy() {
      lastState = null;
      if (glr && !isGL && !gl.isContextLost()) { const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); }
    },
  };
  return api;
}

function initStadiumGL(gl, G, N) {
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader compile failed');
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, STADIUM_VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, stadiumFrag(G)));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link failed');
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const tex = (unit, w, h) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    return t;
  };
  const u = {};
  for (const n of ['uSize', 'uView', 'uXf', 'uTy', 'uArc', 'uShape', 'uCoreW', 'uCoreS', 'uGlow', 'uOffset', 'uTaper', 'uBg', 'uDither']) u[n] = gl.getUniformLocation(prog, n);
  const texArc = tex(0, N, 4), texShape = tex(1, N, 1);
  gl.uniform1i(u.uArc, 0);
  gl.uniform1i(u.uShape, 1);
  return { prog, u, texArc, texShape, buf, loc };
}
