/**
 * 09-parade-end-icons — generic objects drawn with the gradient-icon technique (J2 / s02 E9).
 *
 * Technique, per icon:
 *  - each colour region is painted into a "field" canvas and blurred (18-50 px) ONCE at mount;
 *  - the field is clipped by a crisp silhouette (canvas clip is anti-aliased), so the interior is
 *    soft and the outer edge stays sharp (principle 6);
 *  - depth comes from an offset back layer (flat, darker or lighter), never from a shadow;
 *  - cut-outs are pure white;
 *  - one sub-part ("part") can be split off for the entry smear (directional blur + slide).
 *    The part is cut with a dilated mask and drawn BEHIND the body, whose own cut is feathered:
 *    where the two overlap the body stays opaque, so a moving or blurred part never lets the
 *    white page through (no pale seams). A `trail` part is not cut out at all: a blurred copy
 *    of it is drawn behind the intact icon (a smear that only shows outside the silhouette).
 *
 * Every icon is a generic object (chat bubble, cloud, envelope, push pin, music note, spark,
 * clipboard, house, calendar, picture card, folder, ticket, video card, heart, photo frame,
 * light bulb, wallet). No product logo silhouettes, no letter marks, no 4-point stars, and no
 * red / yellow / green / blue plateau arrangements: the film's parade shows the studio's product
 * icons in their four-colour palette; this rebuild keeps the cadence, sizes and motion but gives
 * each object a different silhouette where the film's is a product icon (pin with a solid head,
 * note instead of the play triangle, clipboard instead of the document page, one wallet card).
 * Every icon in a product-icon slot (cloud, envelope, pin, note, spark, clipboard, house, heart,
 * photo, bulb, wallet) gets one two-colour ramp; the rest use soft fields of one colour family
 * (QA compliance pass and final-gate pass, 2026-12-14).
 *
 * Coordinates are icon-local stage px: (0,0) = top-left of the icon's rest bounding box.
 */
import { sparkPath } from '/assets/energy/energy.js';

/*
 * Colour space. Every colour literal in this file is BT.709-true: it matches the film as
 * browsers and tools/compare.py decode it (source tagged bt709/tv). The palette started as s02
 * measurements on BT.601-decoded JPEG frames; foundation v2 baked the conversion into the
 * literals with tools/fix709.py (work/scenes/09-parade-end/bake709.py), so there is no runtime
 * conversion any more. Do not run fix709 on these values again.
 */

// s02 twelve-step wheel (BT.709; s02 BT.601 samples converted with fix709)
const H = {
  blue: '#3286FF', sky: '#1B9EDC', teal: '#06A7BD', green: '#0DBC5E', lime: '#8CDC3E', yellow: '#FECC03',
  orange: '#FF8222', red: '#FB423C', pink: '#FA4A60', magenta: '#F667C9', violet: '#B975F1', periwinkle: '#6681FF',
};

/* ------------------------------------------------------------------ geometry helpers */

const TAU = Math.PI * 2;

/** Signed area (screen coordinates, y down; positive = clockwise on screen). */
function area(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
    s += x0 * y1 - x1 * y0;
  }
  return s / 2;
}

/** Path2D from polygons, every polygon normalised to the same winding so nonzero = union. */
function union(...polys) {
  const p = new Path2D();
  for (let pts of polys) {
    if (area(pts) < 0) pts = pts.slice().reverse();
    p.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]);
    p.closePath();
  }
  return p;
}

function circle(cx, cy, r, n = 96) {
  const pts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return pts;
}

function superellipse(cx, cy, a, b, e = 3, n = 180) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU, c = Math.cos(t), s = Math.sin(t);
    pts.push([cx + a * Math.sign(c) * Math.abs(c) ** (2 / e), cy + b * Math.sign(s) * Math.abs(s) ** (2 / e)]);
  }
  return pts;
}

