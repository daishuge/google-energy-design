/**
 * 06-teal-agentic — video window 21.400-27.800 s (Teal Agentic mode; set pieces SP11, SP12, SP13).
 *
 * Shots (true video time t = frame / 60; every boundary is a hard cut on motion):
 *   S1 21.400-22.483 (f1284-1349)  Liquid mint pill blob: 220 px circle stretches to 692x322 (333 ms),
 *                                  creeps, then a spring pulse 716->962->871 (omega 22, zeta 0.30) and a
 *                                  linear creep to 940x441. A cyan sheen (per-frame fitted field) runs
 *                                  lower-right cap -> under -> left cap -> top -> right cap; from 22.0 the
 *                                  right part smears into a soft time-blur of the swelling blob.
 *   S2 22.500-23.567 (f1350-1414)  Geometric dot column (size x0.88, gap x0.93 per step down). Camera dives
 *                                  (fitted per-frame zoom + downward pan, ~x3.1). Each dot "activates" on a
 *                                  ~6-8 frame cadence: stretches to aspect 2.12 and tints mint -> cyan.
 *   S3 23.583-24.500 (f1415-1470)  Phone bottom on the teal halftone: glowing wallpaper, 4 dock discs,
 *                                  "Ask C" prompt pill pops (content 0.34 -> 1, width 320 -> 830), frame
 *                                  slides down 131 px (exponential, tau ~200 ms).
 *   S4 24.517-25.050 (f1471-1503)  Agent task card push-in 0.78 -> 1.0; split progress advances linearly.
 *   S5 25.067-25.600 (f1504-1536)  Round watch zooms out 638 -> 523 px; content scrolls the action chip to
 *                                  centre (tau ~140 ms); reply discs rise in.
 *   S6 25.617-26.683 (f1537-1601)  Phone mosaic pull-back x0.81; "Crafting your itinerary..." 14 -> 31 %;
 *                                  glossy loader cookie -> rounded square (100 ms, +40 deg) -> pebble.
 *   S7 26.700-27.783 (f1602-1667)  Five-phone row settles; 43 -> 57 %; pebble -> clover, idle spin 20 deg/s;
 *                                  mini task card grows out of the camera hole; chat thread + keyboard.
 *
 * Neutral substitutions: "Ask Gemini" -> "Ask C"; Expedia -> "Trailhead" (monogram badge);
 * Gemini spark badge -> C mark; watch star -> energy.js spark; the named contact -> "Maya Chen" (initials);
 * G in search pills -> C mark; product icons -> generic Material Symbols; "RCS Message" -> "Message".
 *
 * update(t) is pure in t: canvas pixels, DOM text and styles are derived from t only.
 *
 * Colour basis: BT.709 (compare.py frames). Every literal was first tuned on BT.601 frames and then
 * converted with tools/fix709.py (foundation v2); the S1/S2 backgrounds were re-measured on BT.709 frames.
 */
import {
  clamp, lerp, smoothstep, mix, keyframes, cubicBezier, springStep,
  sparkSVG, cMarkSVG, loadIcon,
} from '/assets/energy/energy.js';

const T0 = 21.4;
const T1 = 27.8;

// Shot start frames (60 fps). A shot runs until the next start.
const F = { s1: 1284, s2: 1350, s3: 1415, s4: 1471, s5: 1504, s6: 1537, s7: 1602, end: 1669 };
const SHOT_KEYS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7'];

/* ======================================================================
 * Helpers
 * ==================================================================== */

/** Monotone cubic (Fritsch-Carlson) interpolation through measured samples; clamps at the ends. */
function mono(pts) {
  const n = pts.length, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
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

/** Create an element. style: object of CSS props; html: innerHTML string. */
function E(tag, cls, parent, style, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (style) for (const k in style) { if (k.startsWith('--')) e.style.setProperty(k, style[k]); else e.style[k] = style[k]; }
  if (html != null) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}
const px = (v) => `${v}px`;
/** Top of a line box whose baseline must sit at y (Google Sans Flex typo metrics: asc .966, desc .286). */
const topFor = (fontSize, lineHeight, baselineY) => baselineY - (lineHeight / 2 + 0.34 * fontSize);
/** Text node positioned by its first baseline. */
function T(parent, text, x, baseline, size, o = {}) {
  const lh = o.lh ?? Math.round(size * 1.3);
  const st = { left: px(x), top: px(topFor(size, lh, baseline)), fontSize: px(size), lineHeight: px(lh), fontWeight: String(o.w ?? 400), color: o.color ?? '#DCEFEC' };
  if (o.align === 'center') { st.left = px(x - 1000); st.width = '2000px'; st.textAlign = 'center'; }
  if (o.align === 'right') { st.left = px(x - 2000); st.width = '2000px'; st.textAlign = 'right'; }
  if (o.ls) st.letterSpacing = px(o.ls);
  if (o.blur) st.filter = `blur(${o.blur}px)`;
  if (o.opacity != null) st.opacity = String(o.opacity);
  return E('div', 'ta-txt', parent, st, text);
}

/** Offscreen canvas matching a stage canvas record (same backing size and transform). */
function matchOffscreen(off, rec) {
  if (off.width !== rec.canvas.width || off.height !== rec.canvas.height) { off.width = rec.canvas.width; off.height = rec.canvas.height; }
  const g = off.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, off.width, off.height);
  g.setTransform(rec.canvas.width / rec.w, 0, 0, rec.canvas.height / rec.h, 0, 0);
  return g;
}

/** Stadium (full pill) path centred at cx,cy. */
function stadium(g, cx, cy, w, h) {
  const r = Math.min(w, h) / 2;
  g.beginPath();
  g.roundRect(cx - w / 2, cy - h / 2, w, h, r);
}

/* Polar organic shape with an independent phase per harmonic (E3 morph loader).
   r(th) = R (1 + sum a_n cos(n (th - p_n))), th clockwise on screen, 0 = 3 o'clock. */
