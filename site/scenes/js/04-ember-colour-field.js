/**
 * 04-ember-colour-field — video window 14.850-18.650 s (SP9 "Halftone typing -> colour-field reveal").
 *
 * Shots (true video time, frame = t * 60):
 *   1  14.850-15.483 (f891-929)  Phone home on the ember sparkle halftone. Camera pull-back
 *                                w = 410 + 75e^(-t/28ms) + 202e^(-t/280ms); greeting grey->white (~80 ms);
 *                                UI chrome (key caps, fills, status, glow band) fades in 14.94-15.00;
 *                                keyboard rises (tau 68 ms from 14.883) and pushes the in-app bar up.
 *   2  15.500-16.567 (f930-994)  Scale match cut onto the glass prompt bar. "Help me imagine Alaska"
 *                                typed at 50 ms/char (first char 14.983) with an accent trail decaying to
 *                                #989698 in 420 ms. Camera H = 185 + 73.5e^(-t/315ms); the bar's layout
 *                                width eases to its final size (tau 220 ms, measured per frame); caret off
 *                                at 16.500; halftone hue restarts dark red -> violet.
 *   3  16.583-17.083 (f995-1025) 4:3 card on the sky field, depth/luminance fog reveal.
 *      17.100 / 17.117           colour wash 50 % / 75 % of the red field.
 *   4  17.133-17.633 (f1028-1058) 3:4 card on the red field, dark fog, red forms first.
 *      17.650 / 17.667           colour wash 50 % / 75 % of the lilac field.
 *   5  17.683-18.633 (f1061-1118) ~1:1 card on the lilac field: white -> flat silhouettes -> photo.
 *      18.650 (f1119)            hard cut to black (next segment).
 *
 * Colours: the analysis palette was sampled from JPEG frames decoded as BT.601; the source is BT.709.
 * Saturated values here are re-decoded (BT.709) so they match the film as a browser shows it.
 *
 * update(t) is pure in t: canvas pixels, DOM text and styles are all derived from t only.
 */
import {
  clamp, lerp, smoothstep, expDecay, keyframes, mixOklab, withAlpha, parseColor, toHex, rad, fbm2, resolveEase,
  createTypewriter, loadIcon,
} from '/assets/energy/energy.js';

const T0 = 14.85;
const T1 = 18.65;
const IMG = '/assets/img/';

// Shot boundaries in frames (60 fps).
const F_PHONE = 891, F_BAR = 930, F_MTN = 995, F_WASH1 = 1026, F_PORT = 1028, F_WASH2 = 1059, F_FLOW = 1061, F_OUT = 1119;
const tf = (f) => f / 60;

// ---------------------------------------------------------------- module state (created in mount)
let bg = null;          // full-stage canvas record
let haloPhone = null;   // world halftone, phone shot
let haloBar = null;     // world halftone, bar shot
let glow = null;        // in-phone glow canvas record
let glowStars = null;   // halftone used for the in-app glow band
let phone = null, content = null, kb = null, greet = null;
let bar = null, typer = null;
let cards = null;

// ---------------------------------------------------------------- helpers
/** Two animation frames (one painted frame), with a timeout so hidden tabs never hang the mount. */
const paint2 = () => new Promise((res) => {
  let done = false;
  const fin = () => { if (!done) { done = true; res(); } };
  requestAnimationFrame(() => requestAnimationFrame(fin));
  setTimeout(fin, 120);
});
const div = (cls, parent, html) => {
  const d = document.createElement('div');
  if (cls) d.className = cls;
  if (html != null) d.innerHTML = html;
  if (parent) parent.appendChild(d);
  return d;
};

