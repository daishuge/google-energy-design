/**
 * 09-parade-end — video window 42.083-50.000 s (frames 2525-3000), set piece SP18.
 *
 *  S8  42.083-42.350  macro stroke draw: white 165 px round-capped arc over a rising sky->green
 *                     field, mint tip glow, smeared trailing start (s02 E8 / A5).
 *  S9  42.367-42.867  chat bubble: back layer settles with a vertical smear, the icon pushes in
 *                     +6%, the sky tint inside the body rises, three dots finish with a tip glow.
 *  S10 42.883-45.400  icon parade, hard cuts with decelerating holds 250, 550, 433, 317, 217,
 *                     183, 167, 133, 117, 83, 83 ms; most icons: one sub-part smears in along one
 *                     axis (true Gaussian, drawn behind the body: no seams), 3-9 % push-in on `settle`.
 *  S11 45.417-46.317  12 fps strobe: 11 static icons x 5 frames, shrinking ~500 -> ~250 px.
 *  S12 46.333-48.983  C end mark cuts in at 266 px, conic spins 218deg -> 0 (CCW into rest, exponential,
 *                     tau 0.195 s, angularly motion-blurred while fast), settles to 232 px by 47.42.
 *  S13 49.000-50.000  hard cut to black.
 *
 * Icons are generic objects drawn with the gradient-icon technique (see 09-parade-end-icons.js).
 * Everything is a pure function of t (frame-quantised shot selection, continuous motion).
 */
import { progress, keyframes, drawCMark, clamp, CONIC_STOPS } from '/assets/energy/energy.js';
import { buildIcons, renderIcon, ICONS } from '/scenes/js/09-parade-end-icons.js';

// C mark wheel: CONIC_STOPS.cmark is BT.709 since foundation v2 (do not convert again)
const CMARK_709 = CONIC_STOPS.cmark;

const FPS = 60;

/* end-mark spin: exponential settle and angular motion blur of the conic stops */
const SPIN = { a0: 218, tau: 0.195, blurK: 3 }; // blur sigma = blurK * degrees swept per frame
const spunStops = new Map();
/** CMARK_709 convolved round the wheel with a Gaussian of sigma = blurK * sweep (deg); cached. */
function spinStops(sweep) {
  const sig = Math.round(SPIN.blurK * sweep * 4) / 4;
  if (sig < 0.75) return CMARK_709;
  if (spunStops.has(sig)) return spunStops.get(sig);
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const base = [];
  for (let a = 0; a < 360; a++) {
    let j = 1;
    while (CMARK_709[j][0] < a) j++;
    const [a0, c0] = CMARK_709[j - 1], [a1, c1] = CMARK_709[j];
    const u = a1 === a0 ? 0 : (a - a0) / (a1 - a0), p = rgb(c0), q = rgb(c1);
    base.push(p.map((v, i) => v + (q[i] - v) * u));
  }
  const R = Math.ceil(sig * 3), wts = [];
  let sum = 0;
  for (let k = -R; k <= R; k++) { const wv = Math.exp(-(k * k) / (2 * sig * sig)); wts.push(wv); sum += wv; }
  const out = [];
  for (let a = 0; a <= 360; a += 4) {
    const c = [0, 0, 0];
    for (let k = -R; k <= R; k++) { const b = base[(((a + k) % 360) + 360) % 360], wv = wts[k + R] / sum; c[0] += b[0] * wv; c[1] += b[1] * wv; c[2] += b[2] * wv; }
    out.push([a, `rgb(${c.map((v) => Math.round(v)).join(',')})`]);
  }
  spunStops.set(sig, out);
  return out;
}
const F_MACRO = 2525, F_CHAT = 2542, F_PARADE = 2573, F_STROBE = 2725, F_END = 2780, F_BLACK = 2940;

