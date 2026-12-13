/**
 * 08-lavender-voice — video window 30.917-42.083 s (shots 40-49, set pieces SP15-SP17).
 *
 * Ten shots, each a layer that is shown only inside its own time range:
 *  S1 30.917 aurora photo card: rotateY settle, then accelerating shrink + radius 96->0 (shape match cut)
 *  S2 31.400 phone social post under a scrim; lasso comet runs ~340deg CCW around the aurora
 *  S3 31.917 visual-search result: corner brackets, spectrum halo, outside dimmed, sheet rises
 *  S4 32.950 call controls: rotateX settle, aura purple->coral, forest photo crossfade, red under-glow
 *  S5 34.117 Mail inbox push-in; the "Ask Mail" field container-transforms into the Live surface
 *  S6 35.000 tilted phone ghosts in from white and settles; lavender aura retreats; greeting starts
 *  S7 36.167 full-frame greeting (zoom-through): word blur reveal, ink blue->black, Listening
 *  S8 37.200 transcript bubble types word by word over a periwinkle screen aura
 *  S9 38.867 blur dissolve into #E9F1FD; status shimmer pill (two messages, dot ticks)
 *  S10 39.983 answer bubble + spark chip types; sources card rises and pushes the answer up
 *
 * Geometry comes from analysis/s08-visual-and-voice.md plus per-frame edge measurements of the
 * 60 fps frames (device widths, bottoms, tilt ratios, text extents), interpolated with a monotone
 * cubic so the curves pass exactly through the measured samples. update(t) is pure in t.
 *
 * Colour basis: BT.709 (the tools/compare.py decode). Colours first sampled on the BT.601 analysis
 * JPEGs were converted with tools/fix709.py (foundation v2); flat fields (S5 mail background, S9
 * status field ramp, S4 call-aura grid in 08-lavender-voice-s4aura.js) are measured directly on
 * compare.py frames. The invented avatar gradients,
 * the tent glyph and the sparkle emoji colour are design choices, not film samples.
 */
import {
  clamp, lerp, mix, smoothstep, progress, keyframes, cubicBezier, EASE, sparkSVG, sparkPath, cMarkSVG, loadIcon,
  listeningDots, el, SPECTRUM, monotoneCurve,
} from '/assets/energy/energy.js';
import { snapToFrame } from '/assets/stage.js';
import * as AURA4 from './08-lavender-voice-s4aura.js';

const T0 = 30.917;
const T1 = 42.083;
const IMG = '/assets/img/';
const DEV_W = 434; // device outer width in dp
const DEV_H = 945.5; // device outer height in dp (aspect .459)
const SCR_W = 412.3;
const SCR_H = 923.8;
const BZ = 10.85; // bezel

/* ------------------------------------------------------------------ helpers */

/** Monotone cubic through the measured [[t, v], ...] samples, held outside them (energy.js lift of the old local curve()). */
const curve = (pts) => monotoneCurve(pts);
/** Build curves for several channels sharing one time column. */
function curves(times, chans) {
  const o = {};
  for (const [k, vals] of Object.entries(chans)) o[k] = curve(times.map((t, i) => [t, vals[i]]));
  return o;
}
/**
 * Discrete events (shot cuts, word pops, message swaps, dot ticks) were measured on source frames,
 * so they fire on the 60 fps grid: the stage seeks to t = frame / 60, and 31.917 really means frame
 * 1915 (31.91667). reached(t, x) is true from the frame nearest to x on.
 */
const reached = (t, x) => t >= snapToFrame(x) - 1e-6;
const px = (v) => `${v.toFixed(2)}px`;
const css = (e, o) => { for (const k in o) e.style[k] = o[k]; };
const show = (e, on) => { e.style.display = on ? '' : 'none'; };
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a.toFixed(3)})`;
};
/** Text positioned by baseline (line-height 1; Flex ascent .966, descent .286 -> baseline at .84 em). */
function txt(parent, text, { x, base, size, weight = 400, color, cls = '', align = 'left', w, html, ls } = {}) {
  const e = el('div', { class: `s8-txt ${cls}` });
  if (html) e.innerHTML = html; else e.textContent = text;
  css(e, { top: px(base - 0.84 * size), fontSize: `${size}px`, fontWeight: String(weight) });
  if (color) e.style.color = color;
  if (ls != null) e.style.letterSpacing = `${ls}px`;
  if (align === 'center') css(e, { left: px(x - w / 2), width: px(w), textAlign: 'center' });
  else if (align === 'right') css(e, { left: px(x - w), width: px(w), textAlign: 'right' });
  else e.style.left = px(x);
  parent.append(e);
  return e;
}
function ico(parent, svg, { cx, cy, size = 24, color }) {
  const e = el('div', { class: 's8-ico', html: svg });
  css(e, { left: px(cx - size / 2), top: px(cy - size / 2), width: px(size), height: px(size) });
  e.style.setProperty('--ge-icon-size', `${size}px`);
  if (color) e.style.color = color;
  parent.append(e);
  return e;
}

/* device ---------------------------------------------------------------- */
function makeDevice(parent) {
  const dev = el('div', { class: 's8-dev' });
  // the device content is laid out at stage scale through CSS zoom on this wrapper; only the
  // rotation stays in the 3D transform (Chromium rasterises a perspective layer at scale 1, so a
  // dp layout scaled inside the 3D transform came out as an upscaled, soft raster)
  const z = el('div', { class: 's8-dev__zoom' });
  const shell = el('div', { class: 's8-dev__shell' });
  const screen = el('div', { class: 's8-dev__screen' });
  const over = el('div', { class: 's8-dev__over' });
  z.append(shell, screen, over);
  dev.append(z);
  parent.append(dev);
  return { dev, z, screen, over };
}
/**
 * Place a device: local point (ox, oy) in dp lands on stage (X, Y); then perspective P,
 * rotateX rx and rotateY ry about that point, at uniform scale s.
 * While the device is tilted the scale is applied as layout zoom and the 3D transform carries only
 * the rotation (Chromium rasterises a perspective layer at scale 1, so a dp layout scaled inside the
 * 3D transform came out as an upscaled, soft raster). Flat devices keep a plain 2D scale, which
 * rasterises at the right scale and stays bit-identical across seek histories.
 */
function placeDev(d, { X, Y, s, ox = DEV_W / 2, oy = DEV_H / 2, rx = 0, ry = 0, P = 2000 }) {
  const tilted = Math.abs(rx) > 1e-3 || Math.abs(ry) > 1e-3;
  const z = tilted ? s : 1;
  d.z.style.zoom = z === 1 ? '' : z.toFixed(5);
  css(d.dev, { width: px(DEV_W * z), height: px(DEV_H * z) });
  d.dev.style.transformOrigin = `${px(ox * z)} ${px(oy * z)}`;
  const tilt = tilted ? ` perspective(${P}px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)` : ` scale(${s.toFixed(5)})`;
  d.dev.style.transform = `translate(${px(X - ox * z)}, ${px(Y - oy * z)})${tilt}`;
}
const STATUS_ICONS = `<svg class="s8-status__icons" viewBox="0 0 77 14" aria-hidden="true">
  <rect x="0" y="8.6" width="3.1" height="4.9" rx="1"/><rect x="4.6" y="6.2" width="3.1" height="7.3" rx="1"/>
  <rect x="9.2" y="3.6" width="3.1" height="9.9" rx="1"/><rect x="13.8" y="1" width="3.1" height="12.5" rx="1"/>
  <path d="M26.6 5.6a12.4 12.4 0 0 1 17.6 0" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M30.1 9a7.4 7.4 0 0 1 10.6 0" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
  <circle cx="35.4" cy="12.2" r="1.75"/>
  <rect x="48.5" y="1" width="25.5" height="12.4" rx="5"/><rect x="74.8" y="4.6" width="1.9" height="5.2" rx=".9"/>
