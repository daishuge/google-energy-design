/**
 * motion.js — renders /motion: canonical curves and springs, the K utilities, the 19 design
 * principles as tiny live demos, and the index of the 18 set pieces. MIT.
 */
import * as E from '/assets/energy/energy.js';
import { animate, canvas, icons, ic, fit, wireCopy, wireReplay, wirePause, wireSpeed, esc, replay, codeBlock, tealGlossDefs } from './live.js';
import { SECTIONS, fillAll, iconsIn, EXTRA_ICONS, giCanvas, MODE_NAMES } from './specimens.js';
import { SECTION_L, SECTION_M, FX_ICONS } from './fxspecimens.js';
import { K } from './kdemos.js';

const { progress, springStep, clamp, lerp } = E;
const $ = (r, s) => r.querySelector(s);
const $$ = (r, s) => [...r.querySelectorAll(s)];

const ENTRY = Object.fromEntries([...SECTIONS, SECTION_L, SECTION_M].flatMap((s) => s.entries).map((e) => [e.id, e]));

/** Render one catalogue tile (html + builder) into a host that acts as the tile. */
function useTile(host, id, i = 0) {
  const spec = ENTRY[id].tiles[i];
  host.classList.add(`ge-mode-${spec.mode}`);
  if (spec.cls) spec.cls.split(' ').filter((c) => c.startsWith('ge-')).forEach((c) => host.classList.add(c));
  if (spec.bg) host.style.background = spec.bg;
  const box = document.createElement('div');
  box.className = 'gx-fitbox';
  if (spec.html) box.innerHTML = fillAll(spec.html);
  host.append(box);
  spec.build?.(box, host, ENTRY[id]);
  fit(box);
}

/* ================================================================== curves */
const CANON = {
  settle: 'Ring spins, orbits, push-ins. Equals exp decay with τ 233 ms.',
  settleCamera: 'Camera pull-backs; cut at about 0.97.',
  emphasizedDecel: 'Layout pushes and card rises.',
  push: 'Macro push and glow spin.',
  accelerateIntoCut: '+10–21% zoom or comet speed into a hard cut.',
};
const SPRING_NOTE = {
  cameraPan: 'Camera hops. Critically damped: never bounces.',
  heroGrow: 'A control taking focus.',
  heroShrink: 'The previous hero letting go, faster.',
  shapeStretch: 'Shapes only: 11% overshoot.',
  bubbleDrift: 'Offsets drifting home, τ 160 ms.',
};
function curveCard(parent, { name, fn, dur, code, note, color, span }) {
  const c = document.createElement('div');
  c.className = 'gx-curve';
  c.innerHTML = `<div class="gx-curve__plot"></div><div class="gx-curve__track"><span class="gx-curve__puck"></span></div><div class="gx-curve__body"><b>${esc(name)}</b><code>${esc(code)}</code><span>${esc(note)}</span></div>`;
  parent.append(c);
  const W = 200, H = 130, pad = 12, top = 24;
  const cv = canvas($(c, '.gx-curve__plot'), W, H);
  cv.canvas.style.width = '100%';
  const X = (p) => pad + p * (W - 2 * pad), Y = (v) => H - pad - v * (H - top - pad);
  const pts = Array.from({ length: 121 }, (_, i) => [X(i / 120), Y(fn(i / 120))]);
  const puck = $(c, '.gx-curve__puck');
  const draw = (p) => {
    const g = cv.g; cv.clear('#000');
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(1), Y(0)); g.moveTo(X(0), Y(1)); g.lineTo(X(1), Y(1)); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 2; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    const q = clamp(p), v = fn(q);
    g.strokeStyle = color; g.lineWidth = 2.5; g.beginPath(); pts.slice(0, Math.round(q * 120) + 1).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    g.fillStyle = color; g.beginPath(); g.arc(X(q), Y(v), 5, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.font = "500 10.5px 'Google Sans Flex'"; g.fillText(span, pad, 14);
    puck.style.left = `calc(${(v * 100).toFixed(2)}% - ${(v * 26).toFixed(2)}px)`;
    puck.style.background = color;
  };
  animate(c, { duration: dur, hold: 0.8, poster: dur, update: (t) => draw(t / dur) });
  return c;
}
function renderCurves(root) {
  const s = root.querySelector('#curves');
  const row = $(s, '[data-curves]');
  for (const name of E.CANONICAL_EASINGS) {
    const [x1, y1, x2, y2, ms] = E.EASING_TOKENS[name];
    curveCard(row, { name, fn: E.EASE[name], dur: ms / 1000, code: `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2}) · ${ms} ms`, note: CANON[name], color: '#F9CD35', span: `${ms} ms` });
  }
  const srow = $(s, '[data-springs]');
  for (const [name, spec] of Object.entries(E.SPRING)) {
    const span = Math.max(0.5, Math.min(1.6, 7 / (spec.zeta * spec.omega)));
    curveCard(srow, { name, fn: (p) => springStep(p * span, { omega: spec.omega, zeta: spec.zeta }), dur: span, code: `ω ${spec.omega} · ζ ${spec.zeta}`, note: SPRING_NOTE[name] || '', color: spec.zeta < 1 ? '#FC7768' : '#28B47A', span: `${Math.round(span * 1000)} ms window` });
  }
}

