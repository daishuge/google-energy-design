/**
 * 03-component-cloud — video window 9.617-14.850 s (frames 577-891).
 *
 * Shots (true t = frame / 60):
 *  B  9.617-10.700  Bubble grid on white: staggered 238 px AI-action bubbles; a diagonal ripple
 *                   (anticipation -9%, squircle pop pushed 88 px down-right with a bright core and a
 *                   deeper rim, relax straight to 235 px, tau 175 ms drift back) with per-bubble
 *                   colour tracks; the centre spark bubble then accelerates toward camera.
 *  C 10.717-13.783  Match cut on the centre bubble with an additive #2E4FBE flash (167 ms linear)
 *                   into the navy component cloud (~57 M3-Expressive-style controls); radial warm
 *                   waves (cut, mic, press) warm neutral surfaces and light inks. Camera: dolly
 *                   x1.42 (dollyIn, 800 ms) onto the spark FAB (hero), spring pan to the mic stadium
 *                   (hero), spring pan to Generate: press (warm cream), widen, blue->cyan sweep and
 *                   drain, Generating pill with a clockwise rim comet and a 300 ms avatar carousel;
 *                   a caret flashes in the "Ask anything" field.
 *  D 13.783-14.017  Defocus: blur 0->16 px and brightness 1->0, linear.
 *  E 13.933-14.850  Spark toss on black (6-point spark, rise / apex / fall, spin, bloom).
 *
 * Geometry, colours and timings are measured (analysis/s03-component-cloud.*, plus the tracked
 * camera, hero and colour samples generated into /scenes/data/03-component-cloud.js).
 * update(t) is pure in t: no clocks, no randomness, no CSS animation.
 */
import {
  clamp, lerp, smoothstep, progress, keyframes, cubicBezier, springStep,
  sparkPath, createComet, PathSampler, shapePath, EASE,
} from '/assets/energy/energy.js';
import {
  ICONS, CELLS, POSES, ELEMENTS, FAB_COLORS, MIC_COLORS, FAB_TRACK, MIC_TRACK,
} from '/scenes/data/03-component-cloud.js';

/* ---------------------------------------------------------------- timeline */
const T0 = 9.617;
const T1 = 14.85;
const CUT = 643 / 60;           // frame 643: grid -> cloud (exact: the stage snaps seeks to k / 60)
const FLASH_DUR = 0.166667;     // additive flash decays linearly to 0 by frame 653
const C2_ONSET = 11.6;          // pan C2 onset
const C3_ONSET = 12.7;          // pan C3 onset (= C2 + 1.1 s; both pans share one measured curve)
/** Measured pan progress (tracked camera, frames 206-270; identical to C2 within .01): a soft
 *  50 ms lead-in, then a critically damped settle (t50 ~ 165 ms, 90% at 417 ms, no overshoot).
 *  This scene's table now lives in energy.js (CAMERA_PAN_SAMPLES / EASE.cameraPanMeasured). */
const PAN_DUR = 1.15;
const panAt = (u) => EASE.cameraPanMeasured(u / PAN_DUR);
const BLUR_T0 = 826.3 / 60;     // dimming already 0.94 at f827 and 0.885 at f828 in the film
const BLUR_DUR = 0.233333;
const SPARK_T0 = 836 / 60;      // frame 836

const W = 1920, H = 1080;
/** Snap a time to the 60 fps grid (same arithmetic as stage.js, so equal frames compare equal). */
const snapFrame = (t) => Math.round(t * 60) / 60;

/* ---------------------------------------------------------------- colour helpers */
const hexRGB = (h) => { const s = h[0] === '#' ? h.slice(1) : h; return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]; };
const lerpRGB = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c, a = 1) => (a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`);

/** Linear interpolation through [t, colour...] rows (sampled every 33 ms, so RGB-linear is exact enough). */
function trackAt(rows, t, col) {
  if (t <= rows[0][0]) return hexRGB(rows[0][col]);
  const n = rows.length;
  if (t >= rows[n - 1][0]) return hexRGB(rows[n - 1][col]);
  let i = 1;
  while (rows[i][0] < t) i++;
  const a = rows[i - 1], b = rows[i];
  return lerpRGB(hexRGB(a[col]), hexRGB(b[col]), (t - a[0]) / (b[0] - a[0]));
}

/** Catmull-Rom through [t, v] keys (v number); clamps outside. */
function smoothKeys(keys, t) {
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0][1];
  if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 1;
  while (keys[i][0] < t) i++;
  const k0 = keys[Math.max(0, i - 2)], k1 = keys[i - 1], k2 = keys[i], k3 = keys[Math.min(n - 1, i + 1)];
  const dt = k2[0] - k1[0], u = (t - k1[0]) / dt;
  const m1 = ((k2[1] - k0[1]) / (k2[0] - k0[0] || 1)) * dt;
  const m2 = ((k3[1] - k1[1]) / (k3[0] - k1[0] || 1)) * dt;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * k1[1] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * k2[1] + (u3 - u2) * m2;
}

/* ---------------------------------------------------------------- shared SVG bits */
function iconSVG(name, size, color) {
  const d = ICONS[name];
  return `<svg class="cc-glyph" viewBox="0 -960 960 960" width="${size}" height="${size}" aria-hidden="true"><path fill="${color}" d="${d}"/></svg>`;
}
function sparkGlyph(size, color) {
  return `<svg class="cc-glyph" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><path fill="${color}" d="${sparkPath({ size })}"/></svg>`;
}
/** Two sparks (large lower-left, small upper-right): the "Animate" assist glyph. */
function sparkPairGlyph(size, color) {
  const big = sparkPath({ size: size * 0.72, cx: size * 0.38, cy: size * 0.6 });
  const small = sparkPath({ size: size * 0.42, cx: size * 0.78, cy: size * 0.22 });
  return `<svg class="cc-glyph" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><path fill="${color}" d="${big}${small}"/></svg>`;
}
/** Material glyph with a spark badge at its top-right (the "AI variant" of an icon). */
function badgedGlyph(name, size, color) {
  const b = size * 0.36, bx = size * 0.8, by = size * 0.2;
  return `<svg class="cc-glyph" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">` +
    `<defs><mask id="m-${name}-${size | 0}"><rect width="${size}" height="${size}" fill="#fff"/><circle cx="${bx}" cy="${by}" r="${b * 0.62}" fill="#000"/></mask></defs>` +
    `<g mask="url(#m-${name}-${size | 0})"><svg viewBox="0 -960 960 960" width="${size}" height="${size}"><path fill="${color}" d="${ICONS[name]}"/></svg></g>` +
    `<path fill="${color}" d="${sparkPath({ size: b, cx: bx, cy: by })}"/></svg>`;
}

/* ---------------------------------------------------------------- bubble grid (shot B) */
const ease3 = (p) => 1 - (1 - clamp(p)) ** 3;
/* Bubble envelope, u = frames since the pop starts (S = P - 3; measured on the centre, folder,
   image, key and alarm cells): anticipation, squircle pop pushed down-right, 12-frame hold, relax,
   slow regrow, exponential drift home. */
