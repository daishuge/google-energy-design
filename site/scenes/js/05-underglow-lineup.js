/**
 * 05-underglow-lineup — video 18.650-21.400 s (SP10 "device continuum keyline lineup").
 *
 * Four shots on true black, every surface a near-black slab lit by a strip light below its baseline,
 * every bounding box extended to the frame edges as a keyline:
 *   S1 18.650-19.217  "Create" glow pill: width spring (11 % overshoot), rim light creeps up the sides,
 *                     then an accelerating push (+21 %) into a size-matched cut.
 *   S2 19.233-19.767  Watch face: 10:10 skeleton hands, ice-blue bottom light, 5-bar listening wave,
 *                     expo-out arrival, sweeping seconds hand, zoom into the cut.
 *   S3 19.783-20.250  "Packing list" checklist card: rows reveal with a 33 ms stagger, under-light sweeps in
 *                     from the bottom-right corner, exits right (+80 px ease-in) while fading, 1-frame dissolve.
 *   S4 20.267-21.400  Lineup of 7 surfaces bottom-aligned on y 1017: the row decelerates rightwards
 *                     (each item 2 frames behind its right neighbour), items fade in and their glows
 *                     ignite right -> left with a streak up each tall slab's right rim; keylines track every
 *                     box; 2-frame hold, cut.
 *
 * Geometry is driven by the measured 60 fps keyline tracks (data/05-underglow-lineup-tracks.js):
 * hero bounding boxes per frame for S1-S3 and per-item offsets for S4. Light levels and reveal
 * curves come from per-frame pixel measurements of the source (work/build-notes/05-underglow-lineup.md).
 * Everything is a pure function of t.
 */
import { clamp, keyframes, noise1, sparkSVG } from '/assets/energy/energy.js';
import { underlightTexture, underlightRimProfile, UNDERLIGHT_STOPS, UNDERLIGHT_RIM } from '/assets/energy/energy-fx.js';
import { HERO, HERO_I0, LINEUP, LINEUP_I0 } from '/scenes/data/05-underglow-lineup-tracks.js';

// bottom under-light profile, BT.709 (the scene's s05 section 2.3 table was BT.601-sampled; converted upstream)
const UNDER_STOPS = UNDERLIGHT_STOPS;

const T0 = 18.65;
const CUT2 = 1154 / 60; // 19.2333 watch
const CUT3 = 1187 / 60; // 19.7833 checklist
const CUT4 = 1216 / 60; // 20.2667 lineup
const FONT = "'Google Sans Flex', 'Inter Tight', Inter, system-ui, sans-serif";

/** fractional 1-based index of the analysis frame sequence (i = 1 at 18.500 s) */
const fi = (t) => (t - 18.5) * 60 + 1;

/** interpolate a row of a per-frame table, clamped to [a, b] (inclusive frame indices) */
function rowAt(table, i0, f, a, b) {
  const x = clamp(f, a, b) - i0;
  const j = Math.min(Math.floor(x), table.length - 2);
  const p = x - j;
  const r0 = table[j], r1 = table[Math.min(j + 1, table.length - 1)];
  if (Array.isArray(r0)) return r0.map((v, k) => v + (r1[k] - v) * p);
  return r0 + (r1 - r0) * p;
}
const kf = (t, frames) => keyframes(t, frames.map(([a, b]) => [a, b]));

/* --------------------------------------------------------------------------------------------
 * Measured curves (seconds local to the shot unless noted)
 * ------------------------------------------------------------------------------------------ */
// S1 rim creep: per-side intensity 0..1 (blue channel 5 px inside each edge, normalised)
const PILL_B = [[0, 0.13], [0.017, 0.175], [0.033, 0.24], [0.05, 0.31], [0.067, 0.38], [0.083, 0.47], [0.1, 0.55], [0.117, 0.635], [0.133, 0.71], [0.15, 0.8], [0.233, 1], [0.367, 0.93], [0.5, 0.88], [0.567, 0.91]];
const PILL_R = [[0, 0.06], [0.033, 0.16], [0.067, 0.27], [0.1, 0.5], [0.133, 0.7], [0.167, 0.85], [0.2, 0.94], [0.24, 1]];
const PILL_L = [[0, 0], [0.067, 0.02], [0.1, 0.07], [0.133, 0.15], [0.167, 0.25], [0.2, 0.36], [0.233, 0.46], [0.267, 0.56], [0.3, 0.64], [0.333, 0.74], [0.367, 0.83], [0.433, 0.95], [0.5, 1]];
const PILL_T = [[0, 0], [0.1, 0.03], [0.133, 0.12], [0.167, 0.25], [0.2, 0.36], [0.233, 0.47], [0.267, 0.6], [0.3, 0.71], [0.333, 0.81], [0.367, 0.91], [0.4, 1]];
// label scale-in (source ink width / settled width, 18.667-18.783), ease-out over ~130 ms
const PILL_TEXT_S = [[0, 0.76], [0.017, 0.802], [0.033, 0.849], [0.05, 0.884], [0.067, 0.919], [0.083, 0.953], [0.1, 0.977], [0.117, 0.99], [0.133, 1]];
const PILL_LABEL_DY = 1; // cap centre 1 px lower than the box centre (source ink 519-560 at 18.883; Flex 320 ink is 1-2 px taller)
const PILL_TEXT = [[0, 0.05], [0.017, 0.11], [0.033, 0.17], [0.067, 0.28], [0.1, 0.43], [0.117, 0.51], [0.15, 0.65], [0.183, 0.74], [0.233, 0.84], [0.267, 0.88], [0.3, 0.92], [0.4, 1]];
// S2 watch: bottom light (values > 1 = hot core overshoot) and dial furniture opacity
const WATCH_GLOW = [[0, 0.35], [0.033, 0.5], [0.05, 0.75], [0.067, 0.95], [0.083, 1.05], [0.1, 1.1], [0.15, 1.1], [0.183, 1.02], [0.2, 0.97], [0.233, 0.93], [0.267, 0.9], [0.3, 0.95], [0.35, 1]];
const WATCH_FURN = [[0, 0.09], [0.017, 0.205], [0.033, 0.31], [0.05, 0.41], [0.067, 0.52], [0.083, 0.61], [0.1, 0.68], [0.133, 0.8], [0.217, 0.95], [0.3, 0.98], [0.53, 1]];
// S3 card: under-light, exit fade (video-frame keyed), row reveal shape in frames around the 50 % point
// card under-light entry: the light starts in the bottom-right corner and sweeps left along the bottom edge
// (mask stops at u = 0, .25, .5, .75, 1 across the card; measured 12 px above the bottom edge, 19.783-19.917)
const CARD_SWEEP = [[0, [0, 0.3, 0.64, 0.85, 0.95]], [0.017, [0.08, 0.45, 0.78, 0.92, 1]], [0.033, [0.2, 0.58, 0.9, 0.97, 1]],
  [0.05, [0.35, 0.75, 0.97, 1, 1]], [0.083, [0.68, 0.98, 1, 1, 1]], [0.117, [0.92, 1, 1, 1, 1]], [0.133, [1, 1, 1, 1, 1]]];