/* ---------------------------------------------------------------- shot table (measured) */
// cx/cy = rest bbox centre (stage px), s0 = start scale (first-frame bbox / rest bbox),
// push = push-in duration (s), dx0/dy0 = whole-icon start offset settling over odur,
// parts[i] = entry smear of sub-part i: axis (ax/ay), start offset off (px), start sigma (px),
// t0/dur (s), ease (or a decay curve kKf); or measured keyframes offKf / sigKf ([[local s, px]]); trail = the blurred copy
// is shifted along the axis by trail * sigma (it trails behind an intact icon); fold = the part
// below icon-local y0 is foreshortened by ky and flared by flare px per side at its bottom edge
// (start values, decaying with the same k). Hold times come from 00-overview row 52.
const PARADE = [
  { icon: 'chat', f0: 2542, cx: 959.5, cy: 557, s0: 0.94, push: 0.55, dy0: -4, odur: 0.2, blur0: [3, 0.12],
    parts: [{ ay: 1, off: -12, sig: 14, dur: 0.2 }] },
  { icon: 'cloud', f0: 2573, cx: 960.5, cy: 532, s0: 0.925, push: 0.3, dy0: -3, odur: 0.15,
    parts: [{ ay: 1, off: -2, sig: 12, dur: 0.15 }] },
  // the film's right M leg grows down with a vertical smear; the envelope has no leg, so the rebuild
  // drops that trail (it read as a smudge under one corner) and keeps the push-in and settle
  { icon: 'envelope', f0: 2588, cx: 959.5, cy: 540.5, s0: 0.92, push: 0.36, dx0: 8, dy0: 4, odur: 0.35,
    shrink: [0.38, 0.55, 0.007] },
  // head top edge soft for 3 frames (~35 px), crisp by frame +11
  { icon: 'pin', f0: 2621, cx: 958.5, cy: 538.5, s0: 0.95, push: 0.5, dy0: -14, odur: 0.12,
    parts: [{ ay: 1, off: -3, sig: 10, dur: 0.12 }] },
  { icon: 'note', f0: 2647, cx: 959, cy: 537.5, s0: 0.945, push: 0.36, dx0: -10, dy0: 8, odur: 0.1,
    parts: [{ ax: 1, off: -6, sig: 14, dur: 0.17 }] },
  { icon: 'spark', f0: 2666, cx: 958.5, cy: 539.5, s0: 0.962, push: 0.26 },
  // top edge arrives blurred upward and is crisp after 3 frames (the film's page stays soft through
  // the hold; on the clipboard's solid clip that read as out of focus); short bar drawn by overlay
  { icon: 'clipboard', f0: 2679, cx: 956.5, cy: 536.5, s0: 0.987, push: 0.22, dx0: -2, dy0: -3, odur: 0.15,
    parts: [{ ay: 1, offKf: [[0, -8], [0.05, 0]], sigKf: [[0, 11], [0.05, 0]] }] },
  { icon: 'house', f0: 2690, cx: 959.5, cy: 519.5, s0: 0.99, push: 0.2, dx0: 7, dy0: 9, odur: 0.12,
    parts: [{ ax: 1, off: 2, sig: 10, dur: 0.13 }] },
  // back tab rises from behind on frames +1..+3 (measured tops 324, 320, 286, 278); the lower half
  // flips toward the viewer about the mid-height fold for ~3 frames
  { icon: 'calendar', f0: 2700, cx: 959, cy: 520.5, s0: 0.985, push: 0.16,
    parts: [{ ay: 1, offKf: [[0, 46], [1 / 60, 40], [2 / 60, 7], [3 / 60, 0]], sig: 0 },
      { ay: 1, sig: 12, kKf: [[0, 1], [2 / 60, 0.9], [3 / 60, 0.6], [4 / 60, 0.2], [5 / 60, 0]], fold: { ky: 1, flare: 14 } }] },
  { icon: 'picture', f0: 2708, cx: 960.5, cy: 539, s0: 0.97, push: 0.14 },
  { icon: 'folder', f0: 2715, cx: 957, cy: 526.5, s0: 0.98, push: 0.1, dx0: -8, odur: 0.08,
    parts: [{ ax: 1, off: -30, sig: 20, dur: 0.1 }] },
  // front card levels from -3.6 deg (measured -3.6, -2.4, -1.0, -0.5 on frames 2720-2722, 2724)
  { icon: 'ticket', f0: 2720, cx: 961, cy: 536, s0: 1.03, push: 0.1, rot: [-3.6, 0, 0.07],
    parts: [{ ay: 1, sigKf: [[0, 9], [0.1, 8]], offKf: [[0, 14], [0.04, 20], [0.08, 14]] }] },
];
// 12 fps strobe (5 frames each): icon, centre, uniform scale of the icon's rest size
const STROBE = [
  ['cloud', 959.5, 530, 0.962], ['note', 959, 522.5, 0.88], ['chat', 959.5, 558.5, 0.878],
  ['video', 945, 539, 1], ['pin', 959, 539.5, 0.806], ['heart', 960, 541, 1],
  ['photo', 959, 539.5, 1], ['bulb', 959, 541, 1], ['clipboard', 959, 539, 0.665],
  ['wallet', 959, 539, 1], ['house', 959, 529.5, 0.592],
];