function polarPath(cx, cy, R, c, N = 160) {
  const pts = [];
  for (let i = 0; i < N; i++) {
    const th = (i / N) * Math.PI * 2;
    let r = 1;
    for (const n of [2, 4, 8, 10]) {
      const a = c['a' + n] || 0;
      if (a) r += a * Math.cos(n * (th - ((c['p' + n] || 0) * Math.PI) / 180));
    }
    pts.push([cx + R * r * Math.cos(th), cy + R * r * Math.sin(th)]);
  }
  let d = `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
    d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(2)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(2)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(2)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d + 'Z';
}
/**
 * Lit inner screen edge (rim + two soft glows), fading in toward the bottom, rendered once into a
 * canvas: scaling a static canvas with the camera is far cheaper than re-rastering inset box-shadows.
 */
function edgeGlowCanvas(w, h, r, k = 1.25) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext('2d');
  g.scale(k, k);
  const rr = () => { g.beginPath(); g.roundRect(0, 0, w, h, r); };
  g.save(); rr(); g.clip();
  for (const [lw, blur, col] of [[80, 24, 'rgba(51,158,151,0.32)'], [22, 6, 'rgba(100,213,206,0.55)'], [3, 0, 'rgba(142,230,226,0.75)']]) {
    g.filter = blur ? `blur(${blur}px)` : 'none';
    g.lineWidth = lw; g.strokeStyle = col; rr(); g.stroke();
  }
  g.restore();
  g.filter = 'none';
  const m = g.createLinearGradient(0, 0, 0, h);
  m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.3, 'rgba(0,0,0,0)'); m.addColorStop(0.6, 'rgba(0,0,0,0.45)'); m.addColorStop(0.88, '#000'); m.addColorStop(1, '#000');
  g.globalCompositeOperation = 'destination-in';
  g.fillStyle = m; g.fillRect(0, 0, w, h);
  return c;
}

/**
 * Morph loader svg: smooth radial fill, a crisp 3-4 px bright rim all round (film 25.617 top #1EF0E2 over an
 * interior of #0FBDAF; 27.783 #22D3C8), a faint fine dotted halo, and a trailing ghost copy used during the fast
 * morph spins (the film shows motion blur / doubling there). Returns {svg, path, rims, ghost, halo}.
 */
function shapeSVG(parent, id) {
  const svg = E('div', '', parent, null, `<svg class="ta-shape" width="1920" height="1080" viewBox="0 0 1920 1080" aria-hidden="true">
    <defs><radialGradient id="${id}" cx="0.5" cy="0.45" r="0.56">
      <stop offset="0" stop-color="#19E0D8"/><stop offset="0.42" stop-color="#11D3C9"/><stop offset="0.68" stop-color="#12C5B7"/>
      <stop offset="0.88" stop-color="#0FB8AB"/><stop offset="1" stop-color="#0FB4A8"/></radialGradient>
      <linearGradient id="${id}-rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1EEEE2"/><stop offset="1" stop-color="#25E9E2"/></linearGradient>
      <pattern id="${id}-dots" width="4.5" height="4.5" patternUnits="userSpaceOnUse"><circle cx="2.25" cy="2.25" r="0.9" fill="#54D8D0"/></pattern>
      <clipPath id="${id}-clip"><path class="ta-clip" d=""/></clipPath>
      <filter id="${id}-soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.2"/></filter>
      <filter id="${id}-smear" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>
    </defs>
    <path class="ta-halo" fill="none" stroke="url(#${id}-dots)" stroke-width="12" opacity="0.12" d=""/>
    <path class="ta-ghost" fill="url(#${id})" opacity="0" filter="url(#${id}-smear)" d=""/>
    <path class="ta-fill" fill="url(#${id})" d=""/>
    <g clip-path="url(#${id}-clip)">
      <path class="ta-rim2" fill="none" stroke="#1FE6DC" stroke-width="16" opacity="0.55" filter="url(#${id}-soft)" d=""/>
      <path class="ta-rim" fill="none" stroke="url(#${id}-rim)" stroke-width="6" stroke-linejoin="round" d=""/>
    </g></svg>`).firstElementChild;
  return { svg, path: svg.querySelector('.ta-fill'), rims: [...svg.querySelectorAll('.ta-rim, .ta-rim2, .ta-clip')], ghost: svg.querySelector('.ta-ghost'), halo: svg.querySelector('.ta-halo') };
}

/* ======================================================================
 * Measured timelines (video seconds)
 * ==================================================================== */

// S1 blob
const EZ_W = cubicBezier(0.2, 0.1, 0.05, 1.0);   // width stretch 220 -> 692 (fit rms 0.009)
const EZ_H = cubicBezier(0.35, 0.05, 0.1, 1.0);  // height 220 -> 320
const BLOB_SPRING = { omega: 22, zeta: 0.30 };    // pulse: peak 0.150 s, trough 0.299 s after release (measured 0.150 / 0.283)
// Inner cyan sheen, fitted per frame on BT.709 frames 1284-1349 (work/scenes/06-teal-agentic/s1_fit2.py,
// 3-frame smoothed): w = A exp(-|dphi / sig|^3) exp(-(d / s)^2), where phi is the smoothed outward-normal angle
// (0 = right, 90 = down; unwrapped; softplus-clamped cap centre so the field has no seam), dphi = phi - c (sig = sigL below c, sigR
// above), d = distance inside the edge in px. w = 1 is B 232 over the body's B 164. The light starts on the
// lower-right cap, runs under the blob to the left cap, over the top edge and ends on the right cap.
// From frame 1322 the ghost smear spoils the global fit, so those rows are set from the right-cap row (y 540) and
// top column (x 1150) profiles and the per-sector p95 of B - G. Columns: frame, A, c, sigL, sigR, s.
const SHEEN = [[1284, 0.36, -36, 95, 106, 73], [1286, 0.51, -1, 93, 84, 74], [1288, 0.65, 45, 101, 56, 76], [1290, 0.60, 74, 85, 75, 75],
  [1292, 0.69, 117, 65, 87, 78], [1294, 0.92, 117, 30, 114, 87], [1296, 1.06, 123, 32, 121, 95], [1298, 1.11, 140, 45, 112, 101],
  [1300, 1.14, 177, 76, 82, 103], [1302, 1.13, 226, 116, 40, 102], [1304, 1.11, 241, 127, 27, 100], [1306, 1.08, 247, 126, 23, 96],
  [1308, 1.04, 252, 124, 19, 92], [1310, 0.99, 252, 115, 21, 89], [1312, 0.97, 244, 98, 34, 91], [1314, 0.89, 232, 74, 63, 93],
  [1316, 0.79, 237, 67, 80, 93], [1318, 0.74, 256, 74, 82, 91], [1320, 0.69, 281, 86, 73, 91], [1322, 0.67, 292, 88, 65, 95],
  [1324, 0.82, 288, 85, 65, 95], [1326, 0.91, 298, 82, 70, 97], [1328, 1.01, 310, 80, 75, 100], [1330, 1.05, 315, 88, 72, 100],
  [1332, 1.11, 336, 89, 76, 102], [1334, 1.16, 344, 91, 82, 103], [1336, 1.22, 352, 93, 89, 104], [1338, 1.28, 345, 95, 95, 105],
  [1340, 1.35, 345, 95, 95, 105], [1342, 1.35, 345, 95, 95, 106], [1344, 1.38, 345, 95, 95, 108], [1346, 1.40, 345, 95, 95, 110],
  [1348, 1.42, 345, 95, 95, 110], [1349, 1.42, 345, 95, 95, 110]];
function sheenAt(t) {
  const f = clamp(t * 60, SHEEN[0][0], SHEEN[SHEEN.length - 1][0]);
  let i = 0;
  while (i < SHEEN.length - 2 && f > SHEEN[i + 1][0]) i++;
  const a = SHEEN[i], b = SHEEN[i + 1], u = (f - a[0]) / (b[0] - a[0]);
  return a.map((v, k) => lerp(v, b[k], u));
}
const BODY = '#00B5A4'; // film body median (0,181,163-165) at 21.58-22.48 (BT.709)
const SHEEN_RGB = [1, 203, 242]; // drawn at alpha w / 1.15: B 164 -> 232 and G 181 -> 200 at w = 1
const SHEEN_DS = 4; // the sheen field is smooth: computed on a 4x coarser grid, upscaled bilinearly
// Ghost smear (22.0-22.483), measured on frames 1320-1349 (s1_ghost.py): the right part of the blob turns into a
// time-blur of the blob swelling about a point inside its right cap (top edge lifted ~26 px at x 1200, bottom
// ~16 px, right end +32 px at G>40 but 17 px short at G>150, i.e. a 50-60 px ramp). The crossfade seam slides
// right as the left part settles back to a crisp edge.
const ghostGain = (t) => smoothstep(21.98, 22.08, t);
const ghostBlur = mono([[21.98, 3], [22.1, 6], [22.483, 10]]);
const ghostScale = mono([[21.98, 0], [22.033, 0.035], [22.1, 0.058], [22.333, 0.086], [22.483, 0.105]]);
// swell pivot height (cy + py h): at the bottom edge early (only the top lifts), rising to cy + 0.15 h by the cut
const ghostPivotY = mono([[21.98, 0.5], [22.2, 0.45], [22.333, 0.36], [22.483, 0.15]]);
// crossfade mask from cx - a w to cx + b w: nearly the whole top early, the right ~45 % late
const ghostSeamA = mono([[21.98, 0.7], [22.1, 0.62], [22.333, 0.25], [22.483, 0.17]]);
const ghostSeamB = mono([[21.98, 0], [22.1, 0.02], [22.333, 0.24], [22.483, 0.26]]);
// BT.709 background keyframes, measured on compare.py (BT.709) frames 1284-1349 (dark-pixel medians).
const s1Bg = (t) => keyframes(t - T0, [[0, '#000406'], [0.05, '#000A0D'], [0.1, '#000E14'], [0.18, '#000F15'], [0.5, '#000F15'], [0.55, '#000E12'], [0.6, '#000D11'], [0.95, '#000D11'], [1.08, '#000C10']]);

// S2 dive camera: per-frame zoom rate and pan fitted to the tracked dots (work/build-notes/06/fitcam.py).
const CAM_KT = [22.5, 22.517, 22.55, 22.62, 22.7, 22.85, 23.0, 23.1, 23.2, 23.3, 23.4, 23.45, 23.5, 23.567];
const CAM_RATE = [1.02418, 1.02945, 1.05067, 1.05307, 1.02816, 1.01738, 1.01331, 1.00687, 1.01084, 1.00466, 1.00563, 1.00543, 1.01813, 1.005];
const CAM_TY = [-2.9, -3.53, -6.0, -0.41, 0.93, 6.73, 12.25, 18.46, 23.73, 33.85, 47.61, 55.78, 76.43, 101.0];
// World column at 22.500 (index j, centre y, diameter); j grows downward, dots shrink x0.880 and gaps x0.930.
const COL = (() => {
  const out = [], h0 = 60.884, q = 0.88034, g0 = 104.555, gq = 0.92987, y0 = 127;
  for (let j = -16; j <= 22; j++) {
    let y = y0;
    if (j > 0) for (let k = 0; k < j; k++) y += g0 * gq ** k;
    if (j < 0) for (let k = j; k < 0; k++) y -= g0 * gq ** k;
    out.push({ j, y, h: h0 * q ** j });
  }
  return out;
})();
// Activation start frame (video frame) per world index, read from the tracks (aspect 1.0 crossing).
const ACT = { 14: 1312, 13: 1318, 12: 1323, 11: 1326, 10: 1330, 9: 1334, 8: 1343, 7: 1349.5, 6: 1357.7, 5: 1365.9, 4: 1373.9, 3: 1383.9, 2: 1389.7, 1: 1395.8, 0: 1401.7, '-1': 1407.7, '-2': 1413.7, '-3': 1419.7 };
// Decay [start, length] in frames after the activation start. The film returns the lowest dots (below the lens) to
// mint circles sooner: at 22.500 j = 12/13 are already mint and j = 11 is a third lit (blobs at y949/994/1039).
const DECAY = { 13: [12, 14], 12: [12, 14], 11: [15, 14], 10: [18.5, 14] };
// The film's dive is a 3D dolly: near (top) dots outgrow the geometric column at the end. Extra size for j <= 1
// is near * 0.4^(j + 1): +17 % for j = -1, +7 % for j = 0 (dot heights at 23.40-23.567).
const s2Near = mono([[23.25, 0], [23.35, 0.1], [23.4, 0.17], [23.567, 0.17]]);
const MINT = '#01B5A1', CYAN = '#00D4FE';

// S3 phone bottom
const s3Bottom = mono([[23.583, 690], [23.6, 708], [23.617, 720], [23.633, 729], [23.65, 737], [23.683, 749], [23.733, 763], [23.783, 774], [23.867, 788], [23.95, 798], [24.117, 811], [24.2, 816], [24.283, 818], [24.5, 821]]);
const s3DockY = mono([[23.583, 250], [23.6, 269], [23.617, 281], [23.633, 290], [23.65, 298], [23.667, 304], [23.683, 310], [23.7, 315], [23.717, 320], [23.733, 325], [23.75, 329], [23.767, 333], [23.783, 338], [23.867, 356], [23.95, 372], [24.117, 392], [24.2, 398], [24.283, 402], [24.5, 408]]);
const s3DockS = mono([[23.583, 0.966], [23.783, 0.968], [23.867, 0.973], [23.95, 0.982], [24.117, 0.99], [24.2, 0.993], [24.283, 0.996], [24.5, 1]]);
const s3Content = mono([[23.583, 0.34], [23.6, 0.51], [23.617, 0.66], [23.633, 0.74], [23.65, 0.785], [23.667, 0.82], [23.683, 0.845], [23.717, 0.89], [23.75, 0.92], [23.817, 0.95], [23.917, 0.98], [24.2, 1.0], [24.5, 1.0]]);
const s3PillW = mono([[23.583, 310], [23.6, 440], [23.617, 542], [23.633, 612], [23.65, 644], [23.667, 684], [23.683, 694], [23.717, 724], [23.75, 748], [23.817, 768], [23.917, 800], [24.2, 826], [24.5, 830]]);
const s3PillH = mono([[23.583, 196], [23.617, 204], [23.683, 200], [24.2, 192], [24.5, 192]]);
const s3PillOff = mono([[23.583, 164], [23.617, 176], [23.65, 183], [23.683, 187], [23.75, 192], [23.817, 194], [23.917, 197], [24.2, 198], [24.5, 198]]);
const s3Glow = mono([[23.583, 0.15], [23.65, 0.45], [23.75, 0.62], [24.0, 0.86], [24.2, 1], [24.5, 1]]);
// dock discs are near full brightness 2-3 frames after the cut (ring #268379 at 23.617, #2A9489 at 23.733)
const s3DiscLum = mono([[23.583, 0.81], [23.617, 0.835], [23.65, 0.855], [23.733, 0.925], [23.95, 0.97], [24.2, 1], [24.5, 1]]);
const s3GlowB = mono([[23.583, 0.05], [23.65, 0.22], [23.75, 0.5], [23.9, 0.8], [24.1, 0.95], [24.25, 1], [24.5, 0.88]]);
const s3HomeOff = mono([[23.583, 70], [23.75, 70], [23.817, 66], [23.917, 57], [24.0, 50], [24.2, 40], [24.5, 36]]);

// S4 task card push-in (scale about (960,560)) and linear progress split (card px)
const s4Scale = mono([[24.517, 0.775], [24.55, 0.8], [24.62, 0.86], [24.75, 0.93], [24.88, 0.976], [24.983, 1.0], [25.067, 1.006]]);
const s4Split = (t) => 90 + 750 * (t - 24.517);
// thick bar right end (card px): ~150 px short of the card end at the cut, a thin line continues to its right;
// it reaches the end by ~24.65 (screen x 1135/1154/1174/1232/1291 at 24.517/.533/.55/.60/.65)
const s4Right = mono([[24.517, 638], [24.533, 658], [24.55, 680], [24.6, 734], [24.65, 786]]);

// S5 watch
const s5D = mono([[25.067, 638], [25.1, 621], [25.167, 597], [25.233, 579], [25.3, 564], [25.4, 548], [25.5, 534], [25.6, 523], [25.617, 521]]);
const s5Lens = mono([[25.067, 1], [25.3, 1], [25.4, 0.6], [25.5, 0.3], [25.617, 0.15]]);
const s5SparkY = mono([[25.067, 203], [25.1, 179], [25.15, 127], [25.2, 91], [25.25, 63], [25.3, 43], [25.35, 31], [25.4, 19], [25.45, 11], [25.5, 5], [25.55, 3], [25.617, 2]]);

// S6 mosaic camera (centre screen width 824 -> 666 at y = 540), loader and counter
// extra zoom of the four side phones relative to the centre column (they are nearer the camera)
const s6Parallax = mono([[25.617, 0.148], [25.65, 0.102], [25.75, 0.07], [25.817, 0.0575], [26.0, 0.025], [26.2, 0.005], [26.45, 0], [26.7, 0]]);
const s6Width = mono([[25.617, 824], [25.683, 782], [25.817, 746], [26.017, 719], [26.217, 702], [26.483, 682], [26.683, 666], [26.7, 664]]);
// S7 row camera (centre screen width 522 -> 421, scale about (960, 540))
// (re-measured from the gutter pitch between the inner phones: the row keeps drifting out after 27.3 s)
const s7Width = mono([[26.7, 514], [26.75, 486], [26.8, 467], [26.9, 451], [27.0, 444], [27.283, 432.5], [27.75, 422], [27.8, 421]]);
// Counter: first frame (local f60 index k, video frame 1277+k) showing each value; digits swap hard.
const PCT6 = [[260, 14], [263, 15], [267, 16], [271, 17], [274, 18], [278, 19], [282, 20], [286, 21], [289, 22], [293, 23], [297, 24], [301, 25], [304, 26], [308, 27], [312, 28], [316, 29], [319, 30], [323, 31]];
const PCT7 = [[325, 43], [328, 44], [331, 45], [336, 46], [340, 47], [345, 48], [350, 49], [354, 50], [359, 51], [364, 52], [369, 53], [373, 54], [378, 55], [383, 56], [388, 57]];
const pctAt = (table, t) => {
  const k = Math.round(t * 60) - 1277;
  let v = table[0][1];
  for (const [kk, vv] of table) if (k >= kk) v = vv;
  return v;
};

/* ======================================================================
 * Module state (created in mount)
 * ==================================================================== */
let root = null, shots = null, fx = null, ht = null, sheenCv = null, ghostCv = null, blobCv = null, sheenLo = null, sheenImg = null;
let camS = null, camT = null; // S2 per-frame cumulative scale / translate
let s3 = null, s4 = null, s5 = null, s6 = null, s7 = null;
let icons = null;

/* ======================================================================
 * Builders
 * ==================================================================== */

const ICON_NAMES = ['call_fill', 'chat_bubble_fill', 'public', 'photo_camera_fill', 'mic', 'sentiment_satisfied', 'keyboard', 'arrow_back',
  'videocam_fill', 'more_vert', 'send_fill', 'add_circle', 'backspace', 'shift', 'keyboard_return', 'keyboard_arrow_down', 'language',
  'signal_cellular_alt', 'wifi', 'image_search', 'add', 'mic_w300'];
const ico = (name, size, color, parent, x, y, extra = {}) => {
  const e = E('div', 'ta-ico', parent, { left: px(x - size / 2), top: px(y - size / 2), width: px(size), height: px(size), color, '--ge-icon-size': px(size), ...extra }, icons[name]);
  return e;
};

function buildS3(host) {
  const el = {};
  el.phone = E('div', 's3-phone', host);
  el.screen = E('div', 's3-screen', el.phone);
  el.glowL = E('div', 's3-glow s3-glowL', el.screen);
  el.glowR = E('div', 's3-glow s3-glowR', el.screen);
  el.glowB = E('div', 's3-glowB', el.screen);
  E('div', 's3-screen-rim', el.screen);
  el.discs = ['call_fill', 'chat_bubble_fill', 'public', 'photo_camera_fill'].map((n) => E('div', 's3-disc', host, null, icons[n]));
  el.pill = E('div', 's3-pill', host);
  el.pillBg = E('div', 's3-pill-bg', el.pill);
  el.rim = E('div', 's3-pill-rim', el.pill);
  el.content = E('div', 's3-pill-content', el.pill);
  E('div', 's3-plus', el.content);
  E('div', 's3-text', el.content, { top: px(topFor(50, 50, 17.9)) }, 'Ask C');
  E('div', 's3-micdisc', el.content);
  E('div', 's3-mic', el.content, null, icons.mic_w300); // outlined, light weight (film: thin ~3 px stroke)
  const wave = E('div', 's3-wave', el.content);
  // five generic level bars (the film's three-bar live-voice glyph is a product cue; final-gate pass)
  [[301, 14], [309.5, 28], [318.5, 44], [327.5, 24], [336, 12]].forEach(([x, hh]) => E('i', '', wave, { left: px(x - 1.6), top: px(-hh / 2), height: px(hh) }));
  el.home = E('div', 's3-home', host);
  return el;
}

/** Agent task card (824x425 card px). Returns refs for the animated parts. */
function buildCard(parent, mini = false) {
  const card = E('div', mini ? 'ta-card ta-card--mini' : 'ta-card', parent);
  if (!mini) {
    // soft-edged glass body lit from below (no rim on the top or sides), inner edge glow, halftone spill below
    E('div', 'ta-card-bg', card);
    E('div', 'ta-card-edge', card);
    E('div', 'ta-card-halo', card);
  } else card.style.background = 'radial-gradient(80% 90% at 50% 96%, #3A6D70 0%, #2A4E50 32%, #203B3C 55%, #182F2E 78%, #132626 100%)';
  E('div', 'ta-card-line', card);
  const app = E('div', 'ta-badge ta-badge--app', card, null, cMarkSVG({ size: 50, title: 'C' }));
  app.firstElementChild.style.display = 'block';
  E('div', 'ta-badge ta-badge--brand', card, null, 'T');
  E('div', 'ta-title', card, { top: px(topFor(29, 29, 90)) }, 'Preparing your trip in Trailhead');
  E('div', 'ta-body', card, { top: px(topFor(30, 43, 138)) }, 'Searching for snowshoe guides<br>in Fairbanks...');
  const thin = E('div', 'ta-thin', card);
  const thick = E('div', 'ta-thick', card);
  const thin2 = E('div', 'ta-thin ta-thin--r', card);
  E('div', 'ta-btn', card, { left: '39px', width: '354px' }, 'Stop task');
  E('div', 'ta-btn', card, { left: '429px', width: '356px' }, 'View progress');
  return { card, thin, thick, thin2 };
}
/** Split progress: thin bar to `split`, gap, thick bar to `right`, and (while right < 786) gap + thin bar to 786. */
function setSplit(c, split, right = 786) {
  const s = clamp(split, 44, 760), r = clamp(right, s + 40, 786);
  c.thin.style.width = px(s - 42);
  c.thick.style.left = px(s + 27);
  c.thick.style.width = px(Math.max(13, r - s - 27));
  const r2 = r + 27;
  c.thin2.style.display = r2 < 780 ? '' : 'none';
  c.thin2.style.left = px(r2);
  c.thin2.style.width = px(Math.max(0, 786 - r2));
}

function buildS4(host) {
  // push-in pivot measured at y ~475 (the title top moves only 12 px while the scale goes 0.78 -> 1)
  const wrap = E('div', 'ta-abs', host, { left: '548px', top: '320px', width: '824px', height: '425px', transformOrigin: '412px 155px' });
  const c = buildCard(wrap);
  return { wrap, c };
}

function buildS5(host) {
  const el = {};
  el.watch = E('div', 's5-watch', host);
  el.content = E('div', 's5-content', el.watch);
  const C = el.content;
  E('div', 's5-kim', C, { top: px(topFor(38, 50, -399)) }, 'Kim');
  const b = E('div', 's5-bubble', C);
  E('div', 's5-btext', b, { top: px(topFor(46, 52.5, 67)) }, 'Awesome. I called<br>and made us a<br>reservation. I’ll see<br>you then!');
  const chip = E('div', 's5-chip', C);
  E('div', 's5-chip-dots', chip);
  // chip children are positioned relative to the spark origin (79, 102) inside the chip
  const inner = E('div', 'ta-abs', chip, { left: '79px', top: '102px' });
  E('div', 's5-spark', inner, null, sparkSVG({ size: 58, short: 0.78, valley: 0.3 }));
  E('div', 's5-ctitle', inner, { top: px(topFor(44, 51, -37)) }, 'Add flight to<br>Fairbanks (FAI)');
  E('div', 's5-csub', inner, { top: px(topFor(38, 40, 68)) }, 'Sun 11:30AM');
  [['sentiment_satisfied', 60], ['mic', 208], ['keyboard', 357]].forEach(([n, x]) => E('div', 's5-reply', C, { left: px(x), top: '224px' }, icons[n]));
  el.lens = E('div', 's5-lens', el.watch);
  // curved dim time + scroll indicator, fixed to the watch (drawn in a 629-unit svg, scaled with d)
  el.fixed = E('div', 'ta-abs', el.watch, { left: '0', top: '0', width: '629px', height: '629px', transformOrigin: '0 0' }, `
    <svg width="629" height="629" viewBox="0 0 629 629" aria-hidden="true" style="position:absolute;left:0;top:0;overflow:visible">
      <defs><path id="ta-watch-arc" d="M 214 40 A 300 300 0 0 1 415 40"/></defs>
      <text font-size="18" font-weight="500" fill="#123C38" style="font-family:var(--ge-font-sans)"><textPath href="#ta-watch-arc" startOffset="50%" text-anchor="middle">11:23AM</textPath></text>
      <path d="M 597 238 A 300 300 0 0 1 606 284" stroke="#214644" stroke-width="7" stroke-linecap="round" fill="none"/>
      <path d="M 606 342 A 300 300 0 0 1 597 390" stroke="#214644" stroke-width="7" stroke-linecap="round" fill="none"/>
    </svg>`);
  el.thumb = E('div', 'ta-abs', el.fixed, { left: '598px', width: '12px', height: '38px', borderRadius: '6px', background: '#DAEDEA' });
  return el;
}

/* Phone shell: outer rect (x,y,w,h, r) with a screen inset. Returns {phone, screen}. */
function phoneShell(parent, x, y, w, h, r, inset, sr, screenBg) {
  const phone = E('div', 'ta-phone', parent, { left: px(x), top: px(y), width: px(w), height: px(h), borderRadius: px(r) });
  const screen = E('div', 'ta-screen', phone, { left: px(inset[3]), top: px(inset[0]), right: px(inset[1]), bottom: px(inset[2]), borderRadius: px(sr), background: screenBg });
  return { phone, screen };
}

/** Status bar icons (signal, wifi, battery) right-aligned ending at xEnd, centred on y. */
function statusIcons(parent, xEnd, y, s) {
  ico('signal_cellular_alt', 26 * s, '#F1FEFE', parent, xEnd - 75 * s, y);
  ico('wifi', 26 * s, '#F1FEFE', parent, xEnd - 44 * s, y);
  E('div', 'ta-battery', parent, { left: px(xEnd - 28 * s), top: px(y - 7.5 * s), width: px(28 * s), height: px(15 * s), borderRadius: px(5 * s) });
}

function buildS6(host) {
  const cam = E('div', 'ta-cam', host, { transformOrigin: '960px 555px' });
  // centre phone (screen 628..1295 at the end frame; its corners are off-frame)
  const C = phoneShell(cam, 605, -320, 710, 1720, 120, [23, 23, 23, 23], 100, 'linear-gradient(180deg, #091717 0%, #0A1919 20%, #102826 45%, #102826 60%, #0D2220 80%, #0A1C1B 100%)');
  T(cam, 'Crafting your<br>itinerary...', 963, 297, 54.5, { w: 500, lh: 65, color: '#C4DBD8', align: 'center' });
  // film: visible tracking and a clear gap before the % sign ('23 % complete', 270 px wide at 26.2)
  const pct = T(cam, '14% complete', 956, 448, 34, { color: '#9AAFAC', align: 'center', ls: 2.75 });
  const shape = shapeSVG(host, 'ta-gloss6'); // screen space: the loader keyframes are measured on screen
  // TL: dock + running prompt pill
  const sides = [];
  const TL = phoneShell(cam, -400, -500, 920, 1017, 108, [20, 20, 20, 20], 88, 'radial-gradient(28% 10% at 52% 96%, rgba(34,103,101,.55) 0%, rgba(34,103,101,0) 100%), linear-gradient(180deg, #010B12 0%, #010B12 48%, #00252B 63%, #002022 74%, #00191D 86%, #002628 96%, #022929 100%)');
  const tlS = TL.screen; // screen origin at (-380, -480)
  const o = (x, y) => [x + 380, y + 480];
  ['chat_bubble_fill', 'public', 'photo_camera_fill'].forEach((n, i) => {
    const [cx, cy] = o(92 + 155 * i, 235);
    E('div', 'ta-dockdisc', tlS, { left: px(cx - 48.5), top: px(cy - 48.5), width: '97px', height: '97px', '--ge-icon-size': '50px' }, icons[n]);
  });
  { const [x0, y0] = o(-320, 316); E('div', 'ta-runpill', tlS, { left: px(x0), top: px(y0), width: '760px', height: '118px' }); }
  { const [x, y] = o(181, 383); T(tlS, 'Estimating task...', x, y, 27, { color: '#CDE3E0', align: 'right' }); }
  { const [x, y] = o(354, 374); E('div', 'ta-stopdisc', tlS, { left: px(x - 46), top: px(y - 46), width: '92px', height: '92px' }); E('div', 'ta-stopsq', tlS, { left: px(x - 12.5), top: px(y - 12.5), width: '25px', height: '25px' }); }
  { const [x, y] = o(82, 476); E('div', 'ta-home', tlS, { left: px(x), top: px(y), width: '173px', height: '6px' }); }
  // BL: status bar
  const BL = phoneShell(cam, -400, 598, 920, 900, 108, [17, 20, 20, 20], 88, 'radial-gradient(9% 34% at 100% 26%, rgba(56,105,113,.85) 0%, rgba(56,105,113,0) 100%), linear-gradient(180deg, #0A2E36 0%, #042431 6%, #001420 20%, #000F18 45%, #000F18 100%)');
  { const s = BL.screen, ox = 380, oy = -615; E('div', 'ta-cam-hole', s, { left: px(167 - 22 + ox), top: px(664 - 22 + oy), width: '44px', height: '44px' }); statusIcons(s, 450 + ox, 664 + oy, 1.25); }
  // TR: home screen with white discs and a search pill
  const TR = phoneShell(cam, 1405, -500, 920, 1017, 108, [20, 20, 20, 20], 88, 'linear-gradient(100deg, rgba(0,0,0,0) 0%, rgba(43,122,121,.45) 3%, rgba(0,0,0,0) 10%, rgba(0,0,0,0) 38%, rgba(24,93,96,.3) 52%, rgba(0,0,0,0) 62%, rgba(19,96,97,.45) 80%, rgba(0,0,0,0) 94%), linear-gradient(180deg, #01131A 0%, #01131A 45%, #022731 64%, #022A34 80%, #02262D 100%)');
  {
    const s = TR.screen, ox = -1425, oy = 480;
    const glyph = [['call_fill', '#176DDE'], ['chat_bubble_fill', '#257DE8'], ['public', '#148E59']];
    [1520, 1677, 1833].forEach((x, i) => {
      E('div', 'ta-whitedisc', s, { left: px(x - 48.5 + ox), top: px(-8 - 48.5 + oy), width: '97px', height: '97px', opacity: '0.6', filter: 'blur(3px)', background: '#B7C3C2' });
      T(s, ['Store', 'Mail', 'Gallery'][i], x + ox, 86 + oy, 21, { color: '#9DB3B0', align: 'center', blur: 2.4 });
      const d = E('div', 'ta-whitedisc', s, { left: px(x - 48.5 + ox), top: px(235 - 48.5 + oy), width: '97px', height: '97px', color: glyph[i][1], '--ge-icon-size': '52px' }, icons[glyph[i][0]]);
      d.style.color = glyph[i][1];
    });
    E('div', 'ta-abs', s, { left: px(1462 + ox), top: px(323 + oy), width: '600px', height: '70px', borderRadius: '35px', background: '#051816' });
    E('span', 'ge-cmark ge-cmark--mono', s, { position: 'absolute', left: px(1477 + ox), top: px(338 + oy), '--ge-cmark-size': '40px', background: 'linear-gradient(135deg, #D5F7F3 0%, #77CFC9 50%, #25928B 100%)' });
    E('div', 'ta-home', s, { left: px(1670 + ox), top: px(476 + oy), width: '173px', height: '6px' });
  }
  // BR: chat header
  const BR = phoneShell(cam, 1405, 598, 920, 900, 108, [17, 20, 20, 20], 88, 'linear-gradient(180deg, #011C19 0%, #001F1B 100%)');
  {
    const s = BR.screen, ox = -1425, oy = -615;
    T(s, '9:30', 1477 + ox, 678 + oy, 26, { w: 500, color: '#F3FEFD' });
    E('div', 'ta-cam-hole', s, { left: px(1758 - 22 + ox), top: px(668 - 22 + oy), width: '44px', height: '44px' });
    ico('arrow_back', 40, '#E9F6F3', s, 1470 + ox, 750 + oy);
    E('div', 'ta-avatar', s, { left: px(1548 - 32 + ox), top: px(750 - 32 + oy), width: '64px', height: '64px', fontSize: '24px' }, 'MC');
    T(s, 'Maya Chen', 1600 + ox, 762 + oy, 31, { color: '#E4F3F1' });
    ico('call_fill', 36, '#E9F6F3', s, 1890 + ox, 750 + oy);
    E('div', 'ta-abs', s, { left: px(1425 + ox), top: px(806 + oy), width: '700px', height: '600px', borderRadius: '40px 0 0 0', background: '#012622' });
  }
  for (const P of [TL, BL, TR, BR]) sides.push(P.phone);
  return { cam, pct, shape, sides };
}

function buildS7(host) {
  const cam = E('div', 'ta-cam', host, { transformOrigin: '960px 540px' });
  const W = 466, H = 1002, Y = 38;
  const sides = [], glows = [];
  // glow = light-from-below layer (fades after 27.0 s with the lit screen edge)
  const mk = (cx, bg, glow) => {
    const P = phoneShell(cam, cx - W / 2, Y, W, H, 70, [13, 16, 15, 16], 56, bg);
    if (cx !== 960) sides.push(P.phone);
    if (glow) glows.push(E('div', 'ta-abs', P.screen, { inset: '0', background: glow }));
    const edge = edgeGlowCanvas(434, 974, 56);
    Object.assign(edge.style, { position: 'absolute', left: '16px', top: '13px', width: '434px', height: '974px', pointerEvents: 'none' });
    P.phone.appendChild(edge);
    glows.push(edge); // lit screen edge over the content (pre-rendered once: cheap to scale every frame)
    return P;
  };
  const sx = (cx) => cx - W / 2 + 16; // screen origin x in stage px
  const SY = Y + 13;
  const statusBar = (s, cx, chip) => {
    const ox = -sx(cx), oy = -SY;
    T(s, '9:30', cx - 187 + ox, 89 + oy, 17, { w: 500, color: '#F1FEFE' });
    E('div', 'ta-cam-hole', s, { left: px(cx - 17 + ox), top: px(87 - 17 + oy), width: '34px', height: '34px' });
    statusIcons(s, cx + 185 + ox, 87 + oy, 0.95);
    if (chip) return E('div', 'ta-agentchip', s, { left: px(cx - 136 + ox), top: px(72 + oy), width: '52px', height: '30px' }, sparkSVG({ size: 18, fill: '#FFFFFF' }));
    return null;
  };
  const homeBar = (s, cx) => E('div', 'ta-home', s, { left: px(cx - 56 - sx(cx)), top: px(1011 - SY), width: '112px', height: '4px', background: '#D6EFEC' });
  const glowWall = 'radial-gradient(8% 30% at 0% 75%, rgba(54,123,118,.55) 0%, rgba(54,123,118,0) 100%), radial-gradient(8% 30% at 100% 75%, rgba(54,123,118,.55) 0%, rgba(54,123,118,0) 100%), linear-gradient(180deg, #102826 0%, #102826 82%, #133430 100%)';
  const glowWallB = 'radial-gradient(34% 20% at 0% 100%, rgba(133,218,210,.9) 0%, rgba(73,160,150,.45) 45%, rgba(63,141,134,0) 100%), radial-gradient(34% 20% at 100% 100%, rgba(133,218,210,.9) 0%, rgba(73,160,150,.45) 45%, rgba(63,141,134,0) 100%), linear-gradient(180deg, rgba(34,102,96,0) 80%, rgba(34,102,96,.35) 90%, rgba(53,131,124,.6) 100%)';
  const homeWallB = 'radial-gradient(60% 12% at 50% 100%, rgba(53,132,137,.85) 0%, rgba(53,132,137,0) 100%), linear-gradient(180deg, rgba(26,86,90,0) 80%, rgba(26,86,90,.6) 92%, rgba(46,119,125,.85) 100%)';
  const homeWall = 'radial-gradient(30% 56% at 0% 64%, rgba(39,139,139,.95) 0%, rgba(25,109,111,.6) 40%, rgba(25,104,107,0) 100%), radial-gradient(30% 56% at 100% 64%, rgba(11,117,119,.95) 0%, rgba(2,91,93,.6) 40%, rgba(0,85,89,0) 100%), linear-gradient(180deg, #00242C 0%, #021D1F 8%, #001217 45%, #001D27 75%, #002F3B 82%, #0A3A42 100%)';
  const chatWall = 'linear-gradient(180deg, #032623 0%, #012A26 60%, #012A26 100%)';

  // --- chat phone builder (used for phone 1 and phone 4)
  const chatPhone = (cx) => {
    const { screen: s } = mk(cx, chatWall, null);
    const ox = -sx(cx), oy = -SY;
    statusBar(s, cx, false);
    ico('arrow_back', 26, '#E2F2F0', s, cx - 190 + ox, 140 + oy);
    E('div', 'ta-avatar', s, { left: px(cx - 161 + ox), top: px(119 + oy), width: '42px', height: '42px', fontSize: '16px' }, 'MC');
    T(s, 'Maya Chen', cx - 105 + ox, 148 + oy, 24, { color: '#C9E6E2' });
    ico('call_fill', 26, '#E2F2F0', s, cx + 85 + ox, 140 + oy);
    ico('videocam_fill', 28, '#E2F2F0', s, cx + 137 + ox, 140 + oy);
    ico('more_vert', 26, '#E2F2F0', s, cx + 187 + ox, 140 + oy);
    E('div', 'ta-abs', s, { left: px(cx - 217 + ox), top: px(176 + oy), width: '434px', height: '500px', borderRadius: '26px 26px 0 0', background: '#063530' });
    const bin1 = E('div', 'ta-bubble-in', s, { left: px(cx - 208 + ox), top: px(327 + oy), width: '258px', height: '56px' });
    T(bin1, 'Packing! How cold will it be?', 16, 35, 18.5, { color: '#A6C5C0' });
    const bout = E('div', 'ta-bubble-out', s, { left: px(cx - 198 + ox), top: px(397 + oy), width: '402px', height: '86px' });
    T(bout, 'Pack base layers and your heavy coat for sure.<br>Seems like the lights peak at 2AM', 20, 35, 18.5, { lh: 28, color: '#063831' });
    const bin2 = E('div', 'ta-bubble-in', s, { left: px(cx - 208 + ox), top: px(499 + oy), width: '320px', height: '56px' });
    T(bin2, 'Brrr want to shop for gear together?', 16, 34, 18.5, { color: '#A6C5C0' });
    E('div', 'ta-abs', s, { left: px(cx - 208 + ox), top: px(568 + oy), width: '348px', height: '59px', borderRadius: '30px', background: '#011E19' });
    ico('add_circle', 26, '#A6C3BF', s, cx - 182 + ox, 597 + oy);
    E('div', 'ta-abs', s, { left: px(cx - 155 + ox), top: px(584 + oy), width: '1.5px', height: '26px', background: '#B3E4DE' });
    T(s, 'Message', cx - 150 + ox, 604 + oy, 19, { color: '#8AA4A0' });
    E('div', 'ta-abs', s, { left: px(cx + 148 + ox), top: px(567 + oy), width: '60px', height: '60px', borderRadius: '50%', background: '#02BEA9' });
    ico('send_fill', 28, '#023530', s, cx + 178 + ox, 597 + oy);
    // keyboard panel with a glowing top edge
    E('div', 'ta-abs', s, { left: px(cx - 217 + ox), top: px(640 + oy), width: '434px', height: '400px', background: 'radial-gradient(26% 70% at 0% 45%, rgba(57,141,135,.9) 0%, rgba(43,121,117,.45) 45%, rgba(52,149,141,0) 100%), radial-gradient(26% 70% at 100% 45%, rgba(42,130,125,.8) 0%, rgba(33,111,107,.4) 45%, rgba(32,120,116,0) 100%), linear-gradient(180deg, #093530 0%, #011E1A 18%, #032621 60%, #08332F 100%)' });
    glows.push(E('div', 'ta-abs', s, { left: px(cx - 217 + ox), top: px(640 + oy), width: '434px', height: '400px', background: 'radial-gradient(80% 26% at 50% 100%, rgba(46,111,106,.95) 0%, rgba(43,102,98,0) 100%)' }));
    E('div', 'ta-abs', s, { left: px(cx - 214 + ox), top: px(664 + oy), width: '428px', height: '26px', borderRadius: '13px', background: 'radial-gradient(70% 50% at 50% 50%, #81ECE7 0%, rgba(67,214,201,.75) 50%, rgba(68,205,196,0) 100%)', filter: 'blur(3px)' });
    ico('mic', 22, '#C4EAE5', s, cx + 191 + ox, 662 + oy);
    const rows = [['qwertyuiop', 724, cx - 197, 43.3], ['asdfghjkl', 792, cx - 176, 43.3]];
    for (const [keys, y, x0, pitch] of rows) [...keys].forEach((k, i) => {
      const kx = x0 + pitch * i;
      E('div', 'ta-key ta-key--soft', s, { left: px(kx - 19 + ox), top: px(y - 28 + oy), width: '38px', height: '56px', fontSize: '26px' }, k);
    });
    E('div', 'ta-key', s, { left: px(cx - 207 + ox), top: px(860 - 28 + oy), width: '56px', height: '56px', '--ge-icon-size': '26px' }, icons.shift);
    [...'zxcvbnm'].forEach((k, i) => E('div', 'ta-key ta-key--soft', s, { left: px(cx - 132 + 43.3 * i - 19 + ox), top: px(860 - 28 + oy), width: '38px', height: '56px', fontSize: '26px' }, k));
    E('div', 'ta-key', s, { left: px(cx + 152 + ox), top: px(860 - 28 + oy), width: '56px', height: '56px', '--ge-icon-size': '24px' }, icons.backspace);
    E('div', 'ta-key', s, { left: px(cx - 207 + ox), top: px(927 - 28 + oy), width: '64px', height: '56px', fontSize: '19px' }, '?123');
    E('div', 'ta-key', s, { left: px(cx - 136 + ox), top: px(927 - 28 + oy), width: '38px', height: '56px', fontSize: '22px' }, ',');
    E('div', 'ta-key', s, { left: px(cx - 92 + ox), top: px(927 - 28 + oy), width: '44px', height: '56px', '--ge-icon-size': '26px' }, icons.sentiment_satisfied);
    E('div', 'ta-key', s, { left: px(cx - 42 + ox), top: px(927 - 28 + oy), width: '150px', height: '56px' });
    E('div', 'ta-key', s, { left: px(cx + 112 + ox), top: px(927 - 28 + oy), width: '38px', height: '56px', fontSize: '22px' }, '.');
    E('div', 'ta-key', s, { left: px(cx + 154 + ox), top: px(927 - 28 + oy), width: '54px', height: '56px', borderRadius: '28px', '--ge-icon-size': '24px' }, icons.keyboard_return);
    ico('keyboard_arrow_down', 24, '#ACE9E1', s, cx - 155 + ox, 997 + oy);
    ico('language', 22, '#ACE9E1', s, cx + 152 + ox, 997 + oy);
    homeBar(s, cx);
  };

  chatPhone(-80);
  // --- phone 2: home with the mini task card
  const P2 = mk(440, homeWall, homeWallB);
  const p2 = P2.screen;
  const chip2 = statusBar(p2, 440, true);
  const ox2 = -sx(440), oy2 = -SY;
  const cardShell = E('div', 'ta-abs', p2, { left: px(252 + ox2), top: px(124 + oy2), width: '380px', height: '196px', borderRadius: '30px', background: 'linear-gradient(180deg, #0F1E1C 0%, #142D2B 70%, #275555 100%)', boxShadow: 'inset 0 -5px 6px -2px rgba(132,221,223,.95), 0 4px 10px -1px rgba(106,208,214,.6), 0 0 14px 4px rgba(53,132,131,.35)' });
  const cardWrap = E('div', 'ta-abs', p2, { left: px(252 + ox2), top: px(124 + oy2), width: '824px', height: '425px', transformOrigin: '0 0', transform: 'scale(0.461)' });
  const miniCard = buildCard(cardWrap, true);
  ['call_fill', 'chat_bubble_fill', 'public', 'photo_camera_fill'].forEach((n, i) => {
    const x = 290 + 101.7 * i;
    E('div', 'ta-dockdisc', p2, { left: px(x - 31 + ox2), top: px(853 - 31 + oy2), width: '62px', height: '62px', '--ge-icon-size': '32px', background: 'linear-gradient(180deg,#33AD9C,#3AB9A7)', color: '#093631' }, icons[n]);
  });
  E('div', 'ta-abs', p2, { left: px(262 + ox2), top: px(929 + oy2), width: '366px', height: '46px', borderRadius: '23px', background: '#021E1B' });
  E('div', 'ta-abs', p2, { left: px(268 + ox2), top: px(939 + oy2), width: '26px', height: '26px' }, cMarkSVG({ size: 26 }));
  ico('mic', 22, '#BCE2DD', p2, 556 + ox2, 952 + oy2);
  ico('image_search', 22, '#BCE2DD', p2, 600 + ox2, 952 + oy2);
  homeBar(p2, 440);
  // --- phone 3: centre, progress + loader
  const P3 = mk(960, glowWall, glowWallB);
  const p3 = P3.screen, ox3 = -sx(960), oy3 = -SY;
  statusBar(p3, 960, false);
  ico('arrow_back', 26, '#E2F2F0', p3, 775 + ox3, 140 + oy3);
  T(p3, 'Crafting your<br>itinerary...', 960 + ox3, 212 + oy3, 36, { w: 500, lh: 43, color: '#D4EEEA', align: 'center' });
  const pct = T(p3, '43% complete', 957 + ox3, 314 + oy3, 24, { color: '#9AAFAC', align: 'center', ls: 1 });
  const shape = shapeSVG(host, 'ta-gloss7'); // screen space (appended after the camera layer below)
  const add = E('div', 'ta-outline', p3, { left: px(898 + ox3), top: px(835 + oy3), width: '122px', height: '57px', fontSize: '18px', fontWeight: '500' }, 'Add now');
  homeBar(p3, 960);
  // --- phone 4: chat
  chatPhone(1480);
  // --- phone 5: assistant reply (left part visible)
  const P5 = mk(2000, 'linear-gradient(180deg, #00242C 0%, #021D1F 8%, #042B35 30%, #01202B 50%, #01181C 62%, #07363D 85%, #11403F 100%)', 'radial-gradient(70% 14% at 50% 100%, rgba(53,132,137,.85) 0%, rgba(53,132,137,0) 100%), linear-gradient(180deg, rgba(34,93,94,0) 80%, rgba(34,93,94,.8) 100%)');
  const p5 = P5.screen, ox5 = -sx(2000), oy5 = -SY;
  const chip5 = statusBar(p5, 2000, true);
  const reply = T(p5, 'I’m on it. I’ll let you know when it’s<br>ready for you to review. You<br>can close this chat.', 1829 + ox5, 638 + oy5, 18, { lh: 26, color: '#90B1AD' });
  const work = E('div', 'ta-abs', p5, { left: '0', top: '0' });
  E('div', 'ta-badge', work, { left: px(1832 + ox5), top: px(755 + oy5), width: '26px', height: '26px', background: '#FFD200', color: '#1A203C', fontSize: '15px', fontWeight: '700' }, 'T');
  T(work, 'Working on your trip<br>Opening Trailhead', 1878 + ox5, 766 + oy5, 16, { lh: 22, color: '#5B7B78' });
  E('div', 'ta-dockdisc', p5, { left: px(1853 - 31 + ox5), top: px(855 - 31 + oy5), width: '62px', height: '62px', '--ge-icon-size': '32px', background: 'linear-gradient(180deg,#1A5852,#1E625B)', color: '#093631' }, icons.call_fill);
  const ask = E('div', 'ta-abs', p5, { left: px(1828 + ox5), top: px(900 + oy5), width: '360px', height: '92px', borderRadius: '46px', background: '#0A3232', boxShadow: 'inset 0 -10px 16px -6px rgba(76,168,170,.8)' });
  T(ask, 'Ask C', 72, 55, 22, { color: '#CDE3E0' });
  E('div', 'ta-ico', ask, { left: '33px', top: '34px', width: '24px', height: '24px', color: '#E2F2F0', '--ge-icon-size': '24px' }, icons.add);
  homeBar(p5, 2000);
  host.appendChild(shape.svg.parentElement);
  return { cam, pct, shape, cardShell, cardWrap, miniCard, chip2, chip5, reply, work, add, sides, glows };
}

/* ======================================================================
 * Shot renderers
 * ==================================================================== */

function renderS1(t) {
  const g = fx.g, L = t - T0;
  g.fillStyle = s1Bg(t);
  g.fillRect(0, 0, 1920, 1080);
  let w, h;
  if (L < 0.333) w = lerp(220, 692, EZ_W(L / 0.333));
  else if (L < 0.4) w = lerp(692, 716, (L - 0.333) / 0.067);
  else w = 716 + 179.6 * springStep(L - 0.4, BLOB_SPRING) + 44 * clamp((L - 0.683) / 0.4);
  if (L < 0.167) h = lerp(220, 320, EZ_H(L / 0.167));
  else if (L < 0.4) h = lerp(320, 334, (L - 0.167) / 0.233);
  else h = 334 + 84.7 * springStep(L - 0.4, BLOB_SPRING) + 22 * clamp((L - 0.683) / 0.4);
  const cx = 960, cy = 540;
  const k = fx.canvas.width / 1920;
  // A: body + inner sheen (analytic field on a coarse grid, clipped to the crisp body edge)
  const A = matchOffscreen(blobCv, fx);
  A.fillStyle = BODY;
  stadium(A, cx, cy, w, h);
  A.fill();
  const [, amp, c, sL, sR, s] = sheenAt(t);
  const r = h / 2, hx = Math.max(0, w / 2 - r), lam = 0.2 * r;
  // late in the smear the light sits on the right cap and wraps onto the right part of the top and bottom edges
  // only (B - G p95 on the top edge: 3 at x ~1000, 28 at x ~1250), which the angular term alone cannot express
  const kx = smoothstep(22.15, 22.3, t);
  const i0 = Math.max(0, Math.floor((cx - w / 2) / SHEEN_DS) - 1), i1 = Math.min(sheenImg.width, Math.ceil((cx + w / 2) / SHEEN_DS) + 1);
  const j0 = Math.max(0, Math.floor((cy - h / 2) / SHEEN_DS) - 1), j1 = Math.min(sheenImg.height, Math.ceil((cy + h / 2) / SHEEN_DS) + 1);
  const pd = sheenImg.data, W4 = sheenImg.width * 4;
  for (let j = j0; j < j1; j++) {
    const vy = (j + 0.5) * SHEEN_DS - cy;
    for (let i = i0; i < i1; i++) {
      const dx = (i + 0.5) * SHEEN_DS - cx;
      const vx = dx - clamp(dx, -hx, hx);
      const d = Math.max(0, r - Math.hypot(vx, vy));
      // smooth normal direction: softplus clamp (lambda 0.2 r), so there is no seam on the cap centre lines
      const u = (Math.abs(dx) - hx) / lam;
      const vs = Math.sign(dx) * lam * (u > 30 ? u : Math.log1p(Math.exp(u)));
      let dp = ((Math.atan2(vy, vs) * 180) / Math.PI - c) % 360;
      if (dp > 180) dp -= 360; else if (dp < -180) dp += 360;
      const q = Math.abs(dp / (dp < 0 ? sL : sR)), e = d / s;
      let wv = amp * Math.exp(-q * q * q - e * e);
      if (kx > 0) wv *= 1 - kx + kx * smoothstep(cx - 0.25 * w, cx + 0.2 * w, (i + 0.5) * SHEEN_DS);
      const o = j * W4 + i * 4;
      pd[o] = SHEEN_RGB[0]; pd[o + 1] = SHEEN_RGB[1]; pd[o + 2] = SHEEN_RGB[2];
      pd[o + 3] = Math.round(255 * clamp(wv / 1.15));
    }
  }
  sheenLo.getContext('2d').putImageData(sheenImg, 0, 0, i0, j0, i1 - i0, j1 - j0);
  A.save();
  stadium(A, cx, cy, w, h);
  A.clip();
  A.imageSmoothingEnabled = true;
  A.drawImage(sheenLo, i0 + 0.5, j0 + 0.5, i1 - i0 - 1, j1 - j0 - 1, (i0 + 0.5) * SHEEN_DS, (j0 + 0.5) * SHEEN_DS, (i1 - i0 - 1) * SHEEN_DS, (j1 - j0 - 1) * SHEEN_DS);
  A.restore();
  const gain = ghostGain(t);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (gain <= 0) {
    g.drawImage(blobCv, 0, 0);
  } else {
    // ghost smear: a time-blur of the blob swelling about a point inside its right cap. N copies of body+sheen
    // with scale 1 + S f (f from -0.6 to 1), averaged in premultiplied space, blurred once, then crossfaded in
    // over the right part. The averaging gives the soft, lifted top edge and the long right-end ramp.
    const N = 6, S = ghostScale(t);
    const bx0 = Math.max(0, Math.floor((cx - w / 2 - 90) * k)), bx1 = Math.min(blobCv.width, Math.ceil((cx + w / 2 + 160) * k));
    const by0 = Math.max(0, Math.floor((cy - h / 2 - 90) * k)), by1 = Math.min(blobCv.height, Math.ceil((cy + h / 2 + 90) * k));
    const C = matchOffscreen(ghostCv, fx);
    C.setTransform(1, 0, 0, 1, 0, 0);
    C.globalCompositeOperation = 'lighter';
    C.globalAlpha = 1 / N;
    const xP = (cx + w / 2 - 272) * k, yP = (cy + ghostPivotY(t) * h) * k;
    for (let n = 0; n < N; n++) {
      const sc = 1 + S * lerp(-0.6, 1, n / (N - 1));
      C.setTransform(sc, 0, 0, sc, xP * (1 - sc), yP * (1 - sc));
      C.drawImage(blobCv, 0, 0);
    }
    // The 8-bit 'lighter' sum is only used as coverage (its colour rounds up by ~3 %); the colour comes from the
    // largest copy, which contains all the others.
    C.globalAlpha = 1;
    C.globalCompositeOperation = 'source-in';
    C.drawImage(blobCv, 0, 0);
    C.setTransform(1, 0, 0, 1, 0, 0);
    C.globalCompositeOperation = 'source-over';
    // blurred ghost (sheenCv is free once the sheen is in blobCv)
    const B = matchOffscreen(sheenCv, fx);
    B.setTransform(1, 0, 0, 1, 0, 0);
    B.filter = `blur(${(ghostBlur(t) * k).toFixed(2)}px)`;
    B.drawImage(ghostCv, bx0, by0, bx1 - bx0, by1 - by0, bx0, by0, bx1 - bx0, by1 - by0);
    B.filter = 'none';
    const x0 = (cx - ghostSeamA(t) * w) * k, x1 = (cx + ghostSeamB(t) * w) * k;
    const mk = (ctx2) => { const gr = ctx2.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${gain})`); return gr; };
    B.globalCompositeOperation = 'destination-in';
    B.fillStyle = mk(B);
    B.fillRect(0, 0, sheenCv.width, sheenCv.height);
    B.globalCompositeOperation = 'source-over';
    // premultiplied crossfade A(1-m) + B m: fade A, then add B with 'lighter' so coverage stays 1
    const Actx = blobCv.getContext('2d');
    Actx.setTransform(1, 0, 0, 1, 0, 0);
    Actx.globalCompositeOperation = 'destination-out';
    Actx.fillStyle = mk(Actx);
    Actx.fillRect(0, 0, blobCv.width, blobCv.height);
    Actx.globalCompositeOperation = 'lighter';
    Actx.drawImage(sheenCv, 0, 0);
    Actx.globalCompositeOperation = 'source-over';
    g.drawImage(blobCv, 0, 0);
  }
  g.restore();
}