function roundRectPath(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/**
 * Local sparkle halftone (B2). Same lattice and star geometry as energy.js createHalftoneSparkle,
 * plus the controls the film needs (upstream proposal in the build notes):
 *   lo/hi      light-field contrast (smoothstep edges on the fbm field): large bright patches with
 *              near-touching stars and large empty voids;
 *   warpAmp/warpLen  low-frequency lattice warp (wavelength = 2*pi*warpLen), so rows undulate;
 *   shadow     very low-frequency multiplier {scale, lo, hi} that carves large empty blobs;
 *   blobs      fixed field multipliers [{x, y, r, k, sx}] (k > 0 darkens, k < 0 brightens), used for
 *              the soft dark blob behind the hero and a gentle centre lift;
 *   gamma/floor  I^gamma plus a small floor where the field is present: a few bright blobs over a
 *              dim, still populated field, with empty voids only where the field drops below lo;
 *   levels/dimK  stars are binned by field intensity and the faint ones drawn dimmer
 *              (colour x lerp(dimK, 1, I)), so bright blobs read brighter than the voids' edges;
 *   bottomTint  rows towards the bottom shift to this colour (amount ramped per render).
 */
function sparkleField(ctx, o) {
  const W = o.width ?? 1920, H = o.height ?? 1080, pitch = o.pitch, span = o.span ?? 0.75, c = o.valley ?? 0.13;
  const wa = o.warpAmp ?? 12, wl = o.warpLen ?? 520, fs = o.fieldScale ?? 520, fv = o.fieldSpeed ?? 30;
  const lo = o.lo ?? 0.3, hi = o.hi ?? 0.66, oct = o.octaves ?? 3, seed = o.seed ?? 7;
  const blobs = o.blobs || [], bottom = o.bottomTint || null, bands = 8;
  const levels = o.levels ?? 1, dimK = o.dimK ?? 1, gamma = o.gamma ?? 1, floor = o.floor ?? 0;
  const shadow = o.shadow || null;
  return {
    /** cull: optional {x0, x1, y0, y1} in field coordinates, an opaque occluder (skipped, saves time). */
    render(t, colour, gain = 1, tint = 1, cull = null) {
      const ca = Math.cos(rad(45)), sa = Math.sin(rad(45)), P = pitch;
      const paths = Array.from({ length: bands * levels }, () => new Path2D());
      const n = Math.ceil((Math.hypot(W, H) / 2 + P * 2) / P), cx = W / 2, cy = H / 2;
      for (let i = -n; i <= n; i++) {
        for (let j = -n; j <= n; j++) {
          let x = cx + (i * ca - j * sa) * P, y = cy + (i * sa + j * ca) * P;
          if (x < -P || x > W + P || y < -P || y > H + P) continue;
          x += wa * Math.sin(y / wl + t * 0.7 + seed);
          y += wa * Math.cos((x / wl) * 1.13 + t * 0.5);
          if (cull && x > cull.x0 && x < cull.x1 && y > cull.y0 && y < cull.y1) continue;
          const fv0 = fbm2(x / fs + seed, y / fs - (t * fv) / fs, oct, seed);
          let I = smoothstep(lo, hi, fv0);
          if (gamma !== 1) I = Math.pow(I, gamma);
          if (floor) I = floor * smoothstep(lo - 0.15, lo + 0.05, fv0) + (1 - floor) * I;
          if (shadow) I *= smoothstep(shadow.lo, shadow.hi, fbm2(x / shadow.scale + 3.1, y / shadow.scale - t * 0.04, 2, seed + 101));
          for (const h of blobs) {
            I *= 1 - h.k * (1 - smoothstep(h.r * 0.3, h.r, Math.hypot((x - h.x) / (h.sx ?? 1), y - h.y)));
          }
          I = Math.min(1, I);
          const r = (span * P * I * gain) / 2;
          if (r < 0.35) continue;
          const b = Math.min(bands - 1, Math.max(0, Math.floor((y / H) * bands)));
          const q = Math.min(levels - 1, Math.floor(I * levels));
          const p = paths[b * levels + q], k = c * r;
          p.moveTo(x, y - r);
          p.quadraticCurveTo(x + k, y - k, x + r, y);
          p.quadraticCurveTo(x + k, y + k, x, y + r);
          p.quadraticCurveTo(x - k, y + k, x - r, y);
          p.quadraticCurveTo(x - k, y - k, x, y - r);
        }
      }
      for (let b = 0; b < bands; b++) {
        const base = bottom ? mixOklab(colour, bottom, smoothstep(0.35, 1, (b + 0.5) / bands) * 0.6 * tint) : colour;
        const rgb = levels > 1 ? parseColor(base) : null;
        for (let q = 0; q < levels; q++) {
          const f = levels > 1 ? lerp(dimK, 1, (q + 0.5) / levels) : 1;
          ctx.fillStyle = rgb ? toHex([rgb[0] * f, rgb[1] * f, rgb[2] * f]) : base;
          ctx.fill(paths[b * levels + q]);
        }
      }
    },
  };
}

// ---------------------------------------------------------------- shot 1 timing and colour
const phoneW = (t) => { const d = Math.max(0, t - T0); return 410 + 75 * Math.exp(-d / 0.028) + 202 * Math.exp(-d / 0.28); };
// tau 62 ms (re-fit on the in-app "+" track: p = 0.41 / 0.56 / 0.66 / 0.84 / 0.98 at 14.917 / .933 / .95 / 15.0 / 15.1)
const barProgress = (t) => (t < 14.883 ? 0 : expDecay(t - 14.883, 0.062));
// Keyboard: ease-out cubic over 266 ms (review: 1/3 of the travel at 14.917, ~97 % by 15.08, at rest by 15.1)
const kbProgress = (t) => { const u = clamp((t - 14.883) / 0.266); return 1 - (1 - u) ** 3; };
// In-app bar contents widen symmetrically as the keyboard pushes the bar up: "+" to voice-glyph span
// 0.852 / 0.891 / 0.915 / 0.935 of the rest span at 14.900 / .917 / .933 / .950, at rest by 15.1
// (the rest layout matches the film's glyph x at 15.483 within 1 px). Fit: 1 - 0.148 e^(-(t-14.9)/61ms).
// Before 14.90: 0.77 at 14.850-14.867 (measured "+" to mic span), then up to 0.852.
const barWiden = (t) => (t < 14.9 ? lerp(0.77, 0.852, smoothstep(14.867, 14.9, t)) : 1 - 0.148 * Math.exp(-(t - 14.9) / 0.061));
// Red -> pink inner glow of the in-app bar (14.95-15.30), peak colour and opacity (review colour profile).
const BAR_GLOW_C = [[14.95, '#3E0000'], [15.0, '#561A28'], [15.1, '#5A1F38'], [15.25, '#452142'], [15.4, '#2A1830']];
const BAR_GLOW_A = [[14.935, 0], [14.952, 1], [15.3, 1], [15.483, 0]];
// Phone rim reflects the halftone hue: copper -> crimson -> violet, brighter at the end (review rim column).
// Values are the ring colour; from 15.1 they are lifted so the anti-aliased 1 px ring reads at the measured
// brightest-column colour (#1D1016 / #23131F / #241A2C at 15.1 / 15.25 / 15.483).
const RIM_KEYS = [[14.85, '#110A08'], [14.917, '#160A0B'], [15.0, '#1E0F14'], [15.1, '#22131A'], [15.25, '#2A1726'], [15.483, '#3C2B49']];
const chromeIn = (t) => smoothstep(14.935, 15.0, t);
// World halftone peak colours per shot (s04 E1, re-decoded BT.709).
const PHONE_DOTS = [[0, '#381D16'], [0.2, '#43191A'], [0.38, '#512A39'], [0.633, '#4F3960']];
const BAR_DOTS = [[0, '#37131A'], [0.23, '#5D2A3C'], [0.48, '#6C3862'], [0.73, '#623A69'], [0.98, '#543C6E']];
// In-app glow band, average colour at rest-stage rows 478 / 513 / 530 / 577 / 623 (sampled per 50 ms).
const GLOW_ROWS = [478, 513, 530, 577, 623];
const GLOW_KEYS = [
  [14.935, ['#000000', '#000000', '#000000', '#000000', '#000000']],
  [14.967, ['#000000', '#160000', '#391617', '#200009', '#3D0C33']],
  [15.0, ['#130A0F', '#220E18', '#3F222B', '#2D111F', '#4A1F44']],
  [15.05, ['#160C16', '#2A1123', '#46273A', '#391930', '#4D254F']],
  [15.1, ['#180D19', '#33162D', '#47283A', '#442144', '#49284E']],
  [15.15, ['#1C0F1F', '#361A38', '#502D49', '#4E2853', '#583166']],
  [15.2, ['#1D1122', '#3E2043', '#4A2752', '#4D2857', '#633B7E']],
  [15.25, ['#1D1127', '#3C2147', '#4A295A', '#4D2E62', '#5F3E89']],
  [15.3, ['#1D132A', '#3C224E', '#45285E', '#49306A', '#54418F']],
  [15.35, ['#1E142B', '#3B2655', '#442C64', '#3E2F6C', '#4A4494']],
  [15.4, ['#241734', '#3C2A5D', '#45316C', '#372E69', '#414593']],
  [15.45, ['#261938', '#3A2B5D', '#403370', '#2D2C65', '#394392']],
  [15.483, ['#241937', '#392A5E', '#3C3170', '#2D2D66', '#38438E']],
];

// ---------------------------------------------------------------- shot 2 timing and colour
const BAR_LAYOUT_H = 185;   // layout height; the camera scales the bar by H(t) / 185
const camH = (t) => { const d = Math.max(0, t - tf(F_BAR)); return 185 + 73.5 * Math.exp(-d / 0.315) + 6.5 * Math.exp(-d / 0.012); };
// Bar half-width in layout px: measured 330 -> 426, exponential tau 220 ms from the cut.
const barHalf = (t) => 426 - 96 * Math.exp(-Math.max(0, t - tf(F_BAR)) / 0.22);
const TYPE_START = 899 / 60; // first character, frame 899 (11 chars already typed at the 15.500 cut)
const PRETYPED = 11; // "Help me ima" is on screen at the cut
const TYPE_EASE = resolveEase([0.3, 0, 0.4, 1]); // createTypewriter's default decay ease
const ACCENT_KEYS = [[15.5, '#B04557'], [15.73, '#A54F72'], [15.95, '#9C508F'], [16.03, '#A04BA8']];

// ---------------------------------------------------------------- cards (shots 3-5)
const CARD_SPECS = [
  {
    id: 'mountain', src: 'alaska-mountains.webp', crop: [0, 0, 1423, 1067], buf: [885, 665],
    field: '#B2E4FD', fog: '#84D0F3', f0: F_MTN,
    w: 885, h: 665, s0w: 0.82, s0h: 0.82, tau: 0.285, r0: 89.5, rA: 64.7,
    T: [[0, 0.32], [0.083, 0.6], [0.167, 0.85], [0.3, 1.12], [0.435, 1.4]], soft: 0.34,
    // near zone already crisp at the cut (blur 2 px -> 0) but still ~50 % hazed for the first 100 ms
    blur: [2, 0.06], hazeHold: [0.5, 0.1],
    // grade: lift the dark forest band towards the film's hazy teal (card mean L 123 at 17.083)
    grade: { op: 'screen', stops: [[0, 'rgba(95,168,208,0.22)'], [1, 'rgba(95,168,208,0.42)']] },
  },
  {
    id: 'portrait', src: 'red-parka.webp', crop: [425, 285, 375, 500], buf: [500, 666],
    field: '#FD4C41', fog: '#210E0C', f0: F_PORT,
    w: 500, h: 666, s0w: 0.822, s0h: 0.822, tau: 0.28, r0: 73.5, rA: 50.1,
    // fully revealed by ~17.45 (dt 0.32), no fog left on the late (bright) regions
    T: [[0, 0.1], [0.1, 0.32], [0.22, 0.7], [0.29, 1.05], [0.32, 1.32]], soft: 0.3,
    // grade: red-lit and dark (film card mean #7A0E0D-#8E0C11, L 37-40) instead of a bright snow scene
    grade: { op: 'multiply', stops: [[0, '#E0202A'], [1, '#C8141E']] },
    blur: [26, 0.147],
  },
  {
    id: 'flower', src: 'fireweed.webp', crop: [0, 520, 1100, 1100], buf: [640, 640],
    field: '#E1BBF6', fog: '#FFFFFF', f0: F_FLOW,
    w: 608, h: 640, s0w: 0.859, s0h: 0.825, tau: 0.333, r0: 67.5, rA: 46.8,
    T: [[0, 0.05], [0.1, 0.2], [0.2, 0.35], [0.32, 0.55], [0.45, 0.65], [0.6, 0.76], [0.75, 0.95], [0.95, 1.16]], soft: 0.12,
    blur: [6, 0.15],
  },
];

function makeCanvas(w, h, read = false) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, g: c.getContext('2d', read ? { willReadFrequently: true } : undefined) };
}