/** Per-axis offset (px, down-right). */
function bubbleOffset(u) {
  if (u <= 8) return 88 * smoothstep(-0.5, 5, u);
  return 88 * Math.exp(-(u - 8) / 10.5);
}
/** Diameter (px): 205 pre -> 187 anticipation -> 268 squircle -> relax to 235 -> 238 at rest. */
function bubbleSize(u) {
  if (u <= -1) return 205 - 18 * smoothstep(-10, -4, u);
  if (u <= 3.5) return 187 + 81 * smoothstep(-1, 3.5, u);
  if (u <= 12) return 268 - 18 * ((u - 3.5) / 8.5);
  // relax straight to the regrown size (the film has no dip: 233-236 px as the squircle relaxes)
  if (u <= 15) return 250 - 15 * smoothstep(12, 15, u);
  return 235 + 3 * Math.min(1, (u - 15) / 36);
}
const RIM_DEPTH = 0.38;
/** Squircle amount 0 (circle) .. 1 (rounded square, r = 0.3 d). */
function bubbleSquircle(u) {
  return smoothstep(-1, 2, u) * (1 - smoothstep(12, 15, u));
}
/** Centre bubble zoom toward camera before the cut (237, 240, 243, 251, 267 px at frames 76-84). */
const CENTRE_ZOOM = [[10.55, 237], [10.583, 240], [10.617, 242], [10.65, 249], [10.683, 265], [10.7, 282]];
/** Whole-grid push-in before the cut (pitch 274 -> 280.5 px at frame 85), ease-in. */
const GRID_ZOOM = [[10.6, 1], [10.633, 1.001], [10.65, 1.005], [10.683, 1.016], [10.7, 1.024], [10.717, 1.034]];

/** Bubble glyph box (fraction of d) and the per-icon badge corner (film: bottom-left on the alarm
 *  and leaf, bottom-right on folder / lines / bag / calendar / phone, top-left on trending / pen /
 *  play / music / edit-calendar, inside the shield, top-right otherwise). */
const GLYPH_BOX = 0.4;
const BADGE_CORNER = {
  alarm: 'bl', eco: 'bl', shield: 'c', folder: 'br', notes: 'br', shopping_bag: 'br', calendar_today: 'br',
  smartphone: 'br', trending_up: 'tl', edit: 'tl', play_circle: 'tl', music_note: 'tl', edit_calendar: 'tl',
};
const BADGE_AT = { tr: [0.82, 0.18], tl: [0.18, 0.18], br: [0.82, 0.84], bl: [0.18, 0.84], c: [0.5, 0.5] };

function cellColor(packed, k) {
  const f = clamp(k, 20, 85) - 20, i = Math.min(64, Math.floor(f)), u = f - i;
  const a = hexRGB(packed.slice(i * 6, i * 6 + 6)), b = hexRGB(packed.slice((i + 1) * 6, (i + 1) * 6 + 6));
  return lerpRGB(a, b, u);
}

/** Stage canvas with its backing store capped at 1920x1080 (k <= 1) so three full-frame layers
 *  stay cheap on hi-dpi screens (the harness rebuilds it on resize). */
const stageCanvas = (ctx, o = {}) => ctx.canvas({ maxPixelRatio: 1, ...o });

/* ---------------------------------------------------------------- module state */
let grid = null, gridCells = [], cloud = null, world = null, flashEl = null;
let items = [], heroFab = null, heroMic = null, pill = null, spark = null, ask = null;

/* ---------------------------------------------------------------- camera */
const P = POSES;
function camAt(t) {
  const p1 = progress(t, CUT, CUT + 0.8, 'dollyIn');
  const p2 = panAt(t - C2_ONSET);
  const p3 = panAt(t - C3_ONSET);
  const w = [p1, p2, p3];
  let cx = P[0].c[0], cy = P[0].c[1], Z = P[0].Z;
  for (let i = 0; i < 3; i++) {
    cx += (P[i + 1].c[0] - P[i].c[0]) * w[i];
    cy += (P[i + 1].c[1] - P[i].c[1]) * w[i];
    Z += (P[i + 1].Z - P[i].Z) * w[i];
  }
  return { cx, cy, Z, w };
}
function residual(res, cam) {
  let x = res[0][0], y = res[0][1];
  for (let i = 0; i < 3; i++) { x += (res[i + 1][0] - res[i][0]) * cam.w[i]; y += (res[i + 1][1] - res[i][1]) * cam.w[i]; }
  return [x, y];
}
function toScreen(cam, wx, wy, res) {
  const r = res ? residual(res, cam) : [0, 0];
  return [cam.cx + cam.Z * (wx - 960) + r[0], cam.cy + cam.Z * (wy - 540) + r[1]];
}

/* Warm casts (measured per element on BT.709 frames, see the build note): three radial waves of
   warm light. Each warms neutral surfaces and turns light inks cream. Wave 1 leaves the FAB as the
   cut flash dies, wave 2 leaves the mic as it lights up, wave 3 leaves the Generate button on the
   press. Arrival (and for waves 1-2 the decay length) is linear in the element's world distance
   from the source; each element follows a short bump (rise, hold, decay; all in frames). Fitted
   on the half-rise, peak and half-decay frames of 8 neutral elements per wave. */
const WAVES = [
  // cut: every surface is lit as the flash dies; the peak and the decay sweep outward from the FAB
  { src: [958, 542], f0: 648.5, pxPerFrame: 70, rise: 4, hold: 2, decay0: 6, decayPx: 80 },
  // mic activation: the front leaves the mic about 2440 px/s
  { src: [702, 676], f0: 701, pxPerFrame: 41, rise: 4, hold: 2, decay0: 2, decayPx: 52 },
  // Generate press: reaches the bolt circle below the button at f768, Find / trophy / Tune at
  // f773-775 and the cake tile at f777; each element peaks for a few frames and fades by ~f787
  { src: [950, 862], f0: 761.1, pxPerFrame: 36.7, rise: 2.5, hold: 1.5, decay0: 10, decayPx: 0 },
];
function bump(x, rise, hold, decay) {
  if (x <= -rise) return 0;
  if (x < 0) return smoothstep(-rise, 0, x);
  if (x <= hold) return 1;
  // exponential tail with its half-life at decay / 2 (the film's residual warmth lingers)
  const v = Math.exp(-((x - hold) * 2 * Math.LN2) / decay) * (1 - smoothstep(hold + 0.8 * decay, hold + 1.6 * decay, x));
  return v < 0.02 ? 0 : v;
}
/** World distances of a world point from each wave source. */
const waveDists = (wx, wy) => WAVES.map((w) => Math.hypot(wx - w.src[0], wy - w.src[1]));
/** Warm amount 0..1 at time t for an element with the given wave distances. */
function warmLevel(t, dists, only = 3) {
  const F = t * 60;
  let m = 0;
  for (let i = 0; i < only; i++) {
    const w = WAVES[i];
    const decay = w.decay0 + (w.decayPx ? dists[i] / w.decayPx : 0);
    m = Math.max(m, bump(F - (w.f0 + dists[i] / w.pxPerFrame), w.rise, w.hold, decay));
  }
  return m;
}
/** The warm cast as a per-channel affine map (8-bit units), fitted on the list group's body and
 *  label: body (24,28,29) -> (43,36,29), label (163,163,166) -> (224,215,180). Coloured elements
 *  take the same red/green lift but keep their blue (heart tile (38,76,169) -> film (57,98,170),
 *  its ink (174,180,197) -> (225,228,190)). Applied in JS to every colour of an element (fill,
 *  label, glyph paths, nested backgrounds), not as a CSS/SVG filter: an SVG filter rasterised
 *  1-level differently depending on the seek history. */
const WARM_MAPS = {
  n: { gain: [0.302, 0.304, 0.095], off: [11.75, 2.5, -1.75] },
  c: { gain: [0.302, 0.304, 0], off: [11.75, 2.5, -2] },
};
const warmRGB = (c, w, m = WARM_MAPS.n) => [0, 1, 2].map((i) => clamp(c[i] * (1 + m.gain[i] * w) + m.off[i] * w, 0, 255));
const WARM_Q = 40; // warm amount quantisation (DOM writes only when the level changes)
/** '#rrggbb' / 'rgb(...)' / 'rgba(...)' -> [r, g, b]; null for none / transparent. */
function colourOf(v) {
  if (!v) return null;
  if (v[0] === '#') return hexRGB(v);
  const m = /rgba?\(([^)]+)\)/.exec(v);
  if (!m) return null;
  const p = m[1].split(',').map(parseFloat);
  return p.length === 4 && p[3] === 0 ? null : p.slice(0, 3);
}
/** Every colour of an element that the warm cast recolours (its own fill and glyph ink are
 *  handled in update()): nested backgrounds, label colours, SVG fills and strokes. */