/** Polygon with every corner rounded by radius r (number or per-vertex array). */
function rounded(verts, r, seg = 10) {
  const out = [];
  const n = verts.length;
  for (let i = 0; i < n; i++) {
    const p0 = verts[(i - 1 + n) % n], p1 = verts[i], p2 = verts[(i + 1) % n];
    const rr = Array.isArray(r) ? r[i] : r;
    const v1 = [p0[0] - p1[0], p0[1] - p1[1]], v2 = [p2[0] - p1[0], p2[1] - p1[1]];
    const l1 = Math.hypot(...v1), l2 = Math.hypot(...v2);
    const u1 = [v1[0] / l1, v1[1] / l1], u2 = [v2[0] / l2, v2[1] / l2];
    const ang = Math.acos(Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1])));
    if (rr <= 0 || ang < 1e-3 || Math.PI - ang < 1e-3) { out.push(p1); continue; }
    let d = rr / Math.tan(ang / 2);
    d = Math.min(d, l1 * 0.5, l2 * 0.5);
    const rEff = d * Math.tan(ang / 2);
    const a = [p1[0] + u1[0] * d, p1[1] + u1[1] * d], b = [p1[0] + u2[0] * d, p1[1] + u2[1] * d];
    const bis = [u1[0] + u2[0], u1[1] + u2[1]], bl = Math.hypot(...bis);
    const cd = rEff / Math.sin(ang / 2);
    const c = [p1[0] + (bis[0] / bl) * cd, p1[1] + (bis[1] / bl) * cd];
    let a0 = Math.atan2(a[1] - c[1], a[0] - c[0]), a1 = Math.atan2(b[1] - c[1], b[0] - c[0]);
    let da = a1 - a0;
    while (da > Math.PI) da -= TAU;
    while (da < -Math.PI) da += TAU;
    for (let k = 0; k <= seg; k++) {
      const t = a0 + (da * k) / seg;
      out.push([c[0] + rEff * Math.cos(t), c[1] + rEff * Math.sin(t)]);
    }
  }
  return out;
}

const rrect = (x, y, w, h, r) => rounded([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], r);
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

function rotatePts(pts, deg, cx, cy) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
}

/** Scale and move a polygon so its bbox is exactly (x, y, w, h). */
function fitBox(pts, x, y, w, h) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return pts.map(([px, py]) => [x + ((px - x0) * w) / (x1 - x0), y + ((py - y0) * h) / (y1 - y0)]);
}

/** Region path for parts: [x, y, w, h] (plain rectangle, not anti-alias sensitive). */
const regionPath = ([x, y, w, h]) => { const p = new Path2D(); p.rect(x, y, w, h); return p; };

/* ------------------------------------------------------------------ fields */

/**
 * A blurred colour field in icon-local coordinates.
 * spec: { base?: colour (fills everything), linear?: {x0, y0, x1, y1, stops:[[offset,colour]...]},
 *         conic?: {cx, cy, from, stops:[[deg,colour]...]},
 *         blobs?: [{x, y, r, rx?, ry?, c, a?}], blur }
 * The field extends `pad` beyond the icon so the blur never pulls in transparency.
 */
function makeField(w, h, S, spec) {
  const pad = Math.ceil(spec.blur * 3 + 40 + (spec.extra || 0));
  const W = Math.ceil((w + pad * 2) * S), Hh = Math.ceil((h + pad * 2) * S);
  const raw = document.createElement('canvas');
  raw.width = W; raw.height = Hh;
  const g = raw.getContext('2d');
  g.setTransform(S, 0, 0, S, pad * S, pad * S);
  if (spec.base) { g.fillStyle = spec.base; g.fillRect(-pad, -pad, w + pad * 2, h + pad * 2); }
  if (spec.linear) {
    const { x0, y0, x1, y1, stops } = spec.linear;
    const lg = g.createLinearGradient(x0, y0, x1, y1);
    for (const [o, c] of stops) lg.addColorStop(o, c);
    g.fillStyle = lg;
    g.fillRect(-pad, -pad, w + pad * 2, h + pad * 2);
  }
  if (spec.conic) {
    const { cx, cy, from, stops } = spec.conic;
    const cg = g.createConicGradient(((from - 90) * Math.PI) / 180, cx, cy);
    for (const [d, c] of stops) cg.addColorStop(Math.min(1, Math.max(0, d / 360)), c);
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
    g.beginPath();
    g.arc(0, 0, rx, 0, TAU);
    g.fill();
    g.restore();
  }
  const out = document.createElement('canvas');
  out.width = W; out.height = Hh;
  const o = out.getContext('2d');
  o.filter = `blur(${spec.blur * S}px)`;
  o.drawImage(raw, 0, 0);
  raw.width = raw.height = 0;
  return { canvas: out, pad, w, h };
}