function renderS2(t) {
  const g = fx.g;
  g.fillStyle = '#000C10'; // BT.709 measured (frames 1350-1413)
  g.fillRect(0, 0, 1920, 1080);
  // camera at fractional frame f (0 at 22.500)
  const fr = clamp(t * 60 - 1350, 0, camS.length - 1);
  const i = Math.min(camS.length - 2, Math.floor(fr)), u = fr - i;
  const tt = (1350 + i + 0.5) / 60;
  const s1 = Math.exp(Math.log(interpRate(tt)) * u), ty1 = interpTy(tt) * u;
  const S = camS[i] * s1, Tt = camT[i] * s1 + ty1;
  const frame = t * 60;
  const near = s2Near(t);
  for (const d of COL) {
    if (d.j < -1) continue; // the film's column ends at j = -1 inside this window (nothing enters above it)
    const y = (d.y - 540) * S + 540 + Tt, h = d.h * S * (d.j <= 1 ? 1 + near * 0.4 ** (d.j + 1) : 1);
    if (y + h < -10 || y - h > 1090) continue;
    const a0 = ACT[d.j];
    let wgt = 0;
    if (a0 != null) {
      const x = frame - a0;
      const rise = x <= 0 ? 0 : 1 - Math.pow(1 - clamp(x / 17), 1.6);
      const [f0, fl] = DECAY[d.j] || [25, 12];
      const fallV = clamp((x - f0) / fl);
      wgt = rise * (1 - fallV);
    }
    const ww = h * (1 + 1.12 * wgt);
    g.fillStyle = mix(MINT, CYAN, wgt);
    g.beginPath();
    g.roundRect(960 - ww / 2, y - h / 2, ww, h, h / 2);
    g.fill();
  }
}
function interpRate(t) {
  let i = 0;
  while (i < CAM_KT.length - 2 && t > CAM_KT[i + 1]) i++;
  const u = clamp((t - CAM_KT[i]) / (CAM_KT[i + 1] - CAM_KT[i]));
  return Math.exp(lerp(Math.log(CAM_RATE[i]), Math.log(CAM_RATE[i + 1]), u));
}
function interpTy(t) {
  let i = 0;
  while (i < CAM_KT.length - 2 && t > CAM_KT[i + 1]) i++;
  const u = clamp((t - CAM_KT[i]) / (CAM_KT[i + 1] - CAM_KT[i]));
  return lerp(CAM_TY[i], CAM_TY[i + 1], u);
}