function warmSlots(n, hasFill, glyphEl) {
  const slots = [];
  const own = getComputedStyle(n);
  if (!hasFill) { const bg = colourOf(own.backgroundColor); if (bg) slots.push({ el: n, p: 'backgroundColor', base: bg }); }
  const c0 = colourOf(own.color);
  if (c0) slots.push({ el: n, p: 'color', base: c0 });
  for (const el of n.querySelectorAll('*')) {
    if (el === glyphEl || el.closest('mask, defs')) continue;
    if (el instanceof SVGElement) {
      for (const a of ['fill', 'stroke']) { const c = colourOf(el.getAttribute(a)); if (c) slots.push({ el, a, base: c }); }
      continue;
    }
    const cs = getComputedStyle(el);
    const bg = colourOf(cs.backgroundColor);
    if (bg) slots.push({ el, p: 'backgroundColor', base: bg });
    if (cs.color !== getComputedStyle(el.parentElement).color) { const c = colourOf(cs.color); if (c) slots.push({ el, p: 'color', base: c }); }
  }
  return slots;
}

function flashAt(t) { return t < CUT ? 0 : clamp(1 - (t - CUT) / FLASH_DUR); }

/* Pose colour overrides (measured at the settled poses; lerped with that move's progress). */
const POSE_FILL = {
  light: { P3: '#1E3EC9', glyph3: '#A7D7F1' },
  heartB: { P3: '#3166DD' },
  briefSm: { P3: '#3877EF' },
  animate: { P3: '#3061D1' },
  find: { P3: '#1C233D' },
  tune: { P2: '#101012', P3: '#111013' },
  flashC: { P2: '#181619', P3: '#171619' },   // film body (24,21,23) at f766, (22,21,27) at f787
  trophy: { P2: '#131216', P3: '#131216' },   // film body (19,18,21)
  heart: { P3: '#2A59C5' },
};

/* ---------------------------------------------------------------- element builders */
function div(cls, parent, html) {
  const d = document.createElement('div');
  d.className = cls;
  if (html) d.innerHTML = html;
  if (parent) parent.appendChild(d);
  return d;
}

function buildElement(e, parent) {
  const n = div(`cc-el cc-${e.kind}`, parent);
  n.dataset.id = e.id;
  n.style.width = `${e.w}px`;
  n.style.height = `${e.h}px`;
  const short = Math.min(e.w, e.h);
  let glyphEl = null;
  switch (e.kind) {
    case 'icon': {
      n.style.borderRadius = e.shape === 'circle' || e.shape === 'stadium' ? `${short / 2}px` : `${e.r}px`;
      n.style.background = e.fill;
      if (e.glyph === 'COOKIE') {
        n.innerHTML = `<svg class="cc-glyph" viewBox="-50 -50 100 100" width="${short * 0.42}" height="${short * 0.42}" aria-hidden="true"><path fill="${e.ink}" d="${shapePath('cookie', { radius: 46 })}"/></svg>`;
      } else if (e.glyph) {
        const box = ((e.gr || 0.36) / 0.83) * short;
        n.innerHTML = e.badge ? badgedGlyph(e.glyph, box, e.ink) : iconSVG(e.glyph, box, e.ink);
        if (e.gsx) n.firstChild.style.transform = `scaleX(${e.gsx})`;
      }
      glyphEl = n.querySelector('path');
      break;
    }
    case 'chip': {
      const rl = e.rl ?? e.r ?? e.h / 2, rr = e.rr ?? e.r ?? e.h / 2;
      n.style.borderRadius = `${rl}px ${rr}px ${rr}px ${rl}px`;
      n.style.background = e.fill;
      n.style.color = e.ink;
      n.style.fontSize = `${e.size}px`;
      n.style.fontWeight = String(Math.round((e.weight || 500) * 0.9)); // film labels carry 12-19% less ink than weight 500
      const gs = e.size * 1.25 * (e.gscale || 1);
      let g = '';
      if (e.glyph === 'SPARK') g = sparkGlyph(gs * 0.95, e.ink);
      else if (e.glyph === 'SPARK2') g = sparkPairGlyph(gs, e.ink);
      else if (e.glyph) g = e.badge ? badgedGlyph(e.glyph, gs, e.ink) : iconSVG(e.glyph, gs, e.ink);
      n.innerHTML = `${g}<span>${e.label}</span>`;
      break;
    }
    case 'textbtn':
      n.style.color = e.ink;
      n.style.fontSize = `${e.size}px`;
      n.innerHTML = `${iconSVG(e.glyph, e.size * 1.15, e.ink)}<span>${e.label}</span>`;
      break;
    case 'list':
      n.innerHTML =
        // film (f651): '+' 21 px and arrow 20 px wide at Z ~1.08, thin strokes -> weight-300 glyphs at
        // 28 / 26 world px; the label sits closer to the '+'
        `<div class="cc-row cc-row--top">${iconSVG('add_w300', 28, '#A8A8AD')}<span>Create new</span>${iconSVG('arrow_forward_w300', 26, '#A8A8AD')}</div>` +
        `<div class="cc-row cc-row--bottom">${iconSVG('article_w300', 26, '#A8A8AD')}<span>Templates</span>${iconSVG('arrow_forward_w300', 26, '#A8A8AD')}</div>`;
      break;
    case 'filechip':
      n.innerHTML = `${iconSVG('description_fill', 22, '#C8C8D0')}<span>New_project_...</span><i class="cc-close">${iconSVG('close', 20, '#1D1F23')}</i>`;
      break;
    case 'toggle':
      n.innerHTML = `<i class="cc-thumb">${iconSVG('check', 20, '#12265B')}</i><span>Yes</span>`;
      break;
    case 'slider':
      // film: an 8-point brightness outline with its lower half filled (brightness_6 turned 90 deg)
      n.innerHTML = `<i class="cc-s-active"></i><i class="cc-s-handle"></i><i class="cc-s-rest">${iconSVG('brightness_6', 23, '#D4E1FA').replace('<svg ', '<svg style="transform: rotate(90deg)" ')}</i>`;
      break;
    case 'loader': {
      const s = e.w;
      n.innerHTML = `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" aria-hidden="true">` +
        `<circle class="cc-l-arc" cx="${s / 2}" cy="${s / 2}" r="${s * 0.4}" pathLength="360" fill="none" stroke="#264DAB" stroke-width="${s * 0.2}" stroke-linecap="round"/>` +
        `<circle class="cc-l-cap" cx="${s / 2}" cy="${s / 2}" r="${s * 0.4}" pathLength="360" fill="none" stroke="#152860" stroke-width="${s * 0.2}" stroke-linecap="round"/></svg>`;
      break;
    }
    case 'glass':
      n.style.borderRadius = `${e.r}px`;
      break;
    case 'media':
      n.innerHTML = '<i class="cc-m-back"></i><i class="cc-m-front"><b>GIF</b><em>Main image</em></i>';
      break;
    case 'field':
      n.style.borderRadius = `${e.r}px`;
      n.innerHTML = '<i class="cc-caret"></i><span>Ask anything</span>';
      break;
    default:
      break;
  }
  const neutral = (() => {
    if (e.kind === 'list' || e.kind === 'filechip' || e.kind === 'field') return true;
    if (!e.fill || e.kind === 'glass') return false;
    const c = hexRGB(e.fill);
    return Math.max(...c) - Math.min(...c) < 24;
  })();
  // warm casts: whole-element colour matrix (neutral or coloured variant); the glass tile, media
  // stack and text button are not lit
  const warmKey = e.kind === 'glass' || e.kind === 'media' || e.kind === 'textbtn' ? null : neutral ? 'n' : 'c';
  return {
    e, n, glyphEl, neutral, fill: e.fill ? hexRGB(e.fill) : null, pose: POSE_FILL[e.id] || null, vis: true,
    warmKey, dists: waveDists(e.cx, e.cy), slots: warmKey ? warmSlots(n, !!e.fill, glyphEl) : [],
  };
}