</svg>`;
function statusBar(parent, color = '#000') {
  const s = el('div', { class: 's8-status', html: `<span class="s8-status__time">9:30</span><i class="s8-status__cam"></i>${STATUS_ICONS}` });
  s.style.color = color;
  parent.append(s);
  return s;
}
function homeBar(parent, color) {
  const h = el('div', { class: 's8-home' });
  if (color) h.style.background = color;
  parent.append(h);
  return h;
}
/**
 * Fat 6-point spark: the copy map swaps the film's filled 4-point star for the spark, so the spark
 * keeps the star's visual mass (about 0.4 of its box, 2.3x the default preset's ink).
 */
const SPK = { short: 0.9, valley: 0.48, concave: 1.1, round: 0.2 };
const spark = (size, fill) => sparkSVG({ size, fill, ...SPK });
/**
 * Voice-mode glyph: three bars with a spark at the top-right (the neutral "Live" mode glyph).
 * Film: thin bars beside the "Live" header, bold bars in the "Ask Mail" field; the spark is about
 * 7 dp tall either way.
 */
function waveGlyph(color = 'currentColor', { bar = 1.5, w = 17, h = 18 } = {}) {
  const sp = sparkPath({ size: 8, cx: 12.6, cy: 4.2, ...SPK });
  return `<svg class="s8-wave" viewBox="0 0 17 18" width="${w}" height="${h}" aria-hidden="true" fill="${color}">
    <rect x="${(1.2 - bar / 2).toFixed(2)}" y="7.6" width="${bar}" height="6.2" rx="${bar / 2}"/><rect x="${(5.4 - bar / 2).toFixed(2)}" y="4.6" width="${bar}" height="12.6" rx="${bar / 2}"/><rect x="${(9.6 - bar / 2).toFixed(2)}" y="8.4" width="${bar}" height="5.2" rx="${bar / 2}"/>
    <path d="${sp}"/></svg>`;
}

/* canvas inside a dp container, backing capped at 1.5x */
function dpCanvas(parent, w, h, k = 1.5) {
  const c = el('canvas', { class: 's8-canvas' });
  c.width = Math.ceil(w * k);
  c.height = Math.ceil(h * k);
  css(c, { width: px(w), height: px(h) });
  parent.append(c);
  // software-backed 2D context: Chrome may otherwise switch a canvas to GPU raster after a few
  // frames, and the GPU blur differs by a few pixels (breaks frame-exact seeking)
  const g = c.getContext('2d', { willReadFrequently: true });
  return { c, g, k, w, h, clear() { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(k, 0, 0, k, 0, 0); } };
}
function offscreen(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, g: c.getContext('2d', { willReadFrequently: true }) };
}

/* ------------------------------------------------------------------ shots */
let IC = {};
let shots = [];
let bg = null;

/* S1 — aurora photo card ------------------------------------------------- */
function buildS1(root) {
  const L = el('div', { class: 's8-shot' });
  const card = el('div', { class: 's8-card' }, [el('img', { src: `${IMG}aurora-lake.webp`, alt: '', class: 's8-cover' })]);
  L.append(card);
  // ghost of the outgoing voice pill (film 30.917: heavily blurred, sigma ~8-10 px): a pale lavender
  // haze wider than the card, the bars merged into one soft blue streak, a large grey blur for the
  // left dot and the blue stop disc with its square glyph
  const ghost = el('div', { class: 's8-fill' });
  ghost.append(el('div', { class: 's8-abs', style: { left: '600px', top: '470px', width: '720px', height: '190px', borderRadius: '95px', filter: 'blur(28px)', background: 'rgba(206,210,252,.55)' } }));
  ghost.append(el('div', { class: 's8-abs', style: { left: '846px', top: '518px', width: '204px', height: '32px', borderRadius: '16px', filter: 'blur(10px)',
    background: 'repeating-linear-gradient(90deg, #447FF3 0 11px, rgba(68,127,243,.35) 11px 22px)' } }));
  ghost.append(el('div', { class: 's8-abs', style: { left: '1176px', top: '572px', width: '58px', height: '58px', borderRadius: '50%', filter: 'blur(7px)', background: '#2965EC' } }));
  ghost.append(el('div', { class: 's8-abs', style: { left: '1196px', top: '592px', width: '18px', height: '18px', borderRadius: '3px', filter: 'blur(4px)', background: '#1B2A55' } }));
  ghost.append(el('div', { class: 's8-abs', style: { left: '734px', top: '564px', width: '44px', height: '44px', borderRadius: '50%', filter: 'blur(9px)', background: 'rgba(70,82,82,.8)' } }));
  L.append(ghost);
  root.append(L);
  // measured: flat height H (centre column) and rotateY from width foreshortening (perspective ~3300)
  const H = curve([[30.917, 984], [30.95, 917], [30.983, 890], [31.017, 871], [31.05, 861], [31.083, 853], [31.117, 845], [31.15, 839],
    [31.183, 831], [31.217, 825], [31.25, 817], [31.283, 801], [31.317, 773], [31.35, 723], [31.383, 609], [31.4, 572]]);
  const TH = curve([[30.917, -50], [30.95, -36], [30.983, -28], [31.017, -21.5], [31.05, -17], [31.083, -13], [31.117, -9.5],
    [31.15, -7], [31.183, -3.5], [31.217, -1], [31.25, 0]]);
  const RPX = curve([[31.267, 95], [31.333, 67], [31.367, 37], [31.383, 0]]);
  return {
    a: 30.917, b: 31.4, el: L,
    update(t) {
      const h = H(t), s = h / 610;
      const rPx = t < 31.267 ? 0.15 * 0.787 * h : RPX(t);
      card.style.borderRadius = px(rPx / s);
      card.style.transformOrigin = '240px 305px';
      card.style.transform = `translate(${px(960 - 240)}, ${px(539.5 - 305)}) perspective(2300px) rotateY(${TH(t).toFixed(3)}deg) scale(${s.toFixed(5)})`;
      // 3-frame cross-dissolve with the previous segment's voice pill (blurred bars + stop disc)
      const ent = progress(t, 30.917, 30.95);
      card.style.opacity = String(lerp(0.45, 1, ent));
      // the incoming card is itself soft on the first frame and sharp one frame later; the ghost has
      // almost gone by 30.933
      const cb = keyframes(t, [[30.917, 3], [30.933, 0]]);
      card.style.filter = cb > 0.05 ? `blur(${cb.toFixed(2)}px)` : '';
      ghost.style.opacity = String(keyframes(t, [[30.917, 1], [30.933, 0.15], [30.95, 0]]));
    },
  };
}

/* shared: social post content (S2 and the scrolled-out remnant in S3) ---- */
function buildPost(parent, { scrim = true } = {}) {
  const post = el('div', { class: 's8-post' });
  parent.append(post);
  statusBar(post, '#111');
  ico(post, IC.arrow_back, { cx: 27, cy: 94, size: 24, color: '#1b1b1b' });
  txt(post, 'Posts', { x: 71, base: 100.6, size: 18, weight: 600 });
  const fol = el('div', { class: 's8-follow', text: 'Follow' });
  post.append(fol);
  const av = el('div', { class: 's8-avatar', text: 'N' });
  css(av, { left: '13.7px', top: '133.3px', width: '30px', height: '30px', fontSize: '13px', background: 'linear-gradient(135deg,#2E6B5E,#7A3A5C)' });
  post.append(av);
  const name = txt(post, 'sample.aurora_c', { x: 55.4, base: 144.4, size: 14, weight: 600 });
  ico(post, IC.verified_fill, { cx: 172, cy: 139.6, size: 14, color: '#3589F5' });
  txt(post, 'Oct 20, 2026', { x: 55.4, base: 164.6, size: 12, color: '#4a4a4a' });
  ico(post, IC.more_vert, { cx: 391.5, cy: 150.3, size: 20, color: '#1b1b1b' });
  const photo = el('div', { class: 's8-photo' }, [el('img', { src: `${IMG}aurora-lake.webp`, alt: '' })]);
  photo.style.top = '175px';
  post.append(photo);
  const icons = [['favorite', 21.7], ['chat_bubble', 63.3], ['repeat', 114.7], ['send', 157.2], ['bookmark', 389.5]];
  for (const [n, x] of icons) ico(post, IC[n], { cx: x, cy: 753.3, size: 24, color: '#151515' });
  txt(post, '2', { x: 79, base: 758, size: 12, weight: 500 });
  txt(post, '', { x: 10.9, base: 790.6, size: 13, html: 'Liked by <b style="font-weight:600">sample.trail</b> and others' });
  txt(post, '', { x: 10.9, base: 810.5, size: 13, html: `<b style="font-weight:600">sample.aurora_c</b> Chasing the light ${spark(12, '#F2B53C')}` });
  let scr = null;
  if (scrim) { scr = el('div', { class: 's8-scrim' }); post.append(scr); }
  void name;
  return { post, photo, scrim: scr };
}
function buildOverlayTop(parent, { band = true } = {}) {
  const top = el('div', { class: 's8-fill' });
  if (band) top.append(el('div', { class: 's8-band' }));
  const x = el('div', { class: 's8-ovbtn', html: IC.close });
  css(x, { left: '21.7px', top: '63.2px' });
  const k = el('div', { class: 's8-ovbtn', html: IC.more_vert });
  css(k, { left: '350.3px', top: '63.2px' });
  // neutral copy map: the product wordmark becomes "Cameron" (plain white with a soft shadow, as in the film)
  const wm = el('div', { class: 's8-wordmark', text: 'Cameron' });
  wm.style.top = px(92 - 0.84 * 25);
  top.append(x, k, wm);
  parent.append(top);
  return top;
}

/* S2 — social post + lasso comet --------------------------------------- */
function buildS2(root) {
  const L = el('div', { class: 's8-shot' });
  root.append(L);
  const d = makeDevice(L);
  // the grey-teal scrim starts at the photo; the header gets the neutral protection gradient (.s8-band)
  buildPost(d.screen).scrim.style.top = '175px';
  const cv = dpCanvas(d.screen, SCR_W, SCR_H);
  buildOverlayTop(d.screen);
  d.screen.append(el('div', { class: 's8-trayglow' }));
  const tray = el('div', { class: 's8-tray' });
  tray.style.top = '819.6px';
  const pill = el('div', { class: 's8-tray__pill' });
  pill.append(el('div', { class: 's8-ico', html: cMarkSVG({ size: 26 }), style: { left: '19px', top: '11px', width: '26px', height: '26px' } }));
  ico(pill, IC.mic_fill, { cx: 217.6, cy: 24, size: 22, color: '#1f1f1f' });
  const c1 = el('div', { class: 's8-tray__circ', html: IC.music_note });
  c1.style.left = '255.8px';
  const c2 = el('div', { class: 's8-tray__circ', html: IC.translate });
  c2.style.left = '309.2px';
  tray.append(pill, c1, c2);
  d.screen.append(tray);
  homeBar(d.screen, '#1b1d1d');

  // ellipse fitted to the final stroke (stage, device w 439): centre (932.3, 422.0), semi-axes 153 x 110 px, 33deg
  const E = { cx: 179.3, cy: 345.2, a: 151.4, b: 109.0, rot: (33 * Math.PI) / 180 };
  // pixel fit of frame 1914: the stroke starts at polar 71deg (just right of bottom) and the head
  // stops at ~87deg after running almost all the way round CCW (~343deg of parameter angle)
  const PHI0 = 47.3, SWEEP = 343, N = 700;
  const pts = [], cum = [0];
  for (let i = 0; i <= N; i++) {
    const ph = ((PHI0 - (SWEEP * i) / N) * Math.PI) / 180;
    const ex = E.a * Math.cos(ph), ey = E.b * Math.sin(ph);
    pts.push({ x: E.cx + ex * Math.cos(E.rot) - ey * Math.sin(E.rot), y: E.cy + ex * Math.sin(E.rot) + ey * Math.cos(E.rot) });
    if (i) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  const LEN = cum[N];
  const at = (s) => {
    s = clamp(s, 0, LEN);
    let lo = 0, hi = N;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
    const f = (s - cum[lo]) / (cum[hi] - cum[lo] || 1);
    const a = pts[lo], b = pts[hi];
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, ang: Math.atan2(b.y - a.y, b.x - a.x) };
  };
  const off = offscreen(cv.c.width, cv.c.height);
  const W = curve([[31.4, 509], [31.45, 485], [31.5, 471], [31.55, 463], [31.6, 455], [31.65, 451], [31.7, 445], [31.75, 443], [31.8, 441], [31.85, 439], [31.917, 438]]);
  // head tracked on the film frames: it leads the 31.35 start by about a frame through the fast
  // part and lands at the same place, so the draw starts one frame earlier and ends as measured
  const head = (t) => LEN * progress(t, 31.333, 31.9, 'cometDraw');
  // age of the stroke at arc length u (seconds since the head passed it): the film colours and
  // sizes the trail by age, so a fast stroke keeps a long lavender smear and a slow one a short one
  const HT = [];
  for (let i = 0; i <= 600; i++) HT.push(head(31.33 + i * 0.001));
  const tOf = (u) => {
    let lo = 0, hi = HT.length - 1;
    if (u <= HT[0]) return 31.33;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (HT[m] < u) lo = m; else hi = m; }
    return 31.33 + 0.001 * (lo + (u - HT[lo]) / (HT[hi] - HT[lo] || 1));
  };
  // colour by age (BT.709 film samples): lavender-white at the head, lavender to ~0.12 s, blue
  // #3291DE by ~0.23 s, deeper blue in the oldest part
  const COL = [[0, '#D4D4FF'], [0.05, '#C6C6FF'], [0.13, '#A9ACFC'], [0.23, '#3291DE'], [0.45, '#2C6FCD']];
  const colAge = (a) => keyframes(a, COL);

  function strokeTrail(g, h, t, widthFn, colFn, { from = 0, alphaFn = null, cap = 'round' } = {}) {
    g.lineCap = cap;
    const step = 3;
    let prev = at(from);
    for (let s = from + step; s <= h + 0.01; s += step) {
      const p = at(Math.min(s, h));
      const age = Math.max(0, t - tOf(Math.min(s, h)));
      g.strokeStyle = colFn(age);
      g.lineWidth = widthFn(age);
      g.globalAlpha = alphaFn ? alphaFn(age) : 1;
      g.beginPath(); g.moveTo(prev.x, prev.y); g.lineTo(p.x, p.y); g.stroke();
      prev = p;
    }
    g.globalAlpha = 1;
  }
  // only the ellipse's neighbourhood is ever drawn: blur just that region (backing px)
  const BB = (() => {
    const xs = pts.map((q) => q.x), ys = pts.map((q) => q.y), m = 45, k = cv.k;
    const x0 = Math.max(0, Math.floor((Math.min(...xs) - m) * k)), y0 = Math.max(0, Math.floor((Math.min(...ys) - m) * k));
    return [x0, y0, Math.min(cv.c.width, Math.ceil((Math.max(...xs) + m) * k)) - x0, Math.min(cv.c.height, Math.ceil((Math.max(...ys) + m) * k)) - y0];
  })();
  function blit(g, filter, alpha) {
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = alpha;
    g.filter = filter;
    g.drawImage(off.c, BB[0], BB[1], BB[2], BB[3], BB[0], BB[1], BB[2], BB[3]);
    g.restore();
  }
  function drawComet(t) {
    cv.clear();
    const h = head(t);
    if (h <= 0.5) return;
    const speed = (head(t + 1 / 120) - head(t - 1 / 120)) * 60; // dp per second
    const g = cv.g, o = off.g, k = cv.k;
    // young smear: a wide, soft lavender-white band over the newest ~0.15 s of stroke
    const from = Math.max(0, h - 420);
    o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(BB[0], BB[1], BB[2], BB[3]); o.setTransform(k, 0, 0, k, 0, 0);
    strokeTrail(o, h, t, (a) => lerp(38, 12, clamp(a / 0.16)), () => '#CACAFF', { from, alphaFn: (a) => clamp(1 - a / 0.16), cap: 'butt' });
    blit(g, `blur(${(5 * k).toFixed(1)}px)`, 0.75);
    // crisp core: ~13 dp near the head (mostly carried by the smear), ~7.5 dp in the old blue
    // section (film FWHM 8 px, no halo)
    strokeTrail(g, h, t, (a) => lerp(13, 7.5, clamp(a / 0.2)), colAge, { alphaFn: (a) => lerp(0.75, 1, clamp(a / 0.1)) });
    // head: a motion-blurred capsule ~49 dp across (51 px incl. its soft edge), stretched along the tangent at speed
    const p = at(h);
    const st = 1 + 0.5 * clamp((speed - 600) / 1400);
    const len = 49 * st;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.ang);
    g.beginPath(); g.roundRect(-len / 2, -24.5, len, 49, 24.5);
    g.fillStyle = '#F8F8FA';
    g.shadowColor = 'rgba(220,226,255,.9)';
    g.shadowBlur = 3 * k;
    g.fill();
    g.restore();
  }
  return {
    a: 31.4, b: 31.917, el: L,
    update(t) {
      placeDev(d, { X: 959.5, Y: 540, s: W(t) / DEV_W });
      drawComet(t);
    },
  };
}

/* S3 — visual-search result -------------------------------------------- */
function buildS3(root) {
  const L = el('div', { class: 's8-shot' });
  root.append(L);
  const d = makeDevice(L);
  d.screen.style.background = '#0E201F';
  const { post, photo, scrim } = buildPost(d.screen, { scrim: true });
  scrim.style.bottom = 'auto';
  scrim.style.height = '175px';
  // selection (photo coordinates): rect 80,194.7 - 331.3,411.2, corner r 28.6
  const R = { x: 82.5, y: 199.2, w: 246.3, h: 211.5, r: 26 };
  const dim = el('div', { class: 's8-dim' });
  css(dim, { left: px(R.x), top: px(R.y), width: px(R.w), height: px(R.h) });
  photo.append(dim);
  const halo = dpCanvas(photo, SCR_W, 555);
  halo.c.style.mixBlendMode = 'plus-lighter';
  const off = offscreen(halo.c.width, halo.c.height);
  drawHalo(halo, off, R, 1); // static shape: only its opacity animates
  // film brackets are the corner arc plus a ~1-2 dp run (28-29 px components at 1 px/dp)
  const arm = 1.5, r = R.r;
  const corner = (x, y, sx, sy) => `M${x} ${y + sy * (r + arm)}L${x} ${y + sy * r}A${r} ${r} 0 0 ${sx * sy > 0 ? 1 : 0} ${x + sx * r} ${y}L${x + sx * (r + arm)} ${y}`;
  const br = el('svg', { class: 's8-brackets', viewBox: `0 0 ${SCR_W} 555`, width: SCR_W, height: 555 });
  css(br, { left: '0', top: '0' });
  br.innerHTML = `<path d="${corner(R.x, R.y, 1, 1)}${corner(R.x + R.w, R.y, -1, 1)}${corner(R.x, R.y + R.h, 1, -1)}${corner(R.x + R.w, R.y + R.h, -1, -1)}" fill="none" stroke="#fff" stroke-width="5.1" stroke-linecap="round"/>`;
  photo.append(br);
  const stD = statusBar(d.screen, '#111');
  const stW = statusBarWhite(d.screen);
  buildOverlayTop(d.screen, { band: false });

  // bottom sheet
  const sheet = el('div', { class: 's8-sheet' });
  d.screen.append(sheet);
  sheet.append(el('div', { class: 's8-sheet__handle' }));
  const content = el('div', { class: 's8-fill' });
  sheet.append(content);
  content.append(el('div', { class: 's8-field' }));
  txt(content, 'Add to search', { x: 121.9, base: 66.7, size: 15, color: '#5F6368' });
  ico(content, IC.mic_fill, { cx: 308.8, cy: 61.3, size: 24, color: '#1F1F1F' });
  const tr = el('div', { class: 's8-tray__circ', html: IC.translate });
  css(tr, { left: '346.1px', top: '35.3px', width: '52px', height: '52px', background: '#EFF1F4' });
  content.append(tr);
  const tabs = [['C Mode', 12.6], ['All', 91.3], ['Exact matches', 130], ['Visual matches', 250.6], ['About', 375.2]];
  for (const [n, x] of tabs) txt(content, n, { x, base: 121.8, size: 13.5, weight: n === 'All' ? 500 : 400, color: n === 'All' ? '#3A3A3A' : '#626262' });
  const ul = el('div', { class: 's8-tab-ul' });
  css(ul, { left: '91.3px', top: '128.4px', width: '17px' });
  content.append(ul);
  content.append(el('div', { class: 's8-ico', html: spark(19, '#458DFB'), style: { left: '13.6px', top: '156px', width: '19px', height: '19px' } }));
  txt(content, 'C Overview', { x: 39.1, base: 170.6, size: 14.5, weight: 500 });
  const fav = el('div', { class: 's8-abs', html: `<svg width="46" height="18" viewBox="0 0 46 18" aria-hidden="true"><rect x="1" y="2" width="26" height="14" rx="7" fill="#F1F3F4" stroke="#DADCE0"/><circle cx="34" cy="9" r="8" fill="#EEE5F8" stroke="#fff" stroke-width="1.5"/><path d="M30.5 12.5l3.5-6 3.5 6z" fill="#B694DC"/></svg>` });
  css(fav, { left: '318px', top: '156.4px' });
  content.append(fav);
  ico(content, IC.more_vert, { cx: 390.5, cy: 165.4, size: 18, color: '#444746' });
  const B = (s) => `<b style="font-weight:600">${s}</b>`;
  // the film's body ink reads as a mid grey at this scale (darkest pixels #4D5056)
  const body = el('div', { class: 's8-fill' });
  content.append(body);
  txt(body, '', { x: 12.6, base: 208.9, size: 15.7, color: '#4A4D52', html: `This image shows ${B('a wooden dock')} on a still lake` });
  txt(body, '', { x: 12.6, base: 233.4, size: 15.7, color: '#4A4D52', html: `under a vibrant green ${B('aurora borealis')}, captured at` });
  txt(body, 'a dark-sky lake far from any city lights', { x: 12.6, base: 257.9, size: 15.7, color: '#4A4D52' });
  const chip = el('div', { class: 's8-abs', html: IC.link });
  css(chip, { left: '13.6px', top: '297.8px', width: '22.4px', height: '13px', borderRadius: '6.5px', background: '#E7EEF9', display: 'grid', placeItems: 'center', color: '#394A64' });
  chip.style.setProperty('--ge-icon-size', '10px');
  content.append(chip);
  const strip = el('div', { class: 's8-strip' }, [el('img', { src: `${IMG}aurora-forest.webp`, alt: '', class: 's8-cover', style: { objectPosition: '38% 62%' } })]);
  content.append(strip);
  homeBar(d.screen, '#F5FEFF'); // white over the dark image strip

  // sheet top edge measured per frame (stage) and converted to screen dp; it enters mid-motion
  const SHEET = curve([[31.917, 610], [31.933, 592], [31.95, 580], [31.967, 569.6], [31.983, 562], [32.0, 558], [32.017, 553.6],
    [32.033, 547.6], [32.05, 542.7], [32.067, 538.7], [32.083, 535.5], [32.117, 531.8], [32.133, 529], [32.15, 526.8], [32.167, 525],
    [32.2, 523.4], [32.233, 522], [32.333, 520.3], [32.95, 520]]);
  return {
    a: 31.917, b: 32.95, el: L,
    update(t) {
      placeDev(d, { X: 959.5, Y: 540, s: (437.5 - 12.5 * (t - 31.917)) / DEV_W });
      const sTop = SHEET(t);
      const pTop = 35 * clamp((sTop - 520) / 90);
      post.style.transform = `translateY(${px(pTop - 175)})`;
      sheet.style.top = px(sTop);
      body.style.opacity = String(lerp(0.2, 1, progress(t, 31.917, 32.067)));
      const wb = clamp((40 - pTop) / 25);
      stW.style.opacity = String(wb);
      stD.style.opacity = String(1 - wb);
      br.style.opacity = String(lerp(0.3, 1, progress(t, 31.917, 32.2)));
      dim.style.boxShadow = `0 0 0 1600px rgba(0,0,0,${lerp(0.12, 0.3, progress(t, 31.917, 32.083)).toFixed(3)})`;
      // film glow excess outside the rect: ~60% of its final level at 32.0, ~85% at 32.083, full by 32.4
      halo.c.style.opacity = String(lerp(0.3, 1, progress(t, 31.917, 32.4, 'emphasizedDecel')));
    },
  };
}
function statusBarWhite(parent) { return statusBar(parent, '#FFFFFF'); }
/** Spectrum halo just outside a rounded rect (colour by angle, 50% at +12, ~10% at +32). */
function drawHalo(cv, off, R, gain) {
  cv.clear();
  const k = cv.k, o = off.g, g = cv.g;
  o.setTransform(1, 0, 0, 1, 0, 0);
  o.clearRect(0, 0, off.c.width, off.c.height);
  o.setTransform(k, 0, 0, k, 0, 0);
  const cx = R.x + R.w / 2, cy = R.y + R.h / 2;
  // canvas conic: 0 = 3 o'clock, clockwise. CSS angle a -> canvas a - 90.
  const grad = o.createConicGradient(-Math.PI / 2, cx, cy);
  // film halo (BT.709 frames, glow excess 4 px vs 32 px outside the rect): right ~35 levels,
  // bottom ~30, left ~15, top ~10, so each hue carries a side weight; hues are dulled 30% toward grey
  const st = [[0, SPECTRUM.orange, 0.5], [0.1, SPECTRUM.red, 0.7], [0.2, SPECTRUM.yellow, 0.95], [0.3, SPECTRUM.yellow, 1], [0.4, SPECTRUM.green, 0.9],
    [0.5, SPECTRUM.teal, 0.85], [0.62, SPECTRUM.blue, 0.8], [0.82, SPECTRUM.blue, 0.6], [0.92, SPECTRUM.violet, 0.4], [1, SPECTRUM.orange, 0.5]];
  for (const [p, c, w] of st) grad.addColorStop(p, rgba(mix(c, '#7A7A7A', 0.3), w));
  o.strokeStyle = grad;
  o.lineWidth = 8;
  o.beginPath();
  o.roundRect(R.x - 3, R.y - 3, R.w + 6, R.h + 6, R.r + 3);
  o.stroke();
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 0.6 * gain;
  g.filter = `blur(${(5.5 * k).toFixed(1)}px)`;
  g.drawImage(off.c, 0, 0);
  g.restore();
  g.save();
  g.globalCompositeOperation = 'destination-out';
  g.beginPath();
  g.roundRect(R.x, R.y, R.w, R.h, R.r);
  g.fill();
  g.restore();
}

/* S4 — call controls ---------------------------------------------------- */
function buildS4(root) {
  const L = el('div', { class: 's8-shot' });
  root.append(L);
  const d = makeDevice(L);
  d.screen.style.background = '#F6F9FE';
  const photo = el('img', { src: `${IMG}aurora-forest.webp`, alt: '', class: 's8-cover s8-abs', style: { width: `${SCR_W}px`, height: `${SCR_H}px`, objectPosition: '30% 42%', filter: 'contrast(.86)' } });
  // the film's photo never reaches black (its darkest areas sit near #21181F): contrast lifts the blacks
  // the aura is a measured colour field (screen-dp grid, see 08-lavender-voice-s4aura.js): one
  // horizontal gradient per row, each faded in from the row above, so the rows interpolate
  // vertically; it stays on top of the photo and turns from purple/coral to red through the crossfade
  const aura = el('div', { class: 's8-fill' });
  const rows = AURA4.Y.map((y, k) => {
    const y0 = k ? AURA4.Y[k - 1] : 730;
    const r = el('div', { class: 's8-abs' });
    const m = `linear-gradient(to bottom, transparent 0px, #000 ${y - y0}px)`;
    css(r, { top: px(y0), width: px(SCR_W), height: px(SCR_H - y0), maskImage: m, webkitMaskImage: m });
    aura.append(r);
    return r;
  });
  const xs = AURA4.X.map((x) => ((x / SCR_W) * 100).toFixed(2));
  d.screen.append(photo, aura);
  const btns = [], labs = [];
  // Material weight 300 at 24 dp: the film's call glyphs are ~12% lighter than weight 400 (ink 402/618/792)
  const defs = [['mic_w300', 'Mute', 94.1 - BZ], ['videocam_w300', 'Video', 178.0 - BZ], ['article_w300', 'Transcript', 262.0 - BZ]];
  for (const [icon, label, x] of defs) {
    const b = el('div', { class: 's8-callbtn', html: IC[icon] });
    b.style.setProperty('--ge-icon-size', '24px');
    css(b, { left: px(x), top: px(801.3 - BZ), width: '77.5px' });
    const lab = el('div', { class: 's8-calllabel', text: label });
    css(lab, { left: px(x + 38.75 - 60), top: px(872.3 - BZ - 0.124 * 10.6) });
    d.screen.append(b, lab);
    btns.push(b);
    labs.push(lab);
  }
  homeBar(d.screen);
  const P = 1500;
  const M = curves([32.95, 33.0, 33.05, 33.1, 33.167, 33.25, 33.333, 33.5, 33.667, 33.833, 34.1, 34.117], {
    w: [1198, 1145, 1121, 1105, 1091, 1079, 1072, 1065, 1057, 1049, 1037, 1036],
    bot: [1042, 1023, 1015, 1009, 1002, 996, 991, 985, 981, 978, 973, 972.5],
    rx: [11.9, 9.7, 7.7, 6.1, 4.7, 3.0, 1.8, 0.5, 0, 0, 0, 0],
  });
  // photo opacity from the film's photo-region luminance (12% already at 33.383, full by 33.6)
  const PH = curve([[33.35, 0], [33.383, 0.12], [33.417, 0.35], [33.45, 0.54], [33.5, 0.76], [33.55, 0.92], [33.6, 0.99], [33.65, 1]]);
  const VW = curve([[33.333, 77.5], [33.367, 92], [33.467, 94], [33.5, 77.5]]);
  const VR = curve([[33.333, 28], [33.367, 13], [33.467, 12], [33.5, 28]]);
  const K = AURA4.K;
  return {
    a: 32.95, b: 34.117, el: L,
    update(t) {
      const rx = M.rx(t), sa = Math.sin((rx * Math.PI) / 180);
      const oy = 850;
      let s = M.w(t) / DEV_W;
      const Y0 = M.bot(t) - (DEV_H - oy) * s;
      s *= (P + (Y0 - 540) * sa) / P;
      const Y = M.bot(t) - (DEV_H - oy) * s;
      placeDev(d, { X: 960, Y, s, oy, rx, P });
      const ph = PH(t);
      photo.style.opacity = String(ph);
      // aura stations: linear between the measured frames
      let i = 0;
      while (i < K.length - 2 && t >= K[i + 1][0]) i++;
      const f = clamp((t - K[i][0]) / (K[i + 1][0] - K[i][0]));
      rows.forEach((r, k) => {
        const stops = K[i][1][k].map((c, j) => `${mix(c, K[i + 1][1][k][j], f)} ${xs[j]}%`);
        r.style.background = `linear-gradient(to right, ${stops.join(', ')})`;
        // the top row lets the photo through as it fades in (the film shows it dark above the band)
        r.style.opacity = String(k === 0 ? 1 - ph : k === 1 ? 1 - 0.3 * ph : 1);
      });
      // the pressed Video pill widens and squares off; its neighbours are pushed apart to keep the gaps
      const vb = btns[1], vw = VW(t), push = (vw - 77.5) / 2;
      css(vb, { left: px(216.75 - BZ - vw / 2), width: px(vw), borderRadius: px(VR(t)) });
      btns[0].style.transform = `translateX(${px(-push)})`;
      btns[2].style.transform = `translateX(${px(push)})`;
      labs[0].style.transform = `translateX(${px(-push)})`;
      labs[2].style.transform = `translateX(${px(push)})`;
    },
  };
}