/* ================================================================== measured motion (energy.js 0.2, energy-fx.js) */
/** Plot helper: samples as dots, curves as lines, a puck riding the first curve. */
function plotCard(view, { curves, dots = [], dur, span }) {
  const W = 260, H = 150, pad = 14, top = 22;
  const cv = canvas(view, W, H);
  cv.canvas.style.width = '100%';
  const X = (p) => pad + p * (W - 2 * pad), Y = (v) => H - pad - v * (H - top - pad);
  const lines = curves.map((c) => ({ ...c, pts: Array.from({ length: 161 }, (_, i) => [X(i / 160), Y(c.fn(i / 160))]) }));
  return (p) => {
    const g = cv.g; cv.clear('#000');
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(1), Y(0)); g.moveTo(X(0), Y(1)); g.lineTo(X(1), Y(1)); g.stroke();
    for (const l of lines) {
      g.strokeStyle = l.color; g.lineWidth = l.width || 2; g.setLineDash(l.dash || []);
      g.beginPath(); l.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    }
    g.setLineDash([]);
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (const [dx, dy] of dots) { g.beginPath(); g.arc(X(dx), Y(dy), 2.2, 0, 7); g.fill(); }
    const q = clamp(p), l0 = lines[0];
    g.fillStyle = l0.color; g.beginPath(); g.arc(X(q), Y(l0.fn(q)), 5, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.font = "500 10.5px 'Google Sans Flex'"; g.fillText(span, pad, 13);
  };
}