/* ---------------------------------------------------------------- heroes */
/** A fuller spark for large solo glyphs (FAB, toss): same 6-point silhouette family, more body. */
const SPARK_BOLD = { preset: 'bold' }; // energy.js SPARK_PRESETS.bold = short .84, valley .42, concave 1.25, round .2
function buildFab(parent, e) {
  const n = div('cc-el cc-hero cc-fab', parent);
  n.style.width = n.style.height = `${e.w}px`;
  const g = e.w * 0.37;
  n.innerHTML = `<svg class="cc-glyph" viewBox="0 0 ${g} ${g}" width="${g}" height="${g}" aria-hidden="true"><path d="${sparkPath({ size: g, ...SPARK_BOLD })}"/></svg>`;
  return { e, n, path: n.querySelector('path'), glyph: n.querySelector('svg') };
}
function buildMic(parent, e) {
  const n = div('cc-el cc-hero cc-mic', parent);
  n.style.width = `${e.w}px`;
  n.style.height = `${e.h}px`;
  // film (11.75-13.03): a solid capsule on a thin weight-300 stand, a little larger than the old glyph
  n.innerHTML = iconSVG('mic_w300_fill', e.h * 0.33, '#7BA0D7');
  return { e, n, path: n.querySelector('path') };
}

/** FAB own scale: hero grow on the cut (fitted to the tracked bbox, rmse .005), shrink at C2 (heroShrink). */
const FAB_GROW = cubicBezier(0, 0.2813, 0.4936, 0.9129);
function fabScale(t) {
  const g = 1 + 0.487 * FAB_GROW(clamp((t - 10.7289) / 0.646));
  return lerp(g, 0.856, springStep(t - 11.615, 'heroShrink'));
}
/** Linear interpolation in a tracked [t, cx, cy, w] table. */
function boxAt(rows, t) {
  const n = rows.length;
  if (t <= rows[0][0]) return rows[0].slice(1);
  if (t >= rows[n - 1][0]) return rows[n - 1].slice(1);
  let i = 1;
  while (rows[i][0] < t) i++;
  const a = rows[i - 1], b = rows[i], u = (t - a[0]) / (b[0] - a[0]);
  return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)];
}
function heroBackground(rows, t) {
  const top = trackAt(rows, t, 1), mid = trackAt(rows, t, 2), bot = trackAt(rows, t, 3), right = trackAt(rows, t, 4);
  return {
    bg: `radial-gradient(55% 62% at 92% 50%, ${css(right)} 0%, ${css(right, 0)} 100%), ` +
      `linear-gradient(180deg, ${css(top)} 17%, ${css(mid)} 50%, ${css(bot)} 90%)`,
    glyph: css(trackAt(rows, t, 5)),
  };
}

/* ---------------------------------------------------------------- Generate -> Generating */
const GEN = { cx: 950, cy: 862, w: 205, h: 87 };            // world, frame 86
const GEN_RES = ELEMENTS.find((e) => e.id === 'generate').res;
const GEN_DISTS = waveDists(GEN.cx, GEN.cy);
// world, settled. Review fix: measured on glow-free columns at 13.767 the film pill is 174 px tall
// (y 470-643) and ends at x 1252; the old box (frame 262 track) was 15 px short and 16 px narrow
const PILL = { cx: 963.4, cy: 866.9, w: 359.5, h: 109.9 };
// Widening as a fraction of GEN.w -> PILL.w, measured on the sweep-lit left cap (B >= 128) and the
// right edge, f772-786: 0.79 at f775, 0.87 at f777, 0.95 at f780, 0.99 at f782, settled by f784.
// The old +9% "overshoot" was the rim comet's glow passing the right cap (f790-805).
const WIDEN = [[12.817, 0], [12.85, 0.47], [12.883, 0.63], [12.917, 0.79], [12.95, 0.87], [12.983, 0.93],
  [13.0, 0.95], [13.033, 0.99], [13.067, 1], [13.2, 1], [13.45, 1]];
const BULGE = [[12.85, 0], [12.917, 0.1], [13.0, 0.13], [13.083, 0.09], [13.2, 0.025], [13.28, 0]];
const SWEEP_FRONT = [[12.8, -0.12], [12.833, 0.26], [12.9, 0.65], [12.95, 1.01], [12.983, 1.15], [13.017, 1.45]];
const SWEEP_DRAIN = [[13.05, -0.75], [13.083, -0.44], [13.117, -0.24], [13.15, -0.15], [13.183, 0.03], [13.217, 0.12], [13.25, 0.2], [13.283, 0.3], [13.36, 0.45]];
const SWEEP_DIM = [[13.15, 1], [13.183, 0.75], [13.217, 0.52], [13.25, 0.45], [13.283, 0.3], [13.33, 0.1], [13.37, 0]];
const FEATHER = 0.35;
const DRAIN_FEATHER = 1.0;
/** Rim comet centroid as a fraction of the perimeter (0 = top-left tangent, clockwise); gaps.md G5. */
const COMET_C = [[12.85, 0.72], [12.95, 0.8], [13.033, 0.86], [13.12, 0.98], [13.183, 1.1], [13.283, 1.328], [13.35, 1.443], [13.45, 1.582], [13.767, 1.884], [14.1, 2.2]];
const RIM_TRAIL = [[0, '#11255D'], [0.45, '#2A50B2'], [0.8, '#4A74D4'], [1, '#7096E8']];
const RIM = { halo: [12, 6, 0.55], flare: [26, 14, 1.0], wash: [34, 13, 0.7] };
const LABEL_COL = [[12.65, '#A9A9AF'], [12.667, '#B5B3B3'], [12.683, '#D3CCBA'], [12.7, '#ECE0BC'], [12.717, '#F8ECC2'],
  [12.75, '#FCF2C9'], [12.783, '#F6EECA'], [12.817, '#EAE7D3'], [12.85, '#E0E9F0'], [12.883, '#E3EFFE'], [12.95, '#F5FDFE'], [13.25, '#FEFEFF']];
const BODY_COL = [[12.65, '#151517'], [12.683, '#1E1A17'], [12.717, '#261E16'], [12.75, '#241E18'], [12.8, '#211C18'], [12.85, '#1A1B1F'], [12.95, '#17161B']];
const SWEEP_L = [[12.833, '#3159A0'], [12.883, '#3A81F0'], [12.95, '#2F76E5'], [12.983, '#2E72EF'], [13.033, '#2E7CFB']];
const SWEEP_R = [[12.9, '#337FFA'], [12.983, '#3680FA'], [13.017, '#40AEFA'], [13.05, '#4CD6FB'], [13.083, '#42B8FA'], [13.117, '#3999FB'], [13.15, '#3280FC'], [13.2, '#2E6AEE']];
/* Neutral avatar glyphs (white discs; never product icons). Event times are 3-decimal frame times;
   they are snapped to the frame grid below so a seek to that frame (k / 60) shows the event. */