/** Rank-equalise a Float32Array to 0..1 (deterministic tie-break by index). */
function equalise(a) {
  const idx = new Uint32Array(a.length);
  for (let i = 0; i < a.length; i++) idx[i] = i;
  idx.sort((i, j) => a[i] - a[j] || i - j);
  const out = new Float32Array(a.length);
  for (let k = 0; k < idx.length; k++) out[idx[k]] = k / (idx.length - 1);
  return out;
}

function rgb2hsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d > 1e-6) {
    if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  return [h, mx > 0 ? d / mx : 0, mx];
}

/** Build the per-card buffers and reveal maps (half resolution) from the decoded photo. */
function buildCard(spec, img) {
  const [bw, bh] = spec.buf, [sx, sy, sw, sh] = spec.crop;
  const sharp = makeCanvas(bw, bh);
  sharp.g.imageSmoothingQuality = 'high';
  sharp.g.drawImage(img, sx, sy, sw, sh, 0, 0, bw, bh);
  if (spec.grade) {
    const gr = sharp.g.createLinearGradient(0, 0, 0, bh);
    spec.grade.stops.forEach(([o, c]) => gr.addColorStop(o, c));
    sharp.g.globalCompositeOperation = spec.grade.op;
    sharp.g.fillStyle = gr;
    sharp.g.fillRect(0, 0, bw, bh);
    sharp.g.globalCompositeOperation = 'source-over';
  }
  const mw = Math.round(bw / 2), mh = Math.round(bh / 2);
  const small = makeCanvas(mw, mh, true);
  small.g.filter = spec.id === 'flower' ? 'blur(1px)' : spec.id === 'portrait' ? 'blur(10px)' : 'blur(5px)';
  small.g.fillStyle = '#808080';
  small.g.fillRect(0, 0, mw, mh);
  small.g.drawImage(img, sx, sy, sw, sh, 0, 0, mw, mh);
  const px = small.g.getImageData(0, 0, mw, mh).data;
  const n = mw * mh, raw = new Float32Array(n), raw2 = new Float32Array(n);
  let mr = 0, mg = 0, mb = 0;
  const mid = spec.id === 'flower' ? small.g.createImageData(mw, mh) : null;
  for (let i = 0; i < n; i++) {
    const r = px[i * 4] / 255, g = px[i * 4 + 1] / 255, b = px[i * 4 + 2] / 255;
    mr += r; mg += g; mb += b;
    const L = 0.299 * r + 0.587 * g + 0.114 * b, y = Math.floor(i / mw) / (mh - 1);
    const cx = (i % mw) / (mw - 1) - 0.5, cy = y - 0.5;
    if (spec.id === 'mountain') {
      // near (bottom, dark) first; far ridges, peak, snow, sky and cloud last ("haze burning off")
      raw[i] = 0.4 * L + 0.6 * (1 - y) + 0.2 * smoothstep(0.7, 0.95, L);
    } else if (spec.id === 'portrait') {
      // red forms first (the parka is the nearest form), then the figure, bright snow last
      const red = clamp((r - Math.max(g, b)) * 2.4);
      raw[i] = 0.75 * L + 0.6 * (1 - red) + 0.25 * Math.hypot(cx * 1.3, cy);
    } else {
      const [h, s] = rgb2hsv(r, g, b);
      const flower = smoothstep(0.2, 0.35, s) * (h > 255 && h < 335 ? 1 : 0);
      const stem = smoothstep(0.18, 0.32, s) * (h >= 335 || h < 30 ? 1 : 0);
      const fg = Math.max(flower, stem), rr = Math.min(1, Math.hypot(cx, cy) * 1.5);
      // the nearest stalk (right edge) is fully revealed as a coherent coral -> pink silhouette on the cut
      // frame (film: saturated foreground stalk at once, lavender flowers next); its photo comes with the flowers
      const dx = Math.abs(cx + 0.5 - 0.825 + 0.03 * (y - 0.42));
      const near = y > 0.42 && (dx < 0.006 + 0.016 * smoothstep(0.42, 0.5, y) + 0.022 * smoothstep(0.5, 0.8, y) || (fg > 0.3 && dx < 0.065 && y < 0.76));
      // mask 1 (fog -> flat colour): stems at once, flowers next, background (centre-out) last
      raw[i] = near ? -0.2 : stem > 0.5 ? 0.0 + 0.06 * y : fg > 0.5 ? 0.12 + 0.16 * (1 - y) : 0.52 + 0.1 * rr;
      // mask 2 (flat colour -> photo): stems, then flower texture, background last
      raw2[i] = near ? 0.3 : stem > 0.5 ? 0.42 : fg > 0.5 ? 0.3 + 0.12 * (1 - y) : 0.7 + 0.1 * rr;
      // flat silhouette colour: lavender flowers, pink stems, mint background. Lavender and mint were
      // tuned from the s04 E11 estimates (#c8b4f0 / #bfeedd, BT.601 JPEG decode) and are re-decoded
      // BT.709 with tools/fix709.py (#C4B2F2 -> #C5B7F4, #BEEEDE -> #BAE8DE; compare improves at
      // 17.80-18.30). The pink is within ~8 levels of the BT.709 stalk colour at f1066 (#EF8FAE).
      const m = near ? [lerp(240, 236, (y - 0.42) / 0.58), lerp(128, 150, (y - 0.42) / 0.58), lerp(112, 190, (y - 0.42) / 0.58)]
        : stem > 0.5 ? [236, 150, 178] : fg > 0.5 ? [197, 183, 244] : [186, 232, 222];
      mid.data[i * 4] = m[0]; mid.data[i * 4 + 1] = m[1]; mid.data[i * 4 + 2] = m[2]; mid.data[i * 4 + 3] = 255;
    }
  }
  const card = {
    spec, sharp, mw, mh,
    map: spec.id === 'flower' ? raw : equalise(raw),
    map2: spec.id === 'flower' ? raw2 : null,
    mean: `rgb(${Math.round((mr / n) * 255)},${Math.round((mg / n) * 255)},${Math.round((mb / n) * 255)})`,
    blurC: makeCanvas(bw, bh), tmp: makeCanvas(bw, bh), out: makeCanvas(bw, bh),
    maskC: makeCanvas(mw, mh), maskD: null, midC: null,
  };
  card.maskD = card.maskC.g.createImageData(mw, mh);
  if (mid) {
    const mc = makeCanvas(mw, mh);
    mc.g.putImageData(mid, 0, 0);
    card.midC = makeCanvas(bw, bh);
    card.midC.g.filter = 'blur(1px)';
    card.midC.g.drawImage(mc.c, 0, 0, bw, bh);
    card.midC.g.filter = 'none';
  }
  return card;
}

