/**
 * specimens.js — the component catalogue (components.md sections A-J) as live specimens. MIT.
 * Each entry: { id, name, line, modes, origin, tokens, tiles, js?, local? }.
 * A tile: { label, mode, cls?, semantic?, html?, build?(view, tile, entry) }.
 * Templates use {{i:name}} for Material Symbols icons and {{s:size}} for the spark glyph;
 * the same template renders the specimen and prints the copyable markup.
 */
import * as E from '/assets/energy/energy.js';
import { createGradientIcon, gradientIconPreset, GRADIENT_ICON_PRESETS } from '/assets/energy/energy-fx.js';
import { animate, canvas, ic, fluid } from './live.js';

const { progress, keyframes, EASE, springStep, mixOklab, clamp, lerp, mod, bell, smoothstep, expDecay } = E;

export const MODE_NAMES = {
  night: 'Spectral Night', paper: 'Paper', navy: 'Navy Field', ember: 'Ember Halftone', field: 'Colour Field',
  underglow: 'Underglow Night', teal: 'Teal Agentic', light: 'Light Search', lavender: 'Lavender Voice',
};
export const MODES = Object.keys(MODE_NAMES);

/** Render a template: icons + spark glyphs. */
export function fill(str) {
  return str
    .replace(/\{\{i:([a-z_0-9]+)\}\}/g, (_, n) => ic(n))
    .replace(/\{\{s:(\d+)(?::([^}]+))?\}\}/g, (_, s, f) => E.sparkSVG({ size: +s, fill: f || 'currentColor' }));
}
/** Print a template as copyable markup (icons become placeholders). */
export function snip(str) {
  return str
    .replace(/\{\{i:([a-z_0-9]+)\}\}/g, (_, n) => `<svg class="ge-icon"><!-- loadIcon('${n}') --></svg>`)
    .replace(/\{\{s:(\d+)(?::[^}]+)?\}\}/g, (_, s) => `<svg class="ge-spark"><!-- sparkSVG({ size: ${s} }) --></svg>`);
}
/** Icon names used by a template. */
export const iconsIn = (str) => [...String(str).matchAll(/\{\{i:([a-z_0-9]+)\}\}/g)].map((m) => m[1]);

/** Icons used only from JS builders. */
export const EXTRA_ICONS = ['shift', 'backspace', 'image', 'mail', 'calendar_today', 'location_on', 'chat_bubble', 'edit', 'tune', 'mic', 'cloud', 'check', 'pan_tool_alt'];

const $ = (root, sel) => root.querySelector(sel);
const $$ = (root, sel) => [...root.querySelectorAll(sel)];
const state = (tile, text) => { const s = tile.querySelector('.gx-tile__state'); if (s && s.textContent !== text) s.textContent = text; };
// gallery tiles are small: 720 px variants (tools/make-img-variants.py), not the full-size scene photos
const IMG = (n) => `/assets/img/sm/${n}.webp`;
const px = (v) => `${v.toFixed(2)}px`;

/* ------------------------------------------------------------------ shared markup */
const CARD_INNER = `
  <div class="ge-prompt-card__text">Ask anything</div>
  <div class="ge-prompt-card__row">
    <span class="ge-prompt-card__add">{{i:add}}</span>
    <span class="ge-spacer"></span>
    {{i:mic}}
    <span class="ge-prompt-card__send">{{i:arrow_upward}}</span>
  </div>`;
const PILL_INNER = (text = 'Ask anything', trail = '{{i:mic}}') => `
  <span class="ge-prompt-pill__lead">{{i:add}}</span>
  <span class="ge-prompt-pill__text">${text}</span>
  <span class="ge-prompt-pill__trail">${trail}</span>`;
const SLAB = (w, h, extra = '', style = '') => `<div class="ge-slab ge-slab--underglow ge-underlight${extra}" style="--ge-slab-w:${w}px; --ge-slab-h:${h}px; width:${w}px; height:${h}px;${style}"></div>`;
const AVATAR_GLYPHS = ['image', 'mail', 'calendar_today', 'location_on', 'chat_bubble'];

/* hover demo: real :hover plus a scripted loop (class .is-hover) */
function hoverLoop(tile, el, period = 2.2) {
  const t0 = 0.35, t1 = 1.55;
  animate(tile, { duration: period, hold: 0, poster: 1, update: (t) => el.classList.toggle('is-hover', t >= t0 && t < t1) });
}

/* comet-lit pill on canvas (A1 signature) */
function cometPill(view, tile, o = {}) {
  const W = o.w ?? 380, H = o.h ?? 170;
  const wrap = E.el('div', { style: { position: 'relative', width: `${W}px`, height: `${H}px` } });
  view.append(wrap);
  const c = canvas(wrap, W, H);
  const pw = o.pw ?? 300, ph = o.ph ?? 64;
  const path = E.pillPath(W / 2, H / 2, pw, ph);
  const comet = E.createComet(c.g, {
    path, model: 'trail', trail: o.trail || E.COMET_NEUTRAL_TRAIL, core: 3, taper: 90, fade: 40,
    halo: { width: 8, blur: 5, alpha: 0.5 }, flare: { width: 26, blur: 16, alpha: 0.8 }, wash: { width: 18, blur: 12, alpha: 0.22 },
  });
  const label = E.el('div', { class: 'gx-abs', style: { display: 'flex', alignItems: 'center', gap: '12px', paddingLeft: `${(W - pw) / 2 + 22}px`, color: '#fff', font: '400 16px/1 var(--ge-font-sans)', '--ge-icon-size': '20px' }, html: `${ic('add')}<span>${o.text ?? 'Describe what you need'}</span>` });
  wrap.append(label);
  const L = path.length, len = 0.507 * L, h0 = 0.04 * L, v = L / 1.6;
  animate(tile, {
    duration: 3.6, hold: 0.25, poster: 1.6,
    update(t) {
      c.clear();
      let head, length, st;
      if (t < 0.6) { const e = progress(t, 0, 0.6, 'emphasizedDecel'); head = h0 + len * e; length = len * e; st = 'drawing'; }
      else if (t < 3.0) { head = h0 + len + v * (t - 0.6); length = len; st = 'orbit'; }
      else { head = h0 + len + v * (t - 0.6); length = len * (1 - progress(t, 3.0, 3.35, 'accelerateIntoCut')); st = t < 3.35 ? 'retract' : 'off'; }
      if (length > 1) comet.render({ head, length });
      label.style.opacity = String(clamp(t / 0.4));
      state(tile, st);
    },
  });
}

/* A canvas specimen laid out at the tile's content width: make(view, width) builds the canvas and
   its renderers and returns update(t); it runs again whenever the tile width changes (live.fluid). */
function fluidSpecimen(v, tile, make, spec, min = 0) {
  let update = () => {}, anim = null;
  fluid(tile, (w) => { v.replaceChildren(); update = make(v, w); }, { min, redraw: () => anim && anim.render(anim.t) });
  anim = animate(tile, { ...spec, update: (t) => update(t) });
  return anim;
}

/* ================================================================== A. Light and edge primitives */
const A = [
  {
    id: 'A1', name: 'comet-border', modes: ['night', 'navy'],
    line: 'A fixed-length arc of light orbiting a shape that has no static border. Core, halo, outward-only flare; the head tapers to a needle.',
    origin: 's01 1.83–4.35 (hero pill) · s03 13.28–13.77 (Generating rim)',
    tokens: ['glow.cometNight', 'glow.rimComet', '--ge-glow-rim-comet-period', 'COMET_NEUTRAL_TRAIL', '--ge-neutral-comet-stops'],
    tiles: [
      { label: 'drawing', mode: 'night', build: (v, t) => cometPill(v, t) },
      {
        label: 'working · 1.05 s per lap', mode: 'navy',
        html: `<div class="ge-status-pill ge-status-pill--generating ge-comet-border ge-comet-border--rim" style="--ge-h:52px">
  <span class="ge-comet-border__glow"></span>
  Generating
</div>`,
        build(v, tile) {
          const p = $(v, '.ge-comet-border');
          animate(tile, { continuous: true, update: (t) => p.style.setProperty('--ge-comet-head', `${((t / 1.05) * 360) % 360}deg`) });
        },
      },
      {
        label: 'CSS fallback · neutral ramp', mode: 'night',
        html: `<div class="ge-prompt-pill ge-prompt-pill--comet ge-comet-border ge-comet-border--neutral" style="--ge-h:52px; --ge-comet-len:150deg">
  <span class="ge-comet-border__glow"></span>${PILL_INNER('Describe what you need', '')}
</div>`,
        build(v, tile) {
          const p = $(v, '.ge-comet-border');
          animate(tile, { continuous: true, update: (t) => p.style.setProperty('--ge-comet-head', `${((t / 2.2) * 360) % 360}deg`) });
        },
      },
    ],
    js: `import { createComet, pillPath, COMET_NEUTRAL_TRAIL } from '/assets/energy/energy.js';
const path = pillPath(180, 60, 300, 64);           // clockwise, bottom edge first
const comet = createComet(ctx, { path, trail: COMET_NEUTRAL_TRAIL });
// each frame (t in seconds): 50.7% of the perimeter, constant arc speed
comet.render({ head: path.length * t / 1.6, length: path.length * 0.507 });
// CSS fallback: drive --ge-comet-head on .ge-comet-border (rim: 360deg per 1.05 s, linear)`,
  },
  {
    id: 'A2', name: 'edge-light-conic', modes: ['light', 'lavender'],
    line: 'A blurred conic halo behind an opaque fill: hue is fixed to angle (red top, green right, blue bottom-left); a moving arc mask reveals it. A crisp rim lingers after the sweep.',
    origin: 's07 27.92–30.45 (mode pill, phone card, soft card) · s08 32.08–32.93 (selection halo)',
    tokens: ['--ge-edge-stops', 'gradient.edgeLightConic', 'glow.edgeLightPill', 'glow.edgeLightCard', '--ge-ease-comet-sweep', '--ge-ease-push'],
    tileMin: 300,
    tiles: [
      { label: 'idle', mode: 'light', html: `<div class="ge-prompt-card ge-edge-light" style="--ge-w:280px; --ge-h:100px">${CARD_INNER}</div>` },
      {
        label: 'hover · 90° CCW on push', mode: 'light',
        html: `<div class="ge-prompt-card ge-edge-light ge-edge-light--hover" style="--ge-w:280px; --ge-h:100px">${CARD_INNER}</div>`,
        build: (v, tile) => hoverLoop(tile, $(v, '.ge-edge-light')),
      },
      {
        label: 'sweep · 1.13 laps in 720 ms', mode: 'light',
        html: `<div class="ge-prompt-card ge-edge-light" style="--ge-w:280px; --ge-h:100px">${CARD_INNER}</div>`,
        build(v, tile) {
          const card = $(v, '.ge-edge-light');
          animate(tile, {
            duration: 1.5, hold: 0.6, poster: 0.5,
            update(t) {
              const s = E.edgeLightAt(t - 0.05);
              E.applyEdgeLight(card, s);
              card.style.setProperty('--ge-fill', mixOklab('#FEFEFE', '#ECF0F3', progress(t, 0.05, 0.38)));
              state(tile, t < 0.77 ? 'sweep · 1.13 laps in 720 ms' : t < 0.93 ? 'retract · 160 ms' : 'rim · fades 450 ms');
            },
          });
        },
      },
      { label: 'rim', mode: 'light', html: `<div class="ge-prompt-card ge-edge-light" style="--ge-w:280px; --ge-h:100px; --ge-edge-rim:1">${CARD_INNER}</div>` },
    ],
    js: `import { edgeLightAt, applyEdgeLight } from '/assets/energy/energy.js';
// t = seconds since focus; writes --ge-edge-head / -len / -intensity / -rim
applyEdgeLight(card, edgeLightAt(t));`,
  },
  {
    id: 'A3', name: 'underlight', modes: ['underglow', 'teal'],
    line: 'A near-black slab lit by a strip light under its baseline: screen-blended, fixed pixel stops (not proportional to height), brighter on the side rims.',
    origin: 's05 18.65–21.38 · s06 24.98 (task card edge) · s06 25.55 (watch chip)',
    tokens: ['--ge-gradient-underlight', '--ge-glow-inset-rim-pill-bottom', '--ge-stagger-glow-ignite', '--ge-underglow-glow-core'],
    tiles: [
      { label: 'off', mode: 'underglow', html: SLAB(88, 120, '', ' --ge-glow:0') },
      {
        label: 'igniting · 70 ms right to left', mode: 'underglow',
        html: `<div class="gx-row" style="align-items:flex-end; gap:10px">
  ${SLAB(40, 52)}
  ${SLAB(48, 80)}
  ${SLAB(56, 124)}
</div>`,
        build(v, tile) {
          const s = $$(v, '.ge-slab');
          animate(tile, {
            duration: 0.75, hold: 1.1,
            update: (t) => s.forEach((el, i) => el.style.setProperty('--ge-glow', progress(t, 0.2 + (s.length - 1 - i) * 0.07, 0.38 + (s.length - 1 - i) * 0.07, 'emphasizedDecel').toFixed(3))),
          });
        },
      },
      { label: 'pill · inset rim', mode: 'underglow', html: `<div class="ge-pill-button ge-pill-button--glow ge-underlight ge-underlight--pill" style="--ge-h:64px; min-width:180px">Create</div>` },
      {
        label: 'teal · edge line + halftone spill', mode: 'teal',
        html: `<div class="gx-stack" style="gap:0">
  <div class="ge-slab ge-slab--teal-glass ge-underlight ge-underlight--teal" style="--ge-slab-w:200px; --ge-slab-h:84px; width:200px; height:84px; border-radius:24px"></div>
  <div class="ge-halftone-fine" style="width:190px; height:36px; -webkit-mask:linear-gradient(#000,transparent); mask:linear-gradient(#000,transparent)"></div>
</div>`,
      },
    ],
    js: `// ignite: --ge-glow 0 -> 1 in 150-200 ms ease-out, 70 ms stagger from the item nearest the light
slab.style.setProperty('--ge-glow', progress(t, start, start + 0.18, 'emphasizedDecel'));`,
  },
  {
    id: 'A4', name: 'light-streak', modes: ['night'],
    line: 'A tapered streak that pops on already long, draws the bottom edge, stalls on the cap, then the far edge wipes on: the outline of a shape, drawn by light.',
    origin: 's01 0.90–1.83',
    tokens: ['glow.cometNight', 'COMET_NIGHT_TRAIL', '--ge-ease-expo-out-long'],
    tiles: [{
      label: 'draw, stall, wipe', mode: 'night', cls: 'gx-tile--wide',
      build(v, tile) {
        const c = canvas(v, 420, 140);
        const path = E.pillPath(210, 70, 340, 72);
        const comet = E.createComet(c.g, { path, model: 'trail', trail: E.COMET_NIGHT_TRAIL, core: 3.5, tipWidth: 1, taper: 120, fade: 30, halo: { width: 9, blur: 5, alpha: 0.55 }, flare: { width: 30, blur: 18, alpha: 0.85 }, wash: { width: 18, blur: 12, alpha: 0.2 } });
        const L = path.length, bottom = 340 - 72, cap = Math.PI * 36;
        animate(tile, {
          duration: 1.8, hold: 0.4, poster: 1.0,
          update(t) {
            c.clear();
            const tail = 30;
            const head = keyframes(t, [[0, 95], [0.55, bottom + cap * 0.83, 'emphasizedDecel'], [0.7, bottom + cap * 0.86], [0.86, L + tail, 'accelerateIntoCut']]);
            const a = 1 - progress(t, 1.15, 1.6);
            comet.render({ head, tail, alpha: a });
            state(tile, t < 0.55 ? 'drawing' : t < 0.7 ? 'stall at 10 o’clock' : t < 0.86 ? 'far edge wipes on' : 'outline');
          },
        });
      },
    }],
    js: `const comet = createComet(ctx, { path: pillPath(cx, cy, w, h), trail: COMET_NIGHT_TRAIL });
comet.render({ head, tail: 30 });   // tail pinned: the streak draws the outline`,
  },
  {
    id: 'A5', name: 'stroke-draw-glow', modes: ['paper'],
    line: 'A thick white round-capped stroke drawn on by dash offset, with a mint screen-blend glow riding the tip over a sky-to-green field.',
    origin: 's09 42.08–42.35',
    tokens: ['--ge-gradient-macro-sky-green', 'glow.tipGlow'],
    tiles: [{
      label: '280 ms ease-out', mode: 'paper',
      html: `<div class="ge-stroke-draw" style="--ge-draw:1; --ge-tip:0">
  <svg class="ge-stroke-draw__svg" viewBox="0 0 240 132" aria-hidden="true"><path class="ge-stroke-draw__path" pathLength="1" d="M64 70 L104 102 L178 32"/></svg>
  <span class="ge-stroke-draw__tip"></span>
</div>`,
      build(v, tile) {
        const el = $(v, '.ge-stroke-draw'), p = $(v, 'path');
        const L = p.getTotalLength();
        animate(tile, {
          duration: 0.9, hold: 0.6, poster: 0.9,
          update(t) {
            const e = progress(t, 0.05, 0.33, 'emphasizedDecel');
            const q = p.getPointAtLength(Math.max(0.01, e * L)), k = el.clientWidth / 240;
            E.setVars(el, { '--ge-draw': e.toFixed(4), '--ge-tip': (1 - progress(t, 0.33, 0.75)).toFixed(3), '--ge-tip-x': px(q.x * k), '--ge-tip-y': px(q.y * k), '--ge-field-y': `${(10 + 40 * progress(t, 0, 0.9)).toFixed(1)}%` });
          },
        });
      },
    }],
    js: `// .ge-stroke-draw: --ge-draw 0..1 (path needs pathLength="1"), --ge-tip, --ge-tip-x / -y, --ge-field-y
const L = path.getTotalLength(), e = progress(t, 0.05, 0.33, 'emphasizedDecel');
const q = path.getPointAtLength(e * L), k = el.clientWidth / 240;   // viewBox width
setVars(el, { '--ge-draw': e, '--ge-tip': 1 - progress(t, .33, .75), '--ge-tip-x': q.x * k + 'px', '--ge-tip-y': q.y * k + 'px' });`,
  },
  {
    id: 'A6', name: 'hero-focus', modes: ['navy'],
    line: 'Focus moves by light: the new hero grows on a spring, flashes cyan and rests bottom-lit; the old one shrinks and dims faster than the new one grows.',
    origin: 's03 10.72–12.35',
    tokens: ['--ge-spring-hero-grow', '--ge-spring-hero-shrink', '--ge-gradient-hero-lit', '--ge-navy-hero-flash'],
    tiles: [{
      label: 'grow ω 8.6 ζ .95 · shrink ω 20 ζ 1.4', mode: 'navy', cls: 'gx-tile--wide',
      html: `<div class="gx-hero-pair" style="gap:44px">
  <div class="ge-hero-button" style="--ge-size:72px">{{s:26}}</div>
  <div class="ge-hero-button ge-hero-button--wide" style="--ge-size:72px">{{i:mic}}</div>
</div>`,
      build(v, tile) {
        const [a, b] = $$(v, '.ge-hero-button');
        const P = 2.6, H = P / 2;
        const drive = (el, t, growAt, shrinkAt) => {
          let k, hero;
          const tg = mod(t - growAt, P), ts = mod(t - shrinkAt, P);
          if (tg < ts) { k = 1 + 0.48 * springStep(tg, 'heroGrow'); hero = progress(tg, 0, 0.2); el.style.setProperty('--ge-flash', (0.9 * bell(clamp(tg / 0.35))).toFixed(3)); }
          else { k = 1.48 - 0.48 * springStep(ts, 'heroShrink'); hero = 1 - progress(ts, 0, 0.25); el.style.setProperty('--ge-flash', '0'); }
          el.style.transform = `scale(${k.toFixed(4)})`;
          el.style.setProperty('--ge-hero', hero.toFixed(3));
          el.style.color = mixOklab('#9EBFF8', '#FFFFFF', hero);
        };
        animate(tile, { duration: P, hold: 0, poster: 1.2, update: (t) => { drive(a, t, 0, H); drive(b, t, H, 0); } });
      },
    }],
    js: `const k = 1 + 0.48 * springStep(t - focusAt, 'heroGrow');      // new hero
const k2 = 1.48 - 0.48 * springStep(t - blurAt, 'heroShrink'); // previous hero
btn.style.setProperty('--ge-hero', heroAmount); btn.style.setProperty('--ge-flash', flash);`,
  },
  {
    id: 'A7', name: 'additive-flash', modes: ['navy'],
    line: 'A full-frame #2E4FBE added on top (linear dodge), decaying 1 to 0 in 167 ms: it sells a match cut.',
    origin: 's03 10.717',
    tokens: ['--ge-glow-additive-flash-color', '--ge-glow-additive-flash-duration', 'flashAlpha()'],
    tiles: [{
      label: 'match cut + flash', mode: 'navy',
      html: `<div class="gx-k" style="width:260px; height:150px">
  <div class="gx-shot ge-mode-paper" data-shot="a"><span class="ge-action-bubble" style="--ge-bubble-size:84px; --ge-action-pre:#F9F7EA; --ge-action-on:#556B2F"><span class="ge-action-bubble__fill"></span>{{s:30}}</span></div>
  <div class="gx-shot ge-mode-navy" data-shot="b"><div class="ge-hero-button is-hero" style="--ge-size:96px">{{s:34}}</div></div>
  <div class="ge-flash"></div>
</div>`,
      build(v, tile) {
        const a = $(v, '[data-shot="a"]'), b = $(v, '[data-shot="b"]'), f = $(v, '.ge-flash');
        animate(tile, {
          duration: 1.4, hold: 0.2, poster: 0.75,
          update(t) {
            const cut = t >= 0.7;
            a.style.visibility = cut ? 'hidden' : '';
            b.style.visibility = cut ? '' : 'hidden';
            a.firstElementChild.style.transform = `scale(${(1 + 0.12 * progress(t, 0.2, 0.7, 'accelerateIntoCut')).toFixed(3)})`;
            f.style.opacity = E.flashAlpha(t - 0.7).toFixed(3);
            state(tile, cut ? (t < 0.867 ? 'flash 167 ms' : 'new shot') : 'outgoing');
          },
        });
      },
    }],
    js: `<div class="ge-flash"></div>  <!-- opacity = flashAlpha(t - cutTime) -->`,
  },
];