/* S5 — Mail inbox, container transform to Live -------------------------- */
function buildS5(root) {
  const L = el('div', { class: 's8-shot' });
  root.append(L);
  const d = makeDevice(L);
  d.screen.style.background = '#DFE7F3'; // measured on compare.py frames 2047, 2055
  const mail = el('div', { class: 's8-mail' });
  d.screen.append(mail);
  statusBar(d.screen);
  ico(mail, IC.menu, { cx: 27, cy: 76.5, size: 24, color: '#444746' });
  const ask = el('div', { class: 's8-askpill' });
  mail.append(ask);
  const ph = txt(ask, 'Ask Mail', { x: 20, base: 31.6, size: 14.6, weight: 500, color: '#484B4D' });
  const askGlyph = el('div', { class: 's8-ico', html: waveGlyph('#444746', { bar: 2.4, w: 21, h: 22 }), style: { left: '199px', top: '15.5px', width: '21px', height: '22px' } });
  ask.append(askGlyph);
  mail.append(el('div', { class: 's8-ico', html: spark(23, '#444746'), style: { left: '316.5px', top: '65px', width: '23px', height: '23px' } }));
  const me = el('div', { class: 's8-avatar', text: 'J' });
  css(me, { left: '363px', top: '60.5px', width: '32px', height: '32px', fontSize: '14px', background: 'linear-gradient(140deg,#C9B49B,#6E5747)' });
  mail.append(me);
  const list = el('div', { class: 's8-fill' });
  mail.append(list);
  txt(list, 'Inbox', { x: 12, base: 137.2, size: 14.3, weight: 500, color: '#434C52' });
  const card = el('div', { class: 's8-msgcard' });
  list.append(card);
  const ann = el('div', { class: 's8-avatar', text: 'A' });
  css(ann, { left: '17px', top: '168px', width: '42px', height: '42px', fontSize: '18px', background: 'radial-gradient(circle at 35% 40%,#E9C46A 0,#2A9D8F 55%,#264653 100%)' });
  list.append(ann);
  txt(list, '', { x: 75, base: 182.5, size: 16, weight: 600, color: '#232427', html: 'Annie Bee <span style="font-weight:400;color:#444746;font-size:13px;margin-left:3px">2</span>' });
  txt(list, 'Now', { x: 377, base: 182.5, size: 12.6, weight: 600, color: '#25292C', align: 'right', w: 60 });
  const dot = el('div', { class: 's8-abs' });
  css(dot, { left: '384px', top: '173.5px', width: '8px', height: '8px', borderRadius: '50%', background: '#115ABE' });
  list.append(dot);
  txt(list, '', { x: 75, base: 205, size: 15, weight: 600, color: '#2D3132', html: `Trip to Alaska <svg width="14" height="12" viewBox="0 0 14 12" style="vertical-align:-1px" aria-hidden="true"><path d="M7 0.5L13.5 11.5H0.5Z" fill="#E36A3B"/><path d="M7 4L10.5 11.5H3.5Z" fill="#3E8E5A"/></svg>` });
  txt(list, 'Woohoo! Helen sent a helpful pdf in case a...', { x: 74, base: 227.6, size: 14.1, color: '#5F6368' });
  ico(list, IC.star, { cx: 381, cy: 222.5, size: 20, color: '#5F6368' });
  const chip = el('div', { class: 's8-chip' });
  chip.style.filter = 'blur(1.1px)';
  chip.innerHTML = `<svg width="15" height="15" viewBox="0 0 15 15" style="position:absolute;left:9px;top:6px" aria-hidden="true"><rect width="15" height="15" rx="2.5" fill="#D45B48"/><text x="7.5" y="10" font-size="5.5" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="700">PDF</text></svg>`;
  txt(chip, 'Trip to Alaska.pdf', { x: 32, base: 19.3, size: 14, color: '#8A8D8E' });
  list.append(chip);
  const row2 = el('div', { class: 's8-abs' });
  css(row2, { left: '0', top: '282px', width: `${SCR_W}px`, height: '80px', filter: 'blur(4px)', opacity: '.75' });
  const a2 = el('div', { class: 's8-avatar' });
  css(a2, { left: '17px', top: '4px', width: '42px', height: '42px', background: '#ECAE9F' });
  row2.append(a2);
  txt(row2, 'Justin, Rosie, Blake, me 4', { x: 75, base: 22, size: 16, weight: 600, color: '#3a3d40' });
  txt(row2, '10:42 AM', { x: 377, base: 22, size: 12.6, weight: 600, color: '#3a3d40', align: 'right', w: 80 });
  txt(row2, 'Re: Gear list for the trip', { x: 75, base: 44, size: 15, color: '#6a6d70' });
  list.append(row2);
  // container transform surface
  const cxWrap = el('div', { class: 's8-fill' });
  const cx = el('div', { class: 's8-cx' });
  const solid = el('div', { class: 's8-cx__solid' });
  const live = el('div', { class: 's8-cx__live s8-live-bg' });
  cx.append(live, solid);
  // the placeholder copy rides inside the growing surface until it fades (first 30%)
  solid.append(ph.cloneNode(true), askGlyph.cloneNode(true));
  cxWrap.append(cx);
  d.screen.append(cxWrap);
  // the surface brightens toward white under the status bar and header (their ink stays black)
  const dip = el('div', { class: 's8-fill', style: { background: '#fff' } });
  d.screen.append(dip);
  const status2 = statusBar(d.screen);
  const head = el('div', { class: 's8-livehead', html: `${waveGlyph('#1F1F1F')}<span>Live</span>` });
  d.screen.append(head);
  const botfade = el('div', { class: 's8-abs', style: { left: '0', top: '870px', width: '1920px', height: '210px', background: 'linear-gradient(rgba(255,255,255,0), rgba(255,255,255,.8) 50%, #fff 85%)' } });
  L.append(botfade);

  const P = 2000;
  const M = curves([34.117, 34.167, 34.217, 34.267, 34.317, 34.367, 34.417, 34.467, 34.517, 34.583, 34.667, 34.75, 34.833, 34.917, 34.983, 35.0], {
    w: [985, 1065, 1109, 1138, 1158, 1173, 1183, 1190, 1195, 1201, 1209, 1215, 1219, 1225, 1227, 1227.5],
    top: [262, 234, 216, 203, 194, 187, 182, 178, 175, 172, 170, 168, 166, 165, 164, 163.8],
    rx: [7.8, 6.5, 5.2, 4.4, 3.6, 2.3, 1.9, 1.3, 1.3, 0.65, 0.4, 0.4, 0, 0, 0, 0],
  });
  // field -> surface rect (screen dp): x0, y0, x1, y1
  // measured on the 60 fps frames (the move was rendered at 30 fps), converted to screen dp
  const CT = [34.2, 34.217, 34.25, 34.283, 34.317, 34.35, 34.383, 34.417, 34.45, 34.483];
  const R = curves(CT, {
    x0: [60, 60, 59.5, 58.5, 57, 52, 49, 47.5, 16, 0], y0: [50, 50, 50, 50, 49.5, 47, 44, 37, 30, 0],
    x1: [299, 299, 300, 301.5, 304, 305, 317, 326, 375, 412.3], y1: [103, 105, 111.7, 123.7, 142.4, 168, 200, 245, 420, 923.8],
  });
  return {
    a: 34.117, b: 35.0, el: L,
    update(t) {
      const rx = M.rx(t), sa = Math.sin((rx * Math.PI) / 180);
      const top = M.top(t);
      const s = (M.w(t) / DEV_W) * (P - (600 - top) * sa) / P;
      placeDev(d, { X: 960, Y: top, s, ox: DEV_W / 2, oy: 0, rx, P });
      const x0 = R.x0(t), y0 = R.y0(t), x1 = R.x1(t), y1 = R.y1(t);
      const on = t >= 34.2;
      // the growing field pushes the inbox list down by its own growth until the surface covers it
      list.style.transform = `translateY(${px(2 + Math.min(3.5, Math.max(0, (y1 - 103) * 0.3)))})`;
      // app content drifts ~4 dp down inside the frame during the push-in (measured vs the bezel)
      const drift = keyframes(t, [[34.117, 1.5], [34.35, 4.5], [34.5, 5]]);
      mail.style.transform = `translateY(${px(drift)})`;
      cxWrap.style.transform = `translateY(${px(drift * (1 - progress(t, 34.4, 34.483)))})`;
      show(cx, on);
      ask.style.visibility = on ? 'hidden' : '';
      if (on) {
        const full = progress(t, 34.433, 34.483);
        // corner radius follows the half height (a growing stadium) up to ~62 dp, then meets the screen corners
        css(cx, { left: px(x0), top: px(y0), width: px(x1 - x0), height: px(y1 - y0), borderRadius: px(lerp(Math.min((y1 - y0) / 2, 62), 36, full)) });
        css(live, { left: px(-x0), top: px(-y0) });
        solid.style.opacity = String(1 - progress(t, 34.35, 34.5));
        for (const ch of solid.children) ch.style.opacity = String(1 - progress(t, 34.2, 34.4));
      }
      const lv = progress(t, 34.43, 34.73);
      head.style.opacity = String(lv);
      status2.style.opacity = String(progress(t, 34.4, 34.483));
      dip.style.opacity = String(0.46 * progress(t, 34.733, 34.983, 'emphasizedAccel'));
    },
  };
}