/* ---------------------------------------------------------------- macro (s02 E8, measured) */
// centre-line: r(phi) = r - curl*phi^2 (the stroke tightens towards its ends; ridge fit on frame 2541)
const ARC = { cx: 965, cy: 22, r: 691, curl: 0.0095, width: 165, start: -49.5 }; // phi: deg from straight down, + towards +x
// background: one vertical profile (measured at x = 1690-1770, away from the stroke, frames 2529 +
// 2541, BT.709 decode) translated by d(f) (fitted per frame); the lighter area near the stroke is
// a broad bloom drawn with the stroke
const SKY_STOPS = [[-423, '#89D0FD'], [-279, '#84CDFD'], [-207, '#7ECBFA'], [-135, '#78C9F6'], [-63, '#71C8EF'], [9, '#6FC6ED'],
  [81, '#65C4E1'], [153, '#57C2D0'], [225, '#4BBFBE'], [297, '#41BFAF'], [369, '#37BDA0'], [441, '#2EBC93'], [513, '#27BB87'],
  [585, '#1FBA7B'], [657, '#19B973'], [729, '#15B86A'], [801, '#10B964'], [873, '#0EBA61'], [1017, '#0DBA5F']];
const SKY_SHIFT = [[0, 328], [1, 387], [2, 445], [3, 439], [4, 423], [5, 390], [6, 368], [7, 331], [8, 286], [9, 270], [10, 227],
  [11, 182], [12, 162], [13, 112], [14, 62], [15, 44], [16, 0], [17, -30]];
// the camera tilts: the stroke itself rises ~20 px during the shot (bbox fit, frames 2529-2537)
const ARC_DY = [[0, -14], [1, -6], [2, 6], [4, 20], [6, 18], [8, 8], [10, 1], [12, 0]];
const headAngle = (f) => 48.5 - 78.5 * Math.exp(-f / 6.2); // fitted head angle per frame (max err ~2deg)

let layer = null, icons = null, S = 1;
let scratch = null; // private canvases: directional blur buffers, low-res bloom

/* ---------------------------------------------------------------- directional blur */

// Scratch canvases have FIXED sizes (set at mount from the largest icon and smear): canvas
// filter blur output can depend on the canvas size, so sizes must not depend on seek history.
// Callers use the (0, 0, w, h) corner.
const BUF = {};
function buf(name, w, h) {
  let c = scratch[name];
  if (!c) { c = scratch[name] = document.createElement('canvas'); c.width = BUF[name][0]; c.height = BUF[name][1]; }
  if (w > c.width || h > c.height) throw new Error(`09-parade-end: scratch ${name} too small for ${w}x${h}`);
  const g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.filter = 'none';
  g.clearRect(0, 0, c.width, c.height);
  return { c, g };
}

const BLUR_B = 2, BLUR_K = 2, SIG_MAX = 16; // filter px, cross-axis stretch, max part sigma (stage px)

/** Size the scratch canvases once (S = icon backing scale). */
function sizeBuffers() {
  let mw = 0, mh = 0;
  for (const ic of Object.values(icons)) {
    if (!ic.takes.length) continue;
    mw = Math.max(mw, Math.ceil((ic.spec.w + 48) * S)); mh = Math.max(mh, Math.ceil((ic.spec.h + 48) * S));
  }
  const e = Math.ceil(SIG_MAX * S * 3), pad = Math.ceil(16 * S) + 2;
  BUF.av = [mw * BLUR_K, mh + 2 * e]; // vertical blur: cross axis x stretched
  BUF.ah = [mw + 2 * e, mh * BLUR_K]; // horizontal blur
  BUF.bv = BUF.av; BUF.bh = BUF.ah;
  BUF.o = [mw + 2 * e, mh + 2 * e];
  BUF.fold = [mw + 2 * e + 2 * pad, mh + 2 * e];
  BUF.bloom = [240, 135];
}