/* ================================================================== B. Backgrounds and textures */
const B = [
  {
    id: 'B1', name: 'spectral-aurora', modes: ['night'],
    line: 'One horizontal rainbow strip along the bottom edge, exponential falloff (50% at 140 px), sweeping right to left, then a violet haze.',
    origin: 's01 0.08–3.25',
    tokens: ['--ge-gradient-aurora-strip', 'AURORA_STOPS', '--ge-ease-light-sweep', '--ge-night-haze'],
    tiles: [{
      label: 'sweep 1417 ms on lightSweep', mode: 'night', cls: 'gx-tile--wide gx-tile--flush',
      build(v, tile) {
        fluidSpecimen(v, tile, (host, w) => {
          const c = canvas(host, w, Math.round((w * 760) / 1920), { world: { w: 1920, h: 760 } });
          const au = E.createAurora(c.g, { width: 1920, height: 760 });
          return (t) => {
            c.clear('#000');
            au.render(t);
            const h = keyframes(t, [[1.1, 0], [1.6, 1], [2.5, 1], [3.25, 0]]);
            if (h > 0) {
              const g = c.g, r = g.createRadialGradient(300, 820, 0, 300, 820, 900);
              r.addColorStop(0, `rgba(44,22,47,${(0.9 * h).toFixed(3)})`); r.addColorStop(1, 'rgba(22,12,23,0)');
              g.fillStyle = r; g.fillRect(0, 0, 1920, 760);
            }
            state(tile, t < 1.42 ? 'sweep 1417 ms on lightSweep' : 'violet haze');
          };
        }, { duration: 3.3, hold: 0.3, poster: 0.32 });
      },
    }],
    js: `const aurora = createAurora(ctx);   // ctx maps 1920x1080 stage px
aurora.render(t);                    // t = 0 at the first lit frame`,
  },
  {
    id: 'B2', name: 'halftone-sparkle-field', modes: ['ember'],
    line: 'A 45° lattice of 4-point concave stars, sized by a soft noise light field, warped like cloth, dark behind the hero. Hue drifts once per shot.',
    origin: 's04 14.85–16.57',
    tokens: ['texture.halftoneSparkle', '--ge-ember-dot-ember', '--ge-ember-dot-magenta', '--ge-ember-dot-violet'],
    tiles: [{
      label: 'one shot: gain .45 to 1, hue drift', mode: 'ember', cls: 'gx-tile--wide gx-tile--flush',
      build(v, tile) {
        fluidSpecimen(v, tile, (host, w) => {
          const c = canvas(host, w, 240);
          const hs = E.createHalftoneSparkle(c.g, { width: w, height: 240, hole: { x: w / 2, y: 120, r: 150, dark: 0.55 } });
          return (t) => { c.clear('#000'); hs.render(t); };
        }, { duration: 1.4, hold: 0, poster: 0.9 });
      },
    }],
    js: `const field = createHalftoneSparkle(ctx, { width, height, hole: { x, y, r: 420, dark: .55 } });
field.render(t);   // restart t at every cut`,
  },
  {
    id: 'B3', name: 'halftone-dot-field', modes: ['teal'],
    line: 'A staggered round-dot lattice bent into ribbons along the frame edges and fading behind the hero; a fine 4 px variant lights card edges.',
    origin: 's06 23.58–27.78 · fine: 24.98, 25.55',
    tokens: ['texture.halftoneDot', '--ge-teal-halftone-dot', '.ge-halftone-fine'],
    tiles: [
      {
        label: 'field', mode: 'teal', cls: 'gx-tile--flush',
        build(v, tile) {
          fluidSpecimen(v, tile, (host, w) => {
            const c = canvas(host, w, 220);
            const d = E.createHalftoneDots(c.g, { width: w, height: 220, hole: { x: w / 2, y: 110, r: 90 } });
            return (t) => { c.clear('#01080C'); d.render(t * 2); };
          }, { continuous: true });
        },
      },
      {
        label: 'fine · lit edge', mode: 'teal',
        html: `<div class="gx-stack" style="gap:0">
  <div class="ge-slab ge-slab--teal-glass" style="--ge-slab-w:220px; --ge-slab-h:90px; width:220px; height:90px; border-radius:24px"></div>
  <div class="ge-halftone-fine" style="width:210px; height:40px; -webkit-mask:linear-gradient(#000,transparent); mask:linear-gradient(#000,transparent)"></div>
</div>`,
      },
    ],
  },
  {
    id: 'B4', name: 'keyline-grid', modes: ['underglow'],
    line: 'Full-bleed hairlines tangent to every bounding box, drawn under the surfaces and moving with them: construction made visible.',
    origin: 's05 18.65–21.38',
    tokens: ['texture.keylineGrid', '--ge-underglow-keyline', 'keylines()', 'drawKeylines()'],
    tiles: [{
      label: 'lineup settles · lines track', mode: 'underglow', cls: 'gx-tile--wide gx-tile--flush',
      build(v, tile) {
        const dims = [[44, 44], [56, 68], [70, 106], [92, 164], [112, 200]], Hh = 250, base = 220;
        fluidSpecimen(v, tile, (host, W) => {
          const wrap = E.el('div', { style: { position: 'relative', width: `${W}px`, height: `${Hh}px` } });
          host.append(wrap);
          const c = canvas(wrap, W, Hh, { className: 'gx-canvas gx-abs' });
          const slabs = dims.map(([w, h]) => { const d = E.el('div', { class: 'ge-slab ge-slab--underglow ge-underlight', style: { position: 'absolute', width: `${w}px`, height: `${h}px`, '--ge-slab-w': `${w}px`, '--ge-slab-h': `${h}px` } }); wrap.append(d); return d; });
          return (t) => {
            const e = progress(t, 0, 1.1, 'lineupSettle');
            const gap = lerp(34, 14, e), shift = lerp(150, 0, e);
            const total = dims.reduce((s, d) => s + d[0], 0) + gap * (dims.length - 1);
            let x = (W - total) / 2 - shift;
            const rects = dims.map(([w, h], i) => {
              const r = { x, y: base - h, w, h };
              slabs[i].style.left = px(r.x); slabs[i].style.top = px(r.y);
              slabs[i].style.setProperty('--ge-glow', progress(t, 0.5 + (dims.length - 1 - i) * 0.07, 0.68 + (dims.length - 1 - i) * 0.07, 'emphasizedDecel').toFixed(3));
              x += w + gap;
              return r;
            });
            c.clear();
            E.drawKeylines(c.g, rects, { width: W, height: Hh, baseline: base });
          };
        }, { duration: 1.5, hold: 1.0 }, 340);
      },
    }],
    js: `drawKeylines(ctx, rects, { baseline });   // rects = bounding boxes, every frame`,
  },
  {
    id: 'B5', name: 'aura-field', modes: ['lavender'],
    line: 'Large blurred blobs pooled at the bottom of a white screen, with a white spotlight funnelling down to the controls; hue drifts slowly.',
    origin: 's08 32.95–42.07',
    tokens: ['--ge-gradient-screen-aura', '--ge-gradient-call-aura', '--ge-lavender-aura-mint', '--ge-lavender-aura-periwinkle', 'glow.aura'],
    tiles: [
      {
        label: 'screen aura · mint, sky, periwinkle, lavender', mode: 'lavender',
        html: `<div class="ge-aura">
  <span class="ge-aura__blob" style="--x:18%; --y:112%; --s:70%; --b:40px"></span>
  <span class="ge-aura__blob" style="--x:82%; --y:110%; --s:70%; --b:40px"></span>
  <span class="ge-aura__blob" style="--x:50%; --y:122%; --s:80%; --b:48px"></span>
</div>
<div class="gx-abs" style="background:radial-gradient(30% 46% at 50% 58%, #fff, transparent)"></div>
<div class="ge-listening" style="position:relative">
  <span class="ge-listening__dots"><i></i><i></i><i></i></span>Listening
</div>`,
        build(v, tile) {
          const blobs = $$(v, '.ge-aura__blob'), dots = $$(v, '.ge-listening i');
          const keys = [[0, '#D5F8FA'], [2, '#BDE0FF'], [4, '#A5BFFF'], [6, '#B8BEFE'], [8, '#D5F8FA']];
          animate(tile, {
            continuous: true,
            update(t) {
              blobs.forEach((b, i) => {
                const tt = mod(t + i * 1.6, 8);
                b.style.setProperty('--c', keyframes(tt, keys));
                b.style.setProperty('--x', `${(i === 0 ? 18 : i === 1 ? 82 : 50) + 6 * Math.sin(t * 0.6 + i * 2)}%`);
              });
              E.listeningDots(t).forEach((o, i) => { dots[i].style.opacity = o.toFixed(3); });
            },
          });
        },
      },
      {
        label: 'call · warm shift 380 ms', mode: 'lavender',
        html: `<div class="gx-callaura"></div>
<img loading="lazy" decoding="async" src="${IMG('aurora-forest')}" alt="" class="gx-abs" style="width:100%; height:100%; object-fit:cover; mix-blend-mode:multiply">
<div class="gx-row" style="position:relative; gap:10px">
  <span class="ge-pill-button ge-pill-button--translucent">{{i:mic_off}}</span><span class="ge-pill-button ge-pill-button--translucent" style="color:var(--ge-lavender-danger)">{{i:close}}</span>
</div>`,
        build(v, tile) {
          const aura = $(v, '.gx-callaura'), img = $(v, 'img');
          animate(tile, {
            duration: 2.0, hold: 0.8, poster: 1.3,
            update(t) {
              aura.style.setProperty('--gx-call', keyframes(t, [[0, '#B980E3'], [0.19, '#E582C1'], [0.38, '#F77896'], [1.0, '#F77896'], [1.217, '#D54239']]));
              img.style.opacity = progress(t, 1.0, 1.217).toFixed(3);
              state(tile, t < 0.38 ? 'call · warm shift 380 ms' : t < 1 ? 'coral' : 'photo crossfade 217 ms, red under-glow');
            },
          });
        },
      },
    ],
  },
  {
    id: 'B6', name: 'color-field-stage', modes: ['field'],
    line: 'A perfectly flat full-bleed field in the key hue of the result shown on it. No noise, vignette or shadow.',
    origin: 's04 16.58–18.63',
    tokens: ['--ge-field-sky', '--ge-field-signal-red', '--ge-field-lilac', '.ge-color-field'],
    tiles: [
      { label: 'sky #B1E5FE', mode: 'field', html: `<div class="ge-image-card" style="--ge-aspect:4/3; --ge-hgt:120px; --ge-r:16px"><img loading="lazy" decoding="async" src="${IMG('alaska-mountains')}" alt="Mountains under snow"></div>` },
      { label: 'signal red #FC4D40', mode: 'field', cls: 'ge-field--red', html: `<div class="ge-image-card" style="--ge-aspect:3/4; --ge-hgt:120px; --ge-r:14px"><img loading="lazy" decoding="async" src="${IMG('red-parka')}" alt="Hiker in a red parka"></div>` },
      { label: 'lilac #E0BDF6', mode: 'field', cls: 'ge-field--lilac', html: `<div class="ge-image-card" style="--ge-aspect:1; --ge-hgt:120px; --ge-r:12px"><img loading="lazy" decoding="async" src="${IMG('fireweed')}" alt="Fireweed flowers"></div>` },
    ],
  },
];