const CARD_FADE = [[0.4167, 1], [0.4333, 0.93], [0.45, 0.79], [0.4667, 0.52]];
const ROW_CURVE = [[-12, 0], [-8, 0.053], [-7, 0.08], [-6, 0.124], [-5, 0.16], [-4, 0.2], [-3, 0.258], [-2, 0.333], [-1, 0.395], [0, 0.489], [1, 0.587], [2, 0.671], [3, 0.769], [4, 0.844], [5, 0.911], [6, 0.964], [7, 1]];
const ROW_T50 = (k) => 19.917 + (k - 1) / 30; // k = 1..8; icon 19.853, title 19.887
// S4 glow ignition shape (frames around the 50 % point, measured on the phone)
// Within each item the light switches on from its right side: delay (frames) of the 50 % point relative to
// the item centre at u = 0, .25, .5, .75, 1 across its width (measured on phone, packing and image cards).
const SWEEP_D = [6, 2.8, 0, -1.7, -2.2];
// lineup watch: slight bloom after ignition, then settle (bottom 4-10 px: 150 -> 163 at 20.80-21.00 -> 148 at 21.383)
const WATCH_BLOOM = [[20.7, 1], [20.8, 1.048], [21.0, 1.048], [21.2, 1.0], [21.383, 0.985]];
const IGNITE = [[-3.5, 0], [-2.5, 0.066], [-1.5, 0.2], [-0.5, 0.41], [0.5, 0.59], [1.5, 0.75], [2.5, 0.86], [3.5, 0.92], [4.5, 0.98], [5.5, 1]];

/* --------------------------------------------------------------------------------------------
 * Lineup items (settled geometry, stage px, from the f172 keylines). n = position from the right.
 * ------------------------------------------------------------------------------------------ */
const BASE = 1017.5;
// plumper spark proportions for small sizes (energy.js SPARK_PRESETS.plump; still the 6-point spark)
const SPARK = { preset: 'plump' };
const ITEMS = [
  // key, x0, width, top, glow 50 % frame, ramp width (frames), glow plateau
  { key: 'icon', x0: 60, w: 62, top: 959, f50: 141, k: 1.6, P: 1 },
  { key: 'create', x0: 144, w: 128, top: 938, f50: 136.2, k: 2.0, P: 1 },
  { key: 'sugg', x0: 296, w: 164, top: 866, f50: 134.4, k: 1.3, P: 0.52 },
  { key: 'watch', x0: 486, w: 203, top: 816, f50: 128.6, k: 1.5, P: 1 },
  { key: 'image', x0: 713, w: 261, top: 681, f50: 124.25, k: 1.05, P: 0.95 },
  { key: 'pack', x0: 998, w: 376, top: 493, f50: 119.6, k: 1, P: 1 },
  { key: 'phone', x0: 1402, w: 454, top: 90, f50: 114.5, k: 1, P: 1 },
];
ITEMS.forEach((it, k) => { it.n = ITEMS.length - 1 - k; it.col = k; });
// Ignition flare: each tall surface lights with a streak climbing its right edge that peaks 4-6 frames after the
// item's glow f50 and decays over ~0.9 s (right rim 150 px above the baseline, source vs steady rebuild: phone
// +39 levels at 20.45, packing +32 at 20.58, image +17 at 20.62). H = climb height (px), a = peak alpha,
// sh = envelope lead (frames). Corner dims (cl, cr): the texture's bottom band wraps both lower corners
// brighter than the film (bottom 8 px at u = .15 / .85, measured 20.6-21.38).
const FLARE_ENV = [[-6, 0], [-4.6, 0.12], [-2.6, 0.25], [-0.6, 0.38], [1.4, 0.69], [3.4, 0.9], [5.4, 1], [7.4, 1], [13.4, 0.84],
  [19.4, 0.72], [31.4, 0.53], [54.4, 0.1], [65, 0]];
const SLAB_FX = {
  phone: { H: 400, a: 0.68, sh: 4, cl: 0.63, cr: 0.86 },
  pack: { H: 330, a: 0.56, sh: 0, cl: 0.82, cr: 1 },
  image: { H: 220, a: 0.56, sh: 2, cl: 0.7, cr: 0.86 },
  sugg: { cl: 1, cr: 0.9 },
};

/* --------------------------------------------------------------------------------------------
 * Builders
 * ------------------------------------------------------------------------------------------ */
const h = (tag, cls, style, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (style) e.style.cssText = style;
  if (html != null) e.innerHTML = html;
  return e;
};
/**
 * Absolutely positioned single-line text whose cap centre sits at y (Google Sans Flex metrics: ascent .966,
 * descent .286, cap .716). The source type renders lighter than Flex 400 on screen (video softening plus its
 * text cut): small labels use 300, list/title sizes 320 (matched by ink coverage against the source frames).
 */
function text(parent, str, { x = 0, cy, size, weight = size < 20 ? 300 : 320, color, cls = '', align = 'left', w } = {}) {
  const lh = Math.round(size * 1.3);
  const top = cy - lh / 2 + 0.018 * size;
  // small UI text: pin the optical size so 11-18 px labels keep the light text cut of the source
  const opsz = size < 20 ? `font-variation-settings:'opsz' ${Math.round(Math.max(size * 1.8, 24))};` : '';
  const st = `top:${top.toFixed(2)}px;left:${x}px;font-size:${size}px;line-height:${lh}px;font-weight:${weight};${opsz}` +
    (color ? `color:${color};` : '') + (w ? `width:${w}px;text-align:${align};` : '');
  const e = h('div', `ug-t ${cls}`, st);
  e.textContent = str;
  parent.appendChild(e);
  return e;
}

/* ---- glow pill rim light ----------------------------------------------------------------------------
 * Four rim layers (bottom, top, left, right), each a single inset shadow on a full-size child with the
 * pill's radius, shaped by a static CSS mask: the light comes from below and from the left, so the bottom
 * brightens toward its right end, the top fades out left -> right and the right rim only lights the lower
 * half of the end cap (the upper-right quadrant stays dark, measured on the source at 18.80-19.22).
 * Each rim is two inset shadows of one colour (a core band plus a wide tail), fitted to the source's
 * edge-to-centre falloff at 18.883 / 19.150 (luma 146 at 4 px, 89 at 20 px, 43 at 40 px, 27 at 60 px).
 * side = [dx, dy, rgb, alpha] in pill-local px; k scales the shape for the small lineup pill. */