const PAN_D = E.CAMERA_PAN_SAMPLES[E.CAMERA_PAN_SAMPLES.length - 1][0];
const DEV_SAMPLES = [[0, 0], [0.12, 0.08], [0.2, 0.31], [0.3, 0.7], [0.45, 0.9], [0.7, 0.97], [1, 1]];
const MEASURED = [
  {
    title: 'cameraPanMeasured', line: 'The s03 camera pan as measured: a monotone curve through 19 tracked samples (white dots). The dashed line is the best no-overshoot cubic-bezier, which lags it mid-move.',
    build(view, card) {
      const [x1, y1, x2, y2] = E.EASING_TOKENS.cameraPanMeasured;
      const draw = plotCard(view, { curves: [{ fn: E.EASE.cameraPanMeasured, color: E.SPECTRUM.yellow, width: 2.5 }, { fn: E.cubicBezier(x1, y1, x2, y2), color: E.EDGE_LIGHT_SOURCE.blue, width: 1.5, dash: [4, 4] }], dots: E.CAMERA_PAN_SAMPLES.map(([t, v]) => [t / PAN_D, v]), span: '1150 ms · samples, monotone, bezier fit' });
      animate(card, { duration: 1.15, hold: 0.8, poster: 1.15, update: (t) => draw(t / 1.15) });
    },
    code: `import { EASE, CAMERA_PAN_SAMPLES } from '/assets/energy/energy.js';
const p = EASE.cameraPanMeasured(clamp(u / 1.15));   // exact measured curve, no overshoot
el.style.transitionTimingFunction = EASE.cameraPanMeasured.css;   // live pages only: CSS linear()`,
  },
  {
    title: 'monotoneCurve', line: 'Drive measured per-frame samples directly. Linear keyframes kink at every sample (grey); the monotone cubic (yellow) passes through each one, stays C1 and never overshoots.',
    build(view, card) {
      const mono = E.monotoneCurve(DEV_SAMPLES);
      const lin = (p) => E.keyframes(p, DEV_SAMPLES);
      const draw = plotCard(view, { curves: [{ fn: mono, color: E.SPECTRUM.yellow, width: 2.5 }, { fn: lin, color: 'rgba(255,255,255,.45)', width: 1.5 }], dots: DEV_SAMPLES, span: 'device y · 7 samples' });
      animate(card, { duration: 1.2, hold: 0.8, poster: 1.2, update: (t) => draw(t / 1.2) });
    },
    code: `import { monotoneCurve } from '/assets/energy/energy.js';
const devY = monotoneCurve([[0, 0], [.12, .08], [.2, .31], [.3, .7], [.45, .9], [.7, .97], [1, 1]]);   // build once
y = devY(t);                       // arrays of values work too: one curve per channel
monotoneCurve(samples, { extrapolate: 'linear' });   // continue along the end tangents`,
  },
  {
    title: 'linearCSS', line: 'Any easing function as a CSS linear() string, for hover and page transitions outside the stage. The block below is generated live from EASE.settle.',
    build(view, card) {
      const draw = plotCard(view, { curves: [{ fn: E.EASE.settle, color: E.SPECTRUM.yellow, width: 2.5 }], dots: Array.from({ length: 25 }, (_, i) => [i / 24, E.EASE.settle(i / 24)]), span: 'settle · 24 linear() segments' });
      animate(card, { duration: 0.93, hold: 0.8, poster: 0.93, update: (t) => draw(t / 0.93) });
    },
    code: () => `import { EASE, linearCSS } from '/assets/energy/energy.js';
linearCSS(EASE.settle, 24);
// ${E.linearCSS(E.EASE.settle, 24)}`,
  },
  { title: 'Tilt-settle about a fixed edge', line: 'placeDevice: the device tilts back and settles while its bottom edge stays where the footage has it.', tile: ['L5', 0], viewH: 320, code: () => ENTRY.L5.js },
  { title: 'Edge-light sweep', line: 'createEdgeLight: the comet sweeps 1.4 laps on emphasizedDecel while the halo calms; hue stays fixed to angle.', tile: ['L2', 0], code: () => ENTRY.L2.js },
  { title: 'Directional smear', line: 'axisBlur smears one axis only, on the moving part, decaying over about 120 ms.', tile: ['M10', 0], code: () => ENTRY.M10.js },
  { title: 'Gradient-icon parade', line: 'Holds shrink from 550 to 83 ms; each icon’s top band arrives with a vertical smear.', tile: ['J2', 1], code: () => ENTRY.J2.js },
];
function renderMeasured(root) {
  const g = root.querySelector('[data-measured]');
  for (const m of MEASURED) {
    const card = document.createElement('div');
    card.className = 'gx-principle gx-principle--code';
    card.dataset.replayScope = '';
    card.innerHTML = `<div class="gx-principle__view"></div><div class="gx-principle__body"><span class="gx-principle__title" style="grid-column:1 / -1">${esc(m.title)} <button class="gx-btn gx-btn--quiet gx-btn--icon" type="button" data-replay aria-label="Replay ${esc(m.title)}" style="float:right; margin:-8px -8px 0 0">${ic('replay')}</button></span><p class="gx-principle__line" style="grid-column:1 / -1">${esc(m.line)}</p></div>`;
    if (m.viewH) card.style.gridTemplateRows = `${m.viewH}px auto auto`;
    g.append(card);
    const view = $(card, '.gx-principle__view');
    try {
      if (m.tile) useTile(view, m.tile[0], m.tile[1]);
      else { view.style.background = '#000'; view.style.padding = '8px'; m.build(view, card); }
    } catch (err) { console.error(m.title, err); }
    const det = document.createElement('details');
    det.className = 'gx-entry__code';
    det.innerHTML = '<summary>JavaScript</summary>';
    det.append(codeBlock(typeof m.code === 'function' ? m.code() : m.code, 'js', m.tile && m.tile[0].match(/^L/) ? 'JavaScript · energy-fx.js' : 'JavaScript · energy.js'));
    card.append(det);
  }
}