const AVATARS = [
  { glyph: 'image_fill', color: '#31B48F', enter: 12.833, slot: [[12.833, 1], [13.217, 2]], exit: 13.467 },
  { glyph: 'calendar_today', color: '#447EF6', enter: 12.833, slot: [[12.833, 2]], exit: 13.167 },
  { glyph: 'mail_fill', color: '#F4656B', enter: 12.917, slot: [[12.917, 0], [13.217, 1], [13.517, 2]], exit: 13.767 },
  { glyph: 'sunny_fill', color: '#FAA538', enter: 13.217, slot: [[13.217, 0], [13.517, 1], [13.817, 2]], exit: 99 },
  { glyph: 'chat_bubble_fill', color: '#447EF6', enter: 13.517, slot: [[13.517, 0], [13.817, 1]], exit: 99 },
  { glyph: 'image_fill', color: '#31B48F', enter: 13.817, slot: [[13.817, 0]], exit: 99 },
].map((a) => ({ ...a, enter: snapFrame(a.enter), exit: snapFrame(a.exit), slot: a.slot.map(([ts, v]) => [snapFrame(ts), v]) }));

function buildPill(ctx, parent) {
  const layer = stageCanvas(ctx, { parent, className: 'ge-stage-canvas cc-pill-canvas' });
  const label = div('cc-el cc-pill-label', parent);
  label.innerHTML = '<span>Generate</span>';
  const span = label.firstChild;
  const avs = AVATARS.map((a) => {
    const n = div('cc-el cc-avatar', parent, iconSVG(a.glyph, 17, a.color));
    return { a, n };
  });
  // text widths for the Generate label centring (fonts are loaded before mount)
  const m = document.createElement('canvas').getContext('2d');
  m.font = "400 100px 'Google Sans Flex', 'Inter Tight', Inter, system-ui, sans-serif";
  const genW = m.measureText('Generate').width / 100;
  const ingW = m.measureText('Generating').width / 100;
  return { layer, label, span, avs, genW, ingW, text: 'Generate' };
}

/** Pill outline with a bulged left cap (speed squash); points start at the top-left tangent, clockwise. */
function pillPoints(x0, y0, w, h, bulge, step = 3) {
  const r = h / 2, rl = r * (1 + bulge), cyL = y0 + rl, cyR = y0 + r;
  const xl = x0 + rl, xr = x0 + w - r;
  const pts = [];
  const line = (ax, ay, bx, by) => {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
    for (let i = 0; i < n; i++) pts.push({ x: ax + ((bx - ax) * i) / n, y: ay + ((by - ay) * i) / n });
  };
  const arc = (cx, cy, rr, a0, a1) => {
    const n = Math.max(4, Math.ceil((Math.abs(a1 - a0) * rr) / step));
    for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push({ x: cx + rr * Math.cos(a), y: cy + rr * Math.sin(a) }); }
  };
  const PI = Math.PI;
  line(xl, y0, xr, y0);
  arc(xr, cyR, r, -PI / 2, PI / 2);
  line(xr, cyR + r, xl, cyL + rl);
  arc(xl, cyL, rl, PI / 2, 1.5 * PI);
  return pts;
}

function renderPill(t, cam) {
  const st = pill;
  const g = st.layer.g;
  st.layer.clear();
  if (t < CUT) return;
  const wp = smoothKeys(WIDEN, t);
  // the height lags the width (film, glow-free columns: 154 px at f775, 158 at f779, 166 at f786,
  // 174 px settled by f819)
  const hp = keyframes(t, [[12.817, 0], [12.883, 0.15], [12.917, 0.48], [12.95, 0.58], [13.033, 0.64], [13.1, 0.78], [13.4, 0.95], [13.65, 1]]);
  const ww = lerp(GEN.w, PILL.w, wp), wh = lerp(GEN.h, PILL.h, hp);
  // the film's pill grows mostly to the right: its centre leads the widening (review: the right edge
  // trailed by 17 px at f774-775 while the left edge was 30 px too far left at f777)
  const oc = keyframes(t, [[12.817, 0], [12.883, 0.45], [12.95, 0.95], [13.05, 1]]);
  const wcx = lerp(GEN.cx, PILL.cx, oc), wcy = lerp(GEN.cy, PILL.cy, oc);
  const genRes = GEN_RES;
  const [sx, sy] = toScreen(cam, wcx, wcy, genRes);
  const Z = cam.Z, w = ww * Z, h = wh * Z, x0 = sx - w / 2, y0 = sy - h / 2;
  const bulge = smoothKeys(BULGE, t);
  const pts = pillPoints(x0, y0, w, h, bulge);
  const shape = new PathSampler(pts, true);
  const body = shape.toPath2D();

  // body (warm press tint until the sweep; the cut and mic warm waves pass over it too)
  const wGen = warmLevel(t, GEN_DISTS, 2);
  g.fillStyle = css(warmRGB(trackAt(BODY_COL, t, 1), wGen));
  g.fill(body);

  // blue -> cyan sweep window: front F enters from the left, drain D follows left -> right
  const F = smoothKeys(SWEEP_FRONT, t), D = smoothKeys(SWEEP_DRAIN, t);
  if (t > 12.8 && t < 13.36) {
    const cl = hexRGB(keyframes(t, SWEEP_L)), cr = hexRGB(keyframes(t, SWEEP_R));
    const I = keyframes(t, SWEEP_DIM);
    const grad = g.createLinearGradient(x0, 0, x0 + w, 0);
    for (let i = 0; i <= 24; i++) {
      const x = i / 24;
      const a = (1 - smoothstep(F - FEATHER, F, x)) * smoothstep(D, D + DRAIN_FEATHER, x) * I;
      const c = x < 0.5 ? lerpRGB(cl, lerpRGB(cl, cr, 0.6), x / 0.5) : lerpRGB(lerpRGB(cl, cr, 0.6), cr, (x - 0.5) / 0.5);
      grad.addColorStop(x, css(c, clamp(a)));
    }
    g.save();
    g.clip(body);
    g.fillStyle = grad;
    g.fillRect(x0 - 2, y0 - 2, w + 4, h * (1 + bulge * 2) + 4);
    g.restore();
  }

  // rim comet (constant arc speed, clockwise), from the left cap during the sweep
  if (t > 12.85) {
    const L = shape.length;
    const c = smoothKeys(COMET_C, t) + (t > 14.1 ? 0.952 * (t - 14.1) : 0);
    const lenF = 0.44 * smoothstep(12.85, 12.97, t);
    const sweepGlow = smoothstep(12.88, 12.95, t) * (1 - smoothstep(13.1, 13.25, t)); // glow trail under the speed squash
    const head = (c + lenF * 0.25) * L; // brightness centroid sits just behind the head
    // a soft, symmetric glow band without a white core (film: peak about (93,137,227), 50% falloff
    // 12-14 px outside and 14-17 px inside the edge); during the sweep a slightly wider flare
    const comet = createComet(g, {
      path: shape, model: 'trail', trail: RIM_TRAIL, shape: body,
      core: 0, taper: 120, fade: 70,
      halo: { width: RIM.halo[0], blur: RIM.halo[1], alpha: RIM.halo[2] },
      // during the sweep the film shows only a thin streak under the bottom edge (no wide halo)
      flare: { width: RIM.flare[0] - 10 * sweepGlow, blur: RIM.flare[1] - 6 * sweepGlow, alpha: RIM.flare[2] * (1 - 0.45 * sweepGlow) },
      wash: { width: RIM.wash[0], blur: RIM.wash[1], alpha: RIM.wash[2] },
      profile: (f) => 0.35 + 0.65 * f,
    });
    comet.render({ head, length: Math.max(1, lenF * L), alpha: smoothstep(12.85, 12.92, t) });
  }

  // label + avatars (DOM, crisp text)
  const text = t < 12.842 ? 'Generate' : 'Generating';
  if (text !== st.text) { st.span.textContent = text; st.text = text; }
  // label: centred on Generate, then anchored 49 world px left of the pill centre as avatars grow in
  const ac = smoothstep(12.83, 13.25, t);
  const fs = keyframes(t, [[12.83, 29.6], [12.95, 31.4], [13.283, 33.7], [13.5, 34.2]]); // film label 269 px wide at 13.767
  const lw = (text === 'Generate' ? st.genW : st.ingW) * fs;
  const lcx = sx + keyframes(t, [[12.83, 0], [12.87, -36], [13.0, -39], [13.283, -52.5], [13.5, -53.5]]) * Z;
  const lab = st.label;
  lab.style.fontSize = `${fs.toFixed(2)}px`;
  lab.style.color = css(warmRGB(trackAt(LABEL_COL, t, 1), wGen));
  lab.style.transform = `translate(${(lcx - (lw / 2) * Z).toFixed(2)}px, ${(sy - 30 * Z).toFixed(2)}px) scale(${Z.toFixed(5)})`;
  // avatars: right-aligned three slots
  const d = lerp(17, 27.6, ac), step = d * 0.862, right = 37;
  for (const { a, n } of st.avs) {
    let op = 0;
    if (t >= a.enter) op = lerp(0.4, 1, clamp((t - a.enter) / 0.06));
    if (t >= a.exit) op *= 1 - clamp((t - a.exit) / 0.06);
    if (op <= 0.001) op = 0; // still placed below, so no stale transform survives a seek
    let slot = a.slot[0][1];
    for (let i = 1; i < a.slot.length; i++) {
      const [ts, s] = a.slot[i];
      if (t >= ts) slot = lerp(a.slot[i - 1][1], s, ease3((t - ts) / 0.06));
    }
    const ax = x0 + w - (right + d / 2 + (2 - slot) * step) * Z;
    n.style.opacity = op.toFixed(3);
    n.style.transform = `translate(${ax - (d * Z) / 2}px, ${sy - (d * Z) / 2}px) scale(${Z})`;
  }
}