/* shared voice-surface aura (screen dp) --------------------------------- */
function liveAura(e, { lav, sky, top, s0, s1, wc, bloom = 0 }) {
  // top: sky tint at the top (0..1); s0/s1: lavender starts / is full at these % of the height;
  // sky: bottom-left sky blob; wc: white bloom bottom centre (late S6); bloom: early-S6 structure
  // (a diagonal white bloom from the upper left, a lavender blob lower right, and a pale tint
  // instead of a flat white band: film #E7EFFB-#E9ECF9 mid-screen at 35.167)
  const topC = mix('#FFFFFF', '#D6EEFD', top);
  const mid = mix('#FFFFFF', '#E9EEFA', 0.85 * bloom);
  e.style.background = [
    `radial-gradient(58% 17% at 10% 37%, ${rgba('#FFFFFF', 0.95 * bloom)}, rgba(255,255,255,0))`,
    `radial-gradient(62% 24% at 96% 66%, ${rgba(lav, 0.75 * bloom)}, ${rgba(lav, 0)})`,
    `radial-gradient(48% 16% at 12% 100%, ${rgba('#BDE0FF', sky)}, rgba(189,224,255,0))`,
    `radial-gradient(34% 12% at 50% 100%, ${rgba('#E3EEFD', wc)}, rgba(227,238,253,0))`,
    'linear-gradient(to right, rgba(255,255,255,.34) 0%, rgba(255,255,255,0) 75%)',
    `linear-gradient(to bottom, ${topC} 0%, ${mid} ${(12 + 20 * top).toFixed(1)}%, ${mid} ${s0.toFixed(1)}%, ${lav} ${s1.toFixed(1)}%, ${lav} 100%)`,
  ].join(',');
}