/* ================================================================== K utilities */
function renderK(root) {
  const g = root.querySelector('[data-k]');
  for (const k of K) {
    const card = document.createElement('div');
    card.className = 'gx-principle';
    card.style.gridTemplateRows = '218px auto';
    card.id = k.id;
    card.dataset.replayScope = '';
    card.innerHTML = `<div class="gx-principle__view gx-tile ge-mode-${k.mode}" style="padding:10px 8px 40px; min-height:0"><div class="gx-fitbox"></div><div class="gx-tile__cap"><span class="gx-tile__state"></span><span>${esc(MODE_NAMES[k.mode])}</span></div></div><div class="gx-principle__body"><span class="gx-principle__n">${k.id}</span><span class="gx-principle__title">${esc(k.name)} <button class="gx-btn gx-btn--quiet gx-btn--icon" type="button" data-replay aria-label="Replay ${esc(k.name)}" style="float:right; margin:-8px -8px 0 0">${ic('replay')}</button></span><p class="gx-principle__line">${esc(k.spec)}</p></div>`;
    g.append(card);
    const view = $(card, '.gx-principle__view'), box = $(card, '.gx-fitbox');
    box.innerHTML = fillAll(k.html);
    k.build(box, view);
    fit(box);
  }
}

/* ================================================================== principles */
const PRINCIPLES = [
  ['Light is the only ink', 'On dark stages a control has no outline until moving light touches it.', (v) => useTile(v, 'A1', 0)],
  ['Glow is state', 'Idle is unlit, working is moving light, done is a rim that lingers and fades.', (v) => useTile(v, 'E1', 0)],
  ['Spectral edges', 'Hue is fixed to angle; motion comes from the mask, never from cycling hues.', (v) => useTile(v, 'A2', 2)],
  ['Light comes from below', 'Surfaces are lit by a strip under the baseline; auras pool at the bottom.', (v) => useTile(v, 'A3', 1)],
  ['One continuous hue wheel', 'Four plateaus joined by bright bridges. Blends travel around the wheel, never through grey.', (v) => {
    v.classList.add('ge-mode-paper');
    v.innerHTML = '<div class="gx-ring" style="width:116px; height:116px; border-radius:50%; background:conic-gradient(from var(--ge-angle), var(--ge-spectrum-stops)); -webkit-mask:radial-gradient(closest-side, transparent 55%, #000 56%); mask:radial-gradient(closest-side, transparent 55%, #000 56%)"></div>';
    const r = $(v, '.gx-ring');
    animate(v, { continuous: true, update: (t) => r.style.setProperty('--ge-angle', `${(t * 40) % 360}deg`) });
  }],
  ['Crisp silhouette, soft interior', 'Edges stay sharp; softness lives inside, in blends, smear and defocus.', (v) => {
    v.classList.add('ge-mode-paper');
    v.innerHTML = '<div class="gx-row" style="gap:28px"><span data-gi></span><span class="ge-cmark" style="--ge-cmark-size:84px" role="img" aria-label="C mark"></span></div>';
    giCanvas($(v, '[data-gi]'), 'heart', 84);
  }],
  ['Colour grows from the centre', 'A new state floods out from the medial axis; the old colour survives as a rim.', (v) => {
    v.classList.add('ge-mode-paper');
    const S = E.SPECTRUM, hues = [S.green, S.yellow, S.red, S.pink, S.violet, S.blue];
    v.innerHTML = `<div style="position:relative; width:200px; height:72px; border-radius:36px; overflow:hidden; background:${hues[0]}">${hues.slice(1).map((c) => `<span style="position:absolute; inset:0; border-radius:36px; background:${c}"></span>`).join('')}</div>`;
    const ls = $$(v, 'span');
    animate(v, { duration: 0.9, hold: 0.8, update: (t) => ls.forEach((l, i) => { const e = progress(t, 0.1 + i * 0.067, 0.1 + i * 0.067 + 0.2, 'emphasizedDecel'); const rim = (i + 1) * 3.2; const ix = lerp(100, rim, e), iy = lerp(36, rim, e); l.style.inset = `${iy.toFixed(1)}px ${ix.toFixed(1)}px`; l.style.opacity = e > 0 ? '1' : '0'; }) });
  }],
  ['Expressive shape is a status channel', 'Morphs are fast (100 ms) and land on milestones; idle spins are slow.', (v) => useTile(v, 'E3', 0)],
  ['Halftone atmospheres', 'Empty space carries energy as a dot texture, dark behind the focal object.', (v) => useTile(v, 'B3', 0)],
  ['Results arrive as colour fields', 'Output develops from a flat fog on a field of its own key hue.', (v) => useTile(v, 'F5', 0)],
  ['Cut on motion, settle, accelerate out', 'Shots enter moving and decay with τ 150–330 ms; exits speed up into the cut.', (v) => { const k = K[0]; v.classList.add(`ge-mode-${k.mode}`); const b = document.createElement('div'); b.className = 'gx-fitbox'; b.innerHTML = fillAll(k.html); v.append(b); k.build(b, v); fit(b); }],
  ['The camera breathes, never bounces', 'Camera moves are critically damped; overshoot is reserved for shapes.', (v) => {
    v.classList.add('ge-mode-navy');
    v.innerHTML = `<div class="gx-stack" style="gap:18px; justify-items:start; width:230px"><div style="display:flex; gap:10px; align-items:center; font:500 11px/1 var(--ge-font-sans); color:#A8A8AD"><span style="width:60px">camera</span><span data-cam style="display:block; width:40px; height:24px; border-radius:12px; background:var(--ge-navy-primary)"></span></div><div style="display:flex; gap:10px; align-items:center; font:500 11px/1 var(--ge-font-sans); color:#A8A8AD"><span style="width:60px">shape</span><span data-shape style="display:block; width:40px; height:24px; border-radius:12px; background:var(--ge-navy-press-warm)"></span></div></div>`;
    const cam = $(v, '[data-cam]'), sh = $(v, '[data-shape]');
    animate(v, { duration: 1.4, hold: 0.6, update: (t) => { cam.style.transform = `translateX(${(110 * springStep(t - 0.2, 'cameraPan')).toFixed(1)}px)`; sh.style.width = `${(40 + 110 * springStep(t - 0.2, 'shapeStretch')).toFixed(1)}px`; } });
  }],
  ['AI output develops; user input pops', 'User words appear instantly; machine words resolve through blur and ink.', (v) => {
    v.classList.add('ge-mode-lavender');
    v.innerHTML = '<div class="gx-stack" style="gap:10px; width:240px; justify-items:stretch"><div class="ge-chat-bubble ge-chat-bubble--transcript" data-u style="justify-self:end; font-size:13px; line-height:18px; padding:10px 13px"></div><div data-a style="font:400 14px/1.35 var(--ge-font-sans); color:#0B0B0B"></div></div>';
    const u = E.createWordPop($(v, '[data-u]'), { text: 'What date is my flight?', cadence: 0.15 });
    const a = E.createBlurReveal($(v, '[data-a]'), { text: 'Your trip is set for March 15 to 22.', mode: 'word', ink: [[0.9, '#A6BBF3'], [1.2, '#436AD1'], [1.5, '#0B0B0B']] });
    animate(v, { duration: 2, hold: 0.8, update: (t) => { u.setTime(t); a.setTime(t - 0.8); } });
  }],
  ['Metronomic rhythm', '50 ms per character, 110 and 150 ms per word, 200 ms dots, 300 ms avatar steps.', (v) => {
    v.classList.add('ge-mode-night');
    const rows = [[50, 'char'], [110, 'AI word'], [150, 'user word'], [200, 'status dot'], [300, 'avatar']];
    v.innerHTML = `<div class="gx-stack" style="gap:7px; justify-items:start">${rows.map(([ms, l]) => `<div style="display:flex; gap:8px; align-items:center; font:500 10.5px/1 var(--ge-font-sans); color:#bbb"><span style="width:62px">${l} ${ms}</span><span class="gx-ladder__dots" data-ms="${ms}">${'<i></i>'.repeat(12)}</span></div>`).join('')}</div>`;
    const rs = $$(v, '[data-ms]');
    animate(v, { duration: 3.6, hold: 0, update: (t) => rs.forEach((r) => { const n = Math.floor(t / (+r.dataset.ms / 1000)) % 13; $$(r, 'i').forEach((d, i) => d.classList.toggle('is-on', i < n)); }) });
  }],
  ['Construction made visible', 'Keylines tangent to every box turn the frame into a moving spec sheet.', (v) => useTile(v, 'B4', 0)],
  ['Near-black on black, near-white on white', 'Contrast lives in type and light. No shadows in the dark.', (v) => {
    v.innerHTML = '<div style="position:absolute; inset:0; display:grid; grid-template-columns:1fr 1fr"><div style="background:#000; display:grid; place-items:center"><div style="width:84px; height:84px; border-radius:20px; background:#16151A; display:grid; place-items:center; color:#EBECF5; font:400 12px/1 var(--ge-font-sans)">#16151A</div></div><div style="background:#fff; display:grid; place-items:center"><div style="width:84px; height:84px; border-radius:20px; background:#ECF0F3; display:grid; place-items:center; color:#1F1F1F; font:400 12px/1 var(--ge-font-sans)">#ECF0F3</div></div></div>';
  }],
  ['Centre and scale ladder', 'One family from watch to desktop, bottom-aligned, ×1.55 per step.', (v) => {
    v.classList.add('ge-mode-underglow');
    const hs = [26, 40, 62, 96, 120];
    v.innerHTML = `<div class="gx-row" style="gap:8px; align-items:flex-end">${hs.map((h, i) => `<div class="ge-slab ge-slab--underglow ge-underlight" style="width:${[26, 30, 38, 48, 58][i]}px; height:${h}px; --ge-slab-w:${[26, 30, 38, 48, 58][i]}px; --ge-slab-h:${h}px"></div>`).join('')}</div>`;
  }],
  ['Hide the seams', 'A hidden hue gap, a morph at peak velocity, a 50 ms wash, an additive flash.', (v) => useTile(v, 'A7', 0)],
  ['Conversation breaks the frame', 'Transcript and answer bubbles overhang the device edge by about 50 dp.', (v) => useTile(v, 'G1', 0)],
];
function renderPrinciples(root) {
  const g = root.querySelector('[data-principles]');
  PRINCIPLES.forEach(([title, line, build], i) => {
    const card = document.createElement('div');
    card.className = 'gx-principle';
    card.id = `p${i + 1}`;
    card.dataset.replayScope = '';
    card.innerHTML = `<div class="gx-principle__view"></div><div class="gx-principle__body"><span class="gx-principle__n">${String(i + 1).padStart(2, '0')}</span><span class="gx-principle__title">${esc(title)}</span><p class="gx-principle__line">${esc(line)}</p></div>`;
    g.append(card);
    const v = $(card, '.gx-principle__view');
    try { build(v); } catch (err) { console.error(`principle ${i + 1}`, err); }
    card.addEventListener('click', (e) => { if (!e.target.closest('a,button')) replay(card); });
  });
}