/* ================================================================== C. Inputs */
const C = [
  {
    id: 'C1', name: 'prompt-pill', modes: ['night', 'ember', 'navy', 'teal', 'light'],
    line: 'Full-radius pill: + on the left cap centre, text whose cap-height centre sits on the axis, trailing mic. Widens symmetrically as text grows.',
    origin: 's01 0.90–4.35 · s03 13.0–13.77 · s04 14.85–16.57 · s06 23.58–26.68 · s07 27.80–28.78',
    tokens: ['layout.promptPill', 'typography.rule.promptText', '--ge-glow-glass-rim-top', '--ge-teal-prompt-fill', '--ge-elevation-search-bar'],
    tileMin: 300,
    tiles: [
      { label: 'idle', mode: 'navy', semantic: true, html: `<div class="ge-prompt-pill" style="--ge-h:52px">${PILL_INNER()}</div>` },
      {
        label: 'typing · widens symmetrically', mode: 'ember',
        html: `<div class="ge-prompt-pill ge-prompt-pill--glass" style="--ge-h:52px">${PILL_INNER('Help me imagine Alaska', '{{i:mic}}')}</div>`,
        build(v, tile) {
          const tx = $(v, '.ge-prompt-pill__text');
          const tw = E.createTypewriter(tx, { text: 'Help me imagine Alaska', accent: (t) => mixOklab('#A34856', '#944B9D', progress(t, 0, 1.1)), ink: '#989698' });
          animate(tile, { duration: 2.6, hold: 0.4, poster: 2.4, update: (t) => tw.setTime(t - 0.25) });
        },
      },
      {
        label: 'focus · caret', mode: 'navy',
        html: `<div class="ge-prompt-pill ge-prompt-pill--field" style="--ge-h:52px">${PILL_INNER('<span class="ge-caret"></span>Ask anything')}</div>`,
        build(v, tile) {
          const c = $(v, '.ge-caret');
          animate(tile, { continuous: true, update: (t) => { c.style.opacity = String(E.caretOn(t, 0.2)); } });
        },
      },
      { label: 'signature · comet', mode: 'night', html: `<div class="ge-prompt-pill ge-prompt-pill--comet ge-comet-border ge-comet-border--neutral" style="--ge-h:52px; --ge-comet-len:170deg; --ge-comet-head:250deg"><span class="ge-comet-border__glow"></span>${PILL_INNER('Describe what you need', '')}</div>` },
      { label: 'teal · idle', mode: 'teal', html: `<div class="ge-prompt-pill ge-prompt-pill--teal" style="--ge-h:52px">${PILL_INNER('Ask C', '<span class="ge-icon-button" style="--ge-size:40px; --ge-fill:transparent">{{i:mic}}</span>')}</div>` },
      {
        label: 'teal · running', mode: 'teal',
        html: `<div class="ge-prompt-pill ge-prompt-pill--teal is-running" style="--ge-h:52px">${PILL_INNER('Estimating task...', '<span class="ge-stop-disc" style="--ge-stop-size:44px"></span>')}</div>`,
      },
      {
        label: 'pop-in · .43 to .78 in 67 ms', mode: 'teal',
        html: `<div class="ge-prompt-pill ge-prompt-pill--teal" style="--ge-h:52px">${PILL_INNER('Ask C')}</div>`,
        build(v, tile) {
          const p = $(v, '.ge-prompt-pill');
          animate(tile, {
            duration: 1.3, hold: 0.7,
            update(t) {
              const k = t < 0.067 ? lerp(0.43, 0.78, t / 0.067) : lerp(0.78, 1, progress(t, 0.067, 1.2, 'settle'));
              p.style.transform = `scale(${k.toFixed(4)})`;
              const d = progress(t, 0, 0.5, 'emphasizedDecel');
              p.style.filter = d < 1 ? `blur(${(4 * (1 - d)).toFixed(2)}px) contrast(${(0.33 + 0.67 * d).toFixed(3)})` : '';
            },
          });
        },
      },
      { label: 'light · search bar', mode: 'light', html: `<div class="ge-prompt-pill ge-prompt-pill--light" style="--ge-h:52px">${PILL_INNER('Ask anything', '<span class="ge-mode-chip">{{i:search}}C Mode</span>').replace('{{i:add}}', '{{i:search}}')}</div>` },
      {
        label: 'voice · glyph', mode: 'light',
        html: `<div class="ge-prompt-pill ge-prompt-pill--light" style="--ge-h:52px">${PILL_INNER('Listening', '{{i:mic}}<span class="ge-wave" style="--ge-wave-h:22px; --ge-wave-w:3.5px; --ge-wave-gap:3px; color:#447FF3"><i></i><i></i><i></i><i></i></span>')}</div>`,
        build(v, tile) {
          const bars = $$(v, '.ge-wave i');
          animate(tile, { continuous: true, update: (t) => E.waveGlyphHeights(t, { base: [8, 18, 13, 6], hz: 7 }).forEach((h, i) => { bars[i].style.height = px(h); }) });
        },
      },
    ],
  },
  {
    id: 'C2', name: 'prompt-card', modes: ['light'],
    line: 'A multi-line rounded card (r = 0.267 h): placeholder top-left, + chip left, mic and send right. Focus tints the fill and runs the edge-light sweep.',
    origin: 's07 28.78–29.28 (phone card) · 29.28–30.90 (soft card)',
    tokens: ['--ge-elevation-card', '--ge-elevation-pillow-inset', '--ge-light-card-tint', '--ge-light-action', '--ge-ease-pop'],
    tileMin: 320,
    tiles: [
      {
        label: 'new · settles from 1.1×', mode: 'light', html: `<div class="ge-prompt-card" style="--ge-w:290px; --ge-h:104px">${CARD_INNER}</div>`,
        build(v, tile) {
          const c = $(v, '.ge-prompt-card');
          animate(tile, { duration: 0.6, hold: 1.4, update: (t) => { const e = progress(t, 0, 0.133, 'slideUp'); c.style.transform = `translateY(${(60 * (1 - e)).toFixed(2)}px) scale(${lerp(1.1, 1, progress(t, 0.05, 0.18)).toFixed(4)})`; } });
        },
      },
      {
        label: 'focus · sweep, tint, controls pop', mode: 'light',
        html: `<div class="ge-prompt-card ge-edge-light" style="--ge-w:290px; --ge-h:104px">
  <div class="ge-prompt-card__text"><span class="ge-caret" style="--ge-h:110px"></span>Ask anything</div>
  <div class="ge-prompt-card__row">
    <span class="ge-prompt-card__add">{{i:add}}</span>
    <span class="ge-spacer"></span>
    {{i:mic}}
    <span class="ge-prompt-card__send">{{i:arrow_upward}}</span>
  </div>
</div>`,
        build(v, tile) {
          const c = $(v, '.ge-prompt-card'), send = $(v, '.ge-prompt-card__send'), add = $(v, '.ge-prompt-card__add'), caret = $(v, '.ge-caret');
          animate(tile, {
            duration: 1.6, hold: 0.8, poster: 1.2,
            update(t) {
              E.applyEdgeLight(c, E.edgeLightAt(t - 0.05));
              c.style.setProperty('--ge-fill', mixOklab('#FEFEFE', '#ECF0F3', progress(t, 0.05, 0.38)));
              const pop = (el, at) => { const e = progress(t, at, at + 0.17, 'pop'); el.style.transform = `scale(${lerp(0.64, 1, e).toFixed(3)})`; el.style.opacity = String(clamp((t - at) / 0.05)); };
              pop(add, 0.22); pop(send, 0.3);
              caret.style.opacity = String(t > 0.27 ? E.caretOn(t, 0.27) : 0);
            },
          });
        },
      },
      {
        label: 'voice · + becomes stop, track grows', mode: 'light',
        html: `<div class="ge-prompt-card ge-edge-light" style="--ge-w:290px; --ge-h:104px; --ge-edge-rim:1; --ge-fill:#ECF0F3">
  <div class="ge-prompt-card__text" style="position:relative; height:28px"></div>
  <div class="ge-prompt-card__row">
    <span class="ge-prompt-card__add is-stop"></span>
    <span class="ge-spacer"></span>
    <span style="opacity:.25">{{i:mic}}</span>
    <span class="ge-prompt-card__send">{{i:arrow_upward}}</span>
  </div>
</div>`,
        build(v, tile) {
          const host = $(v, '.ge-prompt-card__text'), card = $(v, '.ge-prompt-card');
          const c = canvas(host, 250, 40, { world: { w: 500, h: 80 }, className: 'gx-canvas' });
          c.canvas.style.position = 'absolute'; c.canvas.style.left = '0'; c.canvas.style.top = '-6px';
          const track = E.createVoiceTrack(c.g, { x: 0, y: 40, width: 500, height: 160 });
          animate(tile, {
            duration: 2.4, hold: 0.3, poster: 1.4,
            update(t) {
              c.clear(); track.render(t);
              card.style.setProperty('--ge-edge-rim', (1 - progress(t, 0.25, 0.7)).toFixed(3));
            },
          });
        },
      },
      { label: 'done · typed', mode: 'light', html: `<div class="ge-prompt-card" style="--ge-w:290px; --ge-h:104px; --ge-fill:#ECF0F3">
  <div class="ge-prompt-card__text is-typed">Find northern lights tours near Fairbanks</div>
  <div class="ge-prompt-card__row"><span class="ge-prompt-card__add">{{i:add}}</span><span class="ge-spacer"></span>{{i:mic}}<span class="ge-prompt-card__send">{{i:arrow_upward}}</span></div>
</div>` },
    ],
  },
  {
    id: 'C3', name: 'mode-chip', modes: ['light'],
    line: 'A raised pill inside the search bar, its 1 px border lit from the top-left. On hover the cursor becomes a hand and the edge light wakes.',
    origin: 's07 27.80–28.78',
    tokens: ['--ge-elevation-raised-chip', 'glow.edgeLightPill', '--ge-ease-push'],
    tileMin: 300,
    tiles: [
      { label: 'rest', mode: 'light', html: `<span class="ge-mode-chip" style="--ge-h:40px">{{i:search}}C Mode</span>` },
      {
        label: 'hover', mode: 'light',
        html: `<span class="ge-mode-chip ge-edge-light ge-edge-light--hover" style="--ge-h:40px">{{i:search}}C Mode</span>`,
        build: (v, tile) => hoverLoop(tile, $(v, '.ge-mode-chip')),
      },
    ],
  },
  {
    id: 'C4', name: 'caret', modes: ['ember', 'light', 'navy'],
    line: 'Width 0.011 H, height about 1.4× cap. Solid while typing and for 500 ms after, then blinks 530/530 ms.',
    origin: 's03 13.45 · s04 15.5–16.5 · s07 29.55',
    tokens: ['--ge-cadence-caret-hold', '--ge-cadence-caret-on', '--ge-cadence-caret-off', '--ge-caret'],
    tiles: [
      {
        label: 'typing, hold 500 ms, blink', mode: 'ember',
        html: `<span class="ge-type-body-l" style="--ge-h:64px; color:#989698">Help me imagine</span>`,
        build(v, tile) {
          const s = $(v, 'span');
          const tw = E.createTypewriter(s, { text: 'Help me imagine', accent: '#989698', ink: '#989698' });
          animate(tile, { duration: 3.4, hold: 0.2, poster: 0.9, update: (t) => tw.setTime(t - 0.1) });
        },
      },
      { label: 'light · focus', mode: 'light', semantic: true, html: `<span class="ge-type-placeholder" style="--ge-h:64px; color:var(--ge-placeholder)"><span class="ge-caret"></span>Ask anything</span>` },
      {
        label: 'idle flash · on 90 / off 500', mode: 'navy',
        html: `<span class="ge-type-placeholder" style="--ge-h:64px; color:var(--ge-navy-placeholder)"><span class="ge-caret"></span>Ask anything</span>`,
        build(v, tile) { const c = $(v, '.ge-caret'); animate(tile, { continuous: true, update: (t) => { c.style.opacity = mod(t, 0.59) < 0.09 ? '1' : '0'; } }); },
      },
    ],
    js: `caret.style.opacity = caretOn(t, lastKeyTime);   // 1 solid, 0 hidden`,
  },
  {
    id: 'C5', name: 'typewriter-accent-trail', modes: ['ember'],
    line: '50 ms per character, linear. Each new glyph lands in the accent and decays to grey over ~420 ms, so the line leaves a warm wake.',
    origin: 's04 15.50–16.50',
    tokens: ['--ge-cadence-type-char', '--ge-ember-accent-early', '--ge-ember-accent-late', '--ge-ember-text'],
    tiles: [{
      label: 'accent #A34856 to #944B9D', mode: 'ember', cls: 'gx-tile--wide gx-tile--flush',
      build(v, tile) {
        const Hh = 220;
        fluidSpecimen(v, tile, (host, W) => {
          const wrap = E.el('div', { style: { position: 'relative', width: `${W}px`, height: `${Hh}px` } });
          host.append(wrap);
          const c = canvas(wrap, W, Hh, { className: 'gx-canvas gx-abs' });
          const hs = E.createHalftoneSparkle(c.g, { width: W, height: Hh, hole: { x: W / 2, y: Hh / 2, r: 160, dark: 0.7 } });
          const pill = E.el('div', { class: 'ge-prompt-pill ge-prompt-pill--glass', style: { '--ge-h': '60px', position: 'absolute', left: '50%', top: '50%', translate: '-50% -50%' }, html: fill(PILL_INNER('', '{{i:mic}}')) });
          wrap.append(pill);
          const tw = E.createTypewriter($(pill, '.ge-prompt-pill__text'), { text: 'Help me imagine Alaska', accent: (t) => mixOklab('#A34856', '#944B9D', progress(t, 0, 1.1)), ink: '#989698' });
          return (t) => { c.clear('#000'); hs.render(t * 0.6, { gain: lerp(0.45, 1, progress(t, 0, 0.5, 'settle')) }); tw.setTime(t - 0.2); };
        }, { duration: 2.6, hold: 0.5, poster: 1.2 }, 340);
      },
    }],
    js: `const tw = createTypewriter(textEl, { text: 'Help me imagine Alaska', accent: '#A34856', ink: '#989698' });
tw.setTime(t);`,
  },
  {
    id: 'C6', name: 'voice-waveform-track', modes: ['light'],
    line: 'One row of cells that morph from dot to dash to bar with amplitude and scroll left at ~270 px/s; bars burst at the playhead in a violet-blue ramp.',
    origin: 's07 29.73–30.90',
    tokens: ['--ge-gradient-voice-bar', 'texture.voiceTrack', 'motion.cadence.waveScroll', '--ge-light-wave-dot'],
    tiles: [{
      label: 'seeds grow 100 ms · bars burst · scroll', mode: 'light', cls: 'gx-tile--wide',
      html: `<div class="ge-slab ge-slab--soft ge-slab--wide" style="--ge-slab-w:520px; --ge-slab-h:120px; width:520px; height:120px; position:relative; overflow:hidden"></div>`,
      build(v, tile) {
        const host = $(v, '.ge-slab');
        const c = canvas(host, 520, 120, { world: { w: 1040, h: 240 }, className: 'gx-canvas gx-abs' });
        const tr = E.createVoiceTrack(c.g, { x: 40, y: 120, width: 960, height: 240 });
        animate(tile, { duration: 3.2, hold: 0.3, poster: 1.6, update(t) { c.clear(); tr.render(t); } });
      },
    }],
    js: `const track = createVoiceTrack(ctx, { x, y, width, height });
track.render(t);`,
  },
  {
    id: 'C7', name: 'waveform-glyph', modes: ['underglow', 'teal'],
    line: 'A small bar glyph whose heights jitter ±20% at 6–8 Hz. Five bars on the watch; four bars with their own rhythm inside a pill (never three next to a mic).',
    origin: 's05 19.23–19.77 · s04/s06 prompt pills',
    tokens: ['motion.cadence.waveJitter', 'waveGlyphHeights()', '--ge-underglow-glow-ice'],
    tiles: [
      {
        label: '5 bars · 12/40/50/26/10', mode: 'underglow',
        html: `<span class="ge-wave" style="color:#A8CCFC; --ge-wave-h:60px; --ge-wave-w:7px; --ge-wave-gap:5px"><i></i><i></i><i></i><i></i><i></i></span>`,
        build(v, tile) { const b = $$(v, 'i'); animate(tile, { continuous: true, update: (t) => E.waveGlyphHeights(t).forEach((h, i) => { b[i].style.height = px(h); }) }); },
      },
      {
        label: '4 bars in a pill', mode: 'teal',
        html: `<div class="ge-prompt-pill ge-prompt-pill--teal" style="--ge-h:52px">${PILL_INNER('Ask C', '<span class="ge-wave" style="--ge-wave-h:24px; --ge-wave-w:4px; --ge-wave-gap:3px; color:#DCEFEC"><i></i><i></i><i></i><i></i></span>')}</div>`,
        build(v, tile) { const b = $$(v, '.ge-wave i'); animate(tile, { continuous: true, update: (t) => E.waveGlyphHeights(t, { base: [9, 20, 14, 6], hz: 6.5, seed: 9 }).forEach((h, i) => { b[i].style.height = px(h); }) }); },
      },
    ],
  },
  {
    id: 'C8', name: 'virtual-keyboard', modes: ['ember', 'teal'],
    line: 'Keys without shadows on a gradient panel; it rises in 250 ms on a strong ease-out and pushes the input up.',
    origin: 's04 14.85–15.48 · s06 26.7–27.78',
    tokens: ['--ge-gradient-ember-keyboard', '--ge-ember-key', '--ge-teal-key-cap'],
    tileMin: 400,
    tiles: [
      {
        label: 'rise 250 ms · cubic-bezier(.1,.9,.2,1)', mode: 'ember', cls: 'gx-tile--tall',
        html: `<div style="position:relative; width:376px; height:250px; overflow:hidden; border-radius:18px">
  <div class="gx-kb-input" style="position:absolute; left:16px; right:16px; bottom:16px"><div class="ge-prompt-pill ge-prompt-pill--glass" style="--ge-h:44px; width:100%">${PILL_INNER('Ask anything')}</div></div>
  ${KEYBOARD('', 'position:absolute; left:0; right:0; bottom:0')}
</div>`,
        build(v, tile) {
          const k = $(v, '.ge-keyboard'), inp = $(v, '.gx-kb-input');
          const ease = E.cubicBezier(0.1, 0.9, 0.2, 1);
          animate(tile, {
            duration: 0.8, hold: 1.2,
            update(t) {
              const e = ease(clamp((t - 0.2) / 0.25));
              const h = k.offsetHeight;
              k.style.transform = `translateY(${((1 - e) * h).toFixed(2)}px)`;
              inp.style.transform = `translateY(${(-e * (h - 4)).toFixed(2)}px)`;
            },
          });
        },
      },
      { label: 'teal', mode: 'teal', html: KEYBOARD(' ge-keyboard--teal', 'border-radius:18px') },
    ],
  },
];

