/**
 * _lab-fx — developer lab for energy-fx.js: one deterministic 4-second window (video time 0-4 s
 * is only a clock here; this is not a film rebuild). Open /scenes/_lab-fx.html; ?gl=0 forces the
 * 2D fallback of the stadium light. Not linked from the site.
 *
 * Panels: A under-light slabs · B light-surface edge light (card halo + front rim, chip hover ring)
 * C WebGL stadium light · D colour field through a crisp C mask · E gradient icons with entry smear
 * F section comet vs createComet approximation + measured cross-section plot · G dp device tilt-settle.
 */
import { clamp, lerp, progress, keyframes, cMarkPath, createComet, pillPath, roundedRectPath, el } from '/assets/energy/energy.js';
import {
  underlightTexture, UNDERLIGHT_PRESETS,
  createEdgeLight, edgeSamples, edgeRingSamples, EDGE_PASSES, EDGE_PILL_HUES,
  createColorField,
  createGradientIcon, gradientIconPreset,
  DEVICE_DP, createDeviceDP, placeDevice,
  createStadiumLight,
  COMET_SECTION_S01, scaleSection, cometSection, createSectionComet, cometSectionOptions,
} from '/assets/energy/energy-fx.js';

let S = null;

const CARD = { x: 760, y: 130, w: 860, h: 190, r: 60 };
const CHIP = { x: 1660, y: 180, w: 182, h: 68 };
const STAD = { x: 660, y: 440, w: 940, h: 280, cx1: 880, cx2: 1380, cy: 580, r: 70 };
const ICON_NAMES = ['chat', 'cloud', 'envelope', 'heart', 'calendar'];
const ICON_T = (i) => 0.3 + 0.35 * i;

function cap(root, text, x, y, cls = '') {
  root.append(el('div', { class: `lab-fx-cap ${cls}`, style: { left: `${x}px`, top: `${y}px` }, text }));
}

