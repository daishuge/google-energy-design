/**
 * _lab — developer smoke test that exercises every energy.js primitive in one deterministic
 * 8-second window (video time is used only as a clock here; this is not a film rebuild).
 * Page 1 (0-4 s): the original primitives. Page 2 (4-8 s): foundation v2 lifts and corrections
 * (monotoneCurve, EASE.cameraPanMeasured, axisBlur, comet colorAt / pure glow / padding, clover,
 * spin keyframes, measured cMarkMorph, per-group orbit particles + streaks, spark presets,
 * halftone sparkle / dots options, aurora under a transform, film voice track, typewriter epsilon
 * + caret hold, blur reveal timing / ghost / line rise / ink lag, word pop words + right anchor,
 * loadIcon default base). Open /scenes/_lab.html?t=6. Keep it as a living API reference; it is
 * not linked from the site.
 */
import {
  progress, keyframes, EASE, springStep, mixOklab, spectrum, conicGradientCSS,
  createAurora, createComet, pillPath, ellipsePath, COMET_LASSO_TRAIL,
  edgeLightAt, applyEdgeLight, createHalftoneSparkle, createHalftoneDots,
  drawKeylines, createTypewriter, createBlurReveal, createWordPop, caretOn,
  createVoiceTrack, waveGlyphHeights, createCounter, flashAlpha, listeningDots, statusDots,
  morphLoaderAt, morphShapePath, drawConicRing, orbitParticles, drawOrbitParticles,
  sparkSVG, drawCMark, drawCMarkMorph, el, loadIcon,
  // foundation v2
  monotoneCurve, CAMERA_PAN_SAMPLES, cubicBezier, axisBlur, drawAxisBlur, polylinePath, spectrum as hue,
  shapePath, SHAPE_COEFFS, cMarkMorph, orbitParticleStreaks, SPARK_PRESETS, VOICE_TRACK_FRONTS,
  clamp, bell, smoothstep, lerp, mod,
} from '/assets/energy/energy.js';

let S = {};
const P2 = 4; // page 2 starts here
const CELL_W = 480, CELL_H = 270;
const cell = (c, r) => ({ x: c * CELL_W, y: r * CELL_H });

/* ---------------------------------------------------------------- page 2 data */
// monotoneCurve demo: irregular samples (with a flat run, where a cubic spline would overshoot)
const MONO = [[0, 0], [0.4, 0.1], [0.8, 0.7], [1.2, 0.72], [1.6, 0.72], [2, 1]];
const monoHold = monotoneCurve(MONO);
const monoLin = monotoneCurve(MONO, { extrapolate: 'linear' });
const panBezier = cubicBezier(...EASE.cameraPanMeasured.points);
// spin keyframes (s06-like: fast spin during the morph frames, then settle)
const SPIN_KEYS = [[0, 0], [0.4, 10], [0.45, 50], [0.5, 105], [0.55, 128], [0.7, 140], [2, 160]];
// blur reveal: s01-style timing (all letters start together, later letters take longer)
const HERO_TIMING = [...'Ask anything'.replace(' ', '')].map((_, i) => [0.15 + 0.02 * (i % 3), 0.6 + 0.12 * i]);

function drawPlot(g, x, y, w, h, fns, u, samples) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1;
  g.strokeRect(0.5, 0.5, w, h);
  const X = (v) => v * w, Y = (v) => h - v * h * 0.8 - h * 0.1;
  for (const { f, color, x0 = 0, x1 = 1 } of fns) {
    g.strokeStyle = color; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i <= 200; i++) { const p = i / 200, v = f(lerp(x0, x1, p)); i ? g.lineTo(X(p), Y(v)) : g.moveTo(X(p), Y(v)); }
    g.stroke();
    const p = clamp(u), v = f(lerp(x0, x1, p));
    g.fillStyle = color; g.beginPath(); g.arc(X(p), Y(v), 5, 0, Math.PI * 2); g.fill();
  }
  if (samples) {
    g.fillStyle = '#fff';
    for (const [sx, sy] of samples) { g.beginPath(); g.arc(X(sx), Y(sy), 3, 0, Math.PI * 2); g.fill(); }
  }
  g.restore();
}