/**
 * Paint a field clipped by a silhouette. tf = {dx, dy, rot (deg), cx, cy} moves the
 * pre-blurred field (blur commutes with translation/rotation, so drift stays cheap).
 */
function soft(g, path, field, tf = null, alpha = 1) {
  g.save();
  g.clip(path);
  g.globalAlpha = alpha;
  if (tf) {
    g.translate((tf.cx || 0) + (tf.dx || 0), (tf.cy || 0) + (tf.dy || 0));
    if (tf.rot) g.rotate((tf.rot * Math.PI) / 180);
    g.translate(-(tf.cx || 0), -(tf.cy || 0));
  }
  const { canvas, pad, w, h } = field;
  g.drawImage(canvas, -pad, -pad, w + pad * 2, h + pad * 2);
  g.restore();
}

function flat(g, path, colour) { g.fillStyle = colour; g.fill(path); }

/* ------------------------------------------------------------------ icon specs */

/*
 * Spec shape:
 *  { id, w, h, fields: { name: fieldSpec }, paint(g, F, ph), parts?: [{ region:[x,y,w,h], feather?, ext?, trail?, paint? }],
 *    overlay?(g, local, opts), drift?: true }
 * paint draws the complete icon at rest; F = the built fields; ph = phase seconds (drift icons).
 */

const WHITE = '#FFFFFF';