/* ================================================================== set pieces */
const SP = [
  ['SP1', 'Aurora bloom to comet pill', '0.00–4.35', '01-spectral-night', 0.083, 'night', 'B1 · A4 · A1 · G3 · C1'],
  ['SP2', 'Macro glyph sweep + centre-out wipe', '4.367–5.38', '02-brand-c', 4.367, 'paper', 'J1 · K14'],
  ['SP3', 'Ring + orbit particles', '6.40–7.58', '02-brand-c', 6.4, 'paper', 'J1 · J4'],
  ['SP4', 'Planet + moons beat cycle', '7.58–9.60', '02-brand-c', 7.583, 'paper', 'J4 · K1'],
  ['SP5', 'Bubble-grid ripple to match cut', '9.617–10.717', '02-brand-c', 9.617, 'paper', 'J3 · A7 · K2'],
  ['SP6', 'Component-cloud spring tour', '10.717–13.783', '03-component-cloud', 10.717, 'navy', 'D1–D8 · E4 · A6 · K11 · K4'],
  ['SP7', 'Generate to Generating morph', '12.683–13.283', '03-component-cloud', 12.683, 'navy', 'D3 · E1 · E2 · A1'],
  ['SP8', 'Spark toss', '13.933–14.833', '03-component-cloud', 13.933, 'night', 'J5'],
  ['SP9', 'Halftone typing to colour-field reveal', '14.85–18.65', '04-ember-colour-field', 14.85, 'ember', 'B2 · C1 · C5 · C8 · F5 · K3'],
  ['SP10', 'Device continuum keyline lineup', '18.65–21.38', '05-underglow-lineup', 18.65, 'underglow', 'D3 · H3 · F2 · F1 · B4 · K16'],
  ['SP11', 'Liquid blob genesis', '21.40–22.48', '06-teal-agentic', 21.4, 'teal', 'D3 · K14'],
  ['SP12', 'Dot-to-pill activation lens', '22.50–23.57', '06-teal-agentic', 22.5, 'teal', 'B3 · C1'],
  ['SP13', 'Agent progress with shape morph', '25.617–27.783', '06-teal-agentic', 25.617, 'teal', 'E3 · E6 · F4 · E5 · G1 · C8'],
  ['SP14', 'Hover, macro push, comet sweep, voice', '27.80–30.95', '07-light-search', 27.8, 'light', 'H5 · C3 · A2 · C2 · C6 · K7 · K13 · K15'],
  ['SP15', 'Lasso to visual result', '30.92–32.93', '08-lavender-voice', 30.917, 'lavender', 'K8 · K9 · I1 · I2 · F7'],
  ['SP16', 'Field, voice surface, greeting', '34.12–37.20', '08-lavender-voice', 34.117, 'lavender', 'H4 · K10 · B5 · K6 · G2 · E7'],
  ['SP17', 'Voice conversation: transcript, status, answer', '37.20–42.08', '08-lavender-voice', 37.2, 'lavender', 'G1 · K5 · E1 · F6 · B5'],
  ['SP18', 'Icon parade strobe to end mark', '42.08–50.00', '09-parade-end', 42.083, 'paper', 'A5 · J2 · K14 · J1'],
];
const SP_LOOK = {
  // [ground, ink, light strip]: strips are energy.css variables (generated from tokens.json, BT.709)
  night: ['#000', '#fff', 'linear-gradient(90deg, var(--ge-spectrum-light-navy), var(--ge-spectrum-light-green), var(--ge-spectrum-light-yellow), var(--ge-spectrum-light-red), var(--ge-spectrum-light-violet))'],
  paper: ['#fff', '#0B0B0B', 'conic-gradient(var(--ge-spectrum-stops))'],
  navy: ['#000', '#ECEBF1', 'var(--ge-navy-primary)'],
  ember: ['#000', '#fff', 'linear-gradient(90deg, var(--ge-ember-dot-ember), var(--ge-ember-dot-magenta), var(--ge-ember-dot-violet))'],
  underglow: ['#000', '#EBECF5', 'linear-gradient(90deg, var(--ge-underglow-glow-deep), var(--ge-underglow-glow-core), var(--ge-underglow-glow-deep))'],
  teal: ['var(--ge-teal-field)', 'var(--ge-teal-text)', 'var(--ge-teal-mint)'],
  light: ['#fff', '#0B0B0B', 'linear-gradient(90deg, var(--ge-edge-source-blue), var(--ge-edge-source-violet), var(--ge-edge-source-magenta), var(--ge-edge-source-red), var(--ge-edge-source-orange), var(--ge-edge-source-yellow), var(--ge-edge-source-green))'],
  lavender: ['#fff', '#0B0B0B', 'linear-gradient(90deg, var(--ge-lavender-aura-mint), var(--ge-lavender-aura-sky), var(--ge-lavender-aura-periwinkle), var(--ge-lavender-aura-lavender))'],
};
function renderSetPieces(root) {
  const g = root.querySelector('[data-sp]');
  g.innerHTML = SP.map(([id, title, time, scene, t, mode, parts]) => {
    const [bg, ink, light] = SP_LOOK[mode];
    const links = esc(parts);
    return `<a class="gx-sp__item" href="/scenes/${scene}.html?t=${t}"><span class="gx-sp__n" style="--gx-sp-bg:${bg}; --gx-sp-ink:${ink}; --gx-sp-light:${light}">${id.replace('SP', '')}</span><span class="gx-sp__title">${esc(title)}</span><span class="gx-sp__time">${esc(time)} s · /scenes/${esc(scene)}</span><span class="gx-sp__parts">${links}</span><span class="gx-sp__go">${ic('arrow_forward')}</span></a>`;
  }).join('');
}