/**
 * Teal halftone dot field (B3) with warped dot positions (the lattice bends like cloth) and size
 * ribbons, confined to soft elliptical regions measured per shot. Staggered 19 x 16 px lattice.
 * Local variant of energy.js createHalftoneDots, which keeps dots on straight rows.
 */
function drawWarpedHalftone(g, t, regions, o = {}) {
  const dx = o.dx ?? 19, dy = o.dy ?? 8, maxR = o.maxR ?? 2.9, oy = o.offsetY ?? 0, ox = o.offsetX ?? 0;
  const amp = o.amp ?? 26, bw = o.band ?? 46;
  const path = new Path2D();
  const boxes = regions.map((r) => [r.x - r.rx - 40, r.x + r.rx + 40, r.y - r.ry - 40, r.y + r.ry + 40]);
  const nPad = Math.max(6, Math.ceil(40 / dy)), iPad = Math.max(3, Math.ceil(60 / dx));
  for (let j = -nPad; j < 1080 / dy + nPad; j++) {
    const y0 = j * dy + (oy % (2 * dy));
    const off = (j & 1) * dx * 0.5;
    for (let i = -iPad; i < 1920 / dx + iPad; i++) {
      const x0 = i * dx + off + (ox % dx);
      let inside = false;
      for (const b of boxes) if (x0 > b[0] && x0 < b[1] && y0 > b[2] && y0 < b[3]) { inside = true; break; }
      if (!inside) continue;
      let w = 0;
      for (const r of regions) {
        const ux = (x0 - r.x) / r.rx, uy = (y0 - r.y) / r.ry;
        const d = Math.sqrt(ux * ux + uy * uy);
        if (d < 1) w = Math.max(w, r.g * (1 - smoothstep(0.3, 1, d)));
      }
      if (w < 0.03) continue;
      const qx = x0 + amp * Math.sin(y0 / 170 + x0 / 430 + 0.3 * t + (o.seed || 0));
      const qy = y0 + amp * Math.cos(x0 / 210 - y0 / 520 + 0.25 * t + (o.seed || 0) * 0.7);
      const band = 0.5 + 0.5 * Math.sin((qx * 0.6 + qy * 0.8) / bw + 1.6 * Math.sin(qy / 230 - qx / 310 + 0.4 * t + (o.seed || 0)));
      const I = w * (0.3 + 0.7 * band);
      const r = maxR * I;
      if (r < 0.45) continue;
      path.moveTo(qx + r, qy);
      path.arc(qx, qy, r, 0, Math.PI * 2);
    }
  }
  g.fillStyle = o.color || '#265656';
  g.fill(path);
}
const s3HtGain = mono([[23.583, 1], [23.75, 0.8], [24.2, 0.5], [24.5, 0.45]]);
const s5HtGain = mono([[25.067, 0.2], [25.25, 0.3], [25.45, 0.85], [25.6, 1]]);