function KEYBOARD(extra, style = '') {
  const row = (keys) => `<div class="ge-keyboard__row">${keys.map((k) => `<span class="ge-key${k.length > 1 ? ' ge-key--wide' : ''}" style="--ge-icon-size:20px">${k}</span>`).join('')}</div>`;
  return `<div class="ge-keyboard${extra}" style="width:376px; border-radius:0 0 18px 18px; ${style}">${row([...'qwertyuiop'])}${row([...'asdfghjkl'])}${row(['{{i:shift}}', ...'zxcvbnm', '{{i:backspace}}'])}<div class="ge-keyboard__row"><span class="ge-key ge-key--wide" style="font-size:14px">123</span><span class="ge-key ge-key--space"></span><span class="ge-key ge-key--wide" style="font-size:14px">.</span></div></div>`;
}

/* ================================================================== D. Buttons and controls */
const SHAPES = [['', 'mic'], [' ge-icon-button--wide', 'add'], [' ge-icon-button--tall', 'edit'], [' ge-icon-button--tile', 'search'], [' ge-icon-button--squircle', 'image']];
const D = [
  {
    id: 'D1', name: 'icon-button', modes: ['navy', 'ember', 'underglow', 'teal', 'lavender'],
    line: 'Circle, wide or tall stadium, rounded tile or squircle; the glyph is 0.33–0.40 of the short side. Tones follow the surface.',
    origin: 's03 10.72–13.77 · s04 15.48 · s05 21.35 · s06 24.2, 25.55 · s08 37.2–42.07',
    tokens: ['--ge-navy-container', '--ge-navy-primary', '--ge-ember-icon-button', '--ge-teal-dock', '--ge-elevation-voice-button'],
    tileMin: 300,
    tiles: [
      {
        label: 'shapes × navy / primary / neutral', mode: 'navy', cls: 'gx-tile--wide',
        html: `<div class="gx-stack">
  ${['navy', 'primary', 'neutral'].map((tone) => `<div class="gx-row gx-row--tight">${SHAPES.map(([s, i]) => `<span class="ge-icon-button ge-icon-button--${tone}${s}" style="--ge-size:44px">{{i:${i}}}</span>`).join('')}</div>`).join('\n  ')}
</div>`,
      },
      {
        label: 'rest · hero · pressed · disabled', mode: 'navy',
        html: `<div class="gx-row">
  <span class="ge-icon-button ge-icon-button--navy" style="--ge-size:48px">{{i:mic}}</span>
  <span class="ge-icon-button ge-icon-button--navy is-hero" style="--ge-size:48px">{{i:mic}}</span>
  <span class="ge-icon-button ge-icon-button--neutral" style="--ge-size:48px; color:var(--ge-navy-press-warm); background:linear-gradient(90deg, var(--ge-navy-surface) 40%, var(--ge-navy-warm-residual))">{{i:mic}}</span>
  <span class="ge-icon-button ge-icon-button--navy is-disabled" style="--ge-size:48px">{{i:mic}}</span>
</div>`,
      },
      { label: 'semantic', mode: 'navy', semantic: true, html: `<div class="gx-row"><span class="ge-icon-button">{{i:add}}</span><span class="ge-icon-button ge-icon-button--wide">{{i:mic}}</span><span class="ge-icon-button ge-icon-button--tile">{{i:image}}</span></div>` },
      { label: 'ember · top bar', mode: 'ember', html: `<div class="gx-row"><span class="ge-icon-button ge-icon-button--ember">{{i:menu}}</span><span class="ge-icon-button ge-icon-button--ember">{{i:edit}}</span></div>` },
      { label: 'underglow · rim light', mode: 'underglow', html: `<span class="ge-icon-button ge-icon-button--underglow ge-underlight ge-underlight--pill" style="--ge-size:60px">{{i:image}}</span>` },
      { label: 'teal · dock', mode: 'teal', html: `<div class="gx-row gx-row--tight"><span class="ge-icon-button ge-icon-button--dock" style="--ge-size:52px">{{i:call}}</span><span class="ge-icon-button ge-icon-button--dock" style="--ge-size:52px">{{i:chat_bubble}}</span><span class="ge-icon-button ge-icon-button--dock" style="--ge-size:52px">{{i:public}}</span><span class="ge-icon-button ge-icon-button--dock" style="--ge-size:52px">{{i:photo_camera}}</span></div>` },
      { label: 'lavender · voice controls', mode: 'lavender', html: `<div class="gx-row" style="gap:17px"><span class="ge-icon-button ge-icon-button--light">{{i:mic}}</span><span class="ge-icon-button ge-icon-button--light ge-icon-button--close">{{i:close}}</span></div>` },
    ],
  },
  {
    id: 'D2', name: 'hero-button', modes: ['navy'],
    line: 'A circle or wide stadium with one glyph. Navy at rest; as hero it turns bottom-lit blue, the lower ~20% glowing.',
    origin: 's03 10.72–12.70',
    tokens: ['--ge-gradient-hero-lit', '--ge-navy-container', '--ge-navy-hero-flash', '--ge-spring-hero-grow'],
    tiles: [
      { label: 'rest', mode: 'navy', html: `<div class="ge-hero-button" style="--ge-size:96px">{{s:32}}</div>` },
      {
        label: 'becoming hero · flash peaks +175 ms', mode: 'navy',
        html: `<div class="ge-hero-button" style="--ge-size:96px">{{s:32}}</div>`,
        build(v, tile) {
          const b = $(v, '.ge-hero-button');
          animate(tile, {
            duration: 1.2, hold: 0.8,
            update(t) {
              b.style.transform = `scale(${(1 + 0.3 * springStep(t - 0.2, 'heroGrow')).toFixed(4)})`;
              b.style.setProperty('--ge-hero', progress(t, 0.2, 0.4).toFixed(3));
              b.style.setProperty('--ge-flash', (0.9 * bell(clamp((t - 0.2) / 0.35))).toFixed(3));
              b.style.color = mixOklab('#9EBFF8', '#FFFFFF', progress(t, 0.2, 0.4));
            },
          });
        },
      },
      { label: 'hero · wide stadium', mode: 'navy', html: `<div class="ge-hero-button ge-hero-button--wide is-hero" style="--ge-size:96px">{{i:mic}}</div>` },
    ],
  },
  {
    id: 'D3', name: 'pill-button', modes: ['navy', 'underglow', 'teal', 'light', 'lavender'],
    line: 'Full-radius label buttons: tonal (cream press), glow (width spring, rim creeps up), outlined, primary send, translucent call controls.',
    origin: 's03 12.68 · s05 18.65–19.22 · s06 24.98, 26.7 · s07 29.5 · s08 33.25',
    tokens: ['--ge-spring-shape-stretch', '--ge-navy-press-warm', '--ge-glow-inset-rim-pill-bottom', '--ge-ease-pop', '--ge-teal-action'],
    tileMin: 280,
    tiles: [
      {
        label: 'tonal · press', mode: 'navy', html: `<button class="ge-pill-button ge-pill-button--tonal" type="button">Generate</button>`,
        build(v, tile) { const b = $(v, 'button'); animate(tile, { duration: 1.4, hold: 0, poster: 0.6, update: (t) => { const p = t > 0.5 && t < 0.63; b.classList.toggle('is-pressed', p); state(tile, p ? 'pressed · 130 ms' : 'tonal · rest'); } }); },
      },
      {
        label: 'glow · width spring 11% overshoot', mode: 'underglow',
        html: `<div class="ge-pill-button ge-pill-button--glow ge-underlight ge-underlight--pill" style="--ge-h:64px; width:190px">Create</div>`,
        build(v, tile) {
          const b = $(v, '.ge-pill-button');
          animate(tile, {
            duration: 1.0, hold: 1.0,
            update(t) {
              const w = lerp(64, 190, springStep(t - 0.1, 'shapeStretch'));
              const h = 64 * lerp(0.7, 1, progress(t, 0.1, 0.5, 'emphasizedDecel'));
              b.style.width = px(w); b.style.height = px(h);
              b.style.setProperty('--ge-glow', progress(t, 0.1, 0.54, 'emphasizedDecel').toFixed(3));
              b.style.color = `rgba(235,235,245,${progress(t, 0.25, 0.65).toFixed(3)})`;
            },
          });
        },
      },
      { label: 'outlined', mode: 'teal', html: `<div class="gx-row" style="gap:18px"><button class="ge-pill-button ge-pill-button--outlined" type="button">Stop task</button><button class="ge-pill-button ge-pill-button--outlined" type="button">View progress</button></div>` },
      {
        label: 'primary · pop .64 to 1 in 170 ms', mode: 'light',
        html: `<button class="ge-pill-button ge-pill-button--primary" type="button" style="--ge-h:40px; width:52px; padding:0" aria-label="Send">{{i:arrow_upward}}</button>`,
        build(v, tile) { const b = $(v, 'button'); animate(tile, { duration: 0.6, hold: 1, update: (t) => { const e = progress(t, 0.2, 0.37, 'pop'); b.style.transform = `scale(${lerp(0.64, 1, e).toFixed(3)})`; b.style.opacity = String(clamp((t - 0.2) / 0.04)); } }); },
      },
      {
        label: 'translucent · call', mode: 'lavender',
        html: `<div class="gx-k" style="width:270px; height:140px; background:linear-gradient(to top, #F77896, #B980E3 55%, #fff)">
  <div class="gx-row gx-abs" style="gap:12px; align-content:center">
    ${[['mic_off', 'Mute'], ['videocam', 'Video'], ['close', 'End']].map(([i, l]) => `<span class="gx-stack" style="gap:8px"><span class="ge-pill-button ge-pill-button--translucent"${i === 'close' ? ' style="color:var(--ge-lavender-danger)"' : ''}>{{i:${i}}}</span><span style="font:500 11px/1 var(--ge-font-sans); color:#fff">${l}</span></span>`).join('')}
  </div>
</div>`,
      },
      { label: 'semantic', mode: 'navy', semantic: true, html: `<button class="ge-pill-button" type="button">{{i:add}}New chat</button>` },
    ],
  },
  {
    id: 'D4', name: 'assist-chip', modes: ['navy', 'light'],
    line: 'A full pill with a leading filled icon and a 500 label; the input chip has r 0.41 h, a truncated file name and a close circle.',
    origin: 's03 10.72–13.77',
    tokens: ['--ge-navy-surface2', '--ge-navy-on-primary-soft', '--ge-navy-surface-chip'],
    tileMin: 300,
    tiles: [
      { label: 'assist · primary', mode: 'navy', html: `<div class="gx-row gx-row--tight"><span class="ge-assist-chip">{{i:image}}Imagine</span><span class="ge-assist-chip ge-assist-chip--primary">{{i:play_arrow_fill}}Animate</span><span class="ge-assist-chip">{{i:tune}}Tune</span></div>` },
      { label: 'input chip', mode: 'navy', html: `<span class="ge-input-chip">{{i:description}}<span class="ge-input-chip__label">Trip to Alaska.pdf</span><span class="ge-input-chip__close">{{i:close}}</span></span>` },
      { label: 'light', mode: 'light', html: `<div class="gx-row gx-row--tight"><span class="ge-assist-chip ge-assist-chip--light">{{i:search}}Northern lights</span><span class="ge-assist-chip ge-assist-chip--light">{{i:flight}}Fairbanks</span></div>` },
    ],
  },
  {
    id: 'D5', name: 'segmented-button-group', modes: ['navy'],
    line: 'Connected pills with ~2 px gaps; the outer radius is full, inner about 0.75 of it. The selected item is lighter and carries a check. Click to try.',
    origin: 's03 10.72',
    tokens: ['--ge-navy-container-deep', '--ge-space-px'],
    tiles: [{
      label: 'interactive', mode: 'navy',
      html: `<div class="ge-segmented" role="radiogroup" aria-label="Price level">
  <button class="ge-segmented__item" type="button" role="radio" aria-checked="false">$</button>
  <button class="ge-segmented__item is-selected" type="button" role="radio" aria-checked="true">{{i:check}}$$</button>
  <button class="ge-segmented__item" type="button" role="radio" aria-checked="false">$$$</button>
</div>`,
      build(v) {
        const items = $$(v, '.ge-segmented__item');
        const check = ic('check');
        items.forEach((b) => b.addEventListener('click', () => {
          items.forEach((x) => { x.classList.remove('is-selected'); x.setAttribute('aria-checked', 'false'); x.querySelector('svg')?.remove(); });
          b.classList.add('is-selected'); b.setAttribute('aria-checked', 'true'); b.insertAdjacentHTML('afterbegin', check);
        }));
      },
    }],
  },
  {
    id: 'D6', name: 'toggle-labeled', modes: ['navy'],
    line: 'A full-radius track with a grey thumb holding a dark check, plus an inline 500 label. Click to try.',
    origin: 's03 11.45',
    tokens: ['--ge-navy-container-deep'],
    tiles: [{
      label: 'interactive', mode: 'navy',
      html: `<button class="ge-toggle is-on" type="button" role="switch" aria-checked="true">
  <span class="ge-toggle__track"><span class="ge-toggle__thumb">{{i:check}}</span></span>
  <span class="ge-toggle__label">Yes</span>
</button>`,
      build(v) {
        const b = $(v, '.ge-toggle');
        b.addEventListener('click', () => { const on = !b.classList.contains('is-on'); b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); $(b, '.ge-toggle__label').textContent = on ? 'Yes' : 'No'; $(b, '.ge-toggle__thumb').style.visibility = on ? '' : 'hidden'; });
      },
    }],
  },
  {
    id: 'D7', name: 'slider-expressive', modes: ['navy'],
    line: 'Active track, gap, tall bar handle, gap, inactive track with an inset end icon. Drag it, or use the arrow keys.',
    origin: 's03 11.45',
    tokens: ['--ge-navy-primary', '--ge-navy-container'],
    tiles: [{
      label: 'interactive', mode: 'navy',
      html: `<div class="ge-slider" style="--ge-value:.55" role="slider" tabindex="0" aria-label="Volume" aria-valuemin="0" aria-valuemax="100" aria-valuenow="55">
  <span class="ge-slider__active"></span><span class="ge-slider__handle"></span><span class="ge-slider__rest">{{i:volume_up}}</span>
</div>`,
      build(v) {
        const s = $(v, '.ge-slider');
        const set = (x) => { const k = clamp(x); s.style.setProperty('--ge-value', k.toFixed(3)); s.setAttribute('aria-valuenow', String(Math.round(k * 100))); };
        const at = (e) => { const r = s.getBoundingClientRect(); set((e.clientX - r.left - 8) / (r.width - 16)); };
        s.addEventListener('pointerdown', (e) => { s.setPointerCapture(e.pointerId); at(e); s.addEventListener('pointermove', at); });
        s.addEventListener('pointerup', () => s.removeEventListener('pointermove', at));
        s.addEventListener('keydown', (e) => { const k = +s.style.getPropertyValue('--ge-value') || 0.55; if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { set(k + 0.05); e.preventDefault(); } if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { set(k - 0.05); e.preventDefault(); } });
      },
    }],
  },
  {
    id: 'D8', name: 'list-group-expressive', modes: ['navy'],
    line: 'Stacked rows with 2 px gaps: large outer corners, small inner ones. Leading icon, 400 label, trailing arrow.',
    origin: 's03 10.72–12.5',
    tokens: ['--ge-navy-surface-list', 'radius.rule.groupInnerToOuter'],
    tiles: [{
      label: 'outer r16 · inner r6', mode: 'navy',
      html: `<div class="ge-list-group">
  <div class="ge-list-group__row">{{i:add}}Create new<span class="ge-spacer"></span>{{i:arrow_forward}}</div>
  <div class="ge-list-group__row">{{i:description}}Templates<span class="ge-spacer"></span>{{i:arrow_forward}}</div>
</div>`,
    }],
  },
];

/* ================================================================== E. Status and progress */
function avatarDriver(host, size) {
  const step = size * 0.86;
  const slots = [0, 1, 2].map(() => { const a = E.el('span', { class: 'ge-avatar' }); host.append(a); return a; });
  let lastIndex = -1;
  return (t) => {
    const { index, enter } = E.avatarCarousel(t);
    if (index !== lastIndex) {
      slots.forEach((a, s) => { a.innerHTML = ic(AVATAR_GLYPHS[mod(index - s, AVATAR_GLYPHS.length)]); a.style.left = px(s * step); a.style.zIndex = String(3 - s); });
      lastIndex = index;
    }
    slots[0].style.opacity = enter.toFixed(3);
  };
}