async function main() {
  tealGlossDefs();
  const names = new Set([...EXTRA_ICONS, ...FX_ICONS, 'replay', 'pause', 'play_arrow', 'arrow_forward']);
  for (const id of ['A1', 'E1', 'A2', 'A3', 'E3', 'B3', 'F5', 'B4', 'A7', 'G1', 'L2', 'L5', 'M10', 'J2']) for (const t of ENTRY[id].tiles) iconsIn(t.html || '').forEach((n) => names.add(n));
  for (const k of K) iconsIn(k.html).forEach((n) => names.add(n));
  await icons([...names]);
  const root = document.getElementById('main');
  renderCurves(root);
  renderMeasured(root);
  renderK(root);
  renderPrinciples(root);
  renderSetPieces(root);
  wireCopy(); wireReplay();
  wirePause(document.querySelector('.gx-pause'));
  wireSpeed(document.querySelector('.gx-speed'));
  $$(document, '[data-replay-all]').forEach((b) => b.addEventListener('click', () => replay(b.closest('section'))));
  const links = [...document.querySelectorAll('.gx-index a')];
  const io = new IntersectionObserver((es) => { for (const e of es) { const h = `#${e.target.id}`; links.forEach((a) => { if (e.isIntersecting) a.classList.toggle('is-current', a.getAttribute('href') === h); else if (a.getAttribute('href') === h) a.classList.remove('is-current'); }); } }, { rootMargin: '-30% 0px -60% 0px' });
  document.querySelectorAll('.gx-section').forEach((s) => io.observe(s));
  document.documentElement.classList.add('gx-ready');
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

main().catch((err) => { console.error(err); document.getElementById('main')?.insertAdjacentHTML('beforeend', '<div class="site-wrap"><p class="gx-note">The motion lab failed to load. Reload the page to try again.</p></div>'); });