/* ---------------------------------------------------------------- spark toss (shot E) */
const TOSS = [ // t, x, y, R (tip radius), rotation deg (clockwise) — s03 §4.2
  [13.917, 872, 1060, 47, -14], [13.95, 880, 904, 49, -6], [13.983, 888, 744, 53, 2.8], [14.05, 908, 521, 56, 38.8],
  [14.117, 928, 341, 60, 76.3], [14.183, 939, 252, 65, 104.8], [14.283, 946, 206, 71, 130.1],
  [14.383, 950, 200, 76, 149.3], [14.483, 958, 217, 83, 167.9], [14.583, 966, 260, 88, 183.8],
  [14.683, 977, 406, 95, 209.2], [14.75, 977, 577, 100, 229.3], [14.817, 962, 930, 106, 252], [14.867, 950, 1230, 110, 268],
];
const TOSS_COLS = ['#439BE1', '#2DC2A2', '#DFCA3E', '#DE7086']; // rim hues, clockwise from the upper-right
const tossAt = (t, i) => smoothKeys(TOSS.map((r) => [r[0], r[i]]), t);
/** Body: saturated sky blue (film centre (69,153,249) at 14.05, (91,185,254) at the apex); the
 *  hues live only in a band along the rim. */
const TOSS_CORE = [66, 150, 236], TOSS_EDGE = [62, 122, 200]; // + the additive glows = film colours

function drawSpark(g, x, y, R, rot, alpha) {
  const p = new Path2D(sparkPath({ size: 2 * R, cx: x, cy: y, rotation: rot, ...SPARK_BOLD }));
  g.globalAlpha = alpha;
  const body = g.createRadialGradient(x, y, 0, x, y, R * 0.9);
  body.addColorStop(0, css(TOSS_CORE));
  body.addColorStop(1, css(TOSS_EDGE));
  g.fillStyle = body;
  g.fill(p);
  // coloured rims: a conic gradient stroked inside the outline
  const grad = g.createConicGradient(((rot - 45) * Math.PI) / 180 - Math.PI / 2, x, y);
  TOSS_COLS.forEach((c, i) => grad.addColorStop(i / 4, c));
  grad.addColorStop(1, TOSS_COLS[0]);
  g.save();
  g.clip(p);
  g.lineWidth = R * 0.34;
  g.lineJoin = 'round';
  g.strokeStyle = grad;
  g.filter = `blur(${(R * 0.05).toFixed(2)}px)`;
  g.stroke(p);
  g.restore();
  g.globalAlpha = 1;
  return p;
}

let sparkBuf = null; // small offscreen bitmap of the spark (drawn once per frame, then composited)
/** Wide soft bloom (film: lum > 8 over 31k px at the apex, 59k at 14.683, 99k at 14.8). */
const BLOOM = [[13.95, 1.45, 0.13], [14.383, 1.65, 0.16], [14.683, 1.75, 0.17], [14.8, 2.1, 0.2], [14.85, 2.2, 0.2]];
/** Exit smear (film f887-890: a soft vertical streak with a white core, bbox aspect ~1.37). */
const EXIT0 = 14.74, EXIT1 = 14.8;
function renderSpark(t) {
  const L = spark.layer, g = L.g;
  L.clear();
  if (t < SPARK_T0 || t > 14.9) return;
  const x = tossAt(t, 1), y = tossAt(t, 2), R = tossAt(t, 3), rot = tossAt(t, 4);
  const vy = tossAt(t, 2) - tossAt(t - 1 / 60, 2), vx = tossAt(t, 1) - tossAt(t - 1 / 60, 1);
  // rasterise the spark once into a buffer sized only by R (history-independent)
  const k = L.k, half = Math.ceil(R * 1.25 + 4), S = Math.ceil(2 * half * k);
  if (!sparkBuf) sparkBuf = document.createElement('canvas');
  if (sparkBuf.width !== S || sparkBuf.height !== S) { sparkBuf.width = S; sparkBuf.height = S; }
  const q = sparkBuf.getContext('2d');
  q.setTransform(1, 0, 0, 1, 0, 0);
  q.clearRect(0, 0, S, S);
  q.setTransform(k, 0, 0, k, 0, 0);
  drawSpark(q, half, half, R, rot, 1);
  const draw = (dx, dy, alpha, scale = 1) => {
    g.globalAlpha = alpha;
    const hs = half * scale;
    g.drawImage(sparkBuf, x + dx - hs, y + dy - hs, 2 * hs, 2 * hs);
  };
  const ex = smoothstep(EXIT0, EXIT1, t);
  const bloomScale = smoothKeys(BLOOM.map((r) => [r[0], r[1]]), t), bloomA = smoothKeys(BLOOM.map((r) => [r[0], r[2]]), t);
  g.save();
  g.globalCompositeOperation = 'lighter';
  // wide soft bloom, then a tight glow
  g.filter = `blur(${(R * 0.55 * k).toFixed(1)}px)`;
  draw(0, 0, bloomA, bloomScale);
  g.filter = `blur(${(10 * k).toFixed(1)}px)`;
  draw(0, 0, 0.16 + 0.2 * ex, 1.06);
  // body: crisp on the rise (the film shows no smear at entry); a soft vertical streak on the exit
  if (ex <= 0) {
    g.filter = 'none';
    draw(0, 0, 1);
  } else {
    const n = 14, len = 1.2 * ex;
    g.filter = `blur(${(R * 0.14 * ex * k).toFixed(1)}px)`;
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1) - 0.5;
      draw(-vx * f * len, -vy * f * len, (1 + 0.25 * ex) / n);
    }
    // white core where the streak overlaps itself
    g.filter = 'none';
    g.globalAlpha = 0.45 * ex;
    const wc = g.createRadialGradient(x, y, 0, x, y, R * 0.75);
    wc.addColorStop(0, 'rgba(255,255,255,1)');
    wc.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = wc;
    g.fillRect(x - R, y - R * 1.4, 2 * R, 2.8 * R);
  }
  g.restore();
}