/**
 * True Gaussian blur along ONE axis (sx or sy, canvas px), smooth at any sigma.
 * The source is resampled anisotropically (blur axis squeezed by d = sigma / 2, cross axis
 * stretched x2), blurred isotropically with ctx.filter at 2 px there, and resampled back: along the
 * axis that is sigma, across it 1 canvas px (2/3 stage px). The blur axis is never decimated by more
 * than sigma / 2, so edges stay continuous (energy.js axisBlur decimates by 2 sigma, which steps
 * the edges; see the build note's upstream proposal).
 * @returns {{canvas:HTMLCanvasElement, ex:number, ey:number, width:number, height:number}}
 */
function dirBlur(src, sx, sy) {
  const vert = sy >= sx, sig = Math.min(Math.max(sx, sy), SIG_MAX * S);
  const e = Math.ceil(sig * 3), ex = vert ? 0 : e, ey = vert ? e : 0;
  const TW = src.width + 2 * ex, TH = src.height + 2 * ey;
  const b = Math.min(sig, BLUR_B), d = sig / b, K = BLUR_K;
  const AW = vert ? TW * K : Math.ceil(TW / d), AH = vert ? Math.ceil(TH / d) : TH * K;
  const fx = AW / TW, fy = AH / TH;
  const A = buf(vert ? 'av' : 'ah', AW, AH);
  A.g.imageSmoothingQuality = 'high';
  A.g.drawImage(src, ex * fx, ey * fy, src.width * fx, src.height * fy);
  const B = buf(vert ? 'bv' : 'bh', AW, AH);
  B.g.filter = `blur(${b}px)`;
  B.g.drawImage(A.c, 0, 0, AW, AH, 0, 0, AW, AH);
  const O = buf('o', TW, TH);
  O.g.imageSmoothingQuality = 'high';
  O.g.drawImage(B.c, 0, 0, AW, AH, 0, 0, TW, TH);
  return { canvas: O.c, ex, ey, width: TW, height: TH };
}

function drawBackground(g, colour) {
  g.fillStyle = colour;
  g.fillRect(0, 0, 1920, 1080);
}