function labelEl(text, c, r) {
  const { x, y } = cell(c, r);
  return el('div', { class: 'lab2-label', text, style: { left: `${x + 16}px`, top: `${y + 10}px` } });
}

export default {
  id: '_lab',
  title: 'Primitives lab',
  t0: 0,
  t1: 8,
  mode: 'night',
  poster: 2.2,

  async mount(root, ctx) {
    /* ------------------------------------------------------------ page 1 */
    const p1 = el('div', { class: 'lab-page lab-p1' });
    root.append(p1);
    const c = ctx.canvas();
    const light = el('div', { class: 'lab-light ge-mode-light' }, [
      el('div', { class: 'ge-prompt-card ge-edge-light', style: { '--ge-w': '420px', '--ge-h': '130px' } }, [
        el('div', { class: 'ge-prompt-card__text', text: 'Ask anything' }),
        el('div', { class: 'ge-prompt-card__row', html: `<span class="ge-prompt-card__add">${await loadIcon('add', { size: 20 })}</span><span class="ge-spacer"></span>${await loadIcon('mic', { size: 20 })}<span class="ge-prompt-card__send">${await loadIcon('arrow_upward', { size: 20 })}</span>` }),
      ]),
    ]);
    p1.append(light);
    const tw = el('div', { class: 'lab-type ge-type-body-l' });
    const br = el('div', { class: 'lab-reveal ge-type-stage-hero' });
    const wp = el('div', { class: 'lab-words ge-type-body' });
    const ctr = el('div', { class: 'lab-counter ge-progress-counter' });
    const status = el('div', { class: 'lab-status' });
    const morph = el('svg', { class: 'lab-morph', viewBox: '-60 -60 120 120', width: 120, height: 120 });
    morph.innerHTML = '<defs><radialGradient id="lab-gloss" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#24F2D0"/><stop offset=".7" stop-color="#21D9B6"/><stop offset=".92" stop-color="#1BC09F"/><stop offset="1" stop-color="#26E6CA"/></radialGradient></defs><path fill="url(#lab-gloss)"/>';
    const spark = el('div', { class: 'lab-spark', html: sparkSVG({ size: 64, fill: '#9D96FA' }) });
    const comet = el('div', { class: 'lab-comet-css ge-comet-border ge-comet-border--neutral', html: '<span class="ge-comet-border__glow"></span><span>CSS comet border</span>' });
    const cm = el('span', { class: 'lab-cmark ge-cmark', style: { '--ge-cmark-size': '96px' } });
    p1.append(tw, br, wp, ctr, status, morph, spark, comet, cm);

    /* ------------------------------------------------------------ page 2 */
    const p2 = el('div', { class: 'lab-page lab-p2' });
    root.append(p2);
    // software-backed canvas: deterministic blur filters for the determinism check
    const c2 = ctx.canvas({ willReadFrequently: true });
    const labels = [
      ['monotoneCurve (white samples; green hold, amber linear extrapolation)', 0, 0],
      ['axisBlur / drawAxisBlur: horizontal and vertical smear', 1, 0],
      ['createComet: core 0 pure glow (top), colorAt + glowAt field (bottom)', 2, 0],
      ['createComet: blurred passes padded (big blur, open path, short comet)', 3, 0],
      ['SHAPE_COEFFS.clover a8 -0.02 + morphLoaderAt spin keyframes', 0, 1],
      ['cMarkMorph: measured s02 frames (strip p = 0..1, live loop)', 1, 1],
      ['orbitParticles per-group births + orbitParticleStreaks', 2, 1],
      ['SPARK_PRESETS: default / bold / plump', 3, 1],
      ['createHalftoneSparkle lo/hi/shadow, color param, tint ramp', 0, 2],
      ['createHalftoneDots warp 26 + ribbon field + regions', 1, 2],
      ['createAurora under translate(.)+scale(.25)', 2, 2],
      ['createVoiceTrack film defaults (fronts, pre-light, ageing)', 3, 2],
      ['createTypewriter epsilon + caretHold .467', 0, 3],
      ['createBlurReveal timing / ghost / lineRise / inkLag', 1, 3],
      ['createWordPop words + anchor right', 2, 3],
      ['loadIcon default base (import.meta.url) + EASE.cameraPanMeasured', 3, 3],
    ];
    for (const [text, cc, r] of labels) p2.append(labelEl(text, cc, r));
    // DOM demos
    const tw2 = el('div', { class: 'lab2-type ge-type-body-l' });
    const twInfo = el('div', { class: 'lab2-info' });
    const br2 = el('div', { class: 'lab2-reveal' });
    const hero2 = el('div', { class: 'lab2-hero' });
    const wpBox = el('div', { class: 'lab2-bubble' });
    const iconRow = el('div', { class: 'lab2-icons', html: (await Promise.all(['mic', 'search', 'check_circle', 'chat', 'cloud'].map((n) => loadIcon(n, { size: 40 })))).join('') });
    const sparks = el('div', { class: 'lab2-sparks', html: Object.keys(SPARK_PRESETS).map((k) => `<figure>${sparkSVG({ size: 96, preset: k, fill: '#9D96FA' })}<figcaption>${k}</figcaption></figure>`).join('') });
    const panInfo = el('div', { class: 'lab2-info lab2-pan' });
    p2.append(tw2, twInfo, br2, hero2, wpBox, iconRow, sparks, panInfo);

    // axisBlur source: a crisp C mark + bars on its own canvas (2x)
    const src = document.createElement('canvas');
    src.width = 400; src.height = 300;
    const sg = src.getContext('2d');
    sg.scale(2, 2);
    drawCMark(sg, { cx: 60, cy: 75, size: 100 });
    sg.fillStyle = '#F1F3F4';
    for (let i = 0; i < 4; i++) sg.fillRect(130, 35 + i * 22, 60, 10);

    // comet paths
    const pill = pillPath(cell(2, 0).x + 240, cell(2, 0).y + 95, 380, 70);
    const pillB = pillPath(cell(2, 0).x + 240, cell(2, 0).y + 205, 380, 70);
    const wave = [];
    for (let i = 0; i <= 120; i++) wave.push({ x: cell(3, 0).x + 30 + i * 3.5, y: cell(3, 0).y + 150 + 50 * Math.sin(i / 14) });
    const wavePath = polylinePath(wave, false);

    S = {
      c, c2, p1, p2, light, card: light.firstChild, morph: morph.querySelector('path'), status, comet, cm, twInfo, panInfo, src,
      aurora: createAurora(c.g),
      comet1: createComet(c.g, { path: pillPath(1300, 160, 520, 96), model: 'trail' }),
      comet2: createComet(c.g, { path: ellipsePath(1650, 470, 150, 105, { rotation: 33, ccw: true }), model: 'trail', trail: COMET_LASSO_TRAIL, composite: 'source-over', flare: null, wash: null, core: 8 }),
      sparkle: createHalftoneSparkle(c.g, { width: 420, height: 260, hole: { x: 210, y: 130, r: 140, dark: 0.55 } }),
      dots: createHalftoneDots(c.g, { width: 420, height: 260, hole: { x: 210, y: 130, r: 90 } }),
      voice: createVoiceTrack(c.g, { x: 80, y: 980, width: 560, height: 160 }),
      tw: createTypewriter(tw, { text: 'Help me imagine Alaska', accent: (t) => mixOklab('#9B3D56', '#8E3E9A', progress(t, 0, 1)), ink: '#989698' }),
      br: createBlurReveal(br, { text: 'Ask anything', mode: 'letter' }),
      wp: createWordPop(wp, { text: 'Find the best time to see the northern lights', cadence: 0.11 }),
      ctr: createCounter(ctr, { from: 14, to: 57, tick: 0.062 }),
      // page 2
      glow: createComet(c2.g, { path: pill, model: 'trail', core: 0, halo: { width: 9, blur: 5, alpha: 0.9 }, flare: { width: 40, blur: 16, alpha: 1 }, wash: { width: 30, blur: 14, alpha: 0.4 } }),
      field: createComet(c2.g, {
        path: pillB, model: 'trail', core: 5,
        colorAt: (arc) => hue(arc * 0.6),
        glowAt: (arc, f) => [255 * f, 120, 255 * (1 - f)],
      }),
      padded: createComet(c2.g, { path: wavePath, model: 'trail', core: 6, shape: null, halo: { width: 16, blur: 14, alpha: 0.8 }, flare: { width: 60, blur: 40, alpha: 1 } }),
      sparkle2: createHalftoneSparkle(c2.g, { width: 448, height: 230, pitch: 18, lo: 0.3, hi: 0.66, shadow: { scale: 300, lo: 0.2, hi: 0.5 }, hole: { x: 224, y: 115, r: 120, dark: 0.6, sx: 1.6 }, bottomRamp: [0.35, 1, 0.6], bands: 8 }),
      dots2: createHalftoneDots(c2.g, { width: 448, height: 230, warp: 26, field: 'ribbon', maxR: 2.9, seed: 1.3, color: '#2A5B56' }),
      aurora2: createAurora(c2.g),
      voice2: createVoiceTrack(c2.g, { x: cell(3, 2).x + 30, y: cell(3, 2).y + 150, width: 420, height: 160, scrollStart: 0 }),
      tw2: createTypewriter(tw2, { text: 'Imagine the northern lights', cadence: 0.05, caretHold: 0.467, accent: '#B04557', ink: '#C9C7C9' }),
      tw2count: null,
      br2: createBlurReveal(br2, {
        text: 'Hi Jordan,\nstart talking', mode: 'word', fromOpacity: 0.3, ghost: 0.25,
        timing: [[0.2, 0.35], [0.24, 0.35], [0.4, 0.35], [0.6, 0.35]],
        lineRise: [null, [[0.4, 30], [0.6, 19], [0.8, 8], [1.0, 2], [1.2, 0]]],
        ink: [[0.2, '#C3D0F6'], [0.6, '#778FE0'], [0.9, '#FFFFFF']], inkLag: (line, t) => (line ? 0.14 * smoothstep(0.4, 0.6, t) : 0),
      }),
      hero2: createBlurReveal(hero2, { text: 'Ask anything', mode: 'letter', timing: HERO_TIMING, ease: [0.4, 0, 0.2, 1] }),
      wp2: createWordPop(wpBox, { words: [['What date', 0.2], ['is', 0.35], ['my', 0.467], ['flight', 0.617], ['to', 0.8], ['Fairbanks', 0.933], ['?', 1.1]], anchor: 'right' }),
    };
    S.tw2count = S.tw2.count;
  },

  update(t) {
    const onP2 = t >= P2;
    S.p1.style.visibility = onP2 ? 'hidden' : '';
    S.p2.style.visibility = onP2 ? '' : 'hidden';
    S.c.clear();
    S.c2.clear();
    if (onP2) page2(t - P2);
    else page1(t);
    void spectrum; void conicGradientCSS; void waveGlyphHeights; void VOICE_TRACK_FRONTS;
  },
};