function renderHalftone(t, which) {
  ht.clear();
  const g = ht.g;
  g.fillStyle = '#04080C';
  g.fillRect(0, 0, 1920, 1080);
  if (which === 's3') {
    const k = s3HtGain(t);
    drawWarpedHalftone(g, t, [{ x: 210, y: 760, rx: 360, ry: 430, g: k }, { x: 1790, y: 300, rx: 360, ry: 420, g: k }, { x: 1640, y: 960, rx: 460, ry: 240, g: 0.85 * k }], { offsetY: (s3Bottom(t) - 821) * 0.3, seed: 1.3 });
  } else if (which === 's4') {
    drawWarpedHalftone(g, t, [{ x: 130, y: 430, rx: 300, ry: 400, g: 0.85 }, { x: 1820, y: 520, rx: 260, ry: 360, g: 1 }, { x: 1010, y: 930, rx: 380, ry: 120, g: 0.45 }], { seed: 4.1 });
  } else {
    const k = s5HtGain(t);
    drawWarpedHalftone(g, t, [{ x: 220, y: 140, rx: 480, ry: 330, g: k }, { x: 1760, y: 300, rx: 330, ry: 360, g: 0.9 * k + 0.1 }, { x: 1720, y: 960, rx: 420, ry: 260, g: 0.8 * k }], { seed: 2.6 });
  }
}

