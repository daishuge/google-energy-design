/**
 * fxspecimens.js — live specimens for foundation v2 additions (MIT):
 *   section L: the film-grade light primitives of energy-fx.js;
 *   section M: options and exports added to energy.js 0.2.
 * Same entry shape as specimens.js: { id, name, line, modes, origin, tokens, tiles, js, jsLabel }.
 * Every demo is a pure function of its local time t; colours come from the libraries (BT.709).
 */
import * as E from '/assets/energy/energy.js';
import {
  underlightTexture, UNDERLIGHT_PRESETS, UNDERLIGHT_SLAB,
  createEdgeLight, edgeSamples, edgeRingSamples, EDGE_PASSES, EDGE_PILL_HUES,
  createColorField,
  createGradientIcon, gradientIconPreset,
  DEVICE_DP, createDeviceDP, placeDevice,
  createStadiumLight,
  COMET_SECTION_S01, scaleSection, cometSection, createSectionComet,
} from '/assets/energy/energy-fx.js';
import { animate, canvas, ic } from './live.js';

const { progress, keyframes, lerp, mod } = E;
const $ = (r, s) => r.querySelector(s);
const px = (v) => `${v.toFixed(2)}px`;
const state = (tile, text) => { const s = tile.querySelector('.gx-tile__state'); if (s && s.textContent !== text) s.textContent = text; };
const FX = 'JavaScript · energy-fx.js';

/** WebGL for the stadium light unless ?gl=0 (the 2D fallback runs the same maths on the CPU). */
const USE_GL = new URLSearchParams(location.search).get('gl') !== '0';