const Es = [
  {
    id: 'E1', name: 'status-pill', modes: ['navy', 'lavender', 'teal'],
    line: '"The system is working" in three tones: generating (rim comet + avatars), shimmer (gradient sweep per message), running (teal, glowing stop).',
    origin: 's03 12.85–13.77 · s08 38.93–39.97 · s06 25.62–26.68',
    tokens: ['--ge-gradient-generating-sweep', '--ge-ease-pill-widen', '--ge-gradient-status-shimmer', '--ge-cadence-status-dot', '--ge-teal-prompt-running'],
    tileMin: 320,
    tiles: [
      {
        label: 'Generate to Generating', mode: 'navy',
        html: `<div class="ge-status-pill ge-status-pill--generating ge-comet-border ge-comet-border--rim" style="--ge-h:52px">
  <span class="ge-comet-border__glow"></span>
  <span class="ge-sweep"></span>
  <span class="ge-avatar-carousel" style="--ge-avatar-size:22px"></span>
  <span class="gx-label" style="position:relative">Generating</span>
</div>`,
        build(v, tile) {
          const p = $(v, '.ge-status-pill'), sw = $(v, '.ge-sweep'), lab = $(v, '.gx-label'), car = $(v, '.ge-avatar-carousel');
          const av = avatarDriver(car, 22);
          animate(tile, {
            duration: 3.0, hold: 0.2, poster: 2.2,
            update(t) {
              const gen = t >= 0.167;
              lab.textContent = gen ? 'Generating' : 'Generate';
              lab.style.color = !gen && t > 0 ? '#F3E5BA' : '#FFFFFF';
              car.style.display = gen ? '' : 'none';
              p.style.width = px(lerp(120, 216, EASE.pillWiden(clamp((t - 0.13) / 0.45))));
              p.style.background = !gen ? 'linear-gradient(90deg, #17161B 40%, #221D19)' : '';
              sw.style.setProperty('--ge-sweep-to', `${(100 * progress(t, 0.167, 0.334)).toFixed(1)}%`);
              sw.style.setProperty('--ge-sweep-from', `${(100 * progress(t, 0.454, 0.634)).toFixed(1)}%`);
              p.style.transform = `scaleY(${(1 + 0.05 * bell(progress(t, 0.167, 0.6))).toFixed(4)})`;
              const rim = progress(t, 0.55, 0.7);
              p.style.setProperty('--ge-comet-len', `${(160 * rim).toFixed(1)}deg`);
              p.style.setProperty('--ge-comet-head', `${(((t - 0.55) / 1.05) * 360).toFixed(1)}deg`);
              if (gen) av(t - 0.167);
              state(tile, t < 0.13 ? 'press' : t < 0.6 ? 'widen ×1.8 · sweep in, drain' : 'generating · rim 1.05 s/lap · avatars 300 ms');
            },
          });
        },
      },
      {
        label: 'shimmer', mode: 'lavender', bg: '#E9F3FD',
        html: `<div class="ge-status-pill ge-status-pill--shimmer" style="--ge-h:60px">{{s:22:#4571D5}}<span class="ge-status-pill__text">Reviewing your request.</span></div>`,
        build(v, tile) {
          const p = $(v, '.ge-status-pill'), tx = $(v, '.ge-status-pill__text');
          const msgs = [['Reviewing your request', 0], ['Scanning your inbox', 1.05]];
          animate(tile, {
            duration: 2.4, hold: 0.2, poster: 0.6,
            update(t) {
              const [m, at] = t < msgs[1][1] ? msgs[0] : msgs[1];
              tx.textContent = m + E.statusDots(t - at);
              tx.style.setProperty('--ge-sweep', `${(100 * progress(t, at, at + 0.4)).toFixed(1)}%`);
              const bin = progress(t, 0, 0.1), bout = progress(t, 2.1, 2.4);
              p.style.filter = bin < 1 || bout > 0 ? `blur(${(15 * (1 - bin) + 6.2 * bout).toFixed(2)}px)` : '';
              p.style.opacity = String(1 - 0.6 * bout);
            },
          });
        },
      },
      {
        label: 'running', mode: 'teal',
        html: `<div class="ge-status-pill ge-status-pill--running" style="--ge-h:52px; padding-right:6px"><span>Estimating task<span class="gx-dots">...</span></span><span class="ge-stop-disc" style="--ge-stop-size:44px"></span></div>`,
        build(v, tile) { const d = $(v, '.gx-dots'); animate(tile, { continuous: true, update: (t) => { d.textContent = E.statusDots(t).padEnd(3, ' '); } }); },
      },
    ],
    js: `sweep.style.setProperty('--ge-sweep-to', ...);    // blue -> cyan fill in, then drain
pill.style.setProperty('--ge-comet-head', (t / 1.05 * 360) + 'deg');
text.textContent = 'Reviewing your request' + statusDots(t);`,
  },
  {
    id: 'E2', name: 'avatar-carousel', modes: ['navy'],
    line: 'Three overlapping white circles. Every 300 ms a new one fades in on the left, the stack shifts right and the last leaves.',
    origin: 's03 12.85–13.77',
    tokens: ['--ge-cadence-avatar-step', 'avatarCarousel()'],
    tiles: [{
      label: 'step 300 ms · fade 60 ms', mode: 'navy',
      html: `<span class="ge-avatar-carousel" style="--ge-avatar-size:40px; --ge-fill:#000"></span>`,
      build(v, tile) { const d = avatarDriver($(v, '.ge-avatar-carousel'), 40); animate(tile, { continuous: true, update: d }); },
    }],
  },
  {
    id: 'E3', name: 'morph-shape-loader', modes: ['teal'],
    line: 'A glossy gum-drop shape that morphs on progress milestones (100 ms, +40° kick) and idles with a slow 20–26°/s spin.',
    origin: 's06 25.62–27.78',
    tokens: ['--ge-gradient-teal-gloss', 'SHAPE_COEFFS', 'morphLoaderAt()', 'motion.cadence.shapeIdleSpin'],
    tiles: [
      {
        label: 'cookie, square, pebble, clover', mode: 'teal',
        html: `<div class="ge-halftone-halo"><svg class="ge-morph-loader" viewBox="-60 -60 120 120" style="--ge-loader-size:104px" aria-hidden="true"><path/></svg></div>`,
        build(v, tile) {
          const p = $(v, 'path');
          const keys = [[0, 'cookie'], [0.9, 'roundedSquare'], [1.8, 'pebble'], [2.7, 'clover']];
          animate(tile, {
            duration: 3.6, hold: 0, poster: 2.0,
            update(t) { const m = E.morphLoaderAt(t, keys); p.setAttribute('d', E.morphShapePath(m.from, m.to, m.p, { radius: 50, rotation: m.rotation })); state(tile, m.to); },
          });
        },
      },
      {
        label: 'shape family', mode: 'teal',
        html: `<div class="gx-shape-row">${['cookie', 'roundedSquare', 'pebble', 'clover'].map((s) => `<figure><svg class="ge-morph-loader" viewBox="-60 -60 120 120" style="--ge-loader-size:52px; filter:none" aria-hidden="true"><path d="${E.shapePath(s, { radius: 50 })}"/></svg><figcaption>${s}</figcaption></figure>`).join('')}</div>`,
      },
    ],
    js: `const m = morphLoaderAt(t, [[0,'cookie'], [.9,'roundedSquare'], [1.8,'pebble'], [2.7,'clover']]);
path.setAttribute('d', morphShapePath(m.from, m.to, m.p, { radius: 50, rotation: m.rotation }));`,
  },
  {
    id: 'E4', name: 'loader-ring-expressive', modes: ['navy'],
    line: 'A thick round-capped ring whose active arc slowly shrinks while a short detached capsule drifts in the gap.',
    origin: 's03 10.72–13.77',
    tokens: ['--ge-navy-primary-mid', '--ge-navy-container-deep'],
    tiles: [{
      label: 'arc 300 to 240° · capsule drifts', mode: 'navy',
      html: `<svg class="ge-loader-ring" viewBox="0 0 100 100" style="--ge-loader-size:96px" aria-hidden="true">
  <circle class="ge-loader-ring__track" cx="50" cy="50" r="40" pathLength="360"/>
  <circle class="ge-loader-ring__arc" cx="50" cy="50" r="40" pathLength="360"/>
</svg>`,
      build(v, tile) {
        const svg = $(v, 'svg'), arc = $(v, '.ge-loader-ring__arc'), tr = $(v, '.ge-loader-ring__track');
        animate(tile, {
          continuous: true,
          update(t) {
            const len = 300 - 60 * (mod(t, 3) / 3);
            arc.style.strokeDasharray = `${len} 360`;
            const gap = 360 - len, cap = Math.min(14, gap - 2 * 26);
            const start = len + (gap - cap) / 2 + 6 * Math.sin(t * 2.1);
            tr.style.strokeDasharray = `${Math.max(1, cap)} 360`;
            tr.style.strokeDashoffset = String(-start);
            svg.style.transform = `rotate(${(t * 40) % 360}deg)`;
          },
        });
      },
    }],
  },
  {
    id: 'E5', name: 'split-progress', modes: ['teal'],
    line: 'A thin spent line, a gap, then a thick rounded remaining bar that shrinks from its left end. Linear; the conventional thick bar elsewhere.',
    origin: 's06 24.52–25.05',
    tokens: ['--ge-teal-progress-spent', '--ge-teal-progress-rest', '--ge-progress'],
    tiles: [
      {
        label: 'teal default · linear', mode: 'teal',
        html: `<div class="gx-progress-card">
  <div class="ge-agent-task-card__title" style="color:var(--ge-teal-text)">Preparing your trip</div>
  <div class="ge-split-progress"><span class="ge-split-progress__spent"></span><span class="ge-split-progress__gap"></span><span class="ge-split-progress__rest"></span></div>
</div>`,
        build(v, tile) { const p = $(v, '.ge-split-progress'); animate(tile, { duration: 3, hold: 0.5, poster: 1.2, update: (t) => p.style.setProperty('--ge-progress', (0.08 + 0.84 * (t / 3)).toFixed(4)) }); },
      },
      {
        label: 'thick variant', mode: 'navy', semantic: true,
        html: `<div class="ge-split-progress ge-split-progress--thick" style="--ge-progress-w:240px"><span class="ge-split-progress__spent"></span><span class="ge-split-progress__gap"></span><span class="ge-split-progress__rest"></span></div>`,
        build(v, tile) { const p = $(v, '.ge-split-progress'); animate(tile, { duration: 3, hold: 0.5, poster: 1.2, update: (t) => p.style.setProperty('--ge-progress', (0.08 + 0.84 * (t / 3)).toFixed(4)) }); },
      },
    ],
  },
  {
    id: 'E6', name: 'progress-counter', modes: ['teal'],
    line: '"NN% complete" in proportional digits, +1 every 62–77 ms with hard swaps (no roll), under a 500 title.',
    origin: 's06 25.62–27.75',
    tokens: ['--ge-cadence-counter-tick', '--ge-type-title-l-size', 'createCounter()'],
    tiles: [{
      label: '+1% per 62 ms', mode: 'teal', semantic: true,
      html: `<div class="gx-stack" style="justify-items:start; gap:4px">
  <div class="ge-progress-title">Crafting your itinerary...</div>
  <div class="ge-progress-counter">14% complete</div>
</div>`,
      build(v, tile) { const c = E.createCounter($(v, '.ge-progress-counter'), { from: 14, to: 57, tick: 0.062 }); animate(tile, { duration: 2.7, hold: 0.8, update: (t) => c.setTime(t) }); },
    }],
  },
  {
    id: 'E7', name: 'listening-indicator', modes: ['lavender'],
    line: 'Three small dots pulsing .3 to 1 on a 600 ms loop (150 ms stagger), then the label.',
    origin: 's08 36.5–37.2',
    tokens: ['listeningDots()'],
    tiles: [{
      label: '600 ms loop · 150 ms stagger', mode: 'lavender',
      html: `<div class="ge-listening gx-z2"><span class="ge-listening__dots"><i></i><i></i><i></i></span>Listening</div>`,
      build(v, tile) { const d = $$(v, 'i'); animate(tile, { continuous: true, update: (t) => E.listeningDots(t).forEach((o, i) => { d[i].style.opacity = o.toFixed(3); }) }); },
    }],
  },
];