function renderS3(t) {
  const el = s3;
  const bottom = s3Bottom(t);
  const top = bottom + 33 - 1400;
  el.phone.style.top = px(top);
  const f0 = -top, f1 = -top + 230; // phone-local y of stage y = 0 and 230
  const fade = `linear-gradient(180deg, rgba(0,0,0,0.25) ${f0}px, #000 ${f1}px)`;
  el.phone.style.webkitMaskImage = fade;
  el.phone.style.maskImage = fade;
  const dy = s3DockY(t), ds = s3DockS(t);
  el.discs.forEach((d, i) => {
    d.style.left = px(960 + (i - 1.5) * 242.7 * ds);
    d.style.top = px(dy);
    d.style.transform = `scale(${ds})`;
    d.style.filter = `brightness(${s3DiscLum(t).toFixed(3)})`;
  });
  const cs = s3Content(t), pw = s3PillW(t), ph = s3PillH(t);
  const cy = bottom - s3PillOff(t);
  const boxDy = lerp(20, 0, clamp((t - 23.583) / 0.034));
  el.pill.style.top = px(cy);
  const glow = s3Glow(t);
  el.glowL.style.opacity = String(glow);
  el.glowR.style.opacity = String(glow);
  el.glowB.style.opacity = String(s3GlowB(t));
  el.pillBg.style.background = mix('#183938', '#022421', smoothstep(23.583, 23.75, t));
  Object.assign(el.pillBg.style, { left: px(-pw / 2), top: px(-ph / 2 - boxDy), width: px(pw), height: px(ph) });
  Object.assign(el.rim.style, { left: px(-pw / 2 + 4), top: px(-ph / 2 - boxDy + 2), width: px(pw - 8), height: px(ph - 4), opacity: String(1 - smoothstep(23.6, 23.76, t)) });
  el.content.style.transform = `scale(${cs})`;
  el.content.style.opacity = String(lerp(0.33, 1, smoothstep(23.583, 23.7, t)));
  el.content.style.filter = `blur(${(lerp(2.2, 0, smoothstep(23.583, 23.67, t))).toFixed(2)}px)`;
  el.home.style.top = px(bottom - s3HomeOff(t) - 5);
  // warped stipple on the wallpaper: curving dot flow pooled at the bottom-right corner and the lower left,
  // nothing across the centre (24.2 crop), clipped to the screen
  el.cv.clear();
  const cg = el.cv.g;
  cg.save();
  cg.beginPath();
  cg.roundRect(444, bottom - 1300, 1032, 1300, 144);
  cg.clip();
  const k = s3Glow(t);
  drawWarpedHalftone(cg, t, [{ x: 1395, y: bottom - 70, rx: 190, ry: 150, g: k }, { x: 1470, y: bottom - 260, rx: 70, ry: 200, g: 0.7 * k },
    { x: 520, y: bottom - 110, rx: 150, ry: 190, g: 0.75 * k }],
  { dx: 6.5, dy: 3.4, maxR: 1.45, amp: 9, band: 18, seed: 0.7, color: 'rgba(170, 236, 238, 0.7)' });
  cg.restore();
  el.home.style.opacity = String(lerp(0.55, 1, smoothstep(23.583, 23.75, t)));
}