/* greeting words (S6 inside the phone, S7 full frame) -------------------- */
const GREET = {
  l1: ['Hi', 'Jordan,'],
  l2: ['start', 'talking', 'to', 'Mail'],
  // reveal start (s): blur 10 -> 0, opacity .3 -> 1 over .35 s on blurReveal
  start: { Hi: 35.92, 'Jordan,': 35.96, start: 36.05, talking: 36.25, to: 36.32, Mail: 36.46, quote: 36.35, listen: 36.4 },
  // extra rise (px) of the lower lines, keyed in video time
  rise: { quote: [[36.35, 24], [36.6, 10], [36.85, 3], [37.1, 0]], listen: [[36.4, 30], [36.6, 19], [36.8, 8], [37.0, 2], [37.2, 0]] },
  ghost: { listen: 0.08 },
  dur: { quote: 0.45 },
  ink: [[35.9, '#C1D1F8'], [36.22, '#A6BBF3'], [36.32, '#7491E4'], [36.47, '#436AD1'], [36.62, '#2F4D8F'], [36.82, '#1C3356'], [36.97, '#091828'], [37.07, '#000000']],
};
const S7_START = { Hi: 36.21, 'Jordan,': 36.25, start: 36.3, talking: 36.34, to: 36.38, Mail: 36.45, quote: 36.52, listen: 36.6 };
function buildGreeting(parent, scale = 1) {
  const S = (v) => v * scale;
  const words = [];
  const mk = (list, base, size, weight, color) => {
    const line = el('div', { class: 's8-greet' });
    css(line, { top: px(S(base) - 0.84 * S(size)), fontSize: px(S(size)), fontWeight: String(weight), width: px(S(1920)) });
    if (color) line.style.color = color;
    list.forEach((w, i) => {
      const sp = el('span', { text: w });
      line.append(sp);
      if (i < list.length - 1) line.append(document.createTextNode(' '));
      words.push({ el: sp, key: w });
    });
    parent.append(line);
    return line;
  };
  // film headline: 299 px for "Hi Jordan," (4% wider than 67 px) and ~11% more ink
  const l1 = mk(GREET.l1, 423, 69.5, 430);
  const l2 = mk(GREET.l2, 513, 69.5, 430);
  const q = el('div', { class: 's8-greet' });
  css(q, { top: px(S(645) - 0.84 * S(36)), fontSize: px(S(36)), width: px(S(1920)), color: '#404444' });
  const qs = el('span', { text: '“What can C do in Mail?”' });
  q.append(qs);
  parent.append(q);
  const li = el('div', { class: 's8-greet' });
  // film "Listening": cap 25 px, 198 px wide with the dots, weight ~500
  css(li, { top: px(S(785) - 0.84 * S(34.5)), fontSize: px(S(34.5)), fontWeight: '500', width: px(S(1920)), color: '#3F4344' });
  const ls = el('span');
  const dots = el('span', { class: 's8-dots' }, [el('i'), el('i'), el('i')]);
  if (scale !== 1) { dots.style.gap = px(S(7)); dots.style.marginRight = px(S(19)); for (const i of dots.children) css(i, { width: px(S(6.5)), height: px(S(6.5)) }); }
  ls.append(dots, document.createTextNode('Listening'));
  li.append(ls);
  parent.append(li);
  words.push({ el: qs, key: 'quote' }, { el: ls, key: 'listen' });
  return {
    lines: [l1, l2, q, li], words, dots,
    set(t, { blurAdd = 0, blurScale = 1, start = GREET.start, dur = GREET.dur, dur0 = 0.35 } = {}) {
      for (const w of words) {
        const st = start[w.key], p = EASE.blurReveal(clamp((t - st) / (dur[w.key] || dur0)));
        const b = (10 * (1 - p) + blurAdd) * blurScale;
        w.el.style.filter = b > 0.05 ? `blur(${b.toFixed(2)}px)` : '';
        // each word ghosts in (blurred, up to 30%) during the 0.25 s before its reveal
        const gh = GREET.ghost[w.key] || 0.25;
        w.el.style.opacity = String(lerp(0.3, 1, p) * clamp((t - st + gh) / gh));
        // the quote and Listening lines also rise into place (lower lines travel further)
        if (GREET.rise[w.key]) w.el.style.transform = `translateY(${px(keyframes(t, GREET.rise[w.key]) * blurScale)})`;
      }
      // line 2 trails line 1 by ~0.12 s in the blue -> black ink shift (37.0: line 1 black, line 2 navy)
      l1.style.color = keyframes(t, GREET.ink);
      l2.style.color = keyframes(t - 0.14 * smoothstep(36.4, 36.6, t), GREET.ink);
      q.style.color = keyframes(t, [[36.45, '#A5A6A9'], [36.85, '#404444']]);
      li.style.color = keyframes(t, [[36.45, '#B5B7BB'], [36.95, '#3F4344']]);
      const ld = listeningDots(t);
      [...dots.children].forEach((d, i) => { d.style.opacity = String(lerp(0.55, 1, (ld[i] - 0.3) / 0.7)); });
    },
  };
}