/* ================================================================== F. Cards and surfaces */
const F = [
  {
    id: 'F1', name: 'slab-surface', modes: ['underglow', 'teal', 'lavender', 'light'],
    line: 'The base surface in four tones: underglow (lit from below), teal glass (bottom edge light), frost (blur over aura), soft (light card).',
    origin: 's05 · s06 · s08',
    tokens: ['radius.rule.cardPortrait', 'radius.rule.cardWide', '--ge-underglow-slab', '--ge-teal-card', '--ge-blur-frost'],
    tileMin: 200,
    tiles: [
      { label: 'underglow', mode: 'underglow', html: SLAB(120, 156) },
      { label: 'teal glass', mode: 'teal', html: `<div class="ge-slab ge-slab--teal-glass" style="--ge-slab-w:120px; --ge-slab-h:156px; width:120px; height:156px"></div>` },
      {
        label: 'frost', mode: 'lavender',
        html: `<div style="position:relative; width:180px; height:160px; display:grid; place-items:center">
  <div class="ge-aura" style="border-radius:20px"><span class="ge-aura__blob" style="--x:30%; --y:80%; --s:90%; --c:#A5BFFF; --b:20px"></span><span class="ge-aura__blob" style="--x:80%; --y:40%; --s:70%; --c:#D5F8FA; --b:20px"></span></div>
  <div class="ge-slab ge-slab--frost ge-slab--wide" style="--ge-slab-w:150px; --ge-slab-h:84px; width:150px; height:84px"></div>
</div>`,
      },
      { label: 'soft', mode: 'light', html: `<div class="ge-slab ge-slab--soft ge-slab--wide" style="--ge-slab-w:170px; --ge-slab-h:84px; width:170px; height:84px"></div>` },
      { label: 'semantic', mode: 'navy', semantic: true, html: `<div class="ge-slab ge-slab--wide" style="--ge-slab-w:170px; --ge-slab-h:84px; width:170px; height:84px"></div>` },
    ],
  },
  {
    id: 'F2', name: 'checklist-card', modes: ['underglow'],
    line: 'Portrait card (r 0.168 w): icon and kebab, title, radio rows. Rows reveal with a 33 ms stagger while the under-light ignites.',
    origin: 's05 19.78–21.38',
    tokens: ['--ge-stagger-row', '--ge-ease-row-reveal', '--ge-gradient-underlight', '--ge-type-list-size'],
    tiles: [{
      label: 'scale .88 to 1 · rows 33 ms', mode: 'underglow', cls: 'gx-tile--tall',
      html: `<div class="gx-z15"><div class="ge-checklist-card ge-underlight" style="--ge-icon-size:11px">
  <div class="ge-checklist-card__head">{{i:checklist}}{{i:more_vert}}</div>
  <p class="ge-checklist-card__title">Packing list</p>
  ${[['Base Layers', 1, 1], ['Hiking Boots', 1, 0], ['Camera', 0, 1], ['Water Bottle', 0, 0], ['Snacks', 0, 0], ['Eye Protection', 0, 0], ['Sleeping Bag', 0, 0], ['Batteries', 0, 0]].map(([l, d, s]) => `<div class="ge-checklist-card__row${d ? ' is-done' : ''}">${l}${s ? '<span class="ge-checklist-card__star">{{i:star_fill}}</span>' : ''}</div>`).join('\n  ')}
</div></div>`,
      build(v, tile) {
        const card = $(v, '.ge-checklist-card'), rows = $$(v, '.ge-checklist-card__row');
        const ease = E.cubicBezier(0.15, 0.8, 1, 1);
        animate(tile, {
          duration: 0.8, hold: 1.4,
          update(t) {
            card.style.transform = `scale(${lerp(0.88, 1, ease(clamp(t / 0.317))).toFixed(4)})`;
            rows.forEach((r, i) => { const e = progress(t, 0.08 + i * 0.033, 0.33 + i * 0.033, 'rowReveal'); r.style.opacity = lerp(0.1, 1, e).toFixed(3); r.style.transform = `translateY(${(9 * (1 - e)).toFixed(2)}px)`; });
            card.style.setProperty('--ge-glow', progress(t, 0.08, 0.5, 'emphasizedDecel').toFixed(3));
          },
        });
      },
    }],
  },
  {
    id: 'F3', name: 'suggestion-card', modes: ['underglow'],
    line: 'A small lineup card (micro label, two-line body) and a media variant with an inset image; both lit from below.',
    origin: 's05 20.27–21.38',
    tokens: ['--ge-underglow-slab', '--ge-type-label-s-size'],
    tiles: [
      { label: 'small', mode: 'underglow', html: `<div class="gx-z2"><div class="ge-suggestion-card ge-underlight"><span class="ge-spark" style="--ge-spark-size:9px">{{s:9}}</span><span class="ge-suggestion-card__label">Suggestion</span><span>Create a packing list for tonight</span></div></div>` },
      { label: 'media', mode: 'underglow', cls: 'gx-tile--tall', html: `<div class="gx-z15"><div class="ge-suggestion-card ge-suggestion-card--media ge-underlight"><div class="ge-suggestion-card__media"><img loading="lazy" decoding="async" src="${IMG('aurora-lake')}" alt="Aurora over a lake"></div><span>Northern lights viewing map</span><span class="ge-suggestion-card__label">Suggestion</span></div></div>` },
    ],
  },
  {
    id: 'F4', name: 'agent-task-card', modes: ['teal'],
    line: 'Teal glass: AI badge left, monogram right, title, two-line body, split progress, two outlined actions. Pushes in from 0.8.',
    origin: 's06 24.52–25.05 (mini at 26.7–27.78)',
    tokens: ['--ge-teal-card', '--ge-teal-card-edge-light', '--ge-glow-teal-edge-side-rim', '--ge-teal-action'],
    tileMin: 440,
    tiles: [{
      label: 'push-in .8 to 1 · progress linear', mode: 'teal', cls: 'gx-tile--tall',
      html: `<div class="ge-agent-task-card">
  <div class="ge-agent-task-card__badges">
    <span class="ge-agent-task-card__badge">{{s:22}}</span>
    <span class="ge-agent-task-card__badge ge-agent-task-card__badge--brand">T</span>
  </div>
  <div class="ge-agent-task-card__title">Preparing your trip</div>
  <div class="ge-agent-task-card__body">Searching for local guides...</div>
  <div class="ge-split-progress"><span class="ge-split-progress__spent"></span><span class="ge-split-progress__gap"></span><span class="ge-split-progress__rest"></span></div>
  <div class="ge-agent-task-card__actions">
    <button class="ge-pill-button ge-pill-button--outlined" type="button">Stop task</button>
    <button class="ge-pill-button ge-pill-button--outlined" type="button">View progress</button>
  </div>
</div>`,
      build(v, tile) {
        const c = $(v, '.ge-agent-task-card'), p = $(v, '.ge-split-progress');
        const ease = E.cubicBezier(0.25, 0.6, 0.4, 1);
        animate(tile, { duration: 2.4, hold: 0.6, poster: 1.4, update(t) { c.style.transform = `scale(${lerp(0.8, 1, ease(clamp(t / 0.45))).toFixed(4)})`; p.style.setProperty('--ge-progress', (0.12 + 0.5 * (t / 2.4)).toFixed(4)); } });
      },
    }],
  },
  {
    id: 'F5', name: 'generative-image-card', modes: ['field'],
    line: 'A centred image with no border or shadow that develops from a flat fog while the blur clears and the radius tightens; colour washes hide the cuts.',
    origin: 's04 16.58–18.63',
    tokens: ['--ge-field-sky-fog', '--ge-blur-image-reveal', 'radius.rule.cardImageStart', '--ge-ease-settle-camera'],
    tiles: [{
      label: 'reveal · wash · reveal', mode: 'field', cls: 'gx-tile--wide gx-tile--tall',
      html: `<div class="ge-image-card" style="--ge-hgt:200px"><img loading="lazy" decoding="async" src="${IMG('alaska-mountains')}" alt=""></div><div class="gx-abs gx-wash" style="z-index:10; pointer-events:none"></div>`,
      build(v, tile) {
        const card = $(v, '.ge-image-card'), img = $(v, 'img'), wash = $(v, '.gx-wash');
        const shots = [
          { at: 0, dur: 0.45, cls: '', fog: '#82D1ED', field: '#B1E5FE', src: IMG('alaska-mountains'), aspect: '4/3', r0: 33, end: 0.55 },
          { at: 0.55, dur: 0.45, cls: 'ge-field--red', fog: '#23110D', field: '#FC4D40', src: IMG('red-parka'), aspect: '3/4', r0: 27, end: 1.1 },
          { at: 1.1, dur: 0.78, cls: 'ge-field--lilac', fog: '#FFFFFF', field: '#E0BDF6', src: IMG('fireweed'), aspect: '1', r0: 25, end: 2.4 },
        ];
        new Image().src = shots[1].src; new Image().src = shots[2].src;
        animate(tile, {
          duration: 2.4, hold: 0.2, poster: 0.6,
          update(t) {
            const i = t < shots[1].at ? 0 : t < shots[2].at ? 1 : 2, s = shots[i], u = t - s.at;
            tile.classList.remove('ge-field--red', 'ge-field--lilac');
            if (s.cls) tile.classList.add(s.cls);
            if (!img.src.endsWith(s.src)) img.src = s.src;
            card.style.setProperty('--ge-aspect', s.aspect);
            card.style.setProperty('--ge-fog', s.fog);
            const r = progress(u, 0, s.dur, 'emphasizedDecel');
            card.style.setProperty('--ge-reveal', r.toFixed(3));
            card.style.setProperty('--ge-r', px(s.r0 * (1 - 0.26 * r)));
            card.style.transform = `scale(${lerp(0.82, 1, EASE.settleCamera(clamp(u / 1.2)) / 0.97).toFixed(4)})`;
            const next = shots[i + 1];
            let w = 0;
            if (next) { const d = next.at - t; if (d > 0 && d <= 0.034) w = d > 0.017 ? 0.5 : 0.75; wash.style.background = next.field; }
            wash.style.opacity = String(w);
            state(tile, w ? 'colour wash' : `reveal ${Math.round(s.dur * 1000)} ms`);
          },
        });
      },
    }],
  },
  {
    id: 'F6', name: 'sources-card', modes: ['lavender'],
    line: 'Frost container with a link header and white source rows. It rises on emphasized decel and pushes the answer above it up.',
    origin: 's08 40.95–42.07',
    tokens: ['--ge-lavender-frost', '--ge-lavender-link', '--ge-ease-emphasized-decel'],
    tileMin: 380,
    tiles: [{
      label: 'rise 430 ms · push 500 ms', mode: 'lavender', cls: 'gx-tile--tall',
      html: `<div class="gx-stack" style="gap:12px; justify-items:start">
  <div class="gx-answer"><span class="ge-sparkle-chip">{{s:18}}</span><div class="ge-chat-bubble ge-chat-bubble--answer">Your trip is set for March 15 to 22.</div></div>
  <div class="ge-sources-card" style="--ge-sources-w:330px">
    <div class="ge-sources-card__head">{{i:link}}3 sources<span class="ge-sources-card__more">View All</span></div>
    <div class="ge-sources-card__row">{{i:mail}}<span class="ge-sources-card__title">Northstar Air reservations</span><span class="ge-sources-card__meta">Mail · 11:35 AM</span></div>
  </div>
</div>`,
      build(v, tile) {
        const ans = $(v, '.gx-answer'), src = $(v, '.ge-sources-card'), row = $(v, '.ge-sources-card__row');
        animate(tile, {
          duration: 1.4, hold: 1.0,
          update(t) {
            ans.style.transform = `translateY(${(70 * (1 - progress(t, 0.3, 0.8, 'emphasizedDecel'))).toFixed(2)}px)`;
            const o = progress(t, 0.3, 0.45);
            src.style.opacity = o.toFixed(3); src.style.filter = o < 1 ? `blur(${(8 * (1 - o)).toFixed(2)}px)` : '';
            row.style.transform = `translateY(${(22 * (1 - progress(t, 0.3, 0.73, 'emphasizedDecel'))).toFixed(2)}px)`;
          },
        });
      },
    }],
  },
  {
    id: 'F7', name: 'result-sheet', modes: ['lavender'],
    line: 'A bottom sheet (top r 28): handle, query field with mic, tabs, summary header, body with bold runs, link chip and an image strip. Rises in 450 ms.',
    origin: 's08 31.92–32.93',
    tokens: ['--ge-ease-sheet', '--ge-radius-3xl'],
    tileMin: 340,
    tiles: [{
      label: 'translateY 90% to 0 · sheet', mode: 'lavender', cls: 'gx-tile--tall',
      html: `<div style="position:relative; width:300px; height:330px; overflow:hidden; border-radius:22px; background:#11161F">
  <img loading="lazy" decoding="async" src="${IMG('aurora-forest')}" alt="" style="position:absolute; inset:0; width:100%; height:60%; object-fit:cover">
  <div class="ge-result-sheet" style="--ge-sheet-w:300px; position:absolute; left:0; bottom:0">
    <div class="ge-result-sheet__handle"></div>
    <div class="ge-result-sheet__field">Add to search<span class="ge-spacer"></span>{{i:mic}}</div>
    <div class="ge-result-sheet__tabs"><span class="is-active">All</span><span>Similar</span><span>Shopping</span></div>
    <div class="ge-result-sheet__summary">{{s:16}}Smart summary</div>
    <div class="ge-result-sheet__body">An <b>aurora</b> over a spruce forest. Best seen <b>late August to April</b> on clear, dark nights <span class="ge-result-sheet__chip">3</span></div>
    <div class="ge-result-sheet__strip"><img loading="lazy" decoding="async" src="${IMG('aurora-lake')}" alt=""><img loading="lazy" decoding="async" src="${IMG('dusk-ridge')}" alt=""><img loading="lazy" decoding="async" src="${IMG('alaska-mountains')}" alt=""></div>
  </div>
</div>`,
      build(v, tile) {
        const s = $(v, '.ge-result-sheet');
        $$(s, '.ge-result-sheet__strip img').forEach((i) => Object.assign(i.style, { width: '100%', height: '100%', objectFit: 'cover', display: 'block' }));
        animate(tile, { duration: 0.9, hold: 1.4, update(t) { s.style.transform = `translateY(${(90 * (1 - progress(t, 0.1, 0.55, 'sheet'))).toFixed(2)}%)`; } });
      },
    }],
  },
  {
    id: 'F8', name: 'map-result-card', modes: ['underglow'],
    line: 'Dark shaded relief from noise and diffuse lighting, a 2 px white route, a dot marker (not a pin) and haloed place labels.',
    origin: 's05 21.35',
    tokens: ['--ge-underglow-marker', '--ge-map-ground', '--ge-map-shade'],
    tiles: [{
      label: 'turbulence, diffuse light, ground + shade', mode: 'underglow', cls: 'gx-tile--tall',
      html: `<div class="gx-z15"><div class="ge-map-card"><svg viewBox="0 0 150 198" role="img" aria-label="Map from Coldfoot to Wiseman">
  <defs><filter id="gx-map-relief" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.024" numOctaves="4" seed="7" result="n"/>
    <feDiffuseLighting class="ge-map-card__shade" in="n" surfaceScale="4" result="lit"><feDistantLight azimuth="315" elevation="35"/></feDiffuseLighting>
    <feFlood class="ge-map-card__ground" result="ground"/>
    <feComposite in="lit" in2="ground" operator="arithmetic" k2="1" k3="1"/>
  </filter></defs>
  <rect class="ge-map-card__relief" width="150" height="198" filter="url(#gx-map-relief)"/>
  <path class="ge-map-card__route" d="M40 160 C52 140 46 122 62 108 S88 92 84 74 S98 46 108 38"/>
  <circle class="ge-map-card__marker" cx="40" cy="160" r="4.5"/><circle class="ge-map-card__stop" cx="108" cy="38" r="2.6"/>
  <text class="ge-map-card__label" x="48" y="166">Coldfoot</text><text class="ge-map-card__label" x="78" y="30">Wiseman</text>
</svg></div></div>`,
    }],
  },
  {
    id: 'F9', name: 'glass-tile · media-stack', modes: ['navy'],
    line: 'A nearly transparent glass tile with a bright specular on its bottom-right edge; two overlapping media cards, the back one rotated +4°.',
    origin: 's03 10.72',
    tokens: ['--ge-blur-frost', '--ge-glass-spec', '--ge-media-back'],
    tiles: [{
      label: 'glass · stack', mode: 'navy',
      html: `<div class="gx-glass-scene">
  <span class="gx-blob" style="left:26px; top:58px; width:70px; height:70px; background:var(--ge-navy-primary)"></span>
  <span class="gx-blob" style="left:72px; top:30px; width:46px; height:46px; background:var(--ge-navy-sweep-end)"></span>
  <div class="ge-glass-tile">{{i:image}}</div>
  <div class="ge-media-stack"><div class="ge-media-stack__card"></div><div class="ge-media-stack__card"><img loading="lazy" decoding="async" src="${IMG('dusk-ridge')}" alt=""><span class="ge-media-stack__label">Main image</span></div></div>
</div>`,
    }],
  },
];

/* ================================================================== G. Conversation and text */
const G = [
  {
    id: 'G1', name: 'chat-bubble', modes: ['underglow', 'lavender', 'teal'],
    line: 'User words pop in (150 ms), right-anchored, breaking out of the device; AI answers type at 110 ms per word under a sparkle chip.',
    origin: 's05 21.35 · s06 25.08, 26.7–27.78 · s08 37.2–42.07',
    tokens: ['--ge-radius-bubble', '--ge-elevation-bubble', '--ge-cadence-type-word-user', '--ge-cadence-type-word-ai', 'spacing.rules.bubbleOverhang'],
    tileMin: 300,
    tiles: [
      {
        label: 'transcript · 150 ms / word · overhangs', mode: 'lavender',
        html: `<div class="gx-edge-demo"><div class="gx-edge-demo__device"></div><div class="gx-edge-demo__aura"></div><div class="ge-chat-bubble ge-chat-bubble--transcript gx-bubble-right" style="--ge-bubble-w:230px"></div></div>`,
        build(v, tile) { const wp = E.createWordPop($(v, '.ge-chat-bubble'), { text: 'What date is my flight to Fairbanks?', cadence: 0.15, jitter: 0.03 }); animate(tile, { duration: wp.duration + 0.2, hold: 1, update: (t) => wp.setTime(t) }); },
      },
      {
        label: 'answer · 110 ms / word', mode: 'lavender',
        html: `<div class="gx-edge-demo"><div class="gx-edge-demo__device"></div><div class="gx-answer gx-bubble-left" style="top:30px"><span class="ge-sparkle-chip">{{s:18}}</span><div class="ge-chat-bubble ge-chat-bubble--answer" style="--ge-bubble-w:230px"></div></div></div>`,
        build(v, tile) {
          const chip = $(v, '.ge-sparkle-chip');
          const wp = E.createWordPop($(v, '.ge-chat-bubble'), { text: 'Your trip is set for March 15 to 22.', cadence: 0.11 });
          animate(tile, { duration: wp.duration + 0.4, hold: 1, update: (t) => { wp.setTime(t); chip.style.color = mixOklab('#458DFB', '#92A2FA', progress(t, 0, 1)); } });
        },
      },
      { label: 'query', mode: 'underglow', html: `<div class="gx-z2"><span class="ge-chat-bubble ge-chat-bubble--query">Best spot for the northern lights?</span></div>` },
      {
        label: 'teal thread', mode: 'teal',
        html: `<div class="gx-stack" style="width:260px; gap:8px; justify-items:stretch">
  <div class="ge-chat-bubble ge-chat-bubble--teal-in" style="justify-self:start">Packing! How cold will it be?</div>
  <div class="ge-chat-bubble ge-chat-bubble--teal-out" style="justify-self:end">Brrr want to shop for gear together?</div>
</div>`,
      },
      { label: 'watch', mode: 'teal', html: `<div class="ge-chat-bubble ge-chat-bubble--watch" style="font-size:18px; line-height:22px">I'm on it.</div>` },
    ],
  },
  {
    id: 'G2', name: 'greeting', modes: ['ember', 'light', 'lavender'],
    line: 'Centred, 400 weight; the name may be 500 with a slowly drifting blue-to-periwinkle gradient. The full-frame form reveals by word, then shifts ink.',
    origin: 's04 14.85 · s07 28.80 · s08 35.9–37.2',
    tokens: ['--ge-gradient-name-shimmer', '--ge-type-headline-size', '--ge-lavender-ink-peak'],
    tileMin: 320,
    tiles: [
      {
        label: 'grey to white in 80 ms', mode: 'ember',
        html: `<p class="ge-greeting" style="margin:0; font-size:24px; max-width:260px">Hi Jordan, what's on your mind?</p>`,
        build(v, tile) { const p = $(v, 'p'); animate(tile, { duration: 0.5, hold: 1.2, update: (t) => { p.style.color = mixOklab('#3A3A3C', '#FFFFFF', progress(t, 0.2, 0.28)); } }); },
      },
      {
        label: 'name gradient drifts', mode: 'light', semantic: true,
        html: `<p class="ge-greeting" style="margin:0">Hi <span class="ge-greeting__name">Jordan</span></p>`,
        build(v, tile) { const n = $(v, '.ge-greeting__name'); animate(tile, { continuous: true, update: (t) => n.style.setProperty('--ge-name-x', `${(50 + 50 * Math.sin(t * 0.9)).toFixed(2)}%`) }); },
      },
      {
        label: 'word reveal · ink #A6BBF3, #436AD1, black', mode: 'lavender', cls: 'gx-tile--wide',
        html: `<div class="gx-stack" style="gap:18px"><p class="ge-greeting ge-greeting--hero" style="margin:0; font-size:40px; line-height:1.25"></p><div class="ge-listening"><span class="ge-listening__dots"><i></i><i></i><i></i></span>Listening</div></div>`,
        build(v, tile) {
          const br = E.createBlurReveal($(v, 'p'), { text: 'Hi Jordan,\nstart talking to Mail', mode: 'word', rise: 14, ink: [[0.3, '#A6BBF3'], [0.6, '#436AD1'], [0.9, '#0B0B0B']] });
          const d = $$(v, '.ge-listening i'), li = $(v, '.ge-listening');
          animate(tile, { duration: 2.2, hold: 0.8, update: (t) => { br.setTime(t); li.style.opacity = progress(t, 0.9, 1.1).toFixed(3); E.listeningDots(t).forEach((o, i) => { d[i].style.opacity = o.toFixed(3); }); } });
        },
      },
    ],
  },
  {
    id: 'G3', name: 'blur-reveal-text', modes: ['night', 'paper'],
    line: 'AI text develops from blur(10px) to sharp: letters (68 ms stagger, 450 ms) for short hero lines, words (50 ms, 350 ms) for sentences.',
    origin: 's01 1.62–2.95 · s08 36.47–36.87',
    tokens: ['--ge-stagger-letter', '--ge-stagger-word', '--ge-ease-blur-reveal', '--ge-blur-reveal-start', '--ge-blur-icon-deblur'],
    tileMin: 320,
    tiles: [
      {
        label: 'letter · 68 ms', mode: 'night',
        html: `<div class="gx-row" style="gap:14px; --ge-icon-size:34px; color:#fff"><span class="gx-plus">{{i:add}}</span><span class="ge-type-stage-hero"></span></div>`,
        build(v, tile) {
          const br = E.createBlurReveal($(v, '.ge-type-stage-hero'), { text: 'Ask anything', mode: 'letter' });
          const plus = $(v, '.gx-plus');
          animate(tile, { duration: 1.6, hold: 0.8, update: (t) => { br.setTime(t - 0.15); const e = progress(t, 0, 0.33, 'blurReveal'); plus.style.filter = e < 1 ? `blur(${(10 * (1 - e)).toFixed(2)}px)` : ''; plus.style.opacity = e.toFixed(3); } });
        },
      },
      {
        label: 'word · 50 ms', mode: 'paper', semantic: true,
        html: `<p class="ge-type-headline" style="margin:0; max-width:300px; text-align:center"></p>`,
        build(v, tile) { const br = E.createBlurReveal($(v, 'p'), { text: 'Find the best time to see the northern lights', mode: 'word' }); animate(tile, { duration: 1.1, hold: 1, update: (t) => br.setTime(t) }); },
      },
    ],
    js: `const reveal = createBlurReveal(el, { text: 'Ask anything', mode: 'letter' });
reveal.setTime(t);`,
  },
];