function renderS4(t) {
  s4.wrap.style.transform = `scale(${s4Scale(t)})`;
  setSplit(s4.c, s4Split(t), s4Right(t));
}

function renderS5(t) {
  const d = s5D(t), k = d / 629;
  const el = s5;
  Object.assign(el.watch.style, { left: px(961 - d / 2), top: px(537 - d / 2), width: px(d), height: px(d) });
  const sy = s5SparkY(t);
  el.content.style.transform = `translate(${d / 2 - 208 * k}px, ${d / 2 + sy}px) scale(${k})`;
  el.fixed.style.transform = `scale(${k})`;
  // scroll thumb drifts from -29..+9 (25.08) to -17..+15 (25.55), watch-local units
  const p = clamp((t - 25.067) / 0.5);
  el.thumb.style.top = px(314 + lerp(-29, -20, p));
  el.lens.style.opacity = String(s5Lens(t)); // the inner rim light fades out as the watch settles
}

// Loader keyframes measured on screen (polar harmonic fit per frame, work/build-notes/06-teal-agentic.md).
const L6 = {
  cy: mono([[25.617, 740], [25.683, 730], [25.717, 727], [25.75, 725], [25.783, 722], [25.817, 719], [25.867, 717], [25.95, 714], [26.117, 713], [26.283, 711], [26.45, 710], [26.683, 709]]),
  R: mono([[25.617, 161.4], [25.683, 152.5], [25.717, 150.8], [25.75, 157], [25.783, 162], [25.817, 165.1], [25.867, 164.8], [25.95, 162.1], [26.117, 157.7], [26.283, 154.1], [26.45, 150.7], [26.583, 148.1], [26.617, 142.4], [26.65, 131], [26.683, 124.8]]),
  a10: mono([[25.617, 0.046], [25.717, 0.045], [25.75, 0.017], [25.783, 0.008], [25.817, 0.002], [25.85, 0]]),
  a4: mono([[25.717, 0], [25.75, 0.061], [25.783, 0.08], [25.817, 0.094], [25.867, 0.097], [26.583, 0.1], [26.617, 0.085], [26.65, 0.05], [26.683, 0.032]]),
  a8: mono([[25.717, 0], [25.75, 0.006], [25.817, 0.01], [26.583, 0.01], [26.617, 0.008], [26.65, 0.002], [26.683, 0.001]]),
  a2: mono([[26.583, 0], [26.617, 0.02], [26.65, 0.059], [26.683, 0.079]]),
  p10: mono([[25.617, -6], [25.683, -5], [25.717, 5], [25.75, 14]]),
  p4: mono([[25.717, -40], [25.75, -14], [25.783, 14], [25.817, 38], [25.867, 41], [25.95, 36], [26.117, 34], [26.583, 45], [26.617, 55], [26.65, 83], [26.683, 128]]),
  p2: mono([[26.583, -120], [26.617, -81], [26.65, -53], [26.683, -8]]),
  blur: mono([[25.717, 0], [25.75, 1.3], [25.8, 1.2], [25.85, 0], [26.6, 0], [26.64, 1.2], [26.683, 0.9]]),
  p8off: 0,
};
const L7 = {
  cy: mono([[26.7, 477], [26.733, 480], [26.767, 482], [26.8, 483], [26.867, 485], [27.033, 487], [27.8, 487]]),
  R: mono([[26.7, 93.7], [26.733, 93.2], [26.767, 95.8], [26.8, 95.9], [26.867, 94.8], [27.033, 92.5], [27.283, 90.9], [27.533, 89.4], [27.783, 88.0], [27.8, 87.9]]),
  a2: mono([[26.7, 0.091], [26.733, 0.062], [26.767, 0.025], [26.8, 0.01], [26.867, 0]]),
  p2: mono([[26.7, 25], [26.733, 47], [26.767, 77], [26.8, 100]]),
  a4: mono([[26.7, 0.025], [26.733, 0.067], [26.767, 0.118], [26.8, 0.134], [26.867, 0.143], [27.033, 0.151], [27.8, 0.15]]),
  a8: mono([[26.7, 0.002], [26.733, 0.01], [26.767, 0.015], [26.8, 0.017], [26.867, 0.018], [27.033, 0.021], [27.8, 0.02]]),
  p4: mono([[26.7, -20], [26.733, 3], [26.767, 34], [26.8, 61], [26.833, 78], [26.867, 86], [26.95, 76], [27.033, 73], [27.283, 79], [27.533, 84], [27.783, 88.3], [27.8, 88.6]]),
  blur: mono([[26.7, 1.6], [26.733, 1.8], [26.8, 1.2], [26.867, 0]]),
  p8off: 22.5, // measured p8 sits half a harmonic off p4: round lobes, sharp notches (4-leaf clover)
};