/** Write the threshold mask 1 - smoothstep(T - soft, T, map) into card.maskC. */
function writeMask(card, map, T, soft) {
  const d = card.maskD.data, e0 = T - soft;
  for (let i = 0, n = map.length; i < n; i++) {
    const x = (map[i] - e0) / soft;
    const s = x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
    d[i * 4 + 3] = Math.round(255 * (1 - s));
  }
  card.maskC.g.putImageData(card.maskD, 0, 0);
}

/** Draw `src` through the current mask onto card.out. */
function drawMasked(card, src) {
  const { tmp, out, maskC } = card, [bw, bh] = card.spec.buf;
  tmp.g.globalCompositeOperation = 'source-over';
  tmp.g.clearRect(0, 0, bw, bh);
  tmp.g.drawImage(src, 0, 0);
  tmp.g.globalCompositeOperation = 'destination-in';
  tmp.g.imageSmoothingQuality = 'high';
  tmp.g.drawImage(maskC.c, 0, 0, bw, bh);
  tmp.g.globalCompositeOperation = 'source-over';
  out.g.drawImage(tmp.c, 0, 0);
}

/** Render the card's revealed image for local time dt; returns the canvas to draw. */
function renderCard(card, dt) {
  const s = card.spec, [bw, bh] = s.buf;
  const T = keyframes(dt, s.T);
  const sigma = s.blur[0] * Math.exp(-Math.max(0, dt) / s.blur[1]);
  if (T - s.soft > 1.0001 && sigma < 0.25 && !(s.hazeHold && dt < s.hazeHold[1])) return card.sharp.c;
  let photo = card.sharp.c;
  if (sigma >= 0.25) {
    const b = card.blurC.g; // blurred photo, padded with the mean colour so the edges do not darken
    b.filter = 'none';
    b.fillStyle = card.mean;
    b.fillRect(0, 0, bw, bh);
    b.filter = `blur(${sigma.toFixed(2)}px)`;
    b.drawImage(card.sharp.c, 0, 0);
    b.filter = 'none';
    photo = card.blurC.c;
  }
  const o = card.out.g;
  o.globalCompositeOperation = 'source-over';
  o.fillStyle = s.fog;
  o.fillRect(0, 0, bw, bh);
  writeMask(card, card.map, T, s.soft);
  if (s.id === 'flower') {
    drawMasked(card, card.midC.c);
    writeMask(card, card.map2, T, s.soft);
  }
  drawMasked(card, photo);
  if (s.hazeHold) {
    const a = s.hazeHold[0] * (1 - smoothstep(0, s.hazeHold[1], dt));
    if (a > 0.002) { o.globalAlpha = a; o.fillStyle = s.fog; o.fillRect(0, 0, bw, bh); o.globalAlpha = 1; }
  }
  return card.out.c;
}