/* ================================================================== H. Devices and app chrome */
const CURSOR = `<span class="ge-cursor" aria-hidden="true"><svg class="ge-cursor__arrow" viewBox="0 0 18 22"><path d="M1 1 L1 17 L5.2 13.2 L8.2 20 L11 18.8 L8.1 12.2 L14 12.2 Z"/></svg><span class="ge-cursor__hand">{{i:pan_tool_alt}}</span></span>`;
const STATUS = `<div class="ge-device__status">9:30<span class="ge-device__status-icons">{{i:signal_cellular_alt}}{{i:wifi}}{{i:battery_full}}</span></div>`;
const H = [
  {
    id: 'H1', name: 'device-frame', modes: ['light', 'ember', 'teal', 'underglow', 'lavender'],
    line: 'A generic slab: aspect 0.459, outer r 0.105 w, screen r 0.083 w, bezel 0.025 w; small punch-hole; edges may fade into the canvas.',
    origin: 's04 14.85 · s05 21.35 · s06 23.58 · s07 28.78 · s08 31.4–42.07',
    tokens: ['radius.rule.deviceOuter', 'radius.rule.deviceScreen', 'radius.rule.deviceBezel', '--ge-lavender-bezel'],
    tileMin: 150, tileH: 320,
    tiles: [
      { label: 'light', mode: 'light', html: `<div class="ge-device ge-device--light" style="--ge-w:118px"><div class="ge-device__screen">${STATUS}<p class="ge-greeting" style="position:absolute; left:0; right:0; top:34cqw; margin:0; font-size:8cqw; line-height:1.2">Hi <span class="ge-greeting__name">Jordan</span></p><div class="ge-device__home"></div></div></div>` },
      { label: 'dark', mode: 'ember', html: `<div class="ge-device ge-device--dark" style="--ge-w:118px"><div class="ge-device__screen">${STATUS}<p style="position:absolute; left:8cqw; right:8cqw; top:40cqw; margin:0; font:400 7cqw/1.25 var(--ge-font-sans); color:#fff; text-align:center">Hi Jordan, what's on your mind?</p><div class="ge-device__home"></div></div></div>` },
      { label: 'teal', mode: 'teal', html: `<div class="ge-device ge-device--teal" style="--ge-w:118px"><div class="ge-device__screen">${STATUS}<div style="position:absolute; left:6cqw; right:6cqw; bottom:12cqw; display:flex; justify-content:space-between">${['call', 'chat_bubble', 'public', 'photo_camera'].map((i) => `<span class="ge-icon-button ge-icon-button--dock" style="--ge-size:18cqw">{{i:${i}}}</span>`).join('')}</div><div class="ge-device__home"></div></div></div>` },
      { label: 'slab', mode: 'underglow', html: `<div class="ge-device ge-device--slab ge-underlight" style="--ge-w:118px"><div class="ge-device__screen" style="background:transparent">${STATUS}<span class="ge-chat-bubble ge-chat-bubble--query" style="position:absolute; right:6cqw; top:40cqw">Best spot tonight?</span></div></div>` },
      { label: 'fade-bottom', mode: 'lavender', html: `<div class="ge-device ge-device--light ge-device--fade-bottom" style="--ge-w:118px"><div class="ge-device__screen">${STATUS}<div class="ge-aura" style="top:50%"><span class="ge-aura__blob" style="--y:100%; --s:120%; --b:16px"></span></div></div></div>` },
    ],
  },
  {
    id: 'H2', name: 'app-top-bar', modes: ['ember', 'lavender'],
    line: 'Dark: two round buttons. Light mail: menu, an "Ask Mail" field pill with the spark, and the monogram avatar.',
    origin: 's04 15.48 · s08 34.12',
    tokens: ['--ge-ember-icon-button', '--ge-lavender-app-bg', '--ge-top-bar-field', '--ge-monogram-bg'],
    tileMin: 340,
    tiles: [
      { label: 'dark', mode: 'ember', html: `<div class="ge-top-bar ge-top-bar--split" style="--ge-top-bar-w:300px"><span class="ge-icon-button ge-icon-button--ember">{{i:menu}}</span><span class="ge-icon-button ge-icon-button--ember">{{i:edit}}</span></div>` },
      { label: 'light mail', mode: 'lavender', bg: 'var(--ge-lavender-app-bg)', html: `<div class="ge-top-bar" style="--ge-top-bar-w:300px"><button class="ge-top-bar__btn" type="button" aria-label="Menu">{{i:menu}}</button><span class="ge-top-bar__field">{{s:16}}Ask Mail</span><span class="ge-monogram">J</span></div>` },
    ],
  },
  {
    id: 'H3', name: 'watch-surface', modes: ['underglow', 'teal'],
    line: 'Analog listening face lit from below with a sweeping seconds hand and a 5-bar wave; round teal display whose content scrolls to an action chip.',
    origin: 's05 19.23–19.77 · s06 25.07–25.60',
    tokens: ['--ge-underglow-glow-ice', '--ge-teal-chip-rim', 'motion.cadence.waveJitter'],
    tileMin: 260, tileH: 260,
    tiles: [
      {
        label: 'analog · 10:10 · seconds 12.9°/s', mode: 'underglow',
        html: `<div class="ge-watch ge-watch--analog" style="--ge-size:200px">
  <svg class="gx-watch-ticks" viewBox="0 0 200 200" aria-hidden="true">${Array.from({ length: 60 }, (_, i) => `<line x1="100" y1="${i % 5 ? 6 : 5}" x2="100" y2="${i % 5 ? 10 : 16}" stroke="#EBECF5" stroke-opacity="${i % 5 ? 0.35 : 0.9}" stroke-width="${i % 5 ? 1 : 3}" stroke-linecap="round" transform="rotate(${i * 6} 100 100)"/>`).join('')}</svg>
  <span class="ge-watch__hand ge-watch__hand--hour"></span>
  <span class="ge-watch__hand ge-watch__hand--minute"></span>
  <span class="ge-watch__hand gx-sec" style="width:0.8cqw; margin-left:-0.4cqw; height:42cqw; background:#A8CCFC"></span>
  <span class="ge-wave" style="position:absolute; left:50%; top:66%; translate:-50% -50%; color:#A8CCFC; --ge-wave-h:30px; --ge-wave-w:4px; --ge-wave-gap:3px"><i></i><i></i><i></i><i></i><i></i></span>
</div>`,
        build(v, tile) {
          const sec = $(v, '.gx-sec'), b = $$(v, '.ge-wave i');
          animate(tile, { continuous: true, update: (t) => { sec.style.setProperty('--a', `${(t * 12.9) % 360}deg`); E.waveGlyphHeights(t, { base: [6, 20, 25, 13, 5] }).forEach((h, i) => { b[i].style.height = px(h); }); } });
        },
      },
      {
        label: 'display · scroll τ 150 ms', mode: 'teal',
        html: `<div class="ge-watch ge-watch--display" style="--ge-size:200px">
  <span style="position:absolute; top:8cqw; left:0; right:0; text-align:center; font:500 7cqw/1 var(--ge-font-sans); color:#6D8380">9:30</span>
  <div class="ge-watch__chip"><span class="ge-spark" style="--ge-spark-size:6cqw; color:#9DD0C5">{{s:12}}</span><div>Add flight to Fairbanks (FAI)</div><div style="font-weight:400; color:#B3E2D9; font-size:5cqw">Sun 11:30AM</div></div>
</div>`,
        build(v, tile) { const c = $(v, '.ge-watch__chip'); animate(tile, { duration: 1.2, hold: 1, update: (t) => { c.style.transform = `translateY(${(40 * (1 - expDecay(t - 0.2, 0.15))).toFixed(2)}%)`; } }); },
      },
    ],
  },
  {
    id: 'H4', name: 'inbox-row', modes: ['lavender'],
    line: 'Mail rows on a soft card: monogram, sender and count, time with unread dot, subject, snippet, attachment chip. Lower rows blur and fade.',
    origin: 's08 34.12–34.98',
    tokens: ['--ge-lavender-surface', '--ge-lavender-app-bg', '--ge-inbox-unread', '--ge-inbox-far-blur'],
    tileMin: 340, tileH: 290,
    tiles: [{
      label: 'depth of field below', mode: 'lavender', bg: 'var(--ge-lavender-app-bg)',
      html: `<div class="ge-inbox ge-inbox--fade">
  <div class="ge-inbox__row"><span class="ge-monogram" style="--ge-monogram-bg:#C5DCF7">N</span><span class="ge-inbox__from">Northstar Air</span><span class="ge-inbox__time">11:35 AM</span><span class="ge-inbox__subject">Booking Confirmation: Your upcoming trip</span><span class="ge-inbox__snippet">Your trip is set for March 15 to 22.</span></div>
  <div class="ge-inbox__row"><span class="ge-monogram" style="--ge-monogram-bg:#F6D5E4; --ge-monogram-ink:#6A1F43">M</span><span class="ge-inbox__from">Maya Chen <span class="ge-inbox__count">2</span></span><span class="ge-inbox__time">10:02 AM</span><span class="ge-inbox__subject">Alaska!</span><span class="ge-inbox__snippet">Woohoo! Helen sent a helpful pdf in case anyone needs it</span><span class="ge-inbox__chip">{{i:description}}Trip to Alaska.pdf</span></div>
  <div class="ge-inbox__row ge-inbox__row--far is-read"><span class="ge-monogram" style="--ge-monogram-bg:#D6EFD9; --ge-monogram-ink:#1E5128">T</span><span class="ge-inbox__from">Trailhead</span><span class="ge-inbox__time">Yesterday</span><span class="ge-inbox__subject">Snowshoe guides near Fairbanks</span><span class="ge-inbox__snippet">Three local guides are free that week.</span></div>
</div>`,
    }],
  },
  {
    id: 'H5', name: 'search-home-chrome', modes: ['light'],
    line: 'Header links, a centred one-word wordmark, the light search bar with its mode chip, a footer band. Chrome dims when the chip gets intent.',
    origin: 's07 27.80–28.22',
    tokens: ['.ge-wordmark', '--ge-light-footer', '--ge-ease-lift', '--ge-lift', '--ge-chrome', 'K13 chrome-dim', 'K15 pointer-demo'],
    tileMin: 400, tileH: 270,
    tiles: [{
      label: 'lift 2:1 · hover · chrome dims', mode: 'light',
      html: `<div class="ge-search-home" style="--ge-lift:1; --ge-chrome:1">
  <div class="ge-search-home__head"><span>Docs</span><span>Pricing</span><span class="ge-spacer"></span><span>Mail</span><span>Images</span>{{i:grid_view}}<span class="ge-monogram">J</span></div>
  <div class="ge-search-home__mark"><span class="ge-wordmark">Cameron</span></div>
  <div class="ge-search-home__bar"><div class="ge-prompt-pill ge-prompt-pill--light"><span class="ge-prompt-pill__lead">{{i:search}}</span><span class="ge-prompt-pill__text"></span><span class="ge-prompt-pill__trail"><span class="ge-mode-chip ge-edge-light" style="--ge-h:32px">{{i:search}}C Mode</span></span></div></div>
  <div class="ge-search-home__foot"><span>Privacy</span><span>Terms</span><span>Contact</span></div>
  ${CURSOR}
</div>`,
      build(v, tile) {
        const home = $(v, '.ge-search-home'), chip = $(v, '.ge-mode-chip'), cur = $(v, '.ge-cursor');
        animate(tile, {
          duration: 2.6, hold: 0.6, poster: 2.2,
          update(t) {
            home.style.setProperty('--ge-lift', EASE.lift(clamp(t / 0.4)).toFixed(4));
            const hb = home.getBoundingClientRect(), cb = chip.getBoundingClientRect(), z = hb.width / home.offsetWidth || 1;
            const tx = (cb.left - hb.left) / z + 24, ty = (cb.top - hb.top) / z + 14;
            const e = progress(t, 0.3, 1.1, 'emphasizedDecel');
            E.setVars(cur, { '--ge-cursor-x': px(lerp(250, tx, e)), '--ge-cursor-y': px(lerp(215, ty, e)) });
            cur.classList.toggle('is-hand', e > 0.86);
            const hov = progress(t, 1.0, 1.3);
            E.setVars(chip, { '--ge-edge-intensity': hov.toFixed(3), '--ge-edge-len': '230deg', '--ge-edge-head': `${(200 - 90 * progress(t, 1.0, 1.57, 'push')).toFixed(1)}deg` });
            home.style.setProperty('--ge-chrome', (1 - 0.75 * progress(t, 1.33, 1.6)).toFixed(3));
          },
        });
      },
    }],
    js: `home.style.setProperty('--ge-lift', EASE.lift(clamp(t / 0.4)));        // mark 13.5 px, bar 26.5 px
home.style.setProperty('--ge-chrome', 1 - 0.75 * progress(t, 1.33, 1.6)); // header + footer dim
setVars(cursor, { '--ge-cursor-x': x + 'px', '--ge-cursor-y': y + 'px' });
cursor.classList.toggle('is-hand', overChip);                            // one-frame swap`,
  },
  {
    id: 'H6', name: 'overlay-tray', modes: ['lavender'],
    line: 'A frosted outer tray holding white pills over the app; a translucent top bar with the product name and dark round buttons; a scrim.',
    origin: 's08 31.4–31.9',
    tokens: ['--ge-blur-tray', '--ge-scrim', '--ge-tray-bg'],
    tileMin: 240, tileH: 340,
    tiles: [{
      label: 'tray blur 16', mode: 'lavender',
      html: `<div class="ge-overlay" style="--ge-overlay-w:200px; --ge-overlay-h:300px; --ge-overlay-r:22px">
  <img loading="lazy" decoding="async" src="${IMG('aurora-lake')}" alt="">
  <div class="ge-overlay__scrim"></div>
  <div class="ge-overlay__top"><span class="ge-overlay__btn">{{i:close}}</span><span class="ge-overlay__name">{{i:center_focus_weak}}Cameron</span><span class="ge-overlay__btn">{{i:more_vert}}</span></div>
  <div class="ge-tray"><span class="ge-tray__pill">{{i:search}}Add to search</span><span class="ge-tray__circle">{{i:mic}}</span></div>
</div>`,
    }],
  },
];