function page1(t) {
    const { c } = S, g = c.g;
    S.aurora.render(t);
    // night comet: 50.7% of the perimeter, slow middle, accelerating
    const L = 2 * (520 - 96) + Math.PI * 96;
    S.comet1.render({ head: L * (0.5 + 0.9 * keyframes(t, [[0, 0], [2, 0.45, 'settle'], [4, 1.2, 'accelerateIntoCut']])), length: L * 0.507 });
    // halftone patches
    g.save(); g.translate(60, 60); g.beginPath(); g.rect(0, 0, 420, 260); g.clip(); g.fillStyle = '#000'; g.fill(); S.sparkle.render(t % 1.6); g.restore();
    g.save(); g.translate(60, 360); g.beginPath(); g.rect(0, 0, 420, 260); g.clip(); g.fillStyle = '#02090C'; g.fill(); S.dots.render(t); g.restore();
    // keylines around a few boxes
    drawKeylines(g, [{ x: 560, y: 360, w: 300, h: 180 }, { x: 900, y: 420, w: 120, h: 120 }], { baseline: 540, alpha: 0.6 });
    // ring + particles, C mark, morph
    const rp = progress(t, 0.2, 1.13, 'settle');
    drawConicRing(g, { cx: 1650, cy: 160, outer: 60 + 30 * rp, angle: 342 * (1 - rp) });
    drawOrbitParticles(g, orbitParticles(t - 0.2, { cx: 1650, cy: 160, R: 90 }));
    drawCMark(g, { cx: 1180, cy: 720, size: 160, angle: 225 * (1 - progress(t, 0, 1.2, 'settle')) });
    drawCMarkMorph(g, (t % 2) / 2, { cx: 1450, cy: 720, fromSize: 120, toSize: 170 });
    // lasso comet (light-mode trail on dark here, just to show the path model)
    S.comet2.render({ head: 833 * progress(t % 2, 0, 0.55, 'cometDraw'), tail: 0 });
    // voice track
    g.save(); g.fillStyle = '#ECF0F3'; g.beginPath(); g.roundRect(60, 900, 600, 160, 40); g.fill(); g.restore();
    S.voice.render(t - 0.5);
    // DOM primitives
    applyEdgeLight(S.card, edgeLightAt((t % 2) - 0.1));
    S.tw.setTime(t - 0.3);
    S.br.setTime(t - 0.1);
    S.wp.setTime(t - 0.2);
    S.ctr.setTime(t);
    S.status.textContent = `Reviewing your request${statusDots(t)}  dots ${listeningDots(t).map((v) => v.toFixed(1)).join(' ')}  spring ${springStep(t, 'shapeStretch').toFixed(3)}  flash ${flashAlpha(t - 1).toFixed(2)}  caret ${caretOn(t, 1.5)}`;
    const m = morphLoaderAt(t, [[0, 'cookie'], [1, 'roundedSquare'], [2, 'pebble'], [3, 'clover']]);
    S.morph.setAttribute('d', morphShapePath(m.from, m.to, m.p, { radius: 44, rotation: m.rotation }));
    S.comet.style.setProperty('--ge-comet-head', `${(t * 343) % 360}deg`);
    S.cm.style.setProperty('--ge-cmark-angle', `${180 * (1 - EASE.settle(Math.min(1, t / 1.5)))}deg`);
}