function drawCardShot(g, card, t) {
  const s = card.spec, dt = t - tf(s.f0);
  g.fillStyle = s.field;
  g.fillRect(0, 0, 1920, 1080);
  const e = Math.exp(-Math.max(0, dt) / s.tau);
  const h = s.h * (1 - (1 - s.s0h) * e), w = s.w * (1 - (1 - s.s0w) * e);
  const r = s.rA + (s.r0 - s.rA) * e;
  const x = 959.5 - w / 2, y = 540 - h / 2;
  const src = renderCard(card, dt);
  const [bw, bh] = s.buf, ar = w / h;
  let sw = bw, sh = bh; // object-fit: cover into the current card aspect
  if (ar < bw / bh) sw = bh * ar; else sh = bw / ar;
  g.save();
  roundRectPath(g, x, y, w, h, r);
  g.clip();
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, (bw - sw) / 2, (bh - sh) / 2, sw, sh, x, y, w, h);
  g.restore();
}

// ---------------------------------------------------------------- DOM builders
async function buildPhone(root, ctx) {
  const icon = (name, size) => loadIcon(name, { base: ctx.assets + 'icons/' }).then((svg) => `<span class="s4-ico" style="--ge-icon-size:${size}px">${svg}</span>`);
  const [menu, edit, wifi, batt, mic, wave, shift, bksp, ret, mood, mic2] = await Promise.all([
    icon('menu', 32), icon('edit', 33), icon('wifi_fill', 19), icon('battery_full_alt_fill', 28),
    icon('mic_w300', 26), icon('graphic_eq', 22), icon('shift', 26), icon('backspace', 26), icon('keyboard_return', 26),
    icon('mood', 30), icon('mic', 34),
  ]);
  // 4-bar signal (generic bars) and a thin 2 px "+" for the in-app bar (the film's in-app glyphs are light)
  const sig = '<span class="s4-ico s4-sig"><svg viewBox="0 0 20 14" aria-hidden="true"><rect x="0" y="9" width="3.4" height="5" rx="1"/>'
    + '<rect x="5.3" y="6.3" width="3.4" height="7.7" rx="1"/><rect x="10.6" y="3.4" width="3.4" height="10.6" rx="1"/>'
    + '<rect x="15.9" y="0.4" width="3.4" height="13.6" rx="1"/></svg></span>';
  const plus = '<span class="s4-ico s4-plus"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 2V98M2 50H98"/></svg></span>';
  phone = div('s4-phone', root);
  const screen = div('s4-screen', phone);
  div('s4-haze', screen);
  div('s4-cam', screen);
  div('s4-status s4-chrome-op', screen, `<span class="s4-time">9:30</span><span class="s4-status-icons">${sig}${wifi}<span class="s4-batt">${batt}</span></span>`);
  div('s4-topbtn s4-topbtn--l', screen, menu);
  div('s4-topbtn s4-topbtn--r', screen, edit);
  greet = div('s4-greet', screen, 'Hi Jordan, what’s on<br>your mind?');
  content = div('s4-content', screen);
  glow = ctx.canvas({ w: 406, h: 300, x: 0, y: 300, parent: content, className: 'ge-stage-canvas s4-glow' });
  glowStars = sparkleField(glow.g, {
    width: 406, height: 300, pitch: 8, span: 0.8, warpAmp: 3, warpLen: 200, fieldScale: 90, fieldSpeed: 20,
    lo: 0.2, hi: 0.55, seed: 11,
  });
  div('s4-appbar', content, `<span class="s4-appbar__fill"></span><span class="s4-appbar__glow"></span><span class="s4-appbar__plus">${plus}</span><span class="s4-appbar__ph">Ask C</span><span class="s4-appbar__mic">${mic}</span><span class="s4-appbar__wave">${wave}</span>`);
  kb = div('s4-kb', screen);
  div('s4-kb__bg', kb);
  const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  const key = (txt, cls = '') => `<span class="s4-key ${cls}">${txt}</span>`;
  div('s4-kb__row', kb, [...rows[0]].map((c) => key(c)).join(''));
  div('s4-kb__row s4-kb__row--2', kb, [...rows[1]].map((c) => key(c)).join(''));
  div('s4-kb__row s4-kb__row--3', kb, key(shift, 's4-key--mod') + [...rows[2]].map((c) => key(c)).join('') + key(bksp, 's4-key--mod'));
  div('s4-kb__row s4-kb__row--4', kb, key('ABC', 's4-key--abc') + key('', 's4-key--space') + key(ret, 's4-key--ret'));
  div('s4-kb__bottom', kb, `<span>${mood}</span><span>${mic2}</span>`);
}