/* ================================================================== L. energy-fx.js */
const L = [
  {
    id: 'L1', name: 'underlightTexture', modes: ['underglow'],
    line: 'Per-pixel under-light for near-black slabs: the bottom band follows the rounded edge, so the light wraps the corners; asymmetric side rims climb the left and right edges. Drawn once, ignited by opacity.',
    origin: 's05 18.65–21.38 (lineup)',
    tokens: ['UNDERLIGHT_PRESETS', 'UNDERLIGHT_STOPS', '--ge-stagger-glow-ignite'],
    tiles: [{
      label: 'presets suggestion, image + custom · ignite right to left', mode: 'underglow', cls: 'gx-tile--wide',
      build(v, tile) {
        const items = [UNDERLIGHT_PRESETS.suggestion, UNDERLIGHT_PRESETS.image, { w: 100, h: 260, r: 30, gs: 0.5, rimH: 150, rimHr: 90, rimL: 1, rimR: 0.6 }];
        const row = E.el('div', { class: 'gx-ul-row' });
        v.append(row);
        const tex = items.map((p) => {
          const box = E.el('div', { class: 'gx-ul-slab', style: { width: `${p.w}px`, height: `${p.h}px`, borderRadius: `${p.r}px`, background: UNDERLIGHT_SLAB } });
          const c = underlightTexture(p.w, p.h, p.r, { ...p, target: document.createElement('canvas') }, 1.25);
          c.className = 'gx-ul-tex';
          c.setAttribute('aria-hidden', 'true');
          box.append(c);
          row.append(box);
          return c;
        });
        animate(tile, {
          duration: 1.4, hold: 1.2,
          update: (t) => tex.forEach((c, i) => { const t50 = 0.35 + 0.25 * (tex.length - 1 - i); c.style.opacity = progress(t, t50 - 0.15, t50 + 0.15, 'emphasizedDecel').toFixed(3); }),
        });
      },
    }],
    jsLabel: FX,
    js: `import { underlightTexture, UNDERLIGHT_PRESETS } from '/assets/energy/energy-fx.js';
const p = UNDERLIGHT_PRESETS.image;                     // {w, h, r, gs, rimH, rimHr, rimL?, rimR}
const tex = underlightTexture(p.w, p.h, p.r, { ...p, target: myCanvas }, 1.5);
slabEl.append(tex);                                       // transparent outside the rounded rect
// per frame: never repaint the texture, only ignite it
tex.style.opacity = progress(t, start, start + 0.3, 'emphasizedDecel');`,
  },
  {
    id: 'L2', name: 'createEdgeLight', modes: ['light'],
    line: 'Edge light for wide light cards: a fixed hue map over the normalised angle (red top centre, yellow at the top-right corner, green down the right edge) revealed by a comet. A halo pass sits behind the card; bleed and rim draw on top.',
    origin: 's07 28.78–30.45 (soft card) · 27.80 (mode chip hover)',
    tokens: ['EDGE_PASSES', 'EDGE_CARD_HUES', 'EDGE_PILL_HUES', 'edgeSamples()', 'edgeRingSamples()'],
    tileMin: 300,
    tiles: [
      {
        label: 'card · halo behind, rim in front', mode: 'light',
        build(v, tile) {
          const S = 0.33, WW = 1100, WH = 450, CARD = { x: 120, y: 130, w: 860, h: 190, r: 60 };   // margins keep the halo inside the canvas
          const wrap = E.el('div', { class: 'gx-edge-stage', style: { width: px(WW * S), height: px(WH * S) } });
          v.append(wrap);
          const halo = canvas(wrap, WW * S, WH * S, { world: { w: WW, h: WH }, className: 'gx-canvas gx-abs' });
          wrap.append(E.el('div', { class: 'gx-edge-card', style: { left: px(CARD.x * S), top: px(CARD.y * S), width: px(CARD.w * S), height: px(CARD.h * S), borderRadius: px(CARD.r * S) }, text: 'Plan a weekend in the mountains' }));
          const front = canvas(wrap, WW * S, WH * S, { world: { w: WW, h: WH }, className: 'gx-canvas gx-abs' });
          const eh = createEdgeLight(halo.g, { rect: CARD, passes: EDGE_PASSES.halo });
          const ef = createEdgeLight(front.g, { rect: CARD, passes: EDGE_PASSES.front });
          animate(tile, {
            duration: 2.6, hold: 0.5, poster: 1.3,
            update(t) {
              halo.clear(); front.clear();
              const Lp = eh.path.length;
              const head = Lp * lerp(0.08, 1.48, progress(t, 0.1, 1.9, 'emphasizedDecel'));
              const tail = Math.min(head - 4, Lp * lerp(-0.2, 1.46, progress(t, 0.3, 2.3, 'emphasizedDecel')));
              if (head - tail > 4) {
                const samples = edgeSamples(tail, head, { tailFade: 0.3, headFade: 16, gain: 1 - progress(t, 2.2, 2.6) });
                eh.render({ samples, passes: EDGE_PASSES.halo.map((p, i) => (i < 2 ? { ...p, alpha: p.alpha * keyframes(t, [[0.1, 1.45], [0.8, 1], [2, 0.5]]) } : p)) });
                ef.render({ samples });
              }
            },
          });
        },
      },
      {
        label: 'chip · hover ring, spread .68 to 1', mode: 'light',
        build(v, tile) {
          const S = 0.6, WW = 360, WH = 160, CHIP = { x: 89, y: 46, w: 182, h: 68 };
          const wrap = E.el('div', { class: 'gx-edge-stage', style: { width: px(WW * S), height: px(WH * S) } });
          v.append(wrap);
          const ring = canvas(wrap, WW * S, WH * S, { world: { w: WW, h: WH }, className: 'gx-canvas gx-abs' });
          wrap.insertAdjacentHTML('beforeend', `<span class="ge-mode-chip gx-edge-chip" style="left:${px(CHIP.x * S)}; top:${px(CHIP.y * S)}; width:${px(CHIP.w * S)}; --ge-h:${px(CHIP.h * S)}">${ic('search')}C Mode</span>`);
          const ec = createEdgeLight(ring.g, { rect: CHIP, hues: EDGE_PILL_HUES, passes: EDGE_PASSES.chip, step: 1.5 });
          animate(tile, {
            duration: 2.4, hold: 0.4, poster: 1.6,
            update(t) {
              ring.clear();
              const on = progress(t, 0.1, 0.5) * (1 - progress(t, 2.0, 2.4));
              if (on > 0) ec.render({ samples: edgeRingSamples(ec.path, on, 2), from: 140 + 40 * t, spread: lerp(0.68, 1, progress(t, 1.0, 1.8, 'push')) });
            },
          });
        },
      },
    ],
    jsLabel: FX,
    js: `import { createEdgeLight, edgeSamples, edgeRingSamples, EDGE_PASSES, EDGE_PILL_HUES } from '/assets/energy/energy-fx.js';
// rect in the canvas's (stage) px; passes are measured in stage px, so scale the context, not the numbers
const halo = createEdgeLight(haloCtx, { rect: { x, y, w, h, r: 60 }, passes: EDGE_PASSES.halo });   // canvas behind the card
const rim  = createEdgeLight(frontCtx, { rect: { x, y, w, h, r: 60 }, passes: EDGE_PASSES.front }); // canvas on top
const samples = edgeSamples(tail, head, { tailFade: 0.3, headFade: 16 });   // arc px, clockwise from top-left
halo.render({ samples }); rim.render({ samples });
// chip hover ring
chip.render({ samples: edgeRingSamples(chip.path, on), from: 140, spread: 0.68 });`,
  },
  {
    id: 'L3', name: 'createColorField', modes: ['paper'],
    line: 'A per-pixel hue field evaluated at low resolution and upscaled smoothly, then coloured into a crisp mask with source-in: soft interior, sharp silhouette.',
    origin: 's02 4.37–6.38 (brand C)',
    tokens: ['buildFieldLut()', 'CONIC_STOPS.cmark', 'colorField()'],
    tileMin: 260, tileH: 250,
    tiles: [{
      label: 'C mask · field at 1/2.5 res, twisting', mode: 'paper',
      build(v, tile) {
        const N = 200, c = canvas(v, N, N), cx = N / 2, cy = N / 2;
        const field = createColorField({ x: 0, y: 0, width: N, height: N, pad: 16, divisor: 2.5 });
        const mask = new Path2D(E.cMarkPath({ size: 156, cx, cy }));
        animate(tile, {
          continuous: true,
          update(t) {
            c.clear();
            const spin = 60 * t;
            field.paint((x, y) => (Math.atan2(x - cx, cy - y) * 180) / Math.PI - spin + 0.35 * (Math.hypot(x - cx, y - cy) - 60) + 360);
            c.g.save(); c.g.fillStyle = '#000'; c.g.fill(mask, 'evenodd'); field.apply(c.g); c.g.restore();
          },
        });
      },
    }],
    jsLabel: FX,
    js: `import { createColorField } from '/assets/energy/energy-fx.js';
const field = createColorField({ x: 0, y: 0, width: 1920, height: 1080, pad: 240, divisor: 6 }); // LUT: C stops
// each frame: fn(x, y) returns a LUT position in degrees
field.paint((x, y) => hueDegAt(x, y, t));
ctx.fillStyle = '#000'; ctx.fill(crispMask, 'evenodd');
field.apply(ctx);                                     // source-in onto the mask's alpha`,
  },
  {
    id: 'L4', name: 'createGradientIcon', modes: ['paper'],
    line: 'Gradient icons from pre-blurred colour fields clipped by a crisp path. Drift moves the field inside the silhouette (blur commutes with translation, so nothing is re-blurred). J2 shows the ten presets and the entry smear.',
    origin: 's09 42.37–46.32 (parade)',
    tokens: ['GRADIENT_ICON_PRESETS', 'gradientIconPreset()', 'makeIconField()'],
    tiles: [{
      label: 'field drift inside the silhouette', mode: 'paper',
      build(v, tile) {
        const c = canvas(v, 300, 120);
        const icons = ['chat', 'cloud', 'heart'].map((n) => createGradientIcon(gradientIconPreset(n, { drift: (ph) => ({ main: { dx: ph.x || 0, dy: ph.y || 0 } }) })));
        animate(tile, {
          continuous: true,
          update(t) {
            c.clear();
            icons.forEach((icon, i) => icon.draw(c.g, { cx: 60 + i * 90, cy: 60, s: 0.84, ph: { x: +(9 * Math.cos(t * 1.7 + i)).toFixed(1), y: +(9 * Math.sin(t * 2.2 + i)).toFixed(1) } }));
          },
        });
      },
    }],
    jsLabel: FX,
    js: `import { createGradientIcon, gradientIconPreset } from '/assets/energy/energy-fx.js';
const icon = createGradientIcon(gradientIconPreset('chat', { drift: (ph) => ({ main: { dx: ph.x, dy: ph.y } }) }));
// renders are cached by ph: round it
icon.draw(ctx, { cx, cy, s: 0.84, ph: { x: +(9 * Math.cos(t * 1.7)).toFixed(1), y: +(9 * Math.sin(t * 2.2)).toFixed(1) } });`,
  },
  {
    id: 'L5', name: 'placeDevice', modes: ['lavender'],
    line: 'Devices sized in dp (434 x 945.5, screen 412.3 x 923.8) and placed with one transform; the tilt pivots about the edge that stays put in the footage, here the bottom.',
    origin: 's08 30.93–35.93 (tilt-settles)',
    tokens: ['DEVICE_DP', 'createDeviceDP()', 'deviceTransform()', '--ge-ease-tilt-settle'],
    tileMin: 240, tileH: 320,
    tiles: [{
      label: 'rotateX 16° to 0 about the bottom edge', mode: 'lavender',
      build(v, tile) {
        const wrap = E.el('div', { class: 'gx-dev-stage' });
        v.append(wrap);
        const dev = createDeviceDP(wrap, { screen: '#F4F1FF' });
        dev.screen.append(E.el('div', { class: 'gx-dev-title', text: 'Good evening' }), E.el('div', { class: 'gx-dev-pill', text: 'Talk to C' }));
        animate(tile, {
          duration: 1.8, hold: 0.8,
          update(t) {
            const rp = progress(t, 0.15, 1.5, 'tiltSettle');
            placeDevice(dev.el, { X: 120, Y: 296, s: lerp(0.27, 0.3, rp), ox: DEVICE_DP.w / 2, oy: DEVICE_DP.h, rx: 16 * (1 - rp), P: 1800 });
            state(tile, rp < 1 ? 'rotateX 16° to 0 about the bottom edge' : 'settled');
          },
        });
      },
    }],
    jsLabel: FX,
    js: `import { DEVICE_DP, createDeviceDP, placeDevice } from '/assets/energy/energy-fx.js';
const dev = createDeviceDP(stage, { screen: '#F4F1FF' });   // content goes into dev.screen, in dp
// each frame: oy = DEVICE_DP.h pins the bottom edge at Y while it tilts and scales
placeDevice(dev.el, { X: 120, Y: bottom, s, ox: DEVICE_DP.w / 2, oy: DEVICE_DP.h, rx: 16 * (1 - e), P: 1800 });`,
  },
  {
    id: 'L6', name: 'createStadiumLight', modes: ['night'],
    line: 'The hero pill light computed per pixel from the nearest point on the stadium centreline: measured cross-section, outward-only bloom, inner wash. WebGL with a 2D fallback; composite with plus-lighter.',
    origin: 's01 1.83–4.35 (hero pill)',
    tokens: ['COMET_SECTION_S01', 'COMET_NIGHT_TRAIL', 'glow.cometNight'],
    tileMin: 380,
    tiles: [{
      label: USE_GL ? 'WebGL · half the perimeter, night trail' : '2D fallback · half the perimeter', mode: 'night',
      build(v, tile) {
        const SW = 1200, SH = 480, CW = 360, CH = 144;
        const wrap = E.el('div', { class: 'gx-stadium', style: { width: `${CW}px`, height: `${CH}px` } });
        const cv = document.createElement('canvas');
        cv.className = 'gx-abs gx-stadium__light';
        cv.setAttribute('aria-hidden', 'true');
        wrap.append(cv, E.el('div', { class: 'gx-stadium__text', style: { left: `${(250 / SW) * CW}px` }, html: `${ic('add')}<span>Describe your idea</span>` }));
        v.append(wrap);
        let anim = null;
        const light = createStadiumLight(cv, { cx1: 330, cx2: 870, cy: 240, r: 92, x: 0, y: 0, width: SW, height: SH, webgl: USE_GL, onRestore: () => anim && anim.render(anim.t) });
        light.resize((CW * Math.min(2, window.devicePixelRatio || 1)) / SW);
        const P = light.perimeter;
        anim = animate(tile, {
          continuous: true,
          update: (t) => light.render({ head: P * (0.5 + mod(t / 3.2, 1)), length: P * 0.5, gain: 1 }),
        });
      },
    }],
    jsLabel: FX,
    js: `import { createStadiumLight } from '/assets/energy/energy-fx.js';
const light = createStadiumLight(canvas, { cx1: 330, cx2: 870, cy: 240, r: 92, width: 1200, height: 480,
  onRestore: () => redraw() });           // a lost WebGL context is rebuilt and re-drawn
await light.settled();                    // in an async mount, before the first capture
light.resize(cssWidth * devicePixelRatio / 1200);
light.render({ head, length: light.perimeter * 0.5 });   // opaque: mix-blend-mode: plus-lighter`,
  },
  {
    id: 'L7', name: 'createSectionComet', modes: ['night'],
    line: 'A 2D comet whose cross-section is the measured one: a two-sigma core, an outward-only bloom and an inner wash, each one blurred stroke pass with butt caps. The plot is cometSection().',
    origin: 's01 hero pill, 658 fitted profiles (rms 4.3 levels)',
    tokens: ['COMET_SECTION_S01', 'scaleSection()', 'cometSection()', 'cometSectionTerms()'],
    tileMin: 380, tileH: 280,
    tiles: [{
      label: 'section scaled .5 · I(d) from -40 to 120 px', mode: 'night',
      build(v, tile) {
        const c = canvas(v, 340, 230);
        const path = E.pillPath(170, 62, 280, 72, { step: 2 });
        const comet = createSectionComet(c.g, { path, section: scaleSection(COMET_SECTION_S01, 0.5) });
        const sec = cometSection();
        const S = E.SPECTRUM;
        animate(tile, {
          continuous: true,
          update(t) {
            const g = c.g;
            c.clear('#000');
            const Lp = path.length;
            comet.render({ head: Lp * (0.5 + mod(t / 2.4, 1)), length: Lp * 0.5 });
            const X0 = 20, X1 = 320, Y0 = 212, Y1 = 138, dx = (d) => X0 + ((d + 40) / 160) * (X1 - X0), dy = (val) => Y0 + (Y1 - Y0) * val;
            g.save();
            g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1;
            g.beginPath(); g.moveTo(X0, Y0 + 0.5); g.lineTo(X1, Y0 + 0.5); g.moveTo(dx(0) + 0.5, Y0); g.lineTo(dx(0) + 0.5, Y1 - 6); g.stroke();
            const curve = (fn, color, w) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); for (let d = -40; d <= 120; d += 1) { const y = dy(fn(d)); if (d === -40) g.moveTo(dx(d), y); else g.lineTo(dx(d), y); } g.stroke(); };
            const pk = sec.peak;
            curve((d) => sec.terms(d).core / pk, S.blue, 1.2);
            curve((d) => (sec.terms(d).outer1 + sec.terms(d).outer2) / pk, S.orange, 1.2);
            curve((d) => sec.terms(d).inner / pk, S.green, 1.2);
            curve(sec.at, '#FFFFFF', 1.6);
            g.restore();
          },
        });
      },
    }],
    jsLabel: FX,
    js: `import { createSectionComet, scaleSection, cometSection, COMET_SECTION_S01 } from '/assets/energy/energy-fx.js';
// the s01 section belongs to a 1490 px pill: scale it with the pill
const comet = createSectionComet(ctx, { path: pillPath(cx, cy, w, h), section: scaleSection(COMET_SECTION_S01, w / 1490) });
comet.render({ head, length });
const sec = cometSection();   // sec.at(d) peak-normalised, sec.terms(d) = {core, outer1, outer2, inner}`,
  },
];