/* S6 — tilted phone settles, greeting begins ---------------------------- */
function buildS6(root) {
  const L = el('div', { class: 's8-shot' });
  root.append(L);
  const d = makeDevice(L);
  const aura = el('div', { class: 's8-fill' });
  d.screen.append(aura);
  statusBar(d.screen);
  const head = el('div', { class: 's8-livehead', html: `${waveGlyph('#1F1F1F')}<span>Live</span>` });
  d.screen.append(head);
  // greeting inside the screen: full-frame layout / 2.48 (zoom-through), centred on the screen
  const gwrap = el('div', { class: 's8-abs' });
  d.screen.append(gwrap);
  const g = buildGreeting(gwrap, 1 / 2.48);
  homeBar(d.screen);
  const M = curves([35.0, 35.05, 35.1, 35.167, 35.25, 35.333, 35.417, 35.5, 35.6, 35.7, 35.833, 36.0, 36.167], {
    w: [520, 500, 485, 474, 462, 454, 448, 444, 440, 438, 436, 432, 429.5],
    ry: [-46, -41, -36, -29.5, -23, -17, -12, -8.5, -5.7, -3, 0, 0, 0],
  });
  return {
    a: 35.0, b: 36.167, el: L,
    update(t) {
      placeDev(d, { X: 960, Y: 543, s: M.w(t) / DEV_W, ry: M.ry(t), P: 2600 });
      d.dev.style.opacity = String(progress(t, 35.0, 35.167, [0.3, 0, 0.6, 1]));
      // lavender retreats 0.7 -> 0.3 of the screen (35.17 -> 35.67), then sky enters bottom-left
      // sampled on a 5x7 screen grid: top sky tint fades by 35.5; the lavender edge slides down
      const K = [[35.0, 0], [35.167, 0], [35.3, 1], [35.5, 2], [35.667, 3], [35.833, 4], [36.083, 5], [36.167, 6]];
      const top = keyframes(t, [[35.167, 1], [35.3, 0.55], [35.5, 0.08], [35.667, 0]]);
      const s0 = keyframes(t, [[35.167, 30], [35.3, 36], [35.5, 46], [35.667, 60], [35.833, 66], [36.083, 68]]);
      const s1 = keyframes(t, [[35.167, 66], [35.3, 80], [35.5, 94], [35.667, 98], [35.833, 101], [36.083, 103]]);
      const lav = keyframes(t, [[35.167, '#B7C4F8'], [35.5, '#ACBDF8'], [35.833, '#ACBBF8'], [36.083, '#C5CEFB']]);
      const sky = keyframes(t, [[35.6, 0], [35.833, 0.5], [36.083, 1]]);
      const wc = keyframes(t, [[35.6, 0], [36.083, 0.75]]);
      void K;
      const bloom = keyframes(t, [[35.0, 1], [35.3, 1], [35.5, 0]]);
      liveAura(aura, { lav, sky, top, s0, s1, wc, bloom });
      // the full-frame layout is 1920 wide: centre it on the screen (screen centre x 206.15 dp)
      const sc = 1 / 2.48;
      gwrap.style.transform = `translate(${px(206.15 - 960 * sc)}, ${px(378 - 423 * sc)})`;
      g.set(t, { blurScale: sc * 1.6 });
    },
  };
}

/* S7 — full-frame greeting --------------------------------------------- */
function buildS7(root) {
  const L = el('div', { class: 's8-shot' });
  root.append(L);
  const aura = el('div', { class: 's8-fill' });
  L.append(aura);
  const wrap = el('div', { class: 's8-fill' });
  L.append(wrap);
  const g = buildGreeting(wrap, 1);
  return {
    a: 36.167, b: 37.2, el: L,
    update(t) {
      // sampled grid: white until 36.2, lavender wash peaks 36.45 (bottom-right #BDC8F9), sky enters
      // bottom-left by 36.9, nearly white again at 37.18
      const lav = keyframes(t, [[36.2, 0], [36.3, 0.55], [36.45, 1], [36.6, 0.85], [36.75, 0.55], [36.92, 0.4], [37.2, 0.14]]);
      const wash = keyframes(t, [[36.2, 0], [36.3, 0.6], [36.42, 1], [36.6, 0.75], [36.75, 0.35], [37.2, 0.08]]);
      const sky = keyframes(t, [[36.55, 0], [36.8, 0.85], [36.95, 1], [37.2, 0.55]]);
      aura.style.background = [
        `radial-gradient(42% 52% at 8% 100%, ${rgba('#CDE4FC', sky)}, rgba(205,228,252,0))`,
        `radial-gradient(75% 95% at 100% 100%, ${rgba('#B4C1F7', lav)} 0%, ${rgba('#CAD4FA', lav)} 28%, ${rgba('#D7DEFA', lav)} 48%, rgba(215,222,250,0) 100%)`,
        `radial-gradient(90% 60% at 30% 100%, ${rgba('#DBE2FB', wash)} 0%, rgba(219,226,251,0) 100%)`,
        `radial-gradient(40% 50% at 0% 50%, ${rgba('#F1F4FE', wash)}, rgba(241,244,254,0))`,
        '#FFFFFF',
      ].join(',');
      // block rises 28 px (cap top 403 -> 375) on a slow ease-out
      const dy = keyframes(t, [[36.167, 31], [36.22, 28], [37.18, 0, cubicBezier(0.25, 0.6, 0.4, 1)]]);
      wrap.style.transform = `translateY(${px(dy)})`;
      // the film keeps the whole block soft well past the cut and resolves it word by word (per-word
      // half sharpness measured on the frames: Hi 36.47-36.5, Jordan 36.5-36.55, start 36.6, talking
      // 36.63, to 36.7, Mail 36.75, quote 36.8, Listening 36.87-36.9)
      const zb = keyframes(t, [[36.167, 6], [36.45, 0, 'emphasizedDecel']]);
      g.set(t, { blurAdd: zb, start: S7_START, dur0: 0.42 });
    },
  };
}