async function buildBar(root, ctx) {
  const [mic, wave] = await Promise.all([
    loadIcon('mic_fill', { base: ctx.assets + 'icons/' }), loadIcon('graphic_eq', { base: ctx.assets + 'icons/' }),
  ]);
  bar = div('s4-bar', root);
  // "+" drawn as two round-capped strokes (stroke 0.019 H, as measured; the icon font's add is heavier)
  bar.innerHTML = '<span class="s4-bar__plus"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4V96M4 50H96"/></svg></span>'
    + '<span class="s4-bar__text"></span>'
    + `<span class="s4-bar__mic">${mic}</span><span class="s4-bar__wave">${wave}</span>`;
  typer = createTypewriter(bar.querySelector('.s4-bar__text'), {
    text: 'Help me imagine Alaska', cadence: 0.05, decay: 0.42,
    accent: (lt) => keyframes(lt + TYPE_START, ACCENT_KEYS),
    // Caret solid until 16.483 (f989), off from 16.500 (f990): the last key is at 16.033, so the
    // hold must lie in [0.450, 0.467); the blink-off phase (0.53 s) outlasts the shot.
    caretHold: 0.458,
  });
}

// ---------------------------------------------------------------- per-shot renderers
function renderPhone(t) {
  const g = bg.g, d = t - T0;
  const s = phoneW(t) / 430, sBg = 1 + (s - 1) * 0.5;
  // world halftone (parallax at about half the phone's zoom)
  g.save();
  g.translate(960, 543); g.scale(sBg, sBg); g.translate(-960, -543);
  // bottom rows start red like the rest of the field; the violet bottom tint ramps in by ~15.4
  // the phone body is opaque: skip the stars under it (field coordinates, inset by a pitch)
  const hw = (215 * s - 20) / sBg, hh = (449 * s - 20) / sBg;
  haloPhone.render(d, keyframes(d, PHONE_DOTS), 1, smoothstep(0, 0.55, d), { x0: 960 - hw, x1: 960 + hw, y0: 543 - hh, y1: 543 + hh });
  g.restore();
  phone.style.transform = `scale(${s.toFixed(5)})`;
  const p = barProgress(t), pk = kbProgress(t), a = chromeIn(t);
  content.style.transform = `translateY(${(288 * (1 - p)).toFixed(2)}px)`;
  phone.style.setProperty('--s4-k', barWiden(t).toFixed(4));
  phone.style.setProperty('--s4-barin', clamp((t - T0) * 60).toFixed(3)); // rim lines + placeholder absent on f891
  phone.style.setProperty('--s4-bglow', keyframes(t, BAR_GLOW_C));
  phone.style.setProperty('--s4-bglow-a', keyframes(t, BAR_GLOW_A).toFixed(3));
  phone.style.setProperty('--s4-rim', keyframes(t, RIM_KEYS));
  kb.style.transform = `translateY(${(288 * (1 - pk)).toFixed(2)}px)`;
  greet.style.transform = `translateY(${(136 * (1 - p)).toFixed(2)}px)`;
  const lum = Math.round(lerp(69, 255, expDecay(d, 0.014)));
  phone.style.setProperty('--s4-ink', `rgb(${lum},${lum},${lum})`);
  phone.style.setProperty('--s4-chrome', a.toFixed(3));
  phone.style.setProperty('--s4-status', smoothstep(14.905, 14.95, t).toFixed(3));
  phone.style.setProperty('--s4-haze', smoothstep(15.0, 15.05, t).toFixed(3));
  // in-app glow band: average colour gradient (measured rows) with a light halftone texture on top
  const cols = keyframes(t, GLOW_KEYS);
  const gg = glow.g;
  glow.clear();
  const grad = gg.createLinearGradient(0, 0, 0, 300);
  grad.addColorStop(0, withAlpha(cols[0], 0));
  grad.addColorStop((440 - 405) / 300, withAlpha(cols[0], 0));
  GLOW_ROWS.forEach((row, i) => grad.addColorStop((row - 405) / 300, cols[i]));
  grad.addColorStop((640 - 405) / 300, cols[4]);
  grad.addColorStop((680 - 405) / 300, withAlpha(cols[4], 0.35));
  grad.addColorStop(1, withAlpha(cols[4], 0));
  gg.save();
  glowStars.render(d, '#FFFFFF', 1);
  gg.globalCompositeOperation = 'source-in';
  gg.globalAlpha = 0.4;
  gg.fillStyle = grad; gg.fillRect(0, 0, 406, 300);
  gg.globalCompositeOperation = 'lighter';
  gg.globalAlpha = 0.95;
  gg.fillRect(0, 0, 406, 300);
  gg.restore();
}