/* ================================================================== I. Selection */
const I = [
  {
    id: 'I1', name: 'lasso-comet', modes: ['lavender'],
    line: 'An opaque white head disc leading a blue trail (lavender in the last 90°) around a rotated ellipse, 300° counter-clockwise in 550 ms.',
    origin: 's08 31.35–31.90',
    tokens: ['--ge-gradient-comet-trail', 'COMET_LASSO_TRAIL', '--ge-ease-comet-draw', '--ge-lavender-comet-head'],
    tiles: [{
      label: '300° CCW · cometDraw 550 ms', mode: 'lavender',
      html: `<div class="gx-photo"><img loading="lazy" decoding="async" src="${IMG('red-parka')}" alt="Hiker in a red parka"></div>`,
      build(v, tile) {
        const ph = $(v, '.gx-photo');
        const c = canvas(ph, 280, 180);
        const path = E.ellipsePath(140, 92, 64, 48, { rotation: 33, ccw: true, startDeg: 200 });
        const comet = E.createComet(c.g, { path, model: 'trail', trail: E.COMET_LASSO_TRAIL, composite: 'source-over', flare: null, wash: null, core: 4, tipWidth: 5, taper: 30, fade: 24, halo: { width: 8, blur: 4, alpha: 0.45 } });
        const L = path.length * (300 / 360);
        animate(tile, {
          duration: 1.0, hold: 1.0,
          update(t) {
            c.clear();
            const head = L * progress(t, 0.1, 0.65, 'cometDraw');
            if (head > 2) comet.render({ head, tail: 0 });
            const q = path.pointAt(head), g = c.g;
            g.save(); g.shadowColor = 'rgba(40,60,120,.35)'; g.shadowBlur = 6;
            g.fillStyle = '#F8F8FA'; g.beginPath(); g.arc(q.x, q.y, 8, 0, Math.PI * 2); g.fill();
            g.shadowBlur = 0; g.strokeStyle = '#DEF5FF'; g.lineWidth = 1.5; g.stroke(); g.restore();
            ph.style.transform = `scale(${lerp(1.05, 1, progress(t, 0, 1, 'settle')).toFixed(4)})`;
          },
        });
      },
    }],
  },
  {
    id: 'I2', name: 'selection-brackets', modes: ['lavender'],
    line: 'Four white corner brackets around the subject, the outside darkened 30%, a spectral halo intensifying over 400 ms (neutral ramp).',
    origin: 's08 32.08–32.93',
    tokens: ['glow.spectrumHalo', '--ge-glow-spectrum-halo-out50'],
    tiles: [{
      label: 'brackets +150 ms · halo 400 ms', mode: 'lavender',
      html: `<div class="gx-photo"><img loading="lazy" decoding="async" src="${IMG('aurora-forest')}" alt="Aurora over a forest"><div class="ge-selection-brackets ge-selection-brackets--halo" style="--ge-sel-w:132px; --ge-sel-h:104px"><i></i><i></i><i></i><i></i></div></div>`,
      build(v, tile) {
        const b = $(v, '.ge-selection-brackets');
        animate(tile, { duration: 0.9, hold: 1.2, update: (t) => { b.style.setProperty('--ge-glow', progress(t, 0.15, 0.55).toFixed(3)); b.style.setProperty('--ge-dim', (0.3 * progress(t, 0.1, 0.2)).toFixed(3)); $$(b, 'i').forEach((i) => { i.style.opacity = t >= 0.15 ? '1' : '0'; }); } });
      },
    }],
  },
];

/* ================================================================== J. Glyph techniques */
/* J2 gradient icons: energy-fx.js createGradientIcon + GRADIENT_ICON_PRESETS (BT.709 SPECTRUM colours). */
export const GICON_NAMES = Object.keys(GRADIENT_ICON_PRESETS);
const GI_PART = { top: 'M-20 -20H120V44H-20Z', low: 'M-20 50H120V120H-20Z' };
const _gi = new Map();
/** Cached gradient icon for a preset; part 'top' | 'low' splits that band off as a sub-part (entry smear). */
export function gicon(name, part = '') {
  const key = `${name}|${part}`;
  if (!_gi.has(key)) _gi.set(key, createGradientIcon(gradientIconPreset(name, part ? { parts: [{ region: GI_PART[part], feather: 8 }] } : {})));
  return _gi.get(key);
}
/** Static gradient-icon canvas of `size` css px (drawn once). */
export function giCanvas(host, name, size) {
  const c = canvas(host, size, size);
  gicon(name).draw(c.g, { cx: size / 2, cy: size / 2, s: size / 100 });
  return c;
}

const BUBBLES = [['green', 'image'], ['mint', 'mail'], ['teal', 'calendar_today'], ['blue', 'location_on'], ['cyan', 'edit'], ['indigo', 'tune'], ['pink', 'mic'], ['yellow', 'cloud']];
const bubbleCells = () => BUBBLES.map(([tone, icon]) => `<span class="ge-action-bubble ge-action-bubble--${tone}"><span class="ge-action-bubble__fill"></span><span class="ge-action-bubble__lit"></span>{{i:${icon}}}<span class="ge-action-bubble__badge">{{s:11}}</span></span>`).join('\n  ');

const J = [
  {
    id: 'J1', name: 'conic-glyph', modes: ['paper'],
    line: 'A crisp silhouette masking one continuous hue wheel. The magenta/violet bridge parks in the C’s opening; at rest the visible arc is one continuous ramp, coral to blue.',
    origin: 's02 5.38–6.38 (hero) · 46.33–48.98 (end mark) · 4.37–5.37 (macro)',
    tokens: ['--ge-cmark-stops', 'CMARK', '--ge-ease-arrive', '--ge-ease-settle', '.ge-cmark'],
    tileMin: 200, tileH: 230,
    tiles: [
      { label: 'rest · bridge hidden', mode: 'paper', html: `<span class="ge-cmark" style="--ge-cmark-size:128px" role="img" aria-label="C mark"></span>` },
      {
        label: 'spinning reveals the hidden band', mode: 'paper',
        html: `<span class="ge-cmark" style="--ge-cmark-size:128px" role="img" aria-label="C mark, colours rotating"></span>`,
        build(v, tile) { const m = $(v, '.ge-cmark'); animate(tile, { continuous: true, update: (t) => m.style.setProperty('--ge-cmark-angle', `${(-t * 90) % 360}deg`) }); },
      },
      {
        label: 'arrive · 150 to 233, +75° to 0', mode: 'paper',
        build(v, tile) {
          const c = canvas(v, 180, 180);
          animate(tile, { duration: 1.3, hold: 0.9, update(t) { const e = progress(t, 0.15, 1.02, 'arrive'); c.clear(); E.drawCMark(c.g, { cx: 90, cy: 90, size: 138 * lerp(0.644, 1, e), angle: 75 * (1 - e) }); } });
        },
      },
      {
        label: 'end mark · 266 to 232, 225° to 0', mode: 'paper',
        build(v, tile) {
          const c = canvas(v, 180, 180);
          animate(tile, { duration: 1.6, hold: 1, update(t) { c.clear(); E.drawCMark(c.g, { cx: 90, cy: 90, size: lerp(158, 138, progress(t, 0.1, 1.18, 'settle')), angle: 225 * (1 - progress(t, 0.1, 0.65, 'settle')) }); } });
        },
      },
      { label: 'mono', mode: 'night', html: `<span class="ge-cmark ge-cmark--mono" style="--ge-cmark-size:96px; color:#fff" role="img" aria-label="C mark, mono"></span>` },
    ],
    js: `drawCMark(ctx, { cx, cy, size: 232, angle });   // angle 0 = rest
// CSS: <span class="ge-cmark" style="--ge-cmark-size:232px; --ge-cmark-angle:0deg"></span>`,
  },
  {
    id: 'J2', name: 'gradient-icon', modes: ['paper'],
    line: 'Blurred colour regions clipped by a crisp silhouette; white cut-outs; depth from an offset back layer, never a shadow. One part arrives with a directional smear.',
    origin: 's09 42.37–46.32',
    tokens: ['--ge-spectrum-*', 'motion.cadence.parade', 'GRADIENT_ICON_PRESETS', 'createGradientIcon()'],
    tileMin: 260, tileH: 260,
    tiles: [
      {
        label: 'ten generic objects · presets', mode: 'paper', cls: 'gx-tile--wide',
        html: `<div class="gx-gicon-grid">${GICON_NAMES.map((n) => `<figure><span data-gi="${n}"></span><figcaption>${n}</figcaption></figure>`).join('')}</div>`,
        build(v) { $$(v, '[data-gi]').forEach((h) => giCanvas(h, h.dataset.gi, 64)); },
      },
      {
        label: 'parade · holds 550 to 83 ms', mode: 'paper',
        build(v, tile) {
          const c = canvas(v, 170, 170);
          const holds = [0.55, 0.433, 0.317, 0.217, 0.183, 0.167, 0.133, 0.117, 0.083, 0.083];
          const starts = []; let acc = 0; holds.forEach((h) => { starts.push(acc); acc += h; });
          animate(tile, {
            duration: acc, hold: 0.6,
            update(t) {
              let i = 0; while (i + 1 < starts.length && starts[i + 1] <= t) i++;
              const u = t - starts[i];
              c.clear();
              gicon(GICON_NAMES[i % GICON_NAMES.length], 'top').draw(c.g, {
                cx: 85, cy: 85, s: 1.2 * lerp(0.94, 1, progress(u, 0, holds[i], 'settle')),
                parts: [{ dy: -18 * Math.exp(-u / 0.08), sy: 12 * Math.exp(-u / 0.07) }],
              });
            },
          });
        },
      },
    ],
    js: `import { createGradientIcon, gradientIconPreset } from '/assets/energy/energy-fx.js';
// one sub-part (the top band) arrives on its own with a directional smear
const icon = createGradientIcon(gradientIconPreset('cloud', { parts: [{ region: 'M-20 -20H120V44H-20Z', feather: 8 }] }));
// each frame (u = seconds since this icon's cut):
icon.draw(ctx, { cx, cy, s: size / 100, parts: [{ dy: -18 * Math.exp(-u / .08), sy: 12 * Math.exp(-u / .07) }] });`,
  },
  {
    id: 'J3', name: 'ai-action-bubble', modes: ['paper'],
    line: 'Circles with an outline glyph and a small spark badge. A diagonal ripple pops each into a squircle, flashes it, then relaxes to a two-tone gradient.',
    origin: 's03 9.62–10.70',
    tokens: ['--ge-stagger-grid-column', '--ge-spring-bubble-drift', 'texture.bubbleGrid'],
    tileMin: 340, tileH: 240,
    tiles: [{
      label: 'ripple 67 ms per column', mode: 'paper',
      html: `<div class="ge-action-bubbles">
  ${bubbleCells()}
</div>`,
      build(v, tile) {
        const bs = $$(v, '.ge-action-bubble');
        const dx = Math.cos(E.rad(36)), dy = Math.sin(E.rad(36));
        animate(tile, {
          duration: 1.3, hold: 0.8,
          update(t) {
            bs.forEach((b, i) => {
              const row = Math.floor(i / 4), col = i % 4;
              const u = t - 0.1 - col * 0.067 - row * 0.05;
              let k = 1, r = 50, push = 0, lit = 0, inner = 0;
              if (u > 0) {
                if (u < 0.07) k = lerp(1, 0.95, u / 0.07);
                else if (u < 0.2) { const e = EASE.pop((u - 0.07) / 0.13); k = lerp(0.95, 1.26, e); r = lerp(50, 26, e); push = 8 * e; lit = e; inner = e; }
                else if (u < 0.267) { k = 1.26; r = 26; push = 8; lit = 1; inner = 1; }
                else { const e = progress(u, 0.267, 0.367, 'emphasizedDecel'); k = lerp(1.26, 1.155, e) - 0.155 * progress(u, 0.367, 0.8, 'settle'); r = lerp(26, 50, e); push = 8 * Math.exp(-(u - 0.267) / 0.16); lit = 1; inner = 1 - e; }
              }
              b.style.transform = `translate(${(dx * push).toFixed(2)}px, ${(dy * push).toFixed(2)}px) scale(${k.toFixed(4)})`;
              b.style.borderRadius = `${r.toFixed(1)}%`;
              b.style.setProperty('--ge-lit', lit.toFixed(3));
              b.style.setProperty('--ge-inner', (0.45 * inner).toFixed(3));
            });
          },
        });
      },
    }],
    js: `// per frame and bubble: --ge-lit (flat to two-tone), --ge-inner (white core flash), radius 50% to 26%, scale and push
setVars(bubble, { '--ge-lit': lit, '--ge-inner': 0.45 * inner, borderRadius: r + '%', transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(' + k + ')' });`,
  },
  {
    id: 'J4', name: 'energy-ring', modes: ['paper'],
    line: 'The C closes into a conic ring at peak velocity (6 blurred frames, hue order flips), spins 342° on settle while 12 particles peel off onto an orbit, then implodes.',
    origin: 's02 6.40–7.57',
    tokens: ['--ge-spectrum-stops', 'ORBIT_PARTICLES', 'cMarkMorph()', '--ge-ease-settle', '--ge-ease-collapse'],
    tileMin: 340, tileH: 330,
    tiles: [{
      label: 'C, ring, orbit, collapse', mode: 'paper',
      build(v, tile) {
        const c = canvas(v, 320, 300), k = 0.3, cx = 160, cy = 150;
        animate(tile, {
          duration: 2.3, hold: 0.3, poster: 1.4,
          update(t) {
            c.clear();
            const g = c.g;
            if (t < 0.5) { E.drawCMark(g, { cx, cy, size: 232 * k }); state(tile, 'C at rest'); return; }
            if (t < 0.6) { E.drawCMarkMorph(g, (t - 0.5) / 0.1, { cx, cy, fromSize: 232 * k, toSize: 360 * k, ringAngle: -342 }); state(tile, 'morph · 6 frames'); return; }
            const u = t - 0.6;
            const e = progress(u, 0, 0.93, 'settle');
            const col = progress(u, 1.2, 1.37, 'collapse');
            if (u > 1.42) { state(tile, 'cut'); return; }
            const R = lerp(201, 354, e) * k * (1 - 0.75 * col);
            E.drawConicRing(g, { cx, cy, outer: R, angle: -342 * (1 - e), alpha: 1 - 0.4 * col });
            const orbit = { cx, cy, R: 354 * k, collapse: col };
            E.drawOrbitParticles(g, E.orbitParticleStreaks(u, orbit, { span: col > 0 ? 1.1 / 60 : 2 / 60 }), { stretch: false });
            E.drawOrbitParticles(g, E.orbitParticles(u, orbit), { stretch: false });
            state(tile, col > 0 ? 'collapse · 170 ms ease-in' : 'ring spins 342° · particles orbit');
          },
        });
      },
    }],
  },
  {
    id: 'J5', name: 'spark-star', modes: ['night'],
    line: 'The AI glyph: a six-tip plus-sparkle with rounded tips (never a 4-point star). Mono, or a 2–3 stop ramp of your own; tossed up, spun and dropped.',
    origin: 's03 13.93–14.83 (toss technique)',
    tokens: ['sparkSVG()', 'sparkPath()'],
    tileMin: 240,
    tiles: [
      {
        label: 'toss · rise 450 · fall 450', mode: 'night',
        html: `<div class="gx-toss"><div class="gx-toss__spark">${'{{s:44:url(#gx-spark-ramp)}}'}</div></div>`,
        build(v, tile) {
          const s = $(v, '.gx-toss__spark');
          const rise = E.cubicBezier(0.15, 0.75, 0.3, 1), fall = E.cubicBezier(0.6, 0, 0.9, 0.4);
          animate(tile, {
            duration: 1.1, hold: 0.4,
            update(t) {
              const y = t < 0.5 ? lerp(190, 42, rise(clamp((t - 0.05) / 0.45))) : lerp(42, 200, fall(clamp((t - 0.5) / 0.45)));
              const sc = lerp(0.8, 1.6, rise(clamp((t - 0.05) / 0.45)));
              const rot = 230 * progress(t, 0.05, 0.95, [0.3, 0.2, 0.5, 1]);
              s.style.transform = `translateY(${y.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
            },
          });
        },
      },
      { label: 'mono sizes', mode: 'night', html: `<div class="gx-row" style="color:#fff; gap:20px; align-items:center">{{s:16}}{{s:24}}{{s:40}}<span style="color:#9C9DFE">{{s:40}}</span></div>` },
      { label: 'on light', mode: 'lavender', html: `<div class="gx-row" style="gap:18px; color:var(--ge-lavender-sparkle-rest)">{{s:24}}<span class="ge-sparkle-chip">{{s:18}}</span></div>` },
    ],
  },
];

export const SECTIONS = [
  { key: 'A', title: 'Light and edge primitives', line: 'Light is the only ink: the shape exists where light runs, and glow is state.', entries: A },
  { key: 'B', title: 'Backgrounds and textures', line: 'Atmospheres that carry energy in empty space and never sit behind the focal object.', entries: B },
  { key: 'C', title: 'Inputs', line: 'Where the user speaks or types. Cap-height on the axis, icons on the cap centres.', entries: C },
  { key: 'D', title: 'Buttons and controls', line: 'Expressive shapes in tones that follow the surface. Overshoot belongs to shapes, never to layout.', entries: D },
  { key: 'E', title: 'Status and progress', line: 'Working is moving light, shape and metronomic counts; done is a light that retracts.', entries: Es },
  { key: 'F', title: 'Cards and surfaces', line: 'Near-black on black, near-white on white; depth from light and rims, not shadows.', entries: F },
  { key: 'G', title: 'Conversation and text', line: 'User input pops; AI output develops. Bubbles may break the device frame.', entries: G },
  { key: 'H', title: 'Devices and app chrome', line: 'One component family from watch to phone to desktop, without hardware cues.', entries: H },
  { key: 'I', title: 'Selection', line: 'Select by drawing light around the subject.', entries: I },
  { key: 'J', title: 'Glyph techniques', line: 'Crisp silhouettes with soft interiors, one continuous hue wheel. The C mark replaces every brand glyph.', entries: J },
];

/** Aliases kept for the page scripts (gradient icons are canvases now, built in tile builders). */
export const fillAll = fill;
export const snipAll = snip;