/* ================================================================== M. energy.js 0.2 options */
const HUE_LUT = Array.from({ length: 360 }, (_, i) => E.parseColor(E.spectrum(i)).slice(0, 3));
const NIGHT = E.parseColor(E.EDGE_LIGHT_SOURCE.blue).slice(0, 3);

function trackCanvas(v, w, h, world) { return canvas(v, w, h, world ? { world } : {}); }

const M = [
  {
    id: 'M1', name: 'createComet · colorAt / glowAt', modes: ['night'],
    line: 'Data-driven comet colour: colorAt(arc, f) colours the core and glowAt the blurred passes. With core 0 the core pass is skipped, leaving a pure-glow comet.',
    origin: 's03 12.85–13.0 (sweep glow) · s01 (LUT-coloured comet)',
    tokens: ['createComet()', 'spectrum()'],
    tileMin: 300,
    tiles: [
      {
        label: 'colorAt: hue by arc · core 0, pure glow', mode: 'night',
        build(v, tile) {
          const c = trackCanvas(v, 320, 130), path = E.pillPath(160, 65, 260, 60), Lp = path.length;
          const comet = E.createComet(c.g, { path, core: 0, taper: 60, fade: 40, halo: { width: 10, blur: 6, alpha: 0.75 }, flare: { width: 30, blur: 18, alpha: 0.9 }, wash: { width: 18, blur: 12, alpha: 0.3 }, colorAt: (arc) => HUE_LUT[Math.floor(mod((arc / Lp) * 360, 360))] });
          animate(tile, { continuous: true, update(t) { c.clear(); comet.render({ head: Lp * (0.5 + t / 2), length: Lp * 0.5 }); } });
        },
      },
      {
        label: 'colorAt spectral core · glowAt one blue', mode: 'night',
        build(v, tile) {
          const c = trackCanvas(v, 320, 130), path = E.pillPath(160, 65, 260, 60), Lp = path.length;
          const comet = E.createComet(c.g, { path, core: 3, taper: 90, fade: 40, halo: { width: 8, blur: 5, alpha: 0.5 }, flare: { width: 26, blur: 16, alpha: 0.8 }, wash: { width: 18, blur: 12, alpha: 0.22 }, colorAt: (arc) => HUE_LUT[Math.floor(mod((arc / Lp) * 360, 360))], glowAt: () => NIGHT });
          animate(tile, { continuous: true, update(t) { c.clear(); comet.render({ head: Lp * (0.5 + t / 2), length: Lp * 0.5 }); } });
        },
      },
    ],
    js: `const L = path.length, lut = Array.from({ length: 360 }, (_, i) => parseColor(spectrum(i)).slice(0, 3));
const comet = createComet(ctx, { path, core: 0,                       // core <= .3: pure glow
  colorAt: (arc, f) => lut[Math.floor(mod(arc / L * 360, 360))],      // [r, g, b] is faster than a CSS string
  glowAt: () => [69, 141, 251] });                                    // optional: halo, flare and wash colour
comet.render({ head, length });`,
  },
  {
    id: 'M2', name: 'sparkSVG · presets', modes: ['night', 'lavender'],
    line: 'Three measured spark shapes: default, bold (fuller tips, s03 and s09) and plump (rounder, for small badges, s05). Always six tips, never a four-point star.',
    origin: 's03 13.93 · s05 20.3 · s09 46.3',
    tokens: ['SPARK_PRESETS', 'sparkPath()', 'sparkSVG()'],
    tileMin: 300,
    tiles: [
      { label: 'default · bold · plump', mode: 'night', build(v) { v.innerHTML = `<div class="gx-shape-row" style="color:#fff; gap:26px">${['default', 'bold', 'plump'].map((p) => `<figure>${E.sparkSVG({ size: 56, preset: p })}<figcaption>${p}</figcaption></figure>`).join('')}</div>`; } },
      { label: 'badge sizes · plump', mode: 'lavender', build(v) { v.innerHTML = `<div class="gx-row" style="gap:18px; color:var(--ge-lavender-sparkle-rest)">${[12, 18, 28].map((s) => E.sparkSVG({ size: s, preset: 'plump' })).join('')}<span class="ge-sparkle-chip">${E.sparkSVG({ size: 18, preset: 'plump' })}</span></div>`; } },
    ],
    js: `sparkSVG({ size: 56, preset: 'bold' });         // 'default' | 'bold' | 'plump'
sparkPath({ size: 18, preset: 'plump', valley: 0.38 }); // explicit values win over the preset`,
  },
  {
    id: 'M3', name: 'createTypewriter · caretHold / caretBlink', modes: ['ember'],
    line: 'The caret stays solid for caretHold after the last key (0.467 s measured), then blinks with its own phases. epsilon lets a keystroke land a hair early, so three-decimal timestamps never drop a glyph.',
    origin: 's04 15.50–16.57',
    tokens: ['--ge-cadence-caret-hold', '--ge-cadence-caret-on', '--ge-cadence-caret-off'],
    tileMin: 300,
    tiles: [
      {
        label: 'caretHold .467 · blink 530 / 530', mode: 'ember',
        html: `<span class="ge-type-body-l" style="--ge-h:64px; color:#989698"></span>`,
        build(v, tile) { const tw = E.createTypewriter($(v, 'span'), { text: 'Help me imagine', ink: '#989698', caretHold: 0.467 }); animate(tile, { duration: 3.2, hold: 0.2, poster: 1.0, update: (t) => tw.setTime(t - 0.1) }); },
      },
      {
        label: 'caretBlink { on: .2, off: .4 }', mode: 'ember',
        html: `<span class="ge-type-body-l" style="--ge-h:64px; color:#989698"></span>`,
        build(v, tile) { const tw = E.createTypewriter($(v, 'span'), { text: 'Plan my week', ink: '#989698', caretHold: 0.3, caretBlink: { on: 0.2, off: 0.4 } }); animate(tile, { duration: 3.2, hold: 0.2, poster: 1.0, update: (t) => tw.setTime(t - 0.1) }); },
      },
    ],
    js: `const tw = createTypewriter(el, { text: 'Help me imagine', caretHold: 0.467, caretBlink: { on: 0.53, off: 0.53 } });
tw.setTime(t);   // epsilon (1 ms) keeps 16.033 and 16.0333 on the same glyph`,
  },
  {
    id: 'M4', name: 'createBlurReveal · timing, ghost, inkLag, lineRise', modes: ['lavender'],
    line: 'Measured reveals: explicit per-word times, a pre-roll ghost at 30% before each word, the second line trailing the ink shift by 140 ms and rising further. Units are inline spans, so kerning survives.',
    origin: 's08 35.9–37.2 (greeting)',
    tokens: ['--ge-ease-blur-reveal', '--ge-lavender-ink-peak', '--ge-stagger-word'],
    tiles: [{
      label: 'word times · ghost .25 s · line 2 lags 140 ms', mode: 'lavender', cls: 'gx-tile--wide',
      html: `<p class="ge-greeting ge-greeting--hero" style="margin:0; font-size:36px; line-height:1.25"></p>`,
      build(v, tile) {
        const ink = getComputedStyle(tile).getPropertyValue('--ge-lavender-ink-peak').trim() || '#436AD1';
        const br = E.createBlurReveal($(v, 'p'), {
          text: 'Hi Jordan,\nstart talking to Mail', mode: 'word', fromOpacity: 0.3, ghost: 0.25, rise: 8,
          timing: [[0.3, 0.35], [0.42, 0.35], [0.66, 0.4], [0.76, 0.4], [0.86, 0.4], [0.96, 0.45]],
          lineRise: [null, [[0.6, 14], [1.4, 0]]],
          ink: [[0.4, '#A6BBF3'], [0.9, ink], [1.4, '#0B0B0B']], inkLag: [0, 0.14],
        });
        animate(tile, { duration: 2.0, hold: 0.9, update: (t) => br.setTime(t) });
      },
    }],
    js: `const br = createBlurReveal(el, { text: 'Hi Jordan,\\nstart talking to Mail', mode: 'word',
  timing: [[.3, .35], [.42, .35], [.66, .4], [.76, .4], [.86, .4], [.96, .45]],   // [start, duration] per word
  ghost: 0.25, fromOpacity: 0.3,                       // pre-roll at 30 %, still blurred
  lineRise: [null, [[.6, 14], [1.4, 0]]],              // line 2 travels further
  ink: [[.4, '#A6BBF3'], [.9, '#436AD1'], [1.4, '#0B0B0B']], inkLag: [0, 0.14] });
br.setTime(t);`,
  },
  {
    id: 'M5', name: 'createWordPop · words, anchor right', modes: ['lavender'],
    line: 'Irregular measured word times instead of one cadence (150 / 117 / 150 / 183 / 133 ms), with the right edge pinned while words pop in, as the user transcript does.',
    origin: 's08 37.2–38.0',
    tokens: ['--ge-cadence-type-word-user'],
    tileMin: 320,
    tiles: [{
      label: 'right-anchored · explicit times', mode: 'lavender',
      html: `<div class="gx-pop-host"><div class="ge-chat-bubble ge-chat-bubble--transcript" style="--ge-bubble-w:250px"></div></div>`,
      build(v, tile) {
        const wp = E.createWordPop($(v, '.ge-chat-bubble'), { words: [['What date', 0.1], ['is', 0.25], ['my', 0.367], ['flight', 0.517], ['to', 0.7], ['Fairbanks?', 0.833]], anchor: 'right' });
        animate(tile, { duration: 1.2, hold: 1.2, update: (t) => wp.setTime(t) });
      },
    }],
    js: `const wp = createWordPop(bubble, { anchor: 'right',
  words: [['What date', .1], ['is', .25], ['my', .367], ['flight', .517], ['to', .7], ['Fairbanks?', .833]] });
wp.setTime(t);   // position the shrink-wrapped bubble with CSS right`,
  },
  {
    id: 'M6', name: 'createHalftoneSparkle · lo / hi / shadow, color / tint', modes: ['ember'],
    line: 'More contrast for the film shots: a tighter light-field window (lo .3, hi .66) and a very low-frequency shadow that carves large empty blobs; per-render colour and a bottom tint ramp.',
    origin: 's04 14.85–16.57',
    tokens: ['texture.halftoneSparkle', '--ge-ember-dot-bottom'],
    tileMin: 300,
    tiles: [
      {
        label: 'lo .3 · hi .66 · shadow blobs', mode: 'ember', cls: 'gx-tile--flush',
        build(v, tile) {
          const c = canvas(v, 320, 190);
          const hs = E.createHalftoneSparkle(c.g, { width: 320, height: 190, pitch: 16, lo: 0.3, hi: 0.66, shadow: { scale: 150, lo: 0.3, hi: 0.62, speed: 0.06 }, hole: { x: 160, y: 95, r: 60, dark: 0.6 } });
          animate(tile, { duration: 1.6, hold: 0, poster: 1.0, update(t) { c.clear('#000'); hs.render(t); } });
        },
      },
      {
        label: 'render { color, tint } · tint ramps in', mode: 'ember', cls: 'gx-tile--flush',
        build(v, tile) {
          const c = canvas(v, 320, 190);
          const hs = E.createHalftoneSparkle(c.g, { width: 320, height: 190, pitch: 16, bottomRamp: [0.35, 1, 0.6], hole: { x: 160, y: 95, r: 60, dark: 0.6 } });
          const col = getComputedStyle(tile).getPropertyValue('--ge-ember-dot-magenta').trim() || '#6C3862';
          animate(tile, { duration: 1.6, hold: 0, poster: 1.2, update(t) { c.clear('#000'); hs.render(t, { color: col, tint: progress(t, 0.2, 1.2) }); } });
        },
      },
    ],
    js: `const field = createHalftoneSparkle(ctx, { width, height, lo: .3, hi: .66,
  shadow: { scale: 600, lo: .3, hi: .62 }, bottomRamp: [.35, 1, .6] });
field.render(t, { color: '#6C3862', tint: progress(t, .2, 1.2) });   // colour override, tint 0..1`,
  },
  {
    id: 'M7', name: 'createHalftoneDots · warp, ribbon, regions', modes: ['teal'],
    line: 'The s06 dot field: positions bend like cloth (warp), size follows sinusoidal ribbons, and dots live only inside soft elliptical regions whose gains animate per shot.',
    origin: 's06 21.4–23.57',
    tokens: ['texture.halftoneDot', '--ge-teal-halftone-dot'],
    tileMin: 300,
    tiles: [{
      label: 'warp 14 · ribbon field · two regions', mode: 'teal', cls: 'gx-tile--flush',
      build(v, tile) {
        const c = canvas(v, 340, 200);
        const d = E.createHalftoneDots(c.g, { width: 340, height: 200, warp: 14, field: 'ribbon', maxR: 2.6, seed: 1.3 });
        animate(tile, {
          duration: 2.4, hold: 0.4, poster: 1.6,
          update(t) {
            c.clear('#01080C');
            d.render(t, { regions: [{ x: 90, y: 110, rx: 130, ry: 90, g: progress(t, 0, 0.6, 'emphasizedDecel') }, { x: 270, y: 70, rx: 110, ry: 70, g: progress(t, 0.5, 1.2, 'emphasizedDecel') }] });
          },
        });
      },
    }],
    js: `const dots = createHalftoneDots(ctx, { width, height, warp: 26, field: 'ribbon', maxR: 2.9, seed: 1.3 });
dots.render(t, { regions: [{ x, y, rx, ry, g: gainA }, { x: x2, y: y2, rx: rx2, ry: ry2, g: gainB }] });`,
  },
  {
    id: 'M8', name: 'morphLoaderAt · spin keyframes', modes: ['teal'],
    line: 'Measured spins are not uniform: pass [[t, deg], ...] and the loader turns through a monotone curve of total rotation (no kick added). Compare E3, which uses the constant idle spin.',
    origin: 's06 25.62–27.78',
    tokens: ['morphLoaderAt()', 'monotoneCurve()', 'SHAPE_COEFFS.clover'],
    tiles: [{
      label: 'spin keyframes · cookie, clover, cookie', mode: 'teal',
      html: `<div class="ge-halftone-halo"><svg class="ge-morph-loader" viewBox="-60 -60 120 120" style="--ge-loader-size:104px" aria-hidden="true"><path/></svg></div>`,
      build(v, tile) {
        const p = $(v, 'path');
        const keys = [[0, 'cookie'], [0.6, 'clover'], [1.6, 'cookie']];
        const spin = [[0, 0], [0.6, -40], [0.7, 38], [1.0, 52], [1.6, 40], [1.7, 118], [2.4, 135]];
        animate(tile, { duration: 2.4, hold: 0.3, poster: 1.2, update(t) { const m = E.morphLoaderAt(t, keys, { spin }); p.setAttribute('d', E.morphShapePath(m.from, m.to, m.p, { radius: 50, rotation: m.rotation })); state(tile, `${m.to} · ${Math.round(m.rotation)}°`); } });
      },
    }],
    js: `const m = morphLoaderAt(t, keys, { spin: [[0, 0], [.6, -40], [.7, 38], [1, 52]] });   // total rotation, monotone
path.setAttribute('d', morphShapePath(m.from, m.to, m.p, { radius: 50, rotation: m.rotation }));`,
  },
  {
    id: 'M9', name: 'cMarkMorph · measured frames', modes: ['paper'],
    line: 'The C to ring morph is the measured six-frame table: size grows back-loaded, the opening closes late (still 3° open on the last frame), blur peaks at 2 px and the ring order fades in only at the end.',
    origin: 's02 6.383–6.483 (frames 383–389)',
    tokens: ['CMARK_MORPH_FRAMES', 'drawCMarkMorph()', 'ORBIT_TIMING'],
    tiles: [{
      label: 'frames p = 0, 1/6 … 1 · size, opening, blur, ring order', mode: 'paper', cls: 'gx-tile--wide',
      build(v) {
        const c = canvas(v, 440, 110), k = 0.2;
        for (let i = 0; i <= 6; i++) E.drawCMarkMorph(c.g, i / 6, { cx: 38 + i * 61, cy: 55, fromSize: 232 * k, toSize: 356 * k, ringAngle: -342 });
      },
    }],
    js: `drawCMarkMorph(ctx, p, { cx, cy, fromSize: 232, toSize: 356, ringAngle });   // p 0..1 over 6 frames
const m = cMarkMorph(p, { ring: 1 });   // {size, gapHalf, inner, blur, ring}`,
  },
  {
    id: 'M10', name: 'axisBlur · drawAxisBlur', modes: ['paper'],
    line: 'A directional smear by squeeze and stretch: blur along one axis only (a canvas blur() is isotropic). Smear the moving part, along its motion, and let it decay over 170–250 ms.',
    origin: 's02 icon parade · s06 22.05–22.48 · s09',
    tokens: ['--ge-blur-ghost-smear', 'K14 directional-smear'],
    tileMin: 300,
    tiles: [{
      label: 'x smear (left) · y smear (right) · decay 120 ms', mode: 'paper',
      build(v, tile) {
        const c = canvas(v, 300, 170);
        const src = document.createElement('canvas');
        src.width = src.height = 200;
        E.drawCMark(src.getContext('2d'), { cx: 100, cy: 100, size: 170 });
        animate(tile, {
          duration: 1.2, hold: 0.3, poster: 0.18,
          update(t) {
            const u = t - 0.1, s = u < 0 ? 0 : 22 * Math.exp(-u / 0.12), x = u < 0 ? -50 : -50 * Math.exp(-u / 0.1);
            c.clear();
            E.drawAxisBlur(c.g, src, 30 + x, 35, 100, 100, s, 0);
            E.drawAxisBlur(c.g, src, 170, 35 + 0.6 * x, 100, 100, 0, s);
            state(tile, s > 0.5 ? `smear ${s.toFixed(1)} px` : 'clean');
          },
        });
      },
    }],
    js: `drawAxisBlur(ctx, src, x, y, w, h, sx, 0);       // smear in destination px, one axis only
const r = axisBlur(src, sx, sy, { quality: 'high', target: {} });   // r.canvas, padded by ceil(3 s)`,
  },
  {
    id: 'M11', name: 'createVoiceTrack · fronts, preLight', modes: ['light'],
    line: 'The s07 track: cells that crossed the playhead before the voice started light up behind spreading bar and dash fronts; cells just right of the playhead are pre-lit by the burst. Bottom row: fronts and preLight off.',
    origin: 's07 29.73–30.90',
    tokens: ['VOICE_TRACK_FRONTS', 'VOICE_BAR_STOPS', 'texture.voiceTrack'],
    tiles: [{
      label: 'top: defaults · bottom: fronts null, preLight null', mode: 'light', cls: 'gx-tile--wide',
      build(v, tile) {
        const c = canvas(v, 520, 160, { world: { w: 1040, h: 320 } });
        const a = E.createVoiceTrack(c.g, { x: 40, y: 80, width: 960, height: 130 });
        const b = E.createVoiceTrack(c.g, { x: 40, y: 240, width: 960, height: 130, fronts: null, preLight: null });
        animate(tile, { duration: 3.0, hold: 0.3, poster: 1.4, update(t) { c.clear(); a.render(t); b.render(t); } });
      },
    }],
    js: `const track = createVoiceTrack(ctx, { x, y, width, height });        // fronts, preLight, 0.81 playhead by default
const plain = createVoiceTrack(ctx, { x, y, width, height, fronts: null, preLight: null });
track.render(t);`,
  },
];

export const SECTION_L = { key: 'L', title: 'Film-grade light (energy-fx.js)', line: 'The heavier light techniques the scene rebuilds needed, lifted into an optional second module. Pure functions of time; colours BT.709.', entries: L };
export const SECTION_M = { key: 'M', title: 'New options in energy.js 0.2', line: 'Measured variants of existing primitives. Every option is additive: leave it out and the old behaviour stays.', entries: M };
export const FX_ICONS = ['add', 'search'];