/* S8 — transcript bubble ------------------------------------------------ */
function voiceAura(e, { aura, gain = 1, spread = 1, rise = 1 }) {
  // screen dp: two side pools that grow inward toward the bottom leave a white V-funnel from the
  // bubble down to the buttons; a soft light-blue spotlight sits between the buttons. Row samples
  // (S8 38.333, S10 40.55/41.833): the pools fall off gradually toward the centre, the bottom edge
  // is aura-coloured right across, and the funnel centre is a faint tint rather than pure white.
  // spread < 1 narrows the pools (wider funnel, S10 entry); rise < 1 keeps them low (S8 entry).
  const A = (a) => rgba(aura, a * gain);
  const rx = (240 * spread).toFixed(1), ry = (330 * rise).toFixed(1);
  e.style.background = [
    `radial-gradient(70px 40px at 206px 846px, rgba(212,229,254,${(0.85 * gain).toFixed(3)}), rgba(212,229,254,0))`,
    `radial-gradient(${rx}px ${ry}px at -20px 924px, ${A(1)} 0%, ${A(1)} 35%, ${A(0)} 100%)`,
    `radial-gradient(${rx}px ${ry}px at 432px 924px, ${A(1)} 0%, ${A(1)} 35%, ${A(0)} 100%)`,
    `radial-gradient(270px 110px at 206px 946px, ${A(1)} 0%, ${A(0.8)} 40%, ${A(0)} 100%)`,
    `linear-gradient(to bottom, #FFFFFF ${(100 - 70 * rise).toFixed(1)}%, ${rgba(mix(aura, '#FFFFFF', 0.86), gain)} 100%)`,
    '#FFFFFF',
  ].join(',');
}
function buildVoiceButtons(parent) {
  const m = el('div', { class: 's8-vbtn', html: IC.mic });
  css(m, { left: px(176.6 - 32 - BZ), top: px(854.5 - 32 - BZ), color: '#2E3034' }); // film glyph core #2E2F34
  m.style.setProperty('--ge-icon-size', '23px');
  const c = el('div', { class: 's8-vbtn', html: IC.close_w500 });
  // film X: 24-26 px of ink, dark red core (#67201F at 41.833, #712F2F at 38.333)
  css(c, { left: px(256.8 - 32 - BZ), top: px(854.5 - 32 - BZ), color: '#6C2321' });
  c.style.setProperty('--ge-icon-size', '23px');
  parent.append(m, c);
  return [m, c];
}
function buildS8(root) {
  const L = el('div', { class: 's8-shot' });
  root.append(L);
  const d = makeDevice(L);
  const aura = el('div', { class: 's8-fill' });
  d.screen.append(aura);
  const vb = buildVoiceButtons(d.screen);
  homeBar(d.screen);
  const topfade = el('div', { class: 's8-topfade' });
  L.append(topfade);
  const bub = el('div', { class: 's8-bubble' });
  L.append(bub);
  const words = [['What date', 37.2], ['is', 37.35], ['my', 37.467], ['flight', 37.617], ['to', 37.8], ['Fairbanks', 37.933], ['?', 38.1]];
  const spans = words.map(([w], i) => {
    const s = el('span', { text: (i && w !== '?' ? ' ' : '') + w });
    bub.append(s);
    return s;
  });
  // film: a wide, faint lavender-blue glow reaches 120-150 px past the bubble (onto the white page)
  css(bub, { paddingLeft: '35.5px', paddingRight: '33px', boxShadow: '0 10px 44px rgba(66,101,173,.08), 0 0 140px rgba(110,135,230,.16)' });
  const P = 1500;
  const M = curves([37.2, 37.25, 37.3, 37.35, 37.4, 37.5, 37.6, 37.833, 38.333, 38.85, 39.25], {
    w: [742, 778, 795, 807, 816, 830, 840, 858, 876, 886, 893],
    bot: [885, 910, 923, 931, 937, 945, 950, 957, 966, 970, 972],
    rx: [11.5, 9.2, 7.2, 6.0, 4.3, 2.0, 1.1, 0, 0, 0, 0],
  });
  const B = curves([37.2, 37.25, 37.35, 37.5, 37.6, 37.7, 37.833, 38.0, 38.167, 38.333, 38.583, 38.85, 39.25], {
    right: [1331, 1353, 1373, 1392, 1401, 1409, 1417, 1426, 1434, 1443, 1450, 1452, 1455],
    s: [0.76, 0.79, 0.83, 0.88, 0.9, 0.92, 0.94, 0.96, 0.98, 1.0, 1.01, 1.02, 1.025],
    cy: [462, 460, 457, 451.5, 450.5, 448.5, 446.5, 445.5, 443.5, 441.5, 440, 440.5, 440],
  });
  return {
    a: 37.2, b: 39.25, el: L,
    update(t) {
      const rx = M.rx(t), sa = Math.sin((rx * Math.PI) / 180), oy = 850;
      let s = M.w(t) / DEV_W;
      const Y0 = M.bot(t) - (DEV_H - oy) * s;
      s *= (P + (Y0 - 700) * sa) / P;
      placeDev(d, { X: 960, Y: M.bot(t) - (DEV_H - oy) * s, s, oy, rx, P });
      const ent = progress(t, 37.2, 37.5, 'emphasizedDecel');
      // the first S8 frame already carries a light sky aura (#CBDCFD low in the screen)
      const ea = progress(t, 37.2, 37.6, 'settle');
      voiceAura(aura, { aura: keyframes(t, [[37.2, '#A7C9FF'], [38.3, '#A5BFFF']]), gain: lerp(0.6, 1, ea), rise: lerp(0.45, 1, ea) });
      for (const b of vb) b.style.opacity = String(lerp(0.35, 1, ent));
      words.forEach(([, wt], i) => show(spans[i], reached(t, wt)));
      const bs = B.s(t), right = B.right(t) + 33 * bs, cy = B.cy(t);
      bub.style.transformOrigin = '100% 50%';
      css(bub, { left: 'auto', right: px(1920 - right) });
      bub.style.transform = `translateY(${px(cy - 50.5)}) scale(${bs.toFixed(4)})`;
      // blur dissolve into the status field (38.867 -> 39.25)
      // the film is already blurring on 38.867 (sigma ~11 by 38.88)
      const dz = keyframes(t, [[38.85, 0], [38.867, 9], [38.883, 14], [38.917, 22], [38.95, 26], [39.067, 32], [39.25, 38]]);
      L.style.filter = dz > 0.05 ? `blur(${dz.toFixed(2)}px)` : '';
      L.style.opacity = String(keyframes(t, [[38.85, 1], [38.867, 0.95], [38.95, 0.62], [39.25, 0]]));
      topfade.style.opacity = String(1 - progress(t, 38.85, 38.917));
    },
  };
}

/* S9 — status shimmer pill --------------------------------------------- */
function buildS9(root) {
  const L = el('div', { class: 's8-shot' });
  root.append(L);
  const pill = el('div', { class: 's8-pill' });
  const icon = el('div', { class: 's8-pill__icon' });
  // film icon: 46-49 px of ink, a bold lens (~30 px) and a spark sitting on its top-right rim with a
  // white gap cut around it (white stroke under the spark fill)
  const sp = sparkPath({ size: 21, cx: 12.5, cy: 12.5, ...SPK });
  icon.innerHTML = `<div style="position:absolute;left:1px;top:-4px;width:56px;height:56px">${IC.search_w500}</div><svg style="position:absolute;left:32.5px;top:-1.5px;overflow:visible" width="25" height="25" viewBox="0 0 25 25" aria-hidden="true"><path d="${sp}" fill="currentColor" stroke="#fff" stroke-width="3.2" stroke-linejoin="round" paint-order="stroke"/></svg>`;
  icon.firstChild.style.setProperty('--ge-icon-size', '56px');
  const text = el('div', { class: 's8-pill__text' });
  pill.append(icon, text);
  L.append(pill);
  const S = curve([[38.9, 1.13], [38.933, 1.1], [39.0, 1.065], [39.083, 1.048], [39.2, 1.019], [39.333, 0.986], [39.433, 0.981], [39.583, 0.962], [39.75, 0.943], [39.833, 0.919], [39.9, 0.837], [39.983, 0.72]]);
  const W = curve([[39.367, 784], [39.45, 730]]);
  const msgs = [{ t: 38.9, text: 'Reviewing your request', dots: [38.9, 39.167, 39.367], sweep: 38.9 },
    { t: 39.417, text: 'Scanning your inbox', dots: [39.417, 39.633, 39.867], sweep: 39.425 }];
  const SW = cubicBezier(0.2, 0, 0, 1);
  // sweep stops fitted to the film's per-third ink (BT.709): blue holds ~0.2 s, the end lavender is
  // greyer (#9CA3D0-#A1A5DA) than the earlier #A7AAE9
  const stops = [[0, '#3C4043'], [0.2, '#3C4043'], [0.4, '#3C74D6'], [0.55, '#6E8CE0'], [0.75, '#98A2DA'], [1, '#A0A6D6']];
  text.style.backgroundImage = `linear-gradient(90deg, ${stops.map(([p, c]) => `${c} ${(p * 100).toFixed(0)}%`).join(', ')})`;
  const sampleAt = (x) => { // gradient colour at absolute gradient position x (0..1)
    for (let i = 1; i < stops.length; i++) if (x <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (x - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0] || 1));
    return stops[stops.length - 1][1];
  };
  return {
    a: 38.867, b: 39.983, el: L,
    update(t) {
      const m = reached(t, msgs[1].t) ? msgs[1] : msgs[0];
      const nd = reached(t, m.dots[2]) ? 3 : reached(t, m.dots[1]) ? 2 : 1;
      text.textContent = m.text + '.'.repeat(nd);
      const pos = SW(clamp((t - m.sweep) / 0.6)); // background-position 0..1 (600 ms sweep)
      text.style.backgroundPosition = `${(pos * 100).toFixed(2)}% 0`;
      // icon sits left of the text: its colour = gradient colour just left of the visible window
      icon.style.color = sampleAt(clamp(pos * (2 / 3) + 0.02));
      const s = S(t), w = W(t);
      pill.style.width = px(w);
      pill.style.transformOrigin = '50% 50%';
      pill.style.transform = `translate(${px(961.5 - w / 2)}, ${px(539.5 - 104.5)}) scale(${s.toFixed(4)})`;
      // the white fill resolves first (a wide soft blob at 38.917) and the copy stays blurred a few
      // frames longer: fill blur on the pill, extra blur on its content
      const bin = keyframes(t, [[38.9, 12], [38.917, 7], [38.933, 4.5], [38.95, 3], [39.033, 1.2], [39.17, 0]]);
      const bx = keyframes(t, [[38.9, 10], [38.933, 9], [38.95, 4], [38.967, 3], [39.033, 0.8], [39.17, 0]]);
      const bout = keyframes(t, [[39.833, 0], [39.85, 0.8], [39.967, 6.2]]);
      const b = bin + bout;
      pill.style.filter = b > 0.05 ? `blur(${b.toFixed(2)}px)` : '';
      const cf = bx > 0.05 ? `blur(${bx.toFixed(2)}px)` : '';
      text.style.filter = cf;
      icon.style.filter = cf;
      pill.style.opacity = String(Math.min(progress(t, 38.885, 38.917), 1 - 0.6 * progress(t, 39.833, 39.967)));
    },
  };
}