const RIM_SHAPE = [[12, 9], [15, 26]]; // [band px, sigma px]
function rimShadow([dx, dy, rgb, a], k) {
  if (a <= 0.002) return 'none';
  return RIM_SHAPE.map(([T0, sg0]) => {
    const T = T0 * k, sg = sg0 * k, s = 1.5 * sg, o = T + s;
    return `inset ${(dx * o).toFixed(1)}px ${(dy * o).toFixed(1)}px ${(2 * sg).toFixed(1)}px ${(-s).toFixed(1)}px rgb(${rgb} / ${Math.min(1, a).toFixed(3)})`;
  }).join(',');
}
const PILL_RIMS = ['b', 't', 'l', 'r'];
const PILL_MASKS = {
  b: 'linear-gradient(to right, rgb(0 0 0 / 0.76), rgb(0 0 0 / 0.84) 50%, #000 82%)',
  t: 'linear-gradient(to right, #000 35%, rgb(0 0 0 / 0.9) 50%, rgb(0 0 0 / 0.68) 60%, rgb(0 0 0 / 0.48) 70%, rgb(0 0 0 / 0.2) 88%, rgb(0 0 0 / 0.08))',
  l: null,
  r: 'linear-gradient(to bottom, rgb(0 0 0 / 0.12) 22%, rgb(0 0 0 / 0.5) 50%, #000 78%)',
};
function pillSides(b, t, l, r, k = 1) {
  return {
    k,
    b: [0, -1, '116 182 255', b],
    t: [0, 1, '80 130 255', 0.7 * t],
    l: [1, 0, '96 156 255', 0.7 * l],
    r: [-1, 0, '90 140 250', 0.7 * r],
  };
}
function setPillRims(p, sides) {
  for (const k of PILL_RIMS) {
    const v = rimShadow(sides[k], sides.k);
    if (p.rims[k]._v !== v) { p.rims[k].style.boxShadow = v; p.rims[k]._v = v; }
  }
}

function makePill(parent, label, size, masks = PILL_MASKS) {
  const e = h('div', 'ug-pill');
  const rims = {};
  for (const k of PILL_RIMS) {
    const m = masks[k];
    rims[k] = h('div', 'ug-rim', m ? `-webkit-mask-image:${m};mask-image:${m}` : '');
    e.appendChild(rims[k]);
  }
  const s = h('span', null, `font-size:${size}px`);
  s.textContent = label;
  e.appendChild(s);
  parent.appendChild(e);
  return { el: e, label: s, rims };
}

/* ---- under-light texture --------------------------------------------------------------------------
 * Rendered once per slab into a canvas at mount by energy-fx underlightTexture (lifted from this scene):
 * the measured bottom profile follows the rounded bottom edge (so the light wraps the corners), plus side
 * rims that climb the left/right edges, screen-added on top. Per frame only the element opacity and the
 * ignition mask change, so nothing heavy is repainted while moving. Bottom stops: UNDERLIGHT_STOPS (the
 * s05 section 2.3 table converted to BT.709); rim colour UNDERLIGHT_RIM #3E6CE2 (tuned on compare.py frames). */
function glowCanvas(w, hh, r, o, k) {
  const cv = document.createElement('canvas');
  cv.className = 'ug-glow';
  return underlightTexture(w, hh, r, { stops: UNDER_STOPS, ...o, target: cv }, k);
}

/** right-rim ignition streak (transparent canvas, rim colour, alpha = rim profile x linear climb to H), drawn once */
function flareCanvas(w, hh, r, H) {
  const cv = document.createElement('canvas');
  cv.className = 'ug-flare';
  cv.width = Math.ceil(w); cv.height = Math.ceil(hh);
  cv.style.width = `${w}px`; cv.style.height = `${hh}px`;
  const g = cv.getContext('2d'), img = g.createImageData(cv.width, cv.height), D = img.data;
  const rc = parseInt(UNDERLIGHT_RIM.slice(1), 16), R = [rc >> 16, (rc >> 8) & 255, rc & 255];
  const x0 = Math.max(0, cv.width - 90);
  for (let py = Math.max(0, cv.height - Math.ceil(H)); py < cv.height; py++) {
    const y = py + 0.5, hB = hh - y;
    const v = hB <= 0.3 * H ? 1 : Math.max(0, 1 - (hB - 0.3 * H) / (0.7 * H));
    let inset = 0;
    if (y > hh - r) inset = r - Math.sqrt(Math.max(0, r * r - (y - (hh - r)) ** 2));
    for (let px = x0; px < cv.width; px++) {
      const dx = w - inset - (px + 0.5);
      if (dx <= -0.5) continue;
      const i4 = (py * cv.width + px) * 4;
      D[i4] = R[0]; D[i4 + 1] = R[1]; D[i4 + 2] = R[2];
      D[i4 + 3] = 255 * v * underlightRimProfile(Math.max(0, dx)) * Math.min(1, dx + 0.5);
    }
  }
  g.putImageData(img, 0, 0);
  return cv;
}
/**
 * Dim the two lower corners of an under-light texture in place (the texture's bottom band wraps them brighter
 * than the film). Baked once at mount with destination-out, so no permanent CSS mask is needed (a permanent
 * mask on the canvas made the composited raster depend on the page history). cl / cr = kept fraction inside
 * 0.9 r, full beyond 1.4 r of each bottom corner.
 */