function renderBar(t) {
  const g = bg.g, d = t - tf(F_BAR);
  const c = camH(t) / BAR_LAYOUT_H;
  g.save();
  g.translate(960, 544.5); g.scale(c, c); g.translate(-960, -544.5);
  haloBar.render(d, keyframes(d, BAR_DOTS), keyframes(d, [[0, 0.9], [0.5, 1, 'settle']]), smoothstep(0.2, 0.9, d));
  // rim speculars travel clockwise and settle (measured: top 0.35 -> 0.61, bottom 0.71 -> 0.39 of the width)
  bar.style.setProperty('--s4-top-x', `${(100 * (0.61 - 0.26 * Math.exp(-d / 0.17))).toFixed(2)}%`);
  bar.style.setProperty('--s4-bot-x', `${(100 * (0.395 + 0.315 * Math.exp(-d / 0.15))).toFixed(2)}%`);
  bar.style.setProperty('--s4-rim-a', (0.5 + 0.15 * smoothstep(0, 0.15, d)).toFixed(3));
  g.restore();
  bar.style.width = `${(2 * barHalf(t)).toFixed(2)}px`;
  bar.style.transform = `translate(-50%, -50%) scale(${c.toFixed(5)})`;
  typer.setTime(t - TYPE_START); // the library count() carries the frame-boundary epsilon
  // The 11 glyphs typed before the cut were typed off-screen; in the film they still carry the accent
  // at the cut ("me ima" red at 15.50-15.52, "me" fading from 15.567, "Help" slightly tinted). Give
  // them a later virtual type time: age at the cut 0.25 s ("H") down to 0.017 s ("a" of "ima").
  const acc = keyframes(t, ACCENT_KEYS);
  for (let i = 0; i < PRETYPED; i++) {
    const age = t - tf(F_BAR) + Math.max(0.017, 0.25 - 0.03 * i);
    if (age < t - TYPE_START - i * 0.05) typer.spans[i].style.color = mixOklab(acc, '#989698', TYPE_EASE(clamp(age / 0.42)));
  }
}