/* S10 — answer + sources card ------------------------------------------ */
function buildS10(root) {
  const L = el('div', { class: 's8-shot' });
  root.append(L);
  const glowL = el('div', { class: 's8-abs', style: { left: '120px', top: '40px', width: '700px', height: '560px', background: 'radial-gradient(closest-side, rgba(199,206,252,.42), rgba(199,206,252,0))' } });
  L.append(glowL);
  const d = makeDevice(L);
  const aura = el('div', { class: 's8-fill' });
  d.screen.append(aura);
  const vb = buildVoiceButtons(d.screen);
  homeBar(d.screen);
  // sources card (device dp -> screen dp: subtract bezel)
  const src = el('div', { class: 's8-sources' });
  css(src, { left: px(35 - BZ), top: px(668.7 - BZ), width: '363.5px', height: '127.4px' });
  const sh = el('div', { class: 's8-fill' });
  ico(sh, IC.link, { cx: 25.5, cy: 23.3, size: 16, color: '#3D4348' }).style.transform = 'rotate(-45deg)';
  txt(sh, '3 sources', { x: 45.5, base: 28.3, size: 14.2, weight: 500, color: '#171D22' });
  txt(sh, 'View All', { x: 347, base: 28.3, size: 14.2, weight: 500, color: '#245DC5', align: 'right', w: 90 });
  src.append(sh);
  const card = el('div', { class: 's8-sources__card' });
  css(card, { left: '7.1px', top: '44.2px', width: '348.8px', height: '75.2px' });
  const cc = el('div', { class: 's8-fill' });
  ico(cc, IC.mail, { cx: 28.7, cy: 26.8, size: 23, color: '#7A89F3' });
  txt(cc, 'Booking Confirmation: Your upcom...', { x: 56, base: 32.3, size: 15.8, weight: 500, color: '#181818' });
  txt(cc, '', { x: 56, base: 56.2, size: 12.3, color: '#444746', html: 'Northstar Air reservations <span style="margin:0 3px">&bull;</span> 11:35 AM' });
  card.append(cc);
  src.append(card);
  d.screen.append(src);
  L.append(el('div', { class: 's8-topfade' }));
  const fieldbg = el('div', { class: 's8-fill', style: { background: 'linear-gradient(rgba(233,241,253,0) 30%, #E9F1FD 100%)' } });
  L.prepend(fieldbg);
  // answer bubble + chip (stage coords, own parallax layer)
  const grp = el('div', { class: 's8-abs' });
  const chip = el('div', { class: 's8-chipstar' });
  const star = el('div', { class: 's8-ico', html: spark(31), style: { left: '18px', top: '18px', width: '31px', height: '31px' } });
  chip.append(star);
  css(chip, { left: '-0.5px', top: '-79px' });
  const bub = el('div', { class: 's8-bubble' });
  css(bub, { height: '99px', lineHeight: '99px', fontSize: '33.6px', paddingLeft: '38px', paddingRight: '31px' });
  grp.append(chip, bub);
  L.append(grp);
  const words = [['Your trip is', 39.983], ['set', 40.0], ['for', 40.1], ['March', 40.217], ['15', 40.333], ['to', 40.433], ['22.', 40.55]];
  const spans = words.map(([w], i) => { const s = el('span', { text: (i ? ' ' : '') + w }); bub.append(s); return s; });
  const CE = curve([[40.95, 0], [41.1, 0.45], [41.2, 0.75], [41.3, 0.95], [41.4, 1]]);
  const CF = curve([[41.05, 0], [41.1, 0.13], [41.2, 0.32], [41.3, 0.63], [41.42, 0.85], [41.533, 0.94], [41.63, 1]]);
  const P = 1500;
  const M = curves([39.983, 40.033, 40.083, 40.133, 40.2, 40.3, 40.5, 40.833, 41.167, 41.833, 42.067, 42.083], {
    w: [1045, 1015, 988, 967, 944, 919, 890, 873, 867, 853, 849, 849],
    bot: [1033, 1023, 1013, 1006, 996, 986, 971, 963, 959, 953, 951, 951],
    rx: [9, 7.5, 6.2, 5.6, 4.9, 3, 0, 0, 0, 0, 0, 0],
  });
  // bubble: text left edge, cap top, scale (measured)
  const B = curves([39.983, 40.0, 40.033, 40.083, 40.133, 40.2, 40.3, 40.4, 40.5, 40.667, 40.833, 40.917, 41.0, 41.083, 41.167, 41.267, 41.367, 41.5, 41.833, 42.083], {
    left: [324, 337, 354, 370, 383, 396, 413, 426, 438, 454, 467, 470.5, 472, 473, 474, 475, 477, 478, 482, 485],
    top: [413, 414, 415, 416, 417, 419, 421, 424, 426, 429, 432, 432.5, 372, 337, 319, 308, 305, 303.5, 303, 304],
    s: [1.21, 1.21, 1.2, 1.19, 1.18, 1.16, 1.13, 1.1, 1.075, 1.04, 1.012, 1.005, 1.0, 0.999, 0.998, 0.996, 0.995, 0.992, 0.985, 0.974],
  });
  return {
    a: 39.983, b: T1 + 0.001, el: L,
    update(t) {
      const rx = M.rx(t), sa = Math.sin((rx * Math.PI) / 180), oy = 850;
      let s = M.w(t) / DEV_W;
      const Y0 = M.bot(t) - (DEV_H - oy) * s;
      s *= (P + (Y0 - 850) * sa) / P;
      placeDev(d, { X: 960.5, Y: M.bot(t) - (DEV_H - oy) * s, s, oy, rx, P });
      const rb = keyframes(t, [[39.983, 22], [40.1, 0, 'emphasizedDecel']]);
      d.dev.style.filter = rb > 0.05 ? `blur(${rb.toFixed(2)}px)` : '';
      fieldbg.style.opacity = String(1 - progress(t, 39.983, 40.067));
      // entry: lighter sides and a wide white funnel (film x 800-1120 at 40.05), converging by 40.55
      const en = progress(t, 39.983, 40.55, 'emphasizedDecel');
      voiceAura(aura, { aura: keyframes(t, [[39.983, '#B3BCFD'], [41.8, '#B8BEFE']]), gain: lerp(0.82, 1, en), spread: lerp(0.72, 1, en) });
      // bubble
      words.forEach(([, wt], i) => show(spans[i], reached(t, wt)));
      const bs = B.s(t);
      grp.style.transformOrigin = '0 0';
      grp.style.transform = `translate(${px(B.left(t) - 38 * bs)}, ${px(B.top(t) - 36 * bs)}) scale(${bs.toFixed(4)})`;
      star.style.color = keyframes(t, [[39.983, '#558EF7'], [41.8, '#92A2FA']]);
      // sources card: container fades from blur at 40.95 (still a faint haze at 41.1), row rises
      // 22 dp over 41.10-41.62; the content contrast ramps over 41.05-41.63 (film title darkest
      // 226 / 180 / 109 / 38 at 41.1 / 41.2 / 41.3 / 41.533)
      const ce = CE(t);
      src.style.opacity = String(ce);
      src.style.filter = ce < 1 ? `blur(${(8 * (1 - ce)).toFixed(2)}px)` : '';
      const re = progress(t, 41.1, 41.62, 'emphasizedDecel');
      src.style.transform = `translateY(${px(21.8 * (1 - re))})`;
      const cf = CF(t);
      cc.style.opacity = String(cf);
      sh.style.opacity = String(lerp(0.25, 1, cf));
      card.style.opacity = String(lerp(0.35, 1, CF(t + 0.1)));
      for (const b of vb) b.style.opacity = '1';
      glowL.style.opacity = String(progress(t, 40.0, 40.4));
    },
  };
}

/* ------------------------------------------------------------------ scene */
const ICONS = ['arrow_back', 'verified_fill', 'more_vert', 'favorite', 'chat_bubble', 'repeat', 'send', 'bookmark', 'close', 'mic',
  'mic_fill', 'music_note', 'translate', 'link', 'videocam', 'description', 'menu', 'star', 'search', 'mail', 'article',
  'search_w500', 'mic_w300', 'videocam_w300', 'article_w300', 'close_w500'];

export default {
  id: '08-lavender-voice',
  title: 'Lavender voice',
  t0: T0,
  t1: T1,
  mode: 'lavender',
  poster: 41.833,

  async mount(root, ctx) {
    const loaded = await Promise.all(ICONS.map((n) => loadIcon(n)));
    IC = Object.fromEntries(ICONS.map((n, i) => [n, loaded[i]]));
    bg = el('div', { class: 's8-bg' });
    root.append(bg);
    shots = [buildS1(root), buildS2(root), buildS3(root), buildS4(root), buildS5(root), buildS6(root), buildS7(root), buildS9bg(root), buildS8(root), buildS9(root), buildS10(root)];
    for (const img of root.querySelectorAll('img')) ctx.loadImage(img.src);
  },

  update(t) {
    for (const s of shots) {
      const on = reached(t, s.a) && !reached(t, s.b);
      show(s.el, on);
      if (on) s.update(t);
    }
  },

  unmount() {
    shots = [];
    bg = null;
    IC = {};
  },
};

/* S9 field behind the dissolving phone: white -> #E9F1FD (38.867 -> 39.267), held until 39.983 */
function buildS9bg(root) {
  const L = el('div', { class: 's8-shot' });
  root.append(L);
  return {
    a: 38.867, b: 39.983, el: L,
    update(t) {
      // measured on compare.py (BT.709) frames 2332-2357; uniform over the whole frame
      L.style.background = keyframes(t, [[38.867, '#FFFFFF'], [38.883, '#FDFDFD'], [38.9, '#FBFBFE'], [38.95, '#F8F9FE'], [39.0, '#F4F8FE'],
        [39.05, '#F0F6FC'], [39.1, '#EEF4FC'], [39.15, '#EBF3FD'], [39.2, '#EAF2FC'], [39.267, '#E9F1FD']]);
    },
  };
}