export default {
  id: '_lab-fx',
  title: 'FX primitives lab',
  t0: 0,
  t1: 4,
  mode: 'night',
  poster: 2.4,

  async mount(root, ctx) {
    S = {};
    /* A — under-light slabs (static textures; opacity ignites per item) */
    const slabs = [
      { x: 40, ...UNDERLIGHT_PRESETS.suggestion },
      { x: 228, ...UNDERLIGHT_PRESETS.image },
      { x: 513, w: 100, h: 260, r: 30, gs: 0.5, rimH: 150, rimHr: 90, rimL: 1, rimR: 0.6 },
    ];
    S.slabs = slabs.map((p, i) => {
      const box = el('div', { class: 'lab-fx-slab', style: { left: `${p.x}px`, top: `${500 - p.h}px`, width: `${p.w}px`, height: `${p.h}px`, borderRadius: `${p.r}px` } });
      const tex = underlightTexture(p.w, p.h, p.r, { ...p, target: document.createElement('canvas') }, 1.5);
      tex.className = 'lab-fx-slab__glow';
      box.append(tex);
      root.append(box);
      return { tex, t50: 0.4 + 0.25 * (2 - i) };
    });
    cap(root, 'A underlightTexture · presets suggestion / image / custom', 40, 516);

    /* B — light panel: halo canvas behind the card, rim canvas on top */
    root.append(el('div', { class: 'lab-fx-panel ge-mode-light' }));
    S.halo = ctx.canvas({ x: 660, y: 20, w: 1240, h: 400 });
    S.card = el('div', { class: 'lab-fx-card', style: { left: `${CARD.x}px`, top: `${CARD.y}px`, width: `${CARD.w}px`, height: `${CARD.h}px`, borderRadius: `${CARD.r}px` } }, [el('span', { text: 'Plan a weekend in the mountains' })]);
    S.chip = el('div', { class: 'lab-fx-chip', style: { left: `${CHIP.x}px`, top: `${CHIP.y}px`, width: `${CHIP.w}px`, height: `${CHIP.h}px` } }, [el('span', { text: 'C Mode' })]);
    root.append(S.card, S.chip);
    S.front = ctx.canvas({ x: 660, y: 20, w: 1240, h: 400 });
    // canvases are 660,20-offset: draw in panel-local coordinates
    const local = (r) => ({ ...r, x: r.x - 660, y: r.y - 20 });
    S.edgeHalo = createEdgeLight(S.halo.g, { rect: local(CARD), passes: EDGE_PASSES.halo });
    S.edgeFront = createEdgeLight(S.front.g, { rect: local(CARD), passes: EDGE_PASSES.front });
    S.edgeChip = createEdgeLight(S.halo.g, { rect: local(CHIP), hues: EDGE_PILL_HUES, passes: EDGE_PASSES.chip, step: 1.5 });
    cap(root, 'B createEdgeLight · halo behind, bleed + rim in front, chip ring (EDGE_PILL_HUES, spread .68)', 680, 392, 'lab-fx-cap--dark');

    /* C — stadium light (WebGL unless ?gl=0) */
    const sc = document.createElement('canvas');
    sc.className = 'lab-fx-stadium';
    Object.assign(sc.style, { left: `${STAD.x}px`, top: `${STAD.y}px`, width: `${STAD.w}px`, height: `${STAD.h}px` });
    root.append(sc);
    S.stadium = createStadiumLight(sc, { cx1: STAD.cx1, cx2: STAD.cx2, cy: STAD.cy, r: STAD.r, x: STAD.x, y: STAD.y, width: STAD.w, height: STAD.h, webgl: ctx.params.get('gl') !== '0', onRestore: () => ctx.invalidate() });
    await S.stadium.settled();
    root.append(el('div', { class: 'lab-fx-stadium-text', style: { left: `${STAD.cx1 - 20}px`, top: `${STAD.cy - 16}px` }, text: '+    Ask anything' }));
    cap(root, `C createStadiumLight (${S.stadium.mode}) · measured s01 cross-section, night trail`, 680, 690);

    /* D — colour field through a crisp C mask */
    S.fieldCv = ctx.canvas({ x: 0, y: 540, w: 640, h: 540 });
    S.field = createColorField({ x: 0, y: 0, width: 640, height: 540, pad: 40, divisor: 6 });
    S.cpath = new Path2D(cMarkPath({ size: 380, cx: 320, cy: 280 }));
    cap(root, 'D createColorField · hue field painted at 1/6 res, coloured into a crisp mask (source-in)', 24, 1050);

    /* E — gradient icons on paper */
    root.append(el('div', { class: 'lab-fx-paper ge-mode-paper' }));
    S.iconCv = ctx.canvas({ x: 660, y: 740, w: 620, h: 320, maxPixelRatio: 2 });
    S.icons = ICON_NAMES.map((n) => createGradientIcon(gradientIconPreset(n, {
      parts: [{ region: 'M-20 -20H120V44H-20Z', feather: 8 }],
      drift: n === 'chat' || n === 'cloud' ? (ph) => ({ main: { dy: ph.d || 0 } }) : null,
    })));
    cap(root, 'E createGradientIcon · presets, entry smear on the top part, field drift', 676, 1044, 'lab-fx-cap--dark');

    /* F — section comet, createComet approximation, profile plot */
    S.secCv = ctx.canvas({ x: 1280, y: 740, w: 340, h: 340 });
    S.secPath = pillPath(170, 64, 280, 72, { step: 2 });
    S.secPath2 = pillPath(170, 158, 280, 72, { step: 2 });
    // the s01 section belongs to a 1490 x 185 px pill; this demo pill is half size, so is the section
    const SEC = scaleSection(COMET_SECTION_S01, 0.5);
    S.secComet = createSectionComet(S.secCv.g, { path: S.secPath, section: SEC });
    S.approx = cometSectionOptions(SEC);
    S.plainComet = createComet(S.secCv.g, { path: S.secPath2, model: 'trail', core: S.approx.core, tipWidth: S.approx.tipWidth, halo: S.approx.halo, flare: S.approx.flare, wash: S.approx.wash, profile: S.approx.profile, composite: 'lighter' });
    S.section = cometSection();
    cap(root, 'F createSectionComet (top) · createComet + cometSectionOptions', 1290, 724);
    cap(root, 'I(d) s01, d −40…120 px: total, core, bloom, wash', 1290, 1062);

    /* G — dp device, tilt-settle about its bottom edge */
    S.dev = createDeviceDP(root, { screen: '#F4F1FF' });
    S.dev.screen.append(
      el('div', { class: 'lab-fx-dev-title', text: 'Good evening' }),
      el('div', { class: 'lab-fx-dev-pill', text: 'Talk to C' }),
    );
    cap(root, 'G placeDevice · dp device, rx 16° → 0', 1660, 470);

    S.root = root;
  },

  update(t, ctx) {
    /* A */
    S.slabs.forEach((s) => { s.tex.style.opacity = progress(t, s.t50 - 0.15, s.t50 + 0.15).toFixed(4); });

    /* B */
    S.halo.clear(); S.front.clear();
    const L = S.edgeHalo.path.length;
    const head = L * lerp(0.08, 1.48, progress(t, 0.2, 3.2, 'emphasizedDecel'));
    const tail = Math.min(head - 4, L * lerp(-0.2, 1.46, progress(t, 0.5, 3.6, 'emphasizedDecel')));
    const fadeOut = 1 - progress(t, 3.4, 3.9);
    if (head - tail > 4) {
      const samples = edgeSamples(tail, head, { tailFade: 0.3, headFade: 16, gain: fadeOut });
      const gainH = keyframes(t, [[0.2, 1.45], [1, 1], [2.5, 0.5]]);
      S.edgeHalo.render({ samples, passes: EDGE_PASSES.halo.map((p, i) => (i < 2 ? { ...p, alpha: p.alpha * gainH } : p)) });
      S.edgeFront.render({ samples });
    }
    const chipOn = progress(t, 0.1, 0.6) * (1 - progress(t, 3.5, 3.9));
    if (chipOn > 0) S.edgeChip.render({ samples: edgeRingSamples(S.edgeChip.path, chipOn, 2), from: 140 + 40 * t, spread: lerp(0.68, 1, progress(t, 2, 3, 'push')) });

    /* C */
    S.stadium.resize(Math.min(1, ctx.pixelRatio));
    const P = S.stadium.perimeter;
    const sh = P * (0.05 + 1.1 * keyframes(t, [[0, 0], [1.6, 0.42, 'settle'], [4, 1, 'accelerateIntoCut']]));
    S.stadium.render({ head: sh, length: P * lerp(0.2, 0.5, progress(t, 0, 1.2, 'settle')), gain: progress(t, 0, 0.25) });

    /* D */
    const fg = S.fieldCv.g;
    S.fieldCv.clear();
    const cx = 320, cy = 280, spin = 120 * t;
    S.field.paint((x, y) => {
      const ang = (Math.atan2(x - cx, cy - y) * 180) / Math.PI;
      const r = Math.hypot(x - cx, y - cy);
      return ang - spin + 0.12 * (r - 150) + 360;
    });
    fg.save();
    fg.fillStyle = '#000';
    fg.fill(S.cpath, 'evenodd');
    S.field.apply(fg);
    fg.restore();

    /* E */
    const ig = S.iconCv.g;
    S.iconCv.clear();
    S.icons.forEach((icon, i) => {
      const u = t - ICON_T(i);
      if (u < 0) return;
      const e = Math.exp(-u / 0.08);
      icon.draw(ig, {
        cx: 70 + i * 120, cy: 150, s: 1.05 * lerp(0.94, 1, progress(u, 0, 0.5, 'settle')),
        ph: { d: +(6 * Math.sin(t * 2.2)).toFixed(2) },
        parts: [{ dy: -18 * e, sy: 12 * Math.exp(-u / 0.07) }],
      });
    });

    /* F */
    const g = S.secCv.g;
    S.secCv.clear();
    g.save(); g.fillStyle = '#000'; g.fillRect(0, 0, 340, 340); g.restore();
    const PL = S.secPath.length;
    const ch = PL * (0.2 + 0.55 * t);
    S.secComet.render({ head: ch, length: PL * 0.5 });
    S.plainComet.render({ head: ch, length: PL * 0.5 });
    // plot: model I(d) (white) and its terms; d from -40 to 120 px
    const X0 = 20, X1 = 320, Y0 = 290, Y1 = 214, dx = (d) => X0 + ((d + 40) / 160) * (X1 - X0), dy = (v) => Y0 + (Y1 - Y0) * v;
    g.save();
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(X0, Y0 + 0.5); g.lineTo(X1, Y0 + 0.5); g.moveTo(dx(0) + 0.5, Y0); g.lineTo(dx(0) + 0.5, Y1 - 6); g.stroke();
    const curve = (fn, color, w) => {
      g.strokeStyle = color; g.lineWidth = w; g.beginPath();
      for (let d = -40; d <= 120; d += 0.5) { const v = fn(d); if (d === -40) g.moveTo(dx(d), dy(v)); else g.lineTo(dx(d), dy(v)); }
      g.stroke();
    };
    const pk = S.section.peak;
    curve((d) => S.section.terms(d).core / pk, '#3286FF', 1.2);
    curve((d) => (S.section.terms(d).outer1 + S.section.terms(d).outer2) / pk, '#FF8222', 1.2);
    curve((d) => S.section.terms(d).inner / pk, '#0DBC5E', 1.2);
    curve(S.section.at, '#FFFFFF', 1.6);
    g.restore();

    /* G */
    const rp = progress(t, 0.2, 1.6, 'settle');
    placeDevice(S.dev.el, { X: 1770, Y: 1035, s: lerp(0.5, 0.55, rp), ox: DEVICE_DP.w / 2, oy: DEVICE_DP.h, rx: 16 * (1 - rp), P: 1800 });
    S.dev.el.style.opacity = clamp(t / 0.2).toFixed(3);
  },

  unmount() {
    if (S && S.stadium) S.stadium.destroy();
    S = null;
  },
};