// ---------------------------------------------------------------- scene
export default {
  id: '04-ember-colour-field',
  title: 'Ember to colour field',
  t0: T0,
  t1: T1,
  mode: 'ember',
  poster: 16.2,

  async mount(root, ctx) {
    root.classList.add('s4-root');
    bg = ctx.canvas({ z: 0 }); // backing store capped at DPR 1.5 by the stage default
    // World halftones. Light field: a few large bright blobs and empty voids over a dim, populated
    // lattice (review: film block-mean p50/p90/max 1.6/5.1/14.4 at 14.85, ring around the hero
    // brighter than the far field in the bar shot); rows undulate with a ~600 px wavelength.
    haloPhone = sparkleField(bg.g, {
      pitch: 14, span: 0.95, valley: 0.3, warpAmp: 10, warpLen: 95, fieldScale: 300, lo: 0.35, hi: 0.74, gamma: 2,
      floor: 0.22, seed: 9, levels: 4, dimK: 0.55, blobs: [{ x: 960, y: 543, r: 520, k: 0.3, sx: 0.8 }],
      bottomTint: '#3A2E62',
    });
    if (ctx.yield) await ctx.yield(); // field bakes are heavy: yield between them (smooth /film preload)
    haloBar = sparkleField(bg.g, {
      pitch: 22.1, span: 0.92, valley: 0.28, warpAmp: 14, warpLen: 90, fieldScale: 380, lo: 0.28, hi: 0.64, seed: 9,
      levels: 4, dimK: 0.6,
      // soft dark blob below-right of the bar (film), and a lift around the hero instead of a dark halo
      blobs: [{ x: 1080, y: 700, r: 230, k: 0.8, sx: 1.3 }, { x: 960, y: 545, r: 700, k: -0.5, sx: 1.5 }],
      bottomTint: '#493C74',
    });
    const imgs = await Promise.all(CARD_SPECS.map((s) => ctx.loadImage(IMG + s.src)));
    if (ctx.yield) await ctx.yield();
    await Promise.all([buildPhone(root, ctx), buildBar(root, ctx)]);
    if (ctx.yield) await ctx.yield();
    cards = CARD_SPECS.map((s, i) => buildCard(s, imgs[i]));
    // Pre-warm: render and paint the frames whose first use is costly (chrome fade-in and glass bar
    // backdrop-filter layers, the hero bar's first frame, first draws of each photo / reveal mask and
    // the filter blur path), so cold playback has no hitch. Stage-visible only during mount; the stage
    // calls update(t) with the real time right after.
    for (const t of [14.96, 15.08, 15.52, 15.56, 16.6, 16.64, 17.15, 17.2, 17.7, 17.75]) {
      this.update(t);
      await paint2();
    }
  },

  update(t) {
    // Cuts and single-frame washes are keyed on the frame index; motion stays continuous in t
    // (the stage snaps seeks to the 60 fps grid, playback passes fractional times).
    const f = Math.round(t * 60);
    bg.clear();
    const g = bg.g;
    phone.style.display = f >= F_PHONE && f < F_BAR ? '' : 'none';
    bar.style.display = f >= F_BAR && f < F_MTN ? '' : 'none';
    if (f < F_BAR) { renderPhone(t); return; }
    if (f < F_MTN) { renderBar(t); return; }
    if (f >= F_OUT) { g.fillStyle = '#000'; g.fillRect(0, 0, 1920, 1080); return; }
    if (f < F_PORT) {
      drawCardShot(g, cards[0], t);
      if (f >= F_WASH1) { g.fillStyle = withAlpha(CARD_SPECS[1].field, f === F_WASH1 ? 0.5 : 0.75); g.fillRect(0, 0, 1920, 1080); }
      return;
    }
    if (f < F_FLOW) {
      drawCardShot(g, cards[1], t);
      if (f >= F_WASH2) { g.fillStyle = withAlpha(CARD_SPECS[2].field, f === F_WASH2 ? 0.5 : 0.75); g.fillRect(0, 0, 1920, 1080); }
      return;
    }
    drawCardShot(g, cards[2], t);
  },

  unmount() {
    bg = haloPhone = haloBar = glow = glowStars = null;
    phone = content = kb = greet = bar = typer = cards = null;
  },
};