function bakeCorners(cv, w, hh, r, cl, cr, k = 1) {
  const g = cv.getContext('2d');
  g.save();
  g.globalCompositeOperation = 'destination-out';
  for (const [x, c] of [[0, cl], [w, cr]]) {
    if (c >= 1) continue;
    const gr = g.createRadialGradient(x * k, hh * k, 0, x * k, hh * k, 1.4 * r * k);
    gr.addColorStop(0, `rgb(0 0 0 / ${1 - c})`);
    gr.addColorStop(0.9 / 1.4, `rgb(0 0 0 / ${1 - c})`);
    gr.addColorStop(1, 'rgb(0 0 0 / 0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, cv.width, cv.height);
  }
  g.restore();
}

/** slab with under-light; returns {el, c (content box), glow (texture element)} */
function makeSlab(parent, w, hgt, r, glow = {}, extraCls = '', k = 1) {
  const e = h('div', `ug-slab ${extraCls}`, `width:${w}px;height:${hgt}px;border-radius:${r}px`);
  const glowEl = glowCanvas(w, hgt, r, glow, k);
  e.appendChild(glowEl);
  const c = h('div', 'ug-c');
  e.appendChild(c);
  parent.appendChild(e);
  return { el: e, c, glow: glowEl };
}

// two small diamond sparkles at the upper right of the crescent (the film's moon glyph), in bedtime's viewBox units
const MOON_DOTS = [[668, -752, 84], [872, -598, 62]].map(([x, y, r]) =>
  `<path d="M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z"/>`).join('');
function makeChecklist(parent, icons, glow, k = 1, hgt = 524) {
  const s = makeSlab(parent, 376, hgt, 63, glow, 'ug-check', k);
  const c = s.c;
  const parts = [];
  const moon = h('div', 'ug-moon', 'left:33.3px;top:43.8px', icons.moon.replace('</svg>', `${MOON_DOTS}</svg>`));
  c.appendChild(moon);
  const keb = h('div', 'ug-kebab', 'left:329.4px;top:51px', '<i style="top:0"></i><i style="top:8.9px"></i><i style="top:17.8px"></i>');
  c.appendChild(keb);
  parts.push({ els: [moon, keb], t50: 19.853 });
  const title = text(c, 'Packing list', { x: 31.5, cy: 124.6, size: 35 });
  parts.push({ els: [title], t50: 19.887 });
  const rows = ['Base Layers', 'Hiking Boots', 'Camera', 'Water Bottle', 'Snacks', 'Eye Protection', 'Sleeping Bag', 'Batteries'];
  rows.forEach((label, k) => {
    const cy = 191.5 + 40.6 * k;
    const row = h('div', 'ug-row', `top:${cy - 20}px`);
    row.appendChild(h('div', 'ug-radio', 'left:33px;top:10px'));
    text(row, label, { x: 68.5, cy: 20.2, size: 23 });
    if (k === 0 || k === 2) row.appendChild(h('div', 'ug-star', 'left:318.5px;top:6.5px', icons.star));
    c.appendChild(row);
    parts.push({ els: [row], t50: ROW_T50(k + 1), row: true });
  });
  return { ...s, parts };
}

// watch bottom light: vertical gradient clipped by the dial, horizontally uniform (measured on the compare.py
// BT.709 source frames at 19.617 s for the hero and 21.350 s for the lineup; re-checked after foundation v2):
// [fraction of the diameter above the bottom edge, colour]
const WATCH_STOPS_HERO = [[0, '#B4D3FA'], [0.012, '#B4D3FA'], [0.025, '#C4E0FC'], [0.05, '#A5C9FA'], [0.075, '#7AABED'], [0.1, '#5689D7'],
  [0.15, '#29488F'], [0.2, '#1E2C59'], [0.25, '#1B213D'], [0.3, '#181B2D'], [0.4, '#151520'], [0.48, '#151419']];
// first frames of the hero watch: a saturated blue band before the ice-white core builds (measured at 19.233 on
// the BT.601 analysis JPEG, converted with tools/fix709.py; checked against the compare.py frame: .014 #4D82CF)
const WATCH_STOPS_ENTRY = [[0, '#558BDA'], [0.014, '#4E83CF'], [0.075, '#2D478A'], [0.137, '#2A365E'], [0.2, '#1D2339'], [0.3, '#151419']];
const WATCH_STOPS_LINEUP = [[0, '#90B8EC'], [0.01, '#87B2E9'], [0.02, '#76ADF2'], [0.04, '#5292E5'], [0.07, '#2B69CB'], [0.1, '#1E4FB2'],
  [0.15, '#1A3C90'], [0.2, '#172A66'], [0.25, '#141E45'], [0.3, '#12172E'], [0.36, '#141520'], [0.42, '#151419']];
function watchSVG(uid, stops, entry) {
  const C = 245.5, R = 245.5;
  const P = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)]; };
  let ticks = '', marks = '', nums = '';
  for (let i = 0; i < 60; i++) {
    if (i % 5 === 0) continue;
    const [x1, y1] = P(R - 19, i * 6), [x2, y2] = P(R - 5, i * 6); // minute ticks: 5 -> 19 px in from the edge
    ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  }
  for (let hr = 1; hr <= 11; hr++) {
    if (hr === 3 || hr === 9 || hr === 6) continue;
    const [x1, y1] = P(0.77 * R, hr * 30), [x2, y2] = P(0.845 * R, hr * 30);
    marks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  }
  for (let m = 0; m < 60; m += 5) {
    const deg = m * 6;
    const [x, y] = P(R - 12, deg); // numeral ring at r - 12 (source '00' spans y 300-312 at d 494)
    const rot = deg > 90 && deg < 270 ? deg - 180 : deg;
    nums += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" transform="rotate(${rot} ${x.toFixed(1)} ${y.toFixed(1)})">${String(m).padStart(2, '0')}</text>`;
  }
  const [d3x, d3y] = P(0.77 * R, 90), [d9x, d9y] = P(0.77 * R, 270), [d6x, d6y] = P(0.77 * R, 180);
  const tri = (() => { // rounded inverted triangle at 12
    // measured at 19.617 (d 494): about 36 x 27 px, top 40 px below the dial edge
    const y0 = C - R + 40, y1 = y0 + 26.8, hw = 19;
    return `M${C - hw + 3} ${y0} L${C + hw - 3} ${y0} Q${C + hw + 1} ${y0} ${C + hw - 2} ${y0 + 4} L${C + 3} ${y1 - 1.5} Q${C} ${y1 + 2} ${C - 3} ${y1 - 1.5} L${C - hw + 2} ${y0 + 4} Q${C - hw - 1} ${y0} ${C - hw + 3} ${y0} Z`;
  })();
  const hand = (deg, len) => {
    const [x1, y1] = P(len - 9, deg), [sx, sy] = P(33, deg), [ex, ey] = P(len - 14, deg);
    return `<line x1="${C}" y1="${C}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="#EBEBEF" stroke-width="18" stroke-linecap="round"/>` +
      `<line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="#151419" stroke-width="6.5" stroke-linecap="round"/>`;
  };
  const waveX = [-23.5, -11.75, 0, 11.75, 23.5];
  const wave = waveX.map((dx, k) => `<rect data-k="${k}" x="${C + dx - 2.5}" width="5" rx="2.5" y="0" height="10" fill="#F4F4F8"/>`).join('');
  return `<svg viewBox="0 0 491 491" width="491" height="491" aria-hidden="true">
  <defs>
    <clipPath id="${uid}-clip"><circle cx="${C}" cy="${C}" r="${R}"/></clipPath>
    <linearGradient id="${uid}-lg" x1="0" y1="1" x2="0" y2="0">
      ${stops.map(([o, c], i) => `<stop offset="${o}" stop-color="${c}"${i === stops.length - 1 ? ' stop-opacity="0"' : ''}/>`).join('')}
    </linearGradient>
    ${entry ? `<linearGradient id="${uid}-le" x1="0" y1="1" x2="0" y2="0">
      ${entry.map(([o, c], i) => `<stop offset="${o}" stop-color="${c}"${i === entry.length - 1 ? ' stop-opacity="0"' : ''}/>`).join('')}
    </linearGradient>` : ''}
    <!-- side falloff of the bottom light: an ellipse 0.75 r wide and r tall around the dial centre (measured at 19.617:
         the light darkens within about the outer quarter of each chord, e.g. 0.44 of the centre 8 px from the rim) -->
    <radialGradient id="${uid}-rv" gradientUnits="userSpaceOnUse" cx="${C - 1}" cy="${C}" r="${1.15 * R}" gradientTransform="translate(${C - 1} ${C}) scale(0.75 1) translate(${-(C - 1)} ${-C})">
      ${[[0, 1], [0.955, 1], [0.985, 0.9], [1.02, 0.6], [1.06, 0.57], [1.15, 0.55]].map(([e, o]) => `<stop offset="${(e / 1.15).toFixed(4)}" stop-color="#fff" stop-opacity="${o}"/>`).join('')}
    </radialGradient>
    <mask id="${uid}-rvm" maskUnits="userSpaceOnUse" x="0" y="0" width="491" height="491"><rect width="491" height="491" fill="url(#${uid}-rv)"/></mask>
    <linearGradient id="${uid}-fl" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0.12"/><stop offset="0.1" stop-color="#fff" stop-opacity="0.22"/><stop offset="0.22" stop-color="#fff" stop-opacity="0.75"/><stop offset="0.32" stop-color="#fff"/>
    </linearGradient>
    <mask id="${uid}-fm" maskUnits="userSpaceOnUse" x="0" y="0" width="491" height="491"><rect width="491" height="491" fill="url(#${uid}-fl)"/></mask>
    <linearGradient id="${uid}-sw" x1="0" y1="0" x2="1" y2="0">${[0, 0.25, 0.5, 0.75, 1].map((o) => `<stop offset="${o}" stop-color="#fff"/>`).join('')}</linearGradient>
    <mask id="${uid}-swm" maskUnits="userSpaceOnUse" x="0" y="0" width="491" height="491"><rect width="491" height="491" fill="url(#${uid}-sw)"/></mask>
    <linearGradient id="${uid}-hot" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#EAF4FF" stop-opacity="0.75"/><stop offset="0.06" stop-color="#CFE5FF" stop-opacity="0.5"/>
      <stop offset="0.14" stop-color="#8DB8F2" stop-opacity="0.28"/><stop offset="0.24" stop-color="#4E78C8" stop-opacity="0.1"/><stop offset="0.34" stop-color="#4E78C8" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#${uid}-clip)">
    <rect width="491" height="491" fill="#151419"/>
    <circle cx="${C}" cy="${C}" r="${R - 2.2}" fill="none" stroke="#201F26" stroke-width="3.2"/>
    ${entry ? `<rect class="ug-entry" width="491" height="491" fill="url(#${uid}-le)" opacity="0"/>` : ''}
    <g mask="url(#${uid}-rvm)">
      <g class="ug-glow" mask="url(#${uid}-swm)"><rect width="491" height="491" fill="url(#${uid}-lg)"/></g>
      <rect class="ug-hot" width="491" height="491" fill="url(#${uid}-hot)" opacity="0"/>
    </g>
    <g class="ug-furn" mask="url(#${uid}-fm)">
      <g stroke="#2F2E34" stroke-width="2.6" stroke-linecap="round">${ticks}</g>
      <g stroke="#4D4C52" stroke-width="9" stroke-linecap="round">${marks}</g>
      <path d="${tri}" fill="#424148"/>
      <circle cx="${d3x}" cy="${d3y}" r="15.5" fill="#5F5F63"/><circle cx="${d9x}" cy="${d9y}" r="15.5" fill="#5F5F63"/>
      <circle cx="${d6x}" cy="${d6y}" r="15.5" fill="#5F5F63" opacity="0.35"/>
      <g fill="#D8D8DC" font-family="${FONT.replace(/'/g, '')}" font-size="18.5" font-weight="400" text-anchor="middle" dominant-baseline="central" text-rendering="geometricPrecision">${nums}</g>
    </g>
    <g class="ug-hands">
      ${hand(300, 145)}${hand(60, 186)}
      <circle cx="${C}" cy="${C}" r="23" fill="#EBEBEF"/>
      <g class="ug-sec"><line x1="${C}" y1="${C}" x2="${C}" y2="${C - 0.86 * R}" stroke="#8C8C92" stroke-width="2.2" stroke-linecap="round"/></g>
      <circle cx="${C}" cy="${C}" r="10" fill="#6B6B70"/>
      <g class="ug-wave">${wave}</g>
    </g>
  </g>
</svg>`;
}
function makeWatch(parent, uid, stops, entry) {
  const e = h('div', 'ug-watch', null, watchSVG(uid, stops, entry));
  parent.appendChild(e);
  return {
    el: e,
    glow: e.querySelector('.ug-glow'),
    entry: e.querySelector('.ug-entry'),
    hot: e.querySelector('.ug-hot'),
    furn: e.querySelector('.ug-furn'),
    hands: e.querySelector('.ug-hands'),
    sec: e.querySelector('.ug-sec'),
    sweep: [...e.querySelectorAll(`#${uid}-sw stop`)],
    bars: [...e.querySelectorAll('.ug-wave rect')],
  };
}
const WAVE_BASE = [12, 40, 50, 26, 10];
function setWatch(wt, { glow, furn, sec, t, sweep }) {
  if (sweep) sweep.forEach((v, k) => wt.sweep[k].setAttribute('stop-opacity', v.toFixed(3)));
  if (wt.entry) {
    // the saturated entry band hands over to the ice-white profile as the light comes up
    const u = clamp((glow - 0.35) / 0.65);
    wt.entry.setAttribute('opacity', (1 - u).toFixed(3));
    wt.glow.setAttribute('opacity', u.toFixed(3));
  } else wt.glow.setAttribute('opacity', clamp(glow).toFixed(3));
  wt.hot.setAttribute('opacity', (clamp((glow - 1) / 0.1) * 0.5).toFixed(3));
  wt.furn.setAttribute('opacity', (furn ** 1.25).toFixed(3)); // ticks and numerals trail the hands slightly
  wt.hands.setAttribute('opacity', furn.toFixed(3));
  wt.sec.setAttribute('transform', `rotate(${sec.toFixed(2)} 245.5 245.5)`);
  const cy = 245.5 + 146.5;
  wt.bars.forEach((r, k) => {
    const j = 1 + 0.2 * (2 * noise1(t * 8 + k * 7.31, 51 + k) - 1);
    const hh = WAVE_BASE[k] * j;
    r.setAttribute('y', (cy - hh / 2).toFixed(2));
    r.setAttribute('height', hh.toFixed(2));
  });
}