function drawMacro(g, f) {
  // rising sky -> green field
  const d = keyframes(f, SKY_SHIFT);
  const y0 = SKY_STOPS[0][0] + d, y1 = SKY_STOPS[SKY_STOPS.length - 1][0] + d;
  const rg0 = g.createLinearGradient(0, y0, 0, y1);
  for (const [u, c] of SKY_STOPS) rg0.addColorStop((u - SKY_STOPS[0][0]) / (y1 - y0), c);
  g.fillStyle = rg0;
  g.fillRect(0, 0, 1920, 1080);

  const { cx, cy, width, start } = ARC;
  // on the cut frame the defocused head disc sits ~2.5 deg behind the fitted cap extreme
  const head = headAngle(f) - 2.5 * clamp(1 - f / 2);
  const dy = keyframes(f, ARC_DY);
  const P = (phi) => { const rr = ARC.r - ARC.curl * phi * phi, a = (phi * Math.PI) / 180; return [cx + rr * Math.sin(a), cy + dy + rr * Math.cos(a)]; };
  const path = (a0, a1) => {
    g.beginPath();
    const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 0.75));
    for (let i = 0; i <= n; i++) { const [x, y] = P(a0 + ((a1 - a0) * i) / n); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  };
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.lineWidth = width;
  g.strokeStyle = '#FFFFFF';
  // the cut lands mid-draw: the trailing start is motion-smeared for ~3 frames and stays slightly
  // soft for ~12 frames while the head is crisp
  // broad bloom: the white stroke lifts the field around it (additive, blurred footprint)
  // drawn at 1/8 resolution (the 80 px blur hides it) so software renderers keep up
  {
    const q = 8, BW = 1920 / q, BH = 1080 / q, bl = buf('bloom', BW, BH);
    bl.g.setTransform(1 / q, 0, 0, 1 / q, 0, 0);
    bl.g.filter = `blur(${80 / q}px)`;
    bl.g.lineCap = 'round';
    bl.g.lineWidth = width;
    bl.g.strokeStyle = 'rgb(40,8,56)';
    const n = Math.max(2, Math.ceil(Math.abs(head - start) / 0.75));
    bl.g.beginPath();
    for (let i = 0; i <= n; i++) { const [x, y] = P(start + ((head - start) * i) / n); if (i) bl.g.lineTo(x, y); else bl.g.moveTo(x, y); }
    bl.g.stroke();
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.imageSmoothingQuality = 'high';
    g.drawImage(bl.c, 0, 0, BW, BH, 0, 0, 1920, 1080);
    g.restore();
  }
  const smear = Math.exp(-f / 1.3), soft = 9 * Math.exp(-f / 5);
  // the first frame shows a round, defocused head (no crisp capsule): the head segment starts at
  // zero length and the head blur peaks at the cut
  const split = Math.max(start, head - 24 * clamp(f / 3));
  if (smear > 0.02) {
    const [sx, sy] = P(start);
    const tx = -Math.cos((start * Math.PI) / 180), ty = Math.sin((start * Math.PI) / 180); // backwards tangent
    const L = 170 * smear;
    g.save();
    g.filter = `blur(${(10 + 18 * smear) * layer.k}px)`;
    g.globalAlpha = 0.55;
    const lgS = g.createLinearGradient(sx + tx * L, sy + ty * L, sx, sy);
    lgS.addColorStop(0, 'rgba(255,255,255,0)');
    lgS.addColorStop(1, 'rgba(255,255,255,1)');
    g.strokeStyle = lgS;
    g.beginPath(); g.moveTo(sx + tx * L, sy + ty * L); g.lineTo(sx, sy); g.stroke();
    g.restore();
  }
  if (split > start + 0.1) {
    g.save();
    const b = soft + 18 * smear;
    if (b > 0.3) g.filter = `blur(${b * layer.k}px)`;
    g.globalAlpha = 1 - 0.3 * smear;
    path(start, split);
    g.stroke();
    g.restore();
  }
  g.save();
  if (smear > 0.05) g.filter = `blur(${14 * smear * layer.k}px)`;
  path(split, head);
  g.stroke();
  g.restore();
  const [hx, hy] = P(head);
  // mint tip glow (screen-like, additive), riding the leading cap
  const dirx = Math.cos((head * Math.PI) / 180), diry = -Math.sin((head * Math.PI) / 180);
  const gx = hx + dirx * 10, gy = hy + diry * 10, R0 = width / 2, RG = R0 + 200;
  const rg = g.createRadialGradient(gx, gy, 0, gx, gy, RG);
  // additive amounts measured on the BT.709 frames 2533-2541 (edge, +10, +20, +40, +60, +80, +120, +160)
  for (const [d, c] of [[0, '80,66,62'], [R0, '80,66,62'], [R0 + 10, '56,60,48'], [R0 + 20, '40,50,40'], [R0 + 40, '22,36,30'],
    [R0 + 60, '14,26,24'], [R0 + 80, '10,18,20'], [R0 + 120, '6,8,12'], [R0 + 160, '3,3,6'], [RG, '0,0,0']]) rg.addColorStop(d / RG, `rgb(${c})`);
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = clamp((f - 1) / 9, 0.4, 1); // mint fringe already visible on the cut frame
  g.fillStyle = rg;
  g.fillRect(gx - RG, gy - RG, RG * 2, RG * 2);
  g.restore();
}

/**
 * Draw one icon on the stage.
 * st = { cx, cy, s, rot, ox, oy, blur, parts:[{dx, dy, sx, sy, trail, fold}] (icon-local px), local, overlay }
 * Smeared parts are drawn first (behind the body; see 09-parade-end-icons.js), then the body.
 */