function page2(u) {
    const g = S.c2.g;
    // cell grid
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * CELL_W + 0.5, 0); g.lineTo(i * CELL_W + 0.5, 1080); g.moveTo(0, i * CELL_H + 0.5); g.lineTo(1920, i * CELL_H + 0.5); g.stroke(); }

    /* row 0 */
    let { x, y } = cell(0, 0);
    drawPlot(g, x + 20, y + 40, 440, 210, [
      { f: monoHold, color: '#34C77B', x0: -0.5, x1: 2.5 },
      { f: monoLin, color: 'rgba(254,204,3,.7)', x0: -0.5, x1: 2.5 },
    ], (u % 2) / 2, MONO.map(([a, b]) => [(a + 0.5) / 3, b]));

    ({ x, y } = cell(1, 0));
    const sm = 18 * bell(mod(u, 2) / 2);
    drawAxisBlur(g, S.src, x + 30, y + 40, 200, 150, sm, 0);
    drawAxisBlur(g, S.src, x + 250, y + 40, 200, 150, 0, sm);
    const r = axisBlur(S.src, 0, 0); // zero smear is a padded copy
    g.globalAlpha = 0.25; g.drawImage(r.canvas, x + 30, y + 200, 100, 60); g.globalAlpha = 1;

    const Lp = 2 * (380 - 70) + Math.PI * 70;
    S.glow.render({ head: Lp * (0.2 + 0.5 * (u / 4)), length: Lp * 0.45 });
    S.field.render({ head: Lp * (0.3 + 0.6 * (u / 4)), length: Lp * 0.5 });
    S.padded.render({ head: 60 + 360 * (u / 4), length: 90 });

    /* row 1 */
    ({ x, y } = cell(0, 1));
    g.save();
    g.fillStyle = '#21D9B6';
    g.fill(new Path2D(shapePath('clover', { cx: x + 110, cy: y + 150, radius: 80 })));
    const m = morphLoaderAt(u % 2, [[0, 'pebble'], [0.4, 'clover']], { spin: SPIN_KEYS });
    g.fill(new Path2D(morphShapePath(m.from, m.to, m.p, { cx: x + 330, cy: y + 150, radius: 80, rotation: m.rotation })));
    g.fillStyle = '#9CB1AC'; g.font = "400 13px 'Google Sans Flex'";
    g.fillText(`clover a4 ${SHAPE_COEFFS.clover.a4} a8 ${SHAPE_COEFFS.clover.a8}`, x + 30, y + 255);
    g.fillText(`rot ${m.rotation.toFixed(1)} deg`, x + 290, y + 255);
    g.restore();

    ({ x, y } = cell(1, 1));
    [0, 0.5, 0.833, 1].forEach((p, i) => {
      const mm = cMarkMorph(p, { fromSize: 50, toSize: 77 });
      drawCMark(g, { cx: x + 50 + i * 90, cy: y + 80, size: mm.size, gapHalf: mm.gapHalf, blur: mm.blur });
    });
    drawCMarkMorph(g, clamp((u % 2) / 1.2), { cx: x + 240, cy: y + 190, fromSize: 90, toSize: 138 });

    ({ x, y } = cell(2, 1));
    const lt = u % 2.5, R = 70, oc = { cx: x + 240, cy: y + 150, R };
    const rr = progress(lt, 0, 0.93, 'settle');
    drawConicRing(g, { cx: oc.cx, cy: oc.cy, outer: lerp(40, R, rr), inner: lerp(40, R, rr) * 0.55, angle: -342 * (1 - rr) });
    drawOrbitParticles(g, orbitParticleStreaks(lt, oc), { stretch: false });
    drawOrbitParticles(g, orbitParticles(lt, oc), { stretch: false });

    /* row 2 */
    ({ x, y } = cell(0, 2));
    g.save(); g.translate(x + 16, y + 30); g.beginPath(); g.rect(0, 0, 448, 230); g.clip(); g.fillStyle = '#000'; g.fill();
    S.sparkle2.render(u % 2, { color: mixOklab('#612630', '#4D3C70', clamp(u / 4)), tint: smoothstep(0, 2, u % 2) });
    g.restore();

    ({ x, y } = cell(1, 2));
    g.save(); g.translate(x + 16, y + 30); g.beginPath(); g.rect(0, 0, 448, 230); g.clip(); g.fillStyle = '#04080C'; g.fill();
    S.dots2.render(u, { regions: [{ x: 90, y: 160, rx: 170, ry: 140, g: 1 }, { x: 380, y: 60, rx: 160, ry: 120, g: smoothstep(0, 1.5, u) }] });
    g.restore();

    ({ x, y } = cell(2, 2));
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, CELL_W, CELL_H); g.clip(); g.scale(0.25, 0.25);
    S.aurora2.render(u % 1.6);
    g.restore();

    ({ x, y } = cell(3, 2));
    g.save(); g.fillStyle = '#ECF0F3'; g.beginPath(); g.roundRect(x + 16, y + 70, 448, 160, 40); g.fill(); g.restore();
    S.voice2.render(u % 2 - 0.1);

    /* row 3: DOM */
    const tl = u - 0.2;
    S.tw2.setTime(tl);
    // keystroke k lands at k * 0.05; probe a hair below each keystroke frame (float error / 3-decimal times)
    const probe = [3, 7, 11].map((k) => S.tw2count(k * 0.05 - 0.0003));
    S.twInfo.textContent = `count at 0.15/0.35/0.55 - 0.3 ms: ${probe.join(' / ')} (expect 4 / 8 / 12)  caret ${S.tw2.caret.style.opacity}`;
    S.br2.setTime(u % 2.5);
    S.hero2.setTime(u % 4);
    S.wp2.setTime(u % 2);
    S.panInfo.textContent = `EASE.cameraPanMeasured(.5) = ${EASE.cameraPanMeasured(0.5).toFixed(3)}  bezier fallback ${panBezier(0.5).toFixed(3)}  samples ${CAMERA_PAN_SAMPLES.length}`;
    ({ x, y } = cell(3, 3));
    drawPlot(g, x + 260, y + 120, 200, 130, [
      { f: EASE.cameraPanMeasured, color: '#7CC4FF' },
      { f: panBezier, color: 'rgba(255,255,255,.35)' },
    ], (u % 1.5) / 1.15, CAMERA_PAN_SAMPLES.map(([a, b]) => [a / 1.15, b]));
}