function mapSVG() {
  // Neutral stylised terrain map: procedural relief posterised into four teal-grey shades (turbulence +
  // diffuse light + discrete palette), flat valley floor and lowlands with organic edges, a dark river,
  // a pale route line. Rendered once into an image (labels and the location dot are HTML on top).
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 393" width="594" height="786">
  <defs>
    <filter id="ug-relief" x="0" y="0" width="297" height="393" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.011 0.019" numOctaves="3" seed="41" result="n"/>
      <feDiffuseLighting in="n" surfaceScale="15" diffuseConstant="1.05" lighting-color="#ffffff" result="d"><feDistantLight azimuth="315" elevation="38"/></feDiffuseLighting>
      <feComponentTransfer in="d">
        <feFuncR type="discrete" tableValues="0.106 0.141 0.180 0.212 0.255"/>
        <feFuncG type="discrete" tableValues="0.141 0.192 0.239 0.278 0.325"/>
        <feFuncB type="discrete" tableValues="0.212 0.271 0.318 0.357 0.400"/>
      </feComponentTransfer>
    </filter>
    <filter id="ug-edge" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="5" result="w"/>
      <feDisplacementMap in="SourceGraphic" in2="w" scale="14" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <linearGradient id="ug-band" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.24" stop-color="#C47AA6" stop-opacity="0"/><stop offset="0.38" stop-color="#C47AA6" stop-opacity="0.38"/>
      <stop offset="0.62" stop-color="#B275A6" stop-opacity="0.3"/><stop offset="0.78" stop-color="#B275A6" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="297" height="393" filter="url(#ug-relief)"/>
  <rect width="297" height="393" fill="url(#ug-band)" style="mix-blend-mode:soft-light"/>
  <g filter="url(#ug-edge)">
    <path d="M-5 296 C 30 286 70 300 96 318 L 104 398 L -5 398 Z" fill="#31445A" opacity="0.6"/>
    <path d="M226 304 C 250 296 280 300 302 292 L 302 398 L 200 398 C 210 360 214 330 226 304 Z" fill="#31445A" opacity="0.6"/>
    <path d="M-5 92 C 14 84 30 96 26 118 C 20 132 4 136 -5 132 Z" fill="#31445A"/>
    <path d="M122 -5 L214 -5 L222 40 L210 80 L202 120 L196 150 L214 175 L226 215 L218 260 L206 300 L176 312 L150 330 L128 360 L112 398 L82 398 L96 360 L110 320 L104 290 L96 250 L120 215 L140 190 L150 160 L140 130 L124 90 L118 40 Z" fill="#2B2C4C" opacity="0.92"/>
  </g>
  <g fill="#A3A3D8" opacity="0.85">
    <path d="M44 172 c8 -9 24 -11 30 -3 c-2 9 -18 13 -30 3 Z"/><path d="M256 136 c6 -9 19 -13 24 -7 c-2 9 -15 15 -24 7 Z"/>
  </g>
  <path d="M60 0 C 66 20 52 40 58 60 C 62 74 54 86 48 96" fill="none" stroke="#10162A" stroke-width="1.6" opacity="0.85"/>
  <path d="M152 250 C 142 280 124 300 114 330 C 106 358 92 380 80 396" fill="none" stroke="#0E1326" stroke-width="3" opacity="0.9"/>
  <path d="M272 -2 C 262 40 214 70 196 100 C 184 130 176 160 168 180 C 160 210 158 230 155 245 C 150 270 140 290 132 305 C 118 330 104 360 92 396"
    fill="none" stroke="#D2D8F0" stroke-width="1.1" opacity="0.85"/>
</svg>`;
}

/* --------------------------------------------------------------------------------------------
 * Scene state
 * ------------------------------------------------------------------------------------------ */
let S = null;
let mapBlob = null;

function lineSet(lines, kind, list) {
  // list: [{p (px), a (alpha)}]
  for (let i = 0; i < lines.length; i++) {
    const el = lines[i], it = list[i];
    if (!it || it.a <= 0.003) { if (el._on) { el.style.opacity = '0'; el._on = false; } continue; }
    const p = Math.round(it.p); // keyline tracks give the first of the 2 lit pixel columns/rows (+-0.5 px)
    el.style.transform = kind === 'v' ? `translateX(${p}px)` : `translateY(${p}px)`;
    el.style.opacity = it.a.toFixed(3);
    el._on = true;
  }
}

/** left -> right alpha mask from 5 samples at u = 0, .25, .5, .75, 1 */
const sweepMask = (v) => `linear-gradient(to right, ${v.map((a, k) => `rgb(0 0 0 / ${a.toFixed(3)}) ${k * 25}%`).join(', ')})`;
function setMask(el, m) {
  if (el._m !== m) { el.style.webkitMaskImage = m; el.style.maskImage = m; el._m = m; }
}
/** interpolate a keyframed list of 5-sample arrays at time x */
function sweepAt(x, frames) {
  if (x <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i++) {
    const [x1, v1] = frames[i];
    if (x <= x1) { const [x0, v0] = frames[i - 1], p = (x - x0) / (x1 - x0); return v0.map((a, k) => a + (v1[k] - a) * p); }
  }
  return frames[frames.length - 1][1];
}

function place(el, cx, cy, w, hh, s = 1) {
  el.style.transform = `translate(${(cx - w / 2).toFixed(2)}px, ${(cy - hh / 2).toFixed(2)}px) scale(${s.toFixed(5)})`;
}

export default {
  id: '05-underglow-lineup',
  title: 'Underglow lineup',
  t0: T0,
  t1: 21.4,
  mode: 'underglow',
  poster: 21.35,

  async mount(root, ctx) {
    const base = ctx.assets + 'icons/';
    const get = async (n) => (await (await fetch(base + n + '.svg')).text()).replace(/<svg /, '<svg aria-hidden="true" ');
    const icons = { moon: await get('bedtime_w300'), star: await get('star_fill') };
    const wrap = h('div', 'ug-root');
    root.appendChild(wrap);

    const lines = h('div', 'ug-lines');
    wrap.appendChild(lines);
    const V = [], H = [];
    for (let i = 0; i < 16; i++) { const e = h('div', 'ug-line ug-line--v', 'opacity:0'); lines.appendChild(e); V.push(e); }
    for (let i = 0; i < 9; i++) { const e = h('div', 'ug-line ug-line--h', 'opacity:0'); lines.appendChild(e); H.push(e); }

    // S1 hero pill
    const s1 = h('div', 'ug-shot', 'z-index:1');
    wrap.appendChild(s1);
    const pill = makePill(s1, 'Create', 58.8);

    // S2 hero watch
    const s2 = h('div', 'ug-shot', 'z-index:1');
    wrap.appendChild(s2);
    const watch = makeWatch(s2, 'ugw1', WATCH_STOPS_HERO, WATCH_STOPS_ENTRY);

    // S3 hero checklist
    const s3 = h('div', 'ug-shot', 'z-index:1');
    wrap.appendChild(s3);
    const card = makeChecklist(s3, icons, { rimH: 220, rimHr: 290, rimL: 0.52, rimR: 0.85, gbL: 0.8 }, 1.5);
    bakeCorners(card.glow, 376, 524, 63, 0.72, 0.8, 1.5);
    card.el.classList.add('ug-abs');

    // S4 lineup
    const s4 = h('div', 'ug-shot', 'z-index:1');
    wrap.appendChild(s4);
    const items = {};
    // icon button
    {
      const e = h('div', 'ug-iconbtn ug-item', 'width:60px;height:60px', sparkSVG({ size: 20, fill: '#FFFFFF', ...SPARK }));
      e.firstElementChild.style.marginTop = '2px'; // glyph centre 989.5 in the source
      s4.appendChild(e);
      items.icon = { el: e, cx: 91, cy: 988.5, w: 60, h: 60 };
    }
    // create pill (hero geometry 389.6 x 243.5 scaled to 128 x 80)
    {
      const p = makePill(s4, 'Create', 58.8);
      p.el.classList.add('ug-item', 'ug-pill--small');
      p.el.style.width = '389.6px';
      p.el.style.height = '243.5px';
      items.create = { el: p.el, pill: p, cx: 208, cy: 978, w: 389.6, h: 243.5, s: 80 / 243.5 };
    }
    // suggestion card
    {
      const sl = makeSlab(s4, 164, 151.5, 36, { gs: 0.36, rimH: 90, rimHr: 45, rimL: 1, rimR: 0.45 }, 'ug-item');
      sl.c.appendChild(h('div', null, 'position:absolute;left:15.5px;top:18px;width:20px;height:20px;color:#fff', sparkSVG({ size: 20, fill: '#FFFFFF', ...SPARK })));
      text(sl.c, 'Suggestion', { x: 15, cy: 51.5, size: 10.3, color: '#F2F4FC' });
      text(sl.c, 'Create a packing', { x: 14.5, cy: 97, size: 17.2 });
      text(sl.c, 'list for tonight', { x: 14.5, cy: 119, size: 17.2 });
      items.sugg = { el: sl.el, glow: sl.glow, cx: 378, cy: 866 + 151.5 / 2, w: 164, h: 151.5 };
    }
    // watch (hero watch scaled to 202.5 px)
    {
      const wt = makeWatch(s4, 'ugw2', WATCH_STOPS_LINEUP);
      wt.el.classList.add('ug-item');
      items.watch = { el: wt.el, cx: 587.5, cy: 1017.5 - 101.25, w: 491, h: 491, s: 202.5 / 491, wt };
    }
    // image suggestion card
    {
      const sl = makeSlab(s4, 261, 336.5, 46, { gs: 0.74, rimH: 165, rimHr: 100, rimR: 0.6 }, 'ug-item');
      const ph = h('div', 'ug-photo', 'left:17.5px;top:16px;width:226px;height:163px');
      const img = h('img', null, 'left:-252px;top:-72px;width:720px;height:490.2px');
      img.alt = '';
      img.src = '/assets/img/dusk-ridge.webp';
      img.decoding = 'sync';
      ph.appendChild(img);
      sl.c.appendChild(ph);
      text(sl.c, 'Northern lights', { x: 17, cy: 219.5, size: 23.4 });
      text(sl.c, 'viewing map', { x: 17, cy: 248.5, size: 23.4 });
      text(sl.c, 'Suggestion', { x: 19, cy: 294, size: 11, color: '#F2F4FC' });
      items.image = { el: sl.el, glow: sl.glow, cx: 713 + 130.5, cy: 681 + 336.5 / 2, w: 261, h: 336.5 };
      await ctx.loadImage('/assets/img/dusk-ridge.webp');
    }
    // packing list card
    {
      const ck = makeChecklist(s4, icons, { rimH: 270, rimHr: 180, rimL: 1, rimR: 0.65 }, 1, 524.5);
      ck.el.classList.add('ug-item');
      items.pack = { el: ck.el, glow: ck.glow, cx: 998 + 188, cy: 493 + 262.25, w: 376, h: 524.5 };
    }
    // phone slab with query bubble and map
    {
      const sl = makeSlab(s4, 454, 927.5, 101, { rimH: 300, rimHr: 190, rimR: 0.6 }, 'ug-item');
      const b = h('div', 'ug-bubble', 'left:129px;top:173px;width:300px;height:73px');
      text(b, 'Where’s the best place to view', { x: 23, cy: 24.5, size: 18 });
      text(b, 'the northern lights in Alaska?', { x: 23, cy: 47.5, size: 18 });
      sl.c.appendChild(b);
      // the terrain is rasterised once (static image) so moving the phone never re-runs the SVG filters
      const mapUrl = URL.createObjectURL(new Blob([mapSVG()], { type: 'image/svg+xml' }));
      const map = h('div', 'ug-map', 'left:23px;top:268px;width:297px;height:393px');
      const mi = h('img', null, 'position:absolute;left:0;top:0;width:297px;height:393px');
      mi.alt = '';
      mi.src = mapUrl;
      map.appendChild(mi);
      const lab = (str, cx, cy) => {
        const e = text(map, str, { x: cx - 40, cy, size: 11.8, w: 80, align: 'center' });
        e.style.textShadow = '0 0 2px rgb(28 32 52 / 0.7)';
      };
      lab('Wiseman', 179, 119);
      lab('Coldfoot', 153, 264);
      map.appendChild(h('div', null, 'position:absolute;left:161.5px;top:175.5px;width:17px;height:17px;box-sizing:border-box;border-radius:50%;background:#E97385;border:1.6px solid #fff'));
      map.appendChild(h('div', null, 'position:absolute;left:167.2px;top:181.2px;width:5.6px;height:5.6px;border-radius:50%;background:#fff'));
      sl.c.appendChild(map);
      await ctx.loadImage(mapUrl);
      mapBlob = mapUrl;
      items.phone = { el: sl.el, glow: sl.glow, cx: 1402 + 227, cy: 90 + 927.5 / 2, w: 454, h: 927.5 };
    }

    // ignition flares on the tall slabs (static textures; only their opacity changes per frame)
    for (const key of ['phone', 'pack', 'image']) {
      const rec = items[key], fx = SLAB_FX[key];
      rec.flare = flareCanvas(rec.w, rec.h, key === 'phone' ? 101 : key === 'pack' ? 63 : 46, fx.H);
      rec.flare.style.opacity = '0';
      rec.el.insertBefore(rec.flare, rec.glow.nextSibling);
    }
    items.phone.r = 101; items.pack.r = 63; items.image.r = 46; items.sugg.r = 36;
    for (const key of ['phone', 'pack', 'image', 'sugg']) {
      const rec = items[key], fx = SLAB_FX[key];
      bakeCorners(rec.glow, rec.w, rec.h, rec.r, fx.cl, fx.cr);
    }

    S = { wrap, V, H, s1, s2, s3, s4, pill, watch, card, items, shot: -1 };
    // Pre-warm the lineup (S4): its first paint (the rasterised SVG map, the photo, eight slab glows)
    // cost a 140-166 ms frame at CUT4 in real-time playback. Paint one S4 frame during mount, as
    // scenes 02 and 04 do; the stage calls update(t) with the real time right after.
    this.update(CUT4 + 2 / 60);
    await new Promise((res) => { let n = 0; const tick = () => (++n >= 3 ? res() : requestAnimationFrame(tick)); requestAnimationFrame(tick); setTimeout(res, 1000); });
  },

  update(t) {
    const f = fi(t);
    const shot = t < CUT2 - 0.5 / 60 ? 1 : t < CUT3 - 0.5 / 60 ? 2 : t < CUT4 - 0.5 / 60 ? 3 : 4;
    if (shot !== S.shot) {
      S.s1.style.display = shot === 1 ? '' : 'none';
      S.s2.style.display = shot === 2 ? '' : 'none';
      S.s3.style.display = shot === 3 ? '' : 'none';
      S.s4.style.display = shot === 4 ? '' : 'none';
      S.shot = shot;
    }
    let vl = [], hl = [];

    if (shot === 1) {
      const [V0, V1, H0, H1] = rowAt(HERO, HERO_I0, f, 10, 44);
      const w = V1 - V0, hh = H1 - H0, cx = (V0 + V1) / 2, cy = (H0 + H1) / 2;
      const s = Math.max(1, hh / 243.5);
      const lt = t - T0;
      const el = S.pill.el;
      el.style.width = (w / s).toFixed(2) + 'px';
      el.style.height = (hh / s).toFixed(2) + 'px';
      place(el, cx, cy, w / s, hh / s, s);
      setPillRims(S.pill, pillSides(kf(lt, PILL_B), kf(lt, PILL_T), kf(lt, PILL_L), kf(lt, PILL_R)));
      S.pill.label.style.opacity = kf(lt, PILL_TEXT).toFixed(3);
      // the label grows from ~0.76x to 1x around its centre while it fades in (source ink width 138 -> 172 px)
      S.pill.label.style.transform = `translateY(${PILL_LABEL_DY}px) scale(${kf(lt, PILL_TEXT_S).toFixed(4)})`;
      vl = [{ p: V0, a: 1 }, { p: V1, a: 1 }];
      hl = [{ p: H0, a: 1 }, { p: H1, a: 1 }];
    } else if (shot === 2) {
      const [V0, V1, H0, H1] = rowAt(HERO, HERO_I0, f, 45, 77);
      const d = (V1 - V0 + H1 - H0) / 2, cx = (V0 + V1) / 2, cy = (H0 + H1) / 2;
      const lt = t - CUT2;
      place(S.watch.el, cx, cy, 491, 491, d / 491);
      setWatch(S.watch, { glow: kf(lt, WATCH_GLOW), furn: kf(lt, WATCH_FURN), sec: 145.75 + 12.9 * lt, t });
      vl = [{ p: cx - d / 2, a: 1 }, { p: cx + d / 2, a: 1 }];
      hl = [{ p: cy - d / 2, a: 1 }, { p: cy + d / 2, a: 1 }];
    } else if (shot === 3) {
      const [V0, V1, H0, H1] = rowAt(HERO, HERO_I0, f, 78, 106);
      const s = (V1 - V0) / 376, cx = (V0 + V1) / 2, cy = (H0 + H1) / 2;
      const lt = t - CUT3;
      const el = S.card.el;
      place(el, cx, cy, 376, 524, s);
      el.style.opacity = kf(lt, CARD_FADE).toFixed(3);
      const sw = sweepAt(lt, CARD_SWEEP);
      setMask(S.card.glow, sw.every((v) => v >= 0.999) ? 'none' : sweepMask(sw));
      for (const p of S.card.parts) {
        const r = kf((t - p.t50) * 60, ROW_CURVE);
        for (const e of p.els) {
          e.style.opacity = r.toFixed(3);
          // header, title and rows all rise 7 card px on the reveal curve (title top 346 -> 309 px, 19.783-20.100)
          // (cleared once settled, so the final raster does not depend on the seek history)
          e.style.transform = r < 1 ? `translateY(${(7 * (1 - r)).toFixed(2)}px)` : '';
        }
      }
      vl = [{ p: V0, a: 1 }, { p: V1, a: 1 }];
      hl = [{ p: H0, a: 1 }, { p: H1, a: 1 }];
    } else {
      for (const it of ITEMS) {
        const rec = S.items[it.key];
        const off = rowAt(LINEUP[it.col], LINEUP_I0, f, LINEUP_I0, LINEUP_I0 + LINEUP[it.col].length - 1);
        const a = clamp((t - (20.2567 + 0.0325 * it.n)) / 0.0617 + 0.5);
        const g = kf((f - it.f50) / it.k, IGNITE) * it.P;
        // glow across the item's width (5 samples): the light comes on from the right
        const sc = Math.min(1, it.w / 260);
        const gx = SWEEP_D.map((d) => kf((f - it.f50 - d * sc) / it.k, IGNITE));
        gx[4] = Math.min(gx[4], gx[3]); // the right-end sample must not run ahead of u = .75 (corner over-bright on ignition)
        const cx = rec.cx + off;
        place(rec.el, cx, rec.cy, rec.w, rec.h, rec.s || 1);
        rec.el.style.opacity = a.toFixed(3);
        if (it.key === 'watch') {
          setWatch(rec.wt, { glow: it.P * kf(t, WATCH_BLOOM), furn: 1, sec: 224 + 12.9 * (t - 21.35), t, sweep: gx });
        } else if (it.key === 'create') {
          // lineup pill: bottom-lit, brightest at the bottom right, top rim essentially dark
          setPillRims(rec.pill, pillSides(g * 0.9, g * 0.05, g * 0.6, g * 0.7, 0.8));
        } else if (it.key === 'icon') {
          // a thin, nearly even rim ring, brightest at the top and left (#263867 4 px in at the top), weak bottom glow
          rec.el.style.boxShadow = `inset 0 0 4px 1px rgb(62 92 170 / ${(0.55 * g + 0.15).toFixed(3)}), ` +
            `inset 3px 4px 6px -1px rgb(92 132 236 / ${(0.95 * g).toFixed(3)}), inset 0 -4px 6px -3px rgb(112 160 245 / ${(0.2 * g).toFixed(3)})`;
        } else {
          rec.glow.style.opacity = it.P;
          const fx = SLAB_FX[it.key];
          setMask(rec.glow, gx.every((v) => v >= 0.999) ? 'none' : sweepMask(gx));
          if (rec.flare) rec.flare.style.opacity = (fx.a * kf(f - it.f50 + fx.sh, FLARE_ENV)).toFixed(3);
        }
        const x0 = it.x0 + off;
        // keylines are at full strength from the first frame the item is on screen (no visible fade, s05 section 2.2)
        const la = a > 0 ? 1 : 0;
        vl.push({ p: x0, a: la }, { p: x0 + it.w, a: la });
        hl.push({ p: it.top, a: 1 });
      }
      hl.push({ p: BASE - 0.5, a: 1 });
    }
    lineSet(S.V, 'v', vl);
    lineSet(S.H, 'h', hl);
  },

  unmount() {
    if (mapBlob) URL.revokeObjectURL(mapBlob);
    mapBlob = null;
    S = null;
  },
};