function drawIcon(g, id, ph, st) {
  const icon = icons[id];
  const { spec } = icon;
  const cv = renderIcon(icon, ph);
  const M = cv.M, w = spec.w, h = spec.h;
  g.save();
  g.translate(st.cx + (st.ox || 0), st.cy + (st.oy || 0));
  if (st.rot) g.rotate((st.rot * Math.PI) / 180);
  g.scale(st.s, st.s);
  g.translate(-w / 2, -h / 2);
  if (st.blur > 0.1) g.filter = `blur(${st.blur * st.s * layer.k}px)`;
  const parts = st.parts || [];
  const live = (p) => p && (Math.abs(p.dx) + Math.abs(p.dy) > 0.05 || p.sx + p.sy > 0.15 || (p.fold && (p.fold.flare > 0.05 || p.fold.ky < 0.999)));
  if (!parts.some(live)) {
    g.drawImage(cv.full, -M, -M, w + 2 * M, h + 2 * M);
  } else {
    // every part is drawn once any is live: the body has all of them cut out
    cv.parts.forEach((c, i) => drawPart(g, c, parts[i] || REST, M, w, h));
    g.drawImage(cv.main, -M, -M, w + 2 * M, h + 2 * M);
  }
  g.filter = 'none';
  if (st.overlay) st.overlay(g, st.local);
  g.restore();
}

const REST = { dx: 0, dy: 0, sx: 0, sy: 0 };

function drawPart(g, src, p, M, w, h) {
  let img = src, ex = 0, ey = 0, iw = src.width, ih = src.height;
  if (p.sx + p.sy > 0.15) ({ canvas: img, ex, ey, width: iw, height: ih } = dirBlur(src, p.sx * S, p.sy * S));
  let x = -M - ex / S + p.dx, pad = 0;
  const y = -M - ey / S + p.dy;
  if (p.fold) {
    // rows below the fold (icon-local y0) are foreshortened by ky about the fold and flared: the
    // x scale about the icon centre grows linearly to 1 + 2 flare / w at the bottom edge. Drawn
    // in 3-row bands on integer row boundaries (no overlaps, no gaps).
    const { y0, ky, flare } = p.fold;
    const yc = Math.round((y0 + M) * S + ey), yb = (h + M) * S + ey, xc = (w / 2 + M) * S + ex;
    pad = Math.ceil(flare * S) + 2;
    const O = buf('fold', iw + 2 * pad, ih);
    O.g.drawImage(img, 0, 0, iw, yc, pad, 0, iw, yc);
    for (let r = yc; r < ih; r += 3) {
      const r1 = Math.min(ih, r + 3);
      const d0 = Math.round(yc + (r - yc) * ky), d1 = Math.round(yc + (r1 - yc) * ky);
      if (d1 <= d0) continue;
      const fx = 1 + ((2 * flare) / w) * clamp(((r + r1) / 2 - yc) / (yb - yc));
      O.g.drawImage(img, 0, r, iw, r1 - r, pad + xc * (1 - fx), d0, iw * fx, d1 - d0);
    }
    img = O.c; iw += 2 * pad; x -= pad / S;
  }
  g.drawImage(img, 0, 0, iw, ih, x, y, iw / S, ih / S);
}

/**
 * Tight cyan-white tip glow (additive) around a round stroke end of radius r0. Increments measured
 * at the film's stroke end (frame 2546, row 567): +3 px: 66/62/67, +10: 31/27/32, +20: 11/7/12,
 * +40: 0 (half intensity at ~7 px).
 */
function tipGlow(g, x, y, r0, a) {
  const R = r0 + 42;
  const rg = g.createRadialGradient(x, y, 0, x, y, R);
  for (const [d, c] of [[0, '70,66,70'], [r0, '70,66,70'], [r0 + 3, '66,62,67'], [r0 + 10, '31,27,32'], [r0 + 20, '11,7,12'], [r0 + 30, '3,2,3'], [R, '0,0,0']]) rg.addColorStop(d / R, `rgb(${c})`);
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = a;
  g.fillStyle = rg;
  g.fillRect(x - R, y - R, 2 * R, 2 * R);
  g.restore();
}