export const ICONS = {
  /* S9 chat bubble: front body (superellipse n=3 + tail), back layer 50 px higher, three dots. */
  chat: {
    w: 517, h: 433, drift: true,
    fields: {
      front: { base: '#0BBC5E', blobs: [{ x: 258, y: 46, rx: 238, ry: 94, c: '#97D6FF' }, { x: 258, y: 120, rx: 200, ry: 50, c: '#43C1B5', a: 0.6 }], blur: 42, extra: 120 },
    },
    shapes() {
      return {
        back: union(superellipse(258, 156, 236, 150, 3.2)),
        front: union(superellipse(258, 204, 258, 150, 3), rounded([[117, 300], [270, 318], [133, 432], [117, 420]], [0, 0, 12, 4])),
      };
    },
    paint(g, F, ph, P) {
      flat(g, P.back, '#01B056');
      soft(g, P.front, F.front, { dy: ph.chatSky || 0 });
    },
    // back layer top; crisp cut at y 50 (above the front body), so the front stays intact
    parts: [{ region: [-40, -60, 600, 110], feather: 3 }],
    dots: [[180, 250], [258, 250], [336, 250]],
  },

  /* Cloud: one filled silhouette, sky to periwinkle top to bottom (no outline band, no inner cloud). */
  cloud: {
    w: 522, h: 421,
    fields: {
      body: { linear: { x0: 0, y0: 0, x1: 120, y1: 421, stops: [[0, '#62C6F4'], [1, '#6E7CFF']] }, blur: 26 },
    },
    shapes() {
      // the right lobe circle and the base slab's end cap are equal arcs 51.5 px apart; the rect
      // bridges them with a straight edge at x 521, so the right side has no concave cusp;
      // bbox 0..521 = rest width 522 (measured)
      return { outer: union(circle(251, 170, 165), circle(401, 250, 120), rect(401, 250, 120, 52), circle(120, 300, 120), rrect(0, 182, 521, 239, 119.5)) };
    },
    paint(g, F, ph, P) { soft(g, P.outer, F.body); },
    parts: [{ region: [-40, -40, 600, 196] }],
  },

  /* Envelope: filled body in one amber-to-orange ramp, white flap line (no coloured edge bands). */
  envelope: {
    w: 478, h: 380,
    fields: {
      body: { linear: { x0: 0, y0: 0, x1: 478, y1: 380, stops: [[0, '#FFC24B'], [1, '#FF6A3D']] }, blur: 30 },
    },
    shapes() {
      const body = union(rrect(0, 0, 478, 380, 58));
      return { body };
    },
    paint(g, F, ph, P) {
      soft(g, P.body, F.body);
      g.save();
      g.strokeStyle = WHITE; g.lineWidth = 34; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(52, 70); g.lineTo(239, 222); g.lineTo(426, 70); g.stroke();
      g.restore();
    },
  },

  /* Push pin: a solid round head on a tapered needle (no teardrop, no ring hole), magenta to violet;
   * the ramp turns with the measured head rotation (ph.pinRot). */
  pin: {
    w: 402, h: 512, drift: true,
    fields: {
      head: { linear: { x0: 40, y0: 40, x1: 362, y1: 420, stops: [[0, '#F66FC8'], [1, '#8E6BF5']] }, blur: 22 },
    },
    shapes() {
      const head = circle(201, 168, 168, 160);
      // needle: from under the head to a rounded tip at y 512
      const needle = rounded([[176, 300], [226, 300], [207, 512], [195, 512]], [0, 0, 6, 6]);
      return { body: union(head, needle) };
    },
    paint(g, F, ph, P) { soft(g, P.body, F.head, { cx: 201, cy: 201, rot: ph.pinRot || 0 }); },
    // the head's top edge is soft for the first 3 frames (vertical smear)
    parts: [{ region: [-40, -40, 482, 120], feather: 16 }],
  },

  /* Music note (two beamed eighth notes), teal to green, in the slot of the film's play triangle. */
  note: {
    w: 487, h: 452,
    fields: {
      body: { linear: { x0: 0, y0: 452, x1: 487, y1: 0, stops: [[0, '#08A8C4'], [1, '#22C46A']] }, blur: 34 },
    },
    shapes() {
      const head = (cx, cy) => rotatePts(superellipse(cx, cy, 96, 70, 2, 96), -22, cx, cy);
      // stems start inside the beam and end at their head centres, inset so their outer edges lie
      // inside the heads there (no tab above the beam, no stub past a head); the beam's ends are
      // flush with the stems' outer edges, so the beam corners form the silhouette's corners
      const stem1 = rrect(152, 110, 42, 266, 12), stem2 = rrect(437, 60, 42, 262, 12);
      const beam = rounded([[152, 76], [479, 22], [479, 132], [152, 186]], 14);
      const pts = [head(104, 376), head(389, 322), stem1, stem2, beam];
      // fit the union's bbox to the measured 487 x 452 rest box
      const all = pts.flat(), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const fit = (poly) => poly.map(([x, y]) => [((x - x0) * 487) / (x1 - x0), ((y - y0) * 452) / (y1 - y0)]);
      return { body: union(...pts.map(fit)) };
    },
    paint(g, F, ph, P) { soft(g, P.body, F.body); },
    parts: [{ region: [-60, -80, 230, 620], feather: 34 }],
  },

  /* Spark (the energy.js 6-tip glyph, rounded tips) in one violet-to-sky ramp (final-gate
   * compliance pass: no red / yellow / green / blue tips). */
  spark: {
    w: 506, h: 506,
    fields: {
      body: { linear: { x0: 0, y0: 0, x1: 506, y1: 506, stops: [[0, H.violet], [1, H.sky]] }, blur: 36 },
    },
    shapes() { return { body: new Path2D(sparkPath({ size: 506, short: 0.86, valley: 0.4, concave: 1.25, round: 0.2 })) }; },
    paint(g, F, ph, P) { soft(g, P.body, F.body); },
  },

  /* Clipboard: board with a clip tab, periwinkle to violet, two white left-aligned bars (the short
   * one is drawn left to right by the scene overlay, timing measured on frames 2679-2690 and 2765). */
  clipboard: {
    w: 366, h: 505,
    fields: { body: { linear: { x0: 0, y0: 0, x1: 366, y1: 505, stops: [[0, '#7D8DFF'], [1, '#B276F2']] }, blur: 44 } },
    shapes() {
      return {
        body: union(rrect(0, 34, 366, 471, 50)),
        clip: union(rrect(103, 0, 160, 86, 28)),
        bars: union(rrect(97, 303, 174, 34, 17)),
      };
    },
    paint(g, F, ph, P) {
      soft(g, P.body, F.body);
      flat(g, P.clip, '#5F58D8');
      flat(g, P.bars, WHITE);
    },
    shortBar: [97, 383, 135, 35], // x, y, full length, height
    // the top edge stays blurred upward through the hold
    parts: [{ region: [-40, -40, 446, 96], feather: 14 }],
  },

  /* House with chimney and a white door, coral roof to amber base (one warm ramp). */
  house: {
    w: 432, h: 436,
    fields: {
      body: { linear: { x0: 0, y0: 0, x1: 0, y1: 436, stops: [[0, '#FF6F61'], [1, '#FFB32E']] }, blur: 30 },
    },
    shapes() {
      return {
        // apex vertex above the bbox: the 44 px rounding brings the visible top to ~y 0 (measured)
        body: union(rounded([[216, -16], [432, 182], [432, 436], [0, 436], [0, 182]], [44, 34, 52, 52, 34]), rrect(306, 40, 72, 150, 18)),
        door: union(rounded([[168, 252], [264, 252], [264, 384], [168, 384]], [48, 48, 14, 14])),
      };
    },
    paint(g, F, ph, P) { soft(g, P.body, F.body); flat(g, P.door, WHITE); },
    parts: [{ region: [330, -40, 140, 520], feather: 30 }],
  },

  /* Calendar: lavender-to-blue body, light back tab that rises from behind, white dot grid. */
  calendar: {
    w: 447, h: 485,
    fields: { body: { base: '#3B8FFE', blobs: [{ x: 223, y: 70, rx: 280, ry: 130, c: '#A3A6FE' }], blur: 46 } },
    shapes() {
      return { tab: union(rrect(48, 0, 351, 120, 42)), body: union(rrect(0, 45, 447, 440, 74)) };
    },
    paint(g, F, ph, P) {
      flat(g, P.tab, '#BBE3FD');
      soft(g, P.body, F.body);
      g.fillStyle = WHITE;
      for (const [x, y] of [[113, 222], [223, 222], [333, 222], [113, 338], [223, 338]]) { g.beginPath(); g.arc(x, y, 30, 0, TAU); g.fill(); }
      g.strokeStyle = WHITE; g.lineWidth = 14;
      g.beginPath(); g.arc(333, 338, 24, 0, TAU); g.stroke();
    },
    // back tab (rises from behind) and the lower half below the mid-height fold (flips toward
    // the viewer: foreshortened, flared and blurred for ~3 frames, s02 E10)
    parts: [{ region: [-40, -40, 530, 85], feather: 2 }, { region: [-40, 263, 530, 300], feather: 6 }],
    fold: 263,
  },

  /* Picture card: green card + darker back layer, sky tint, white landscape line drawn left to right. */
  picture: {
    w: 512, h: 373,
    fields: { body: { base: '#0BBC5E', blobs: [{ x: 150, y: 190, rx: 175, ry: 150, c: '#75C6F8' }], blur: 52 } },
    shapes() { return { back: union(rrect(0, 26, 400, 321, 52)), front: union(rrect(32, 0, 480, 373, 58)) }; },
    paint(g, F, ph, P) { flat(g, P.back, '#009851'); soft(g, P.front, F.body); },
    line: [[118, 292], [222, 168], [298, 252], [350, 198], [440, 292]],
    sun: [398, 100, 28],
  },

  /* Folder: yellow body with a pink core tint, orange tab behind. */
  folder: {
    w: 569, h: 461,
    fields: { body: { base: '#FDDC38', blobs: [{ x: 440, y: 270, rx: 130, ry: 110, c: '#FFAEE1' }, { x: 80, y: 400, r: 110, c: '#FEEA75' }], blur: 40 } },
    shapes() { return { tab: union(rrect(0, 0, 250, 150, 40)), body: union(rrect(0, 62, 569, 399, 66)) }; },
    paint(g, F, ph, P) { flat(g, P.tab, '#F7A102'); soft(g, P.body, F.body); },
    parts: [{ region: [-60, -60, 470, 600], feather: 60 }],
  },

  /* Ticket: level amber-to-lemon card over a yellow back card tilted -8 deg (its top-right corner
   * shows above the front, its orange/pink bottom-left below it); notches, tear line and text
   * bars in white. Geometry measured on frames 2720-2724 (front 490 x 376, centre (961, 536)). */
  ticket: {
    w: 500, h: 490,
    fields: {
      body: { base: '#FDCB18', blobs: [{ x: 250, y: 70, rx: 330, ry: 80, c: '#FEBA02' }, { x: 250, y: 430, rx: 330, ry: 80, c: '#FEF54A' }, { x: 470, y: 250, rx: 70, ry: 200, c: '#FEC600' }], blur: 36 },
      back: { base: '#FED910', blobs: [{ x: 110, y: 470, rx: 220, ry: 90, c: '#FCB17A' }, { x: 330, y: 480, rx: 160, ry: 60, c: '#FEAD9C' }, { x: 430, y: 60, r: 90, c: '#FEC203' }], blur: 34 },
    },
    shapes() {
      const back = rotatePts(rrect(20, 34, 460, 410, 60), -8, 250, 239);
      return {
        back: union(back),
        front: union(rrect(5, 57, 490, 376, 56)),
        notches: union(circle(5, 245, 36), circle(495, 245, 36)),
        bars: union(rrect(70, 170, 180, 28, 14), rrect(70, 234, 124, 28, 14), rrect(70, 298, 154, 28, 14)),
      };
    },
    paint(g, F, ph, P) {
      soft(g, P.back, F.back);
      soft(g, P.front, F.body);
      g.save(); g.clip(P.front); flat(g, P.notches, WHITE); g.restore();
      flat(g, P.bars, WHITE);
      g.fillStyle = WHITE;
      for (let y = 100; y < 410; y += 52) { g.beginPath(); g.roundRect(340, y, 14, 30, 7); g.fill(); }
    },
    // the back card is smeared vertically through the short hold: a blurred copy of it alone
    // trails behind the intact icon
    parts: [{ trail: true, paint: (g, F, ph, P) => soft(g, P.back, F.back) }],
  },

  /* Video card: violet card over two lavender ghost layers, white play triangle. */
  video: {
    w: 371, h: 398,
    fields: { body: { base: '#7574FE', blobs: [{ x: 110, y: 200, rx: 120, ry: 200, c: '#699CFB' }], blur: 44 } },
    shapes() {
      return {
        g1: union(rrect(0, 40, 300, 318, 54)), g2: union(rrect(35, 20, 300, 358, 56)), front: union(rrect(71, 0, 300, 398, 62)),
        // play glyph: 103 x 108 px measured on frame 2740 (rounded triangle fitted to that box)
        tri: union(fitBox(rounded([[0, 0], [100, 58], [0, 116]], 14), 178, 145, 103, 108)),
      };
    },
    paint(g, F, ph, P) { flat(g, P.g1, '#E3E8FE'); flat(g, P.g2, '#CCD5FE'); soft(g, P.front, F.body); flat(g, P.tri, WHITE); },
  },

  /* Heart: one pink-to-rose ramp. */
  heart: {
    w: 403, h: 353,
    fields: { body: { linear: { x0: 0, y0: 0, x1: 403, y1: 353, stops: [[0, '#FF86BE'], [1, '#EF3E63']] }, blur: 34 } },
    shapes() {
      // each V side starts at its lobe's tangent point for the line to the tip, so the outline
      // leaves the lobe smoothly (no notch at the lobe-to-V joins)
      const tan = (cx, cy, r, px, py, side) => {
        const d = Math.hypot(px - cx, py - cy), a = Math.atan2(py - cy, px - cx) + side * Math.acos(r / d);
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      };
      return { body: union(circle(105, 105, 105), circle(298, 105, 105), rounded([tan(105, 105, 105, 201.5, 353, 1), [105, 104], [298, 104], tan(298, 105, 105, 201.5, 353, -1), [201.5, 353]], [0, 0, 0, 0, 30])) };
    },
    paint(g, F, ph, P) { soft(g, P.body, F.body); },
  },

  /* Photo frame: sky-to-lime ramp, white mountain + sun cut-outs. */
  photo: {
    w: 375, h: 374,
    fields: { body: { linear: { x0: 0, y0: 0, x1: 375, y1: 374, stops: [[0, '#2AA6E8'], [1, '#8FD84A']] }, blur: 46 } },
    shapes() {
      return {
        body: union(rrect(0, 0, 375, 374, 82)),
        cut: union(rounded([[66, 292], [150, 176], [208, 248], [250, 206], [316, 292]], 14), circle(262, 116, 34)),
      };
    },
    paint(g, F, ph, P) { soft(g, P.body, F.body); flat(g, P.cut, WHITE); },
  },

  /* Light bulb: amber-to-orange globe with a pale glow at the neck, violet base. */
  bulb: {
    w: 283, h: 360,
    fields: { globe: { linear: { x0: 0, y0: 0, x1: 0, y1: 300, stops: [[0, '#FFC85A'], [1, '#FF8A4C']] }, blobs: [{ x: 141.5, y: 250, rx: 70, ry: 55, c: '#FFD9C9' }, { x: 141.5, y: 262, rx: 34, ry: 26, c: WHITE }], blur: 26 } },
    shapes() {
      // neck sides are tangent to the globe (tangent points at about (30.3, 229) and (252.7, 229)),
      // so globe and neck read as one smooth outline (no notch at the joins)
      const tan = (px, py, side) => {
        const r = 141.5, d = Math.hypot(px - r, py - r), a = Math.atan2(py - r, px - r) + side * Math.acos(r / d);
        return [r + r * Math.cos(a), r + r * Math.sin(a)];
      };
      return { globe: union(circle(141.5, 141.5, 141.5, 140), rounded([tan(83, 296, 1), tan(200, 296, -1), [200, 296], [83, 296]], [0, 0, 8, 8])), base: union(rrect(86, 284, 111, 76, 30)) };
    },
    paint(g, F, ph, P) { flat(g, P.base, '#7B6CF6'); soft(g, P.globe, F.globe); },
  },

  /* Wallet: one pale card peeking out of a violet-to-magenta pocket, clasp with a white dot. */
  wallet: {
    w: 273, h: 240,
    fields: {
      body: { linear: { x0: 0, y0: 98, x1: 273, y1: 240, stops: [[0, '#7A6CF6'], [1, '#C565E8']] }, blur: 34 },
    },
    shapes() {
      return {
        card: union(rrect(14, 30, 245, 130, 36)),
        body: union(rrect(0, 98, 273, 142, 44)), clasp: union(rrect(186, 124, 87, 70, 32)),
      };
    },
    paint(g, F, ph, P) {
      flat(g, P.card, '#E3D2FB');
      soft(g, P.body, F.body);
      flat(g, P.clasp, '#5B4FD6');
      g.fillStyle = WHITE; g.beginPath(); g.arc(226, 159, 15, 0, TAU); g.fill();
    },
  },
};