/* ---------------------------------------------------------------- mount-time warm-up */
/** Times whose first paint is expensive (first style/layout/raster of the cloud DOM, first canvas
 *  blur shader, the Generating label and avatars, the CSS defocus filter, the spark bloom). Each is
 *  rendered once at mount behind a near-opaque cover, so cold playback does not stall at the cut,
 *  the widen or the defocus. update() stays pure: this only calls it with fixed times. */
const WARM_TIMES = [10.75, 10.95, 11.87, 12.86, 12.9, 12.97, 13.05, 13.3, 13.8, 13.85, 13.95, 14.4, 14.8];
const nextFrame = () => new Promise((res) => {
  let done = false;
  const finish = () => { if (!done) { done = true; res(); } };
  requestAnimationFrame(() => requestAnimationFrame(finish));
  setTimeout(finish, 120); // hidden tabs throttle rAF; never hang the mount
});
async function warmUp(root, ctx, scene) {
  // opacity < 1 keeps the compositor from treating the cover as occluding (it would skip raster)
  const cover = div('cc-warm', root);
  for (const t of WARM_TIMES) {
    scene.update(t, ctx);
    await nextFrame();
  }
  cover.remove();
}

/* ---------------------------------------------------------------- scene */
const SCENE = {
  id: '03-component-cloud',
  title: 'Component cloud',
  t0: T0,
  t1: T1,
  mode: 'navy',
  poster: 13.65,

  mount(root, ctx) {
    root.classList.add('cc-root');
    // --- shot B: bubble grid canvas
    grid = stageCanvas(ctx, { className: 'ge-stage-canvas cc-grid' });
    gridCells = CELLS.map((c, i) => {
      const post = lerpRGB(hexRGB(c.A.slice(-6)), hexRGB(c.B.slice(-6)), 0.5);
      const ink = c.ink === 'D' ? lerpRGB(post, [0, 0, 0], 0.8) : lerpRGB(post, [255, 255, 255], 0.9);
      const cell = { ...c, i, ink, img: null };
      if (c.icon !== 'SPARK') {
        // pre-render glyph + spark badge. Weight-300 outline, fill only (film stroke ~0.027 d =
        // 6.5 px at d 238); glyph box GLYPH_BOX d, drawn into a 0.62 d tile
        const S = 320, cv = document.createElement('canvas');
        cv.width = cv.height = S;
        const q = cv.getContext('2d');
        const box = S * (GLYPH_BOX / 0.62), o = (S - box) / 2, s = box / 960;
        q.save();
        q.translate(o, o + box);
        q.scale(s, s);
        q.fillStyle = css(ink);
        q.fill(new Path2D(ICONS[`${c.icon}_w300`]));
        q.restore();
        // badge tucked into the glyph box corner the film uses for that icon
        const [ux, uy] = BADGE_AT[BADGE_CORNER[c.icon] || 'tr'];
        const bs = S * (0.17 / 0.62), bx = o + ux * box, by = o + uy * box;
        q.globalCompositeOperation = 'destination-out';
        q.beginPath(); q.arc(bx, by, bs * 0.62, 0, Math.PI * 2); q.fill();
        q.globalCompositeOperation = 'source-over';
        q.fillStyle = css(ink);
        q.fill(new Path2D(sparkPath({ size: bs, cx: bx, cy: by, ...SPARK_BOLD })));
        cell.img = cv;
      }
      return cell;
    }).sort((a, b) => a.P - b.P);

    // --- shot C: cloud
    cloud = div('cc-cloud', root);
    world = div('cc-world', cloud);
    items = [];
    for (const e of ELEMENTS) {
      if (e.kind === 'fab') heroFab = buildFab(world, e);
      else if (e.kind === 'mic') heroMic = buildMic(world, e);
      else if (e.kind === 'generate') continue;
      else {
        const it = buildElement(e, world);
        items.push(it);
        if (e.kind === 'field') ask = it;
      }
    }
    pill = buildPill(ctx, world);
    flashEl = div('cc-flash', cloud);

    // --- shot E: spark toss
    spark = { layer: stageCanvas(ctx, { className: 'ge-stage-canvas cc-spark' }) };

    return warmUp(root, ctx, SCENE);
  },

  update(t, ctx) {
    /* ---------- shot B */
    const showGrid = t < CUT;
    grid.canvas.style.display = showGrid ? '' : 'none';
    if (!showGrid && grid.dirty) { grid.clear(); grid.dirty = false; } // no seek-history pixels in a hidden layer
    if (showGrid) grid.dirty = true;
    if (showGrid) {
      const g = grid.g;
      g.fillStyle = '#FFFFFF';
      g.fillRect(0, 0, W, H);
      const k = (t - 9.3) * 60 + 1;
      const gz = smoothKeys(GRID_ZOOM, t);
      g.save();
      g.translate(960, 540); g.scale(gz, gz); g.translate(-960, -540);
      for (const c of gridCells) {
        const u = k - (c.P - 3);
        const m = bubbleOffset(u);
        let d = bubbleSize(u);
        if (c.icon === 'SPARK' && t > 10.55) d = smoothKeys(CENTRE_ZOOM, t) / gz;
        const q = bubbleSquircle(u);
        const cx = c.x + m, cy = c.y + m;
        if (cx + d / 2 < 0 || cx - d / 2 > W || cy + d / 2 < 0 || cy - d / 2 > H) continue;
        const A = cellColor(c.A, k), B = cellColor(c.B, k), C = cellColor(c.C, k);
        const r = lerp(d / 2, 0.3 * d, q);
        g.beginPath();
        g.roundRect(cx - d / 2, cy - d / 2, d, d, r);
        // measured left / right colours across, bottom colour rising from below (two-tone + under-light)
        const lg = g.createLinearGradient(cx - 0.33 * d, 0, cx + 0.33 * d, 0);
        lg.addColorStop(0, css(A));
        lg.addColorStop(1, css(B));
        g.fillStyle = lg;
        g.fill();
        const vg = g.createLinearGradient(0, cy - 0.05 * d, 0, cy + 0.36 * d);
        vg.addColorStop(0, css(C, 0));
        vg.addColorStop(1, css(C, 1));
        g.fillStyle = vg;
        g.fill();
        if (q > 0.01) {
          const rg = g.createRadialGradient(cx, cy, 0, cx, cy, d * 0.62);
          rg.addColorStop(0, `rgba(255,255,255,${(0.18 * q).toFixed(3)})`);
          rg.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = rg;
          g.fill();
          // deeper, more saturated rim: multiply by the cell's own colour toward the edge (film:
          // centre minus rim luminance +8..+20 on the popped squircles)
          const rim = lerpRGB([255, 255, 255], lerpRGB(A, B, 0.5), RIM_DEPTH * q);
          const mg = g.createRadialGradient(cx, cy, d * 0.2, cx, cy, d * 0.56);
          mg.addColorStop(0, 'rgb(255,255,255)');
          mg.addColorStop(1, css(rim));
          g.globalCompositeOperation = 'multiply';
          g.fillStyle = mg;
          g.fill();
          g.globalCompositeOperation = 'source-over';
        }
        if (c.img) {
          const s = 0.62 * d;
          g.drawImage(c.img, cx - s / 2, cy - s / 2, s, s);
        } else {
          g.lineWidth = 0.034 * d;
          g.lineJoin = 'round';
          g.strokeStyle = '#363B1E';
          g.stroke(new Path2D(sparkPath({ size: 0.42 * d, cx, cy, valley: 0.36, short: 0.8 })));
        }
      }
      g.restore();
    }

    /* ---------- shot C/D */
    const showCloud = t >= CUT && t < BLUR_T0 + BLUR_DUR + 0.02;
    cloud.style.display = showCloud ? '' : 'none';
    if (showCloud) {
      const cam = camAt(t);
      const [gx, gy] = toScreen(cam, GEN.cx, GEN.cy, GEN_RES);
      for (const it of items) {
        const { e, n } = it;
        const [sx, sy] = toScreen(cam, e.cx, e.cy, e.res);
        const hw = (e.w * cam.Z) / 2, hh = (e.h * cam.Z) / 2;
        const vis = sx + hw > -40 && sx - hw < W + 40 && sy + hh > -40 && sy - hh < H + 40;
        if (vis !== it.vis) { n.style.visibility = vis ? '' : 'hidden'; it.vis = vis; } // '' inherits: never overrides a hidden cloud
        // culled elements are still updated: the DOM must not keep seek-history state (stale hidden
        // transforms changed Chromium's raster decisions by 1 level on neighbouring elements)
        n.style.transform = `translate(${(sx - e.w / 2).toFixed(2)}px, ${(sy - e.h / 2).toFixed(2)}px) scale(${cam.Z.toFixed(5)})`;
        const wq = it.warmKey ? Math.round(warmLevel(t, it.dists) * WARM_Q) / WARM_Q : 0;
        const wmap = WARM_MAPS[it.warmKey];
        if (it.fill) {
          let f = it.fill;
          if (it.pose) {
            if (it.pose.P2) f = lerpRGB(f, hexRGB(it.pose.P2), cam.w[1]);
            if (it.pose.P3) f = lerpRGB(f, hexRGB(it.pose.P3), cam.w[2]);
          }
          if (wq > 0) f = warmRGB(f, wq, wmap);
          const s = css(f);
          if (s !== it.lastFill) { n.style.background = s; it.lastFill = s; }
          if (it.glyphEl && e.kind === 'icon') {
            let ink = hexRGB(e.ink);
            if (it.pose && it.pose.glyph3) ink = lerpRGB(ink, hexRGB(it.pose.glyph3), cam.w[2]);
            if (wq > 0) ink = warmRGB(ink, wq, wmap);
            const sInk = css(ink);
            if (sInk !== it.lastInk) { it.glyphEl.setAttribute('fill', sInk); it.lastInk = sInk; }
          }
        }
        if (wq !== it.lastWarm) {
          it.lastWarm = wq;
          for (const sl of it.slots) {
            const v = css(wq > 0 ? warmRGB(sl.base, wq, wmap) : sl.base);
            if (sl.a) sl.el.setAttribute(sl.a, v); else sl.el.style[sl.p] = v;
          }
        }
        if (e.kind === 'slider') {
          const a = smoothKeys([[10.717, 113], [11.45, 120], [12.2, 129], [13.65, 139], [14.1, 141]], t);
          it.sa = it.sa || n.querySelector('.cc-s-active');
          it.sr = it.sr || n.querySelector('.cc-s-rest');
          it.sa.style.width = `${a.toFixed(2)}px`;
          it.sr.style.width = `${(233 - a).toFixed(2)}px`;
        }
        if (e.kind === 'loader') {
          const a0 = smoothKeys([[10.717, 100], [11.45, 106], [13.65, 130], [14.1, 135]], t);
          const arc = 358 - a0; // visible arc [a0, 358]
          const c0 = smoothKeys([[10.717, 33], [11.45, 31], [13.65, 28], [14.1, 27]], t);
          const c1 = smoothKeys([[10.717, 62], [11.45, 66], [13.65, 102], [14.1, 108]], t);
          const arcEl = n.querySelector('.cc-l-arc'), capEl = n.querySelector('.cc-l-cap');
          // circle path starts at 3 o'clock (CSS 90deg); visible arc spans [370 - arc, 370] CSS degrees.
          // Round caps add stroke/2 = 14.3 units at each end, so the dash is shortened by 28.6.
          const CAP = 14.3, dash = arc - 2 * CAP;
          arcEl.setAttribute('stroke-dasharray', `${dash} ${360 - dash}`);
          arcEl.setAttribute('stroke-dashoffset', String(-(a0 + CAP - 90)));
          const cd = Math.max(0.01, c1 - c0 - 2 * CAP);
          capEl.setAttribute('stroke-dasharray', `${cd} ${360 - cd}`);
          capEl.setAttribute('stroke-dashoffset', String(-(c0 + CAP - 90)));
        }
      }
      if (ask) {
        const caret = ask.n.querySelector('.cc-caret');
        // 250 ms on / 500 ms off from frame 778, counted in whole frames (15 on, 30 off)
        const fc = Math.floor((t - 778 / 60) * 60 + 1e-6);
        const on = fc >= 0 && fc % 45 < 15;
        caret.style.opacity = on ? '1' : '0';
      }
      // heroes
      {
        // measured FAB box while it is fully in frame (to 12.85); afterwards the camera model,
        // with the hand-over offset easing out over the rest of pan C3
        const e = heroFab.e;
        const T_END = FAB_TRACK[FAB_TRACK.length - 1][0];
        let sx, sy, s;
        if (t <= T_END) {
          const b = boxAt(FAB_TRACK, t);
          [sx, sy] = b; s = b[2] / e.w;
        } else {
          [sx, sy] = toScreen(cam, e.cx, e.cy, e.res);
          const camEnd = camAt(T_END);
          const [mx, my] = toScreen(camEnd, e.cx, e.cy, e.res);
          const b = boxAt(FAB_TRACK, T_END);
          const k = 1 - clamp((cam.w[2] - camEnd.w[2]) / (1 - camEnd.w[2]));
          sx += (b[0] - mx) * k; sy += (b[1] - my) * k;
          s = fabScale(t) * cam.Z;
        }
        heroFab.n.style.transform = `translate(${(sx - e.w / 2).toFixed(2)}px, ${(sy - e.h / 2).toFixed(2)}px) scale(${s.toFixed(5)})`;
        const hb = heroBackground(FAB_COLORS, t);
        heroFab.n.style.background = hb.bg;
        heroFab.n.style.color = hb.glyph; // the CSS rule fills hero glyphs with currentColor
        // the glyph pops in faster than the disc grows (0.15 d at the cut, overshoot, 0.37 d settled)
        const gs = smoothKeys([[10.717, 0.4], [10.75, 0.8], [10.8, 1.1], [10.85, 1.14], [10.95, 1.02], [11.1, 1]], t);
        heroFab.glyph.style.transform = `scale(${gs.toFixed(4)})`;
      }
      {
        const e = heroMic.e;
        const [sx, sy, bw] = boxAt(MIC_TRACK, t); // measured box (always in frame)
        const s = bw / e.w;
        heroMic.n.style.transform = `translate(${(sx - e.w / 2).toFixed(2)}px, ${(sy - e.h / 2).toFixed(2)}px) scale(${s.toFixed(5)})`;
        const hb = heroBackground(MIC_COLORS, t);
        heroMic.n.style.background = hb.bg;
        heroMic.n.style.color = hb.glyph; // (a fill attribute is overridden by that rule)
      }
      renderPill(t, cam);

      // defocus blur-out (the film has no motion blur on the spring pans)
      const blurT = clamp((t - BLUR_T0) / BLUR_DUR);
      world.style.filter = blurT > 0 ? `blur(${(16 * blurT).toFixed(2)}px) brightness(${(1 - blurT).toFixed(3)})` : 'none';
      flashEl.style.opacity = flashAt(t).toFixed(3);
    }

    /* ---------- shot E */
    renderSpark(t);
  },

  unmount() {
    grid = null; gridCells = []; cloud = null; world = null; flashEl = null;
    items = []; heroFab = null; heroMic = null; pill = null; spark = null; ask = null; sparkBuf = null;
  },
};
export default SCENE;