/* chat: three dots; the third pops in with a mint tip glow (stands in for the film's drawn stroke) */
function chatOverlay(g, local) {
  const dots = ICONS.chat.dots;
  const f = local * FPS;
  g.save();
  g.fillStyle = '#FFFFFF';
  dots.forEach(([x, y], i) => {
    const appear = [-30, -6, 2.5][i];
    const p = progress(f, appear, appear + 3, 'pop');
    if (p <= 0) return;
    g.beginPath();
    g.arc(x, y, 23 * (0.55 + 0.45 * p), 0, Math.PI * 2);
    g.fill();
  });
  const a = f < 2.5 ? 0 : Math.exp(-(f - 2.5) / 5);
  if (a > 0.01) {
    const [x, y] = dots[2];
    tipGlow(g, x, y, 23, a);
  }
  g.restore();
}

/* picture card: white landscape line drawn left to right + sun dot */
function pictureOverlay(g, local) {
  const spec = ICONS.picture;
  const pts = spec.line;
  const p = 0.62 + 0.38 * progress(local, 0, 6 / 60, 'settle');
  let total = 0;
  const seg = [];
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); total += l; }
  let left = total * p;
  g.save();
  g.strokeStyle = '#FFFFFF'; g.lineWidth = 30; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(...pts[0]);
  for (let i = 1; i < pts.length && left > 0; i++) {
    const t = Math.min(1, left / seg[i - 1]);
    g.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t);
    left -= seg[i - 1];
  }
  g.stroke();
  // glow riding the drawn line's head while it moves
  const ga = 1 - progress(local, 0, 6 / 60, 'linear');
  if (ga > 0.01) {
    let l = total * p, i = 1;
    while (i < pts.length - 1 && l > seg[i - 1]) { l -= seg[i - 1]; i++; }
    const u = Math.min(1, l / seg[i - 1]);
    tipGlow(g, pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u, 15, ga);
  }
  const [sx, sy, sr] = spec.sun;
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.arc(sx, sy, sr * progress(local, 0, 4 / 60, 'pop'), 0, Math.PI * 2); g.fill();
  g.restore();
}

/* document: the short bar is drawn left to right with a bright head (measured on frames 2679-2690:
   lit length 0.77, 0.88, 0.93 of the final 135 px; the trailing part is ~90 % white, the 60 px head
   full white with a cyan-white tip glow) */
function docOverlay(g, local) {
  const [x, y, L, hh] = ICONS.clipboard.shortBar;
  const k = local >= 1 ? 1 : 0.77 + 0.23 * progress(local, 0, 0.3, 'settle');
  const len = L * k, r = hh / 2;
  g.save();
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.beginPath(); g.roundRect(x, y, len, hh, r); g.fill();
  g.fillStyle = '#FFFFFF';
  const hl = Math.min(len, k < 1 ? 60 : L);
  g.beginPath(); g.roundRect(x + len - hl, y, hl, hh, r); g.fill();
  g.restore();
  if (k < 1) tipGlow(g, x + len - r, y + r, r, 0.8);
}

function paradeState(shot, local) {
  const s = (shot.s0 + (1 - shot.s0) * progress(local, 0, shot.push * 1.15, 'settle')) *
    (shot.shrink ? 1 - shot.shrink[2] * progress(local, shot.shrink[0], shot.shrink[1], 'settle') : 1);
  const op = 1 - progress(local, 0, shot.odur || 0.1, 'settle');
  const parts = (ICONS[shot.icon].parts || []).map((_, i) => {
    const pp = (shot.parts || [])[i];
    if (!pp) return null;
    const t0 = pp.t0 || 0;
    const k = pp.kKf ? keyframes(local, pp.kKf) : pp.dur ? 1 - progress(local, t0, t0 + pp.dur, pp.ease || 'settle') : 0;
    const off = pp.offKf ? keyframes(local, pp.offKf) : (pp.off || 0) * k;
    const sig = pp.sigKf ? keyframes(local, pp.sigKf) : (pp.sig || 0) * k;
    const sh = off + (pp.trail || 0) * sig;
    const st = { dx: (pp.ax || 0) * sh, dy: (pp.ay || 0) * sh, sx: (pp.ax || 0) * sig, sy: (pp.ay || 0) * sig };
    if (pp.fold) st.fold = { y0: ICONS[shot.icon].fold, ky: 1 - (1 - pp.fold.ky) * k, flare: pp.fold.flare * k };
    return st;
  });
  const rot = shot.rot ? shot.rot[0] + (shot.rot[1] - shot.rot[0]) * progress(local, 0, shot.rot[2], 'settle') : 0;
  const blur = shot.blur0 ? shot.blur0[0] * (1 - progress(local, 0, shot.blur0[1], 'settle')) : 0;
  return { cx: shot.cx, cy: shot.cy, s, rot, ox: (shot.dx0 || 0) * op, oy: (shot.dy0 || 0) * op, parts, local, blur };
}