/* ------------------------------------------------------------------ renderer */

const MARGIN = 24; // canvas margin around the icon bbox (icon-local px)

/**
 * Build the fields and silhouettes of every icon once. S = backing scale (stage px -> canvas px).
 * Per part: `cut` = feathered mask removed from the body ("main"); `take` = the mask the part is
 * copied with: the region dilated by `ext` (default feather + 70 px) so that, drawn behind the
 * body, it still covers the body's feathered cut while it is offset or blurred (no seam).
 * A `trail` part is copied with its plain region and not cut from the body.
 */
export function buildIcons(S) {
  const out = {};
  for (const [id, spec] of Object.entries(ICONS)) {
    const fields = {};
    for (const [k, f] of Object.entries(spec.fields)) fields[k] = makeField(spec.w, spec.h, S, f);
    const P = spec.shapes();
    const W = Math.ceil((spec.w + MARGIN * 2) * S), Hh = Math.ceil((spec.h + MARGIN * 2) * S);
    const mask = (r, fe) => {
      const c = newCanvas(W, Hh), g = c.getContext('2d');
      g.filter = fe > 0 ? `blur(${fe * S}px)` : 'none';
      g.setTransform(S, 0, 0, S, MARGIN * S, MARGIN * S);
      g.fillStyle = '#000';
      g.fill(regionPath(r));
      return c;
    };
    const cuts = [], takes = [];
    for (const p of spec.parts || []) {
      if (p.paint) { takes.push(null); continue; } // painted part: own paint, nothing cut
      const fe = p.feather ?? 16, D = p.ext ?? fe + 70, [x, y, w, h] = p.region;
      takes.push(mask(p.trail ? p.region : [x - D, y - D, w + 2 * D, h + 2 * D], fe));
      if (!p.trail) cuts.push(mask(p.region, fe));
    }
    out[id] = { id, spec, fields, P, cuts, takes, S, cache: null, canvases: null };
  }
  return out;
}

function newCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/**
 * Render an icon (full + main + parts) at rest into its canvases. Static icons are cached;
 * drift icons re-render when the phase changes (fields are pre-blurred, so this is cheap).
 * main = full minus the feathered cuts (or full itself); parts[i] = full inside take mask i.
 * @returns {{full:HTMLCanvasElement, main:HTMLCanvasElement, parts:HTMLCanvasElement[], M:number}}
 */
export function renderIcon(icon, ph = {}) {
  const { spec, S } = icon;
  const key = spec.drift ? JSON.stringify(ph) : 'static';
  if (icon.cache === key) return icon.canvases;
  const W = Math.ceil((spec.w + MARGIN * 2) * S), Hh = Math.ceil((spec.h + MARGIN * 2) * S);
  if (!icon.canvases) {
    const full = newCanvas(W, Hh);
    icon.canvases = { full, main: icon.cuts.length ? newCanvas(W, Hh) : full, parts: icon.takes.map(() => newCanvas(W, Hh)), M: MARGIN };
  }
  const { full, main, parts } = icon.canvases;
  const fg = full.getContext('2d');
  fg.setTransform(1, 0, 0, 1, 0, 0);
  fg.clearRect(0, 0, W, Hh);
  fg.setTransform(S, 0, 0, S, MARGIN * S, MARGIN * S);
  spec.paint(fg, icon.fields, ph, icon.P);
  if (main !== full) {
    const mg = main.getContext('2d');
    mg.setTransform(1, 0, 0, 1, 0, 0);
    mg.globalCompositeOperation = 'copy';
    mg.drawImage(full, 0, 0);
    mg.globalCompositeOperation = 'destination-out';
    for (const m of icon.cuts) mg.drawImage(m, 0, 0);
    mg.globalCompositeOperation = 'source-over';
  }
  icon.takes.forEach((m, i) => {
    const pg = parts[i].getContext('2d');
    pg.setTransform(1, 0, 0, 1, 0, 0);
    if (!m) {
      pg.clearRect(0, 0, W, Hh);
      pg.setTransform(S, 0, 0, S, MARGIN * S, MARGIN * S);
      spec.parts[i].paint(pg, icon.fields, ph, icon.P);
      return;
    }
    pg.globalCompositeOperation = 'copy';
    pg.drawImage(full, 0, 0);
    pg.globalCompositeOperation = 'destination-in';
    pg.drawImage(m, 0, 0);
    pg.globalCompositeOperation = 'source-over';
  });
  icon.cache = key;
  return icon.canvases;
}