function loaderPath(L, t, cx) {
  const p4 = L.p4(t);
  const c = { a2: L.a2(t), p2: L.p2(t), a4: L.a4(t), p4, a8: L.a8(t), p8: p4 + L.p8off, a10: L.a10 ? L.a10(t) : 0, p10: L.p10 ? L.p10(t) : 0 };
  return polarPath(cx, L.cy(t), L.R(t), c);
}
function renderLoader(sh, L, t, cx) {
  const d = loaderPath(L, t, cx);
  sh.path.setAttribute('d', d);
  for (const r of sh.rims) r.setAttribute('d', d); // rim strokes clipped to the shape: the light sits inside the edge
  sh.halo.setAttribute('d', d);
  // trailing ghost two frames back while the shape spins fast (film: doubling on the trailing edge)
  const spin = Math.abs(L.p4(t) - L.p4(t - 1 / 60)) + Math.abs((L.p2(t) - L.p2(t - 1 / 60)) * (L.a2(t) > 0.01 ? 1 : 0));
  const go = clamp((spin - 2) / 10) * 0.6;
  sh.ghost.setAttribute('opacity', go.toFixed(3));
  sh.ghost.setAttribute('d', go > 0.005 ? loaderPath(L, t - 2 / 60, cx) : '');
  const b = L.blur(t);
  sh.svg.style.filter = b > 0.05 ? `blur(${b.toFixed(2)}px)` : 'none';
}

function renderS6(t) {
  const k = s6Width(t) / 666;
  s6.cam.style.transform = `scale(${k})`;
  const e = s6Parallax(t);
  for (const ph of s6.sides) {
    ph.style.transformOrigin = `${960 - parseFloat(ph.style.left)}px ${555 - parseFloat(ph.style.top)}px`;
    ph.style.transform = `scale(${1 + e})`;
    ph.style.filter = e > 0.03 ? `blur(${(e * 16).toFixed(2)}px)` : 'none';
  }
  s6.pct.innerHTML = `${pctAt(PCT6, t)}<span class="ta-pct">%</span> complete`;
  renderLoader(s6.shape, L6, t, 955.5);
}

function renderS7(t) {
  const k = s7Width(t) / 433;
  s7.cam.style.transform = `scale(${k})`;
  s7.pct.innerHTML = `${pctAt(PCT7, t)}<span class="ta-pct">%</span> complete`;
  renderLoader(s7.shape, L7, t, 957);
  const gl = String(s7Glow(t));
  for (const gEl of s7.glows) gEl.style.opacity = gl;
  const e = 0.034 * Math.exp(-(t - 26.7) / 0.23);
  for (const ph of s7.sides) {
    ph.style.transformOrigin = `${960 - parseFloat(ph.style.left)}px ${540 - parseFloat(ph.style.top)}px`;
    ph.style.transform = e > 0.002 ? `scale(${1 + e})` : 'none';
  }
  // mini card grows out of the camera hole: a narrow lit drop that widens into the card (world px, measured)
  const w = mono7w(t), h = mono7h(t), top = mono7top(t), cx = mono7cx(t);
  const sx = 440 - 233 + 16, sy = 38 + 13;
  Object.assign(s7.cardShell.style, { left: px(cx - w / 2 - sx), top: px(top - sy), width: px(w), height: px(h), borderRadius: px(Math.min(30, w / 2)), filter: `blur(${lerp(3, 0, smoothstep(26.75, 26.95, t)).toFixed(2)}px)` });
  const sc = 0.461 * clamp(w / 380, 0.05, 1);
  s7.cardWrap.style.transform = `scale(${sc})`;
  s7.cardWrap.style.left = px(cx - (824 * sc) / 2 - sx);
  s7.cardWrap.style.top = px(top + h - 425 * sc - sy);
  s7.cardWrap.style.opacity = String(smoothstep(26.83, 26.97, t) * 0.92 + 0.08 * smoothstep(26.97, 27.02, t));
  s7.cardShell.style.opacity = String(1 - smoothstep(26.93, 27.0, t));
  setSplit(s7.miniCard, 304 + 380 * (t - 27.283));
  const chipS = smoothstep(26.93, 27.0, t);
  for (const c of [s7.chip2, s7.chip5]) { c.style.opacity = String(chipS); c.style.transform = `scale(${lerp(0.6, 1, chipS)})`; }
  const r = smoothstep(27.15, 27.3, t);
  s7.reply.style.opacity = String(r);
  s7.work.style.opacity = String(r);
}
// Light from below breathes: off at the cut-in, ignites to 27.0-27.15 s, then fades out by the cut to white.
// Solved against the film's bottom-band (y 850-1080) and centre-screen luma (40 -> 55 -> 28) with the layers at
// opacity 0 and 1 (work/scenes/06-teal-agentic/s7_band.py; each unit of opacity adds ~13.6 luma to the band).
const s7Glow = mono([[26.7, 0], [26.75, 0.02], [26.8, 0.2], [26.9, 0.8], [27.0, 1], [27.15, 1], [27.283, 0.6], [27.5, 0.12], [27.633, 0.03], [27.8, 0]]);
const mono7w = mono([[26.7, 51], [26.733, 78], [26.767, 99], [26.8, 130], [26.833, 176], [26.867, 238], [26.883, 258], [26.917, 320], [26.95, 365], [27.0, 380]]);
const mono7h = mono([[26.7, 86], [26.733, 105], [26.767, 121], [26.8, 139], [26.833, 141], [26.867, 147], [26.883, 148], [26.917, 170], [26.95, 190], [27.0, 196]]);
const mono7top = mono([[26.7, 110], [26.733, 131], [26.767, 136], [26.8, 132], [26.833, 136], [26.867, 136], [26.883, 138], [26.917, 132], [26.95, 126], [27.0, 124]]);
const mono7cx = mono([[26.7, 425], [26.733, 434], [26.767, 435], [26.8, 430], [26.867, 432], [26.917, 436], [26.95, 442], [27.0, 442]]);

/* ======================================================================
 * Warm-up (first-play hitch fix)
 * ==================================================================== */

/*
 * Every cut in this window lands on motion, and each shot is a separate DOM subtree (display:none
 * until its first frame). The first time a shot is shown, Chromium builds its layers, compiles the
 * GPU shaders for its filters/masks/blend modes and rasterises its glyphs and paths; measured on an
 * RTX 4060 (D3D11) that froze playback for 70-380 ms right at the S3-S7 cuts on the first pass only.
 * mount() therefore paints a few frames of every shot once, nearly transparent, before the harness
 * reports ready. Only the warm-up itself waits on rAF; update() stays a pure function of t.
 */
const WARM_TIMES = [21.4, 21.95, 22.3, 22.5, 23.4, 23.583, 23.65, 23.7, 24.2, 24.517, 24.8, 25.067, 25.1, 25.2, 25.45,
  25.617, 25.75, 25.8, 26.2, 26.65, 26.7, 26.8, 26.9, 27.0, 27.3, 27.783];
const paintFrame = () => new Promise((res) => {
  let done = false;
  const fin = () => { if (!done) { done = true; res(); } };
  requestAnimationFrame(() => requestAnimationFrame(fin));
  setTimeout(fin, 120); // hidden tabs throttle rAF; never block mount
});
let warmToken = 0;
async function warmShots(el) {
  const token = ++warmToken;
  el.style.opacity = '0.004';
  try {
    for (const t of WARM_TIMES) {
      if (token !== warmToken || !shots) return;
      scene.update(t);
      void el.offsetHeight; // force style + layout now, so the paint below covers this frame
      await paintFrame();
    }
  } finally {
    if (token === warmToken) el.style.opacity = '';
  }
}

/* ======================================================================
 * Scene
 * ==================================================================== */

const scene = {
  id: '06-teal-agentic',
  title: 'Teal agent',
  t0: T0,
  t1: T1,
  mode: 'teal',
  poster: 25.0,

  async mount(stageRoot, ctx) {
    const loaded = await Promise.all(ICON_NAMES.map((n) => loadIcon(n, { size: 24 })));
    icons = Object.fromEntries(ICON_NAMES.map((n, i) => [n, loaded[i]]));
    root = E('div', 'ta-root', stageRoot);
    ht = ctx.canvas({ parent: root, className: 'ta-cv', maxPixelRatio: 1.5 });
    fx = ctx.canvas({ parent: root, className: 'ta-cv', maxPixelRatio: 1.5 });
    sheenCv = document.createElement('canvas');
    ghostCv = document.createElement('canvas');
    blobCv = document.createElement('canvas');
    sheenLo = document.createElement('canvas');
    sheenLo.width = 1920 / SHEEN_DS; sheenLo.height = 1080 / SHEEN_DS;
    sheenImg = sheenLo.getContext('2d').createImageData(sheenLo.width, sheenLo.height);
    shots = {};
    for (const key of SHOT_KEYS) shots[key] = E('div', `ta-shot ta-shot--${key}`, root);
    s3 = buildS3(shots.s3);
    // screen stipple canvas: above the wallpaper, below the dock discs and the prompt pill
    s3.cv = ctx.canvas({ parent: shots.s3, className: 'ta-cv', maxPixelRatio: 1.5 });
    shots.s3.insertBefore(s3.cv.canvas, s3.phone.nextSibling);
    s4 = buildS4(shots.s4);
    s5 = buildS5(shots.s5);
    s6 = buildS6(shots.s6);
    s7 = buildS7(shots.s7);
    // S2 camera: cumulative per-frame composition y' = (y - 540) s + 540 + ty
    camS = [1]; camT = [0];
    for (let n = 1350; n < 1415; n++) {
      const tt = (n + 0.5) / 60, s = interpRate(tt), ty = interpTy(tt);
      camS.push(camS[camS.length - 1] * s);
      camT.push(camT[camT.length - 1] * s + ty);
    }
    await warmShots(root);
  },

  update(t) {
    const n = Math.round(t * 60);
    let cur = 's1';
    for (const key of SHOT_KEYS) if (n >= F[key]) cur = key;
    for (const key of SHOT_KEYS) shots[key].style.display = key === cur ? 'block' : 'none';
    const usesFx = cur === 's1' || cur === 's2';
    const usesHt = cur === 's3' || cur === 's4' || cur === 's5';
    fx.canvas.style.display = usesFx ? 'block' : 'none';
    ht.canvas.style.display = usesHt ? 'block' : 'none';
    if (usesFx) fx.clear();
    if (usesHt) renderHalftone(t, cur);
    if (cur === 's1') renderS1(t);
    else if (cur === 's2') renderS2(t);
    else if (cur === 's3') renderS3(t);
    else if (cur === 's4') renderS4(t);
    else if (cur === 's5') renderS5(t);
    else if (cur === 's6') renderS6(t);
    else renderS7(t);
  },

  unmount() {
    warmToken++;
    root = shots = fx = ht = sheenCv = ghostCv = blobCv = sheenLo = sheenImg = camS = camT = s3 = s4 = s5 = s6 = s7 = icons = null;
  },
};
export default scene;