// pin conic rotation (deg cw of the red peak from 12 o'clock) per local second: CCW and slowing,
// fitted by hue-ring cross-correlation on frames 2622, 2623, 2628, 2640, 2646
const PIN_ROT = [[0, 44], [1 / 60, 39], [0.117, 16], [0.317, -24], [0.433, -37]];

function phaseFor(id, local) {
  if (id === 'chat') return { chatSky: Math.round(100 * (1 - progress(local, 0, 0.5, 'settle')) * 4) / 4 };
  if (id === 'pin') return { pinRot: Math.round(keyframes(local, PIN_ROT) * 4) / 4 };
  return {};
}

export default {
  id: '09-parade-end',
  title: 'Parade and end mark',
  t0: 42.083,
  t1: 50.0,
  mode: 'paper',
  poster: 47.5,

  mount(root, ctx) {
    layer = ctx.canvas();
    S = Math.min(1.5, Math.max(1, ctx.pixelRatio || 1));
    icons = buildIcons(S);
    scratch = {}; // private blur / bloom buffers
    sizeBuffers();
  },

  update(t) {
    const g = layer.g;
    layer.clear();
    const f = t * FPS;
    const n = Math.round(f);
    if (n < F_CHAT) {
      drawMacro(g, Math.max(0, f - F_MACRO));
      return;
    }
    if (n >= F_BLACK) { drawBackground(g, '#000000'); return; }
    drawBackground(g, '#FFFFFF');
    if (n < F_STROBE) {
      let i = PARADE.length - 1;
      while (i > 0 && n < PARADE[i].f0) i--;
      const shot = PARADE[i];
      const local = (f - shot.f0) / FPS;
      const st = paradeState(shot, local);
      if (shot.icon === 'chat') st.overlay = chatOverlay;
      if (shot.icon === 'picture') st.overlay = pictureOverlay;
      if (shot.icon === 'clipboard') st.overlay = docOverlay;
      drawIcon(g, shot.icon, phaseFor(shot.icon, local), st);
      return;
    }
    if (n < F_END) {
      const [id, cx, cy, s] = STROBE[Math.min(STROBE.length - 1, Math.floor((n - F_STROBE) / 5))];
      const st = { cx, cy, s, parts: [], local: 10 };
      if (id === 'chat') st.overlay = chatOverlay;
      if (id === 'clipboard') st.overlay = docOverlay;
      drawIcon(g, id, id === 'pin' ? { pinRot: -55 } : phaseFor(id, 1), st); // strobe pin hue fitted on frame 2745
      return;
    }
    // end mark: 266 -> 232 px on settle (1.08 s); the conic spins into rest with an exponential
    // decay (measured remaining rotation 218, 196, 175, 161, 147, 125, 109, 94, 77, 61, 34, 21, 7, 1
    // at 46.333..47.2: tau 0.195 s, ~1100 deg/s at the cut) and is angularly motion-blurred while fast
    const local = (f - F_END) / FPS;
    const size = 266 + (232 - 266) * progress(local, 0, 1.08, 'settle');
    const angle = SPIN.a0 * Math.exp(-local / SPIN.tau);
    const omega = angle / SPIN.tau; // deg/s
    drawCMark(g, { cx: 960.5, cy: 540, size, angle: angle < 0.01 ? 0 : angle, stops: spinStops(omega / FPS) });
  },

  unmount() {
    layer = null; icons = null; scratch = null; spunStops.clear();
  },
};
