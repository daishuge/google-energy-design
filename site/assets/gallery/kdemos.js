/**
 * kdemos.js — motion and transition utilities K1-K17 (components.md section K) as small
 * replayable demos. Shared by /components (section K) and /motion. MIT.
 */
import * as E from '/assets/energy/energy.js';
import { animate, canvas, ic } from './live.js';
import { gicon } from './specimens.js';

const { progress, keyframes, EASE, springStep, mixOklab, clamp, lerp, mod, expDecay } = E;
const $ = (r, s) => r.querySelector(s);
const $$ = (r, s) => [...r.querySelectorAll(s)];
// gallery tiles are small: 720 px variants (tools/make-img-variants.py), not the full-size scene photos
const IMG = (n) => `/assets/img/sm/${n}.webp`;
const lab = (tile, text) => { const l = tile.querySelector('.gx-k__label'); if (l && l.textContent !== text) l.textContent = text; const s = tile.querySelector('.gx-tile__state'); if (s && s.textContent !== text) s.textContent = text; };
const show = (el, on) => { el.style.visibility = on ? '' : 'hidden'; };
const pill = (w, h, bg) => `<span class="gx-blob" style="display:block; width:${w}px; height:${h}px; background:${bg}"></span>`;

export const K = [
  {
    id: 'K1', name: 'cut-on-motion', origin: 'all segments', mode: 'navy',
    spec: 'Swap on a frame boundary while the outgoing move is still accelerating and the incoming one is already moving, settling with τ 150–330 ms.',
    html: `<div class="gx-k"><div class="gx-shot ge-mode-paper" data-a>${pill(70, 30, 'var(--ge-spectrum-blue)')}</div><div class="gx-shot ge-mode-navy" data-b>${pill(96, 40, '#3269ED')}</div><span class="gx-k__label"></span></div>`,
    build(v, tile) {
      const a = $(v, '[data-a]'), b = $(v, '[data-b]');
      animate(tile, {
        duration: 1.5, hold: 0.3, poster: 0.62,
        update(t) {
          const cut = t >= 0.6;
          show(a, !cut); show(b, cut);
          a.firstChild.style.transform = `translateX(${(-70 + 150 * progress(t, 0, 0.6, 'accelerateIntoCut')).toFixed(1)}px)`;
          b.firstChild.style.transform = `translateX(${(-90 * (1 - expDecay(t - 0.6, 0.25))).toFixed(1)}px)`;
          lab(tile, cut ? 'incoming: already moving, settles τ 250 ms' : 'outgoing: accelerating into the cut');
        },
      });
    },
  },
  {
    id: 'K2', name: 'match-cut-zoom', origin: 's03 10.717 · s04 15.500 · s08 36.167', mode: 'ember',
    spec: 'Keep one element’s centre; the scale jumps ×2.5 at the cut and the new shot pulls back. Sell it with a flash or continuous camera motion.',
    html: `<div class="gx-k" style="background:#000"><div class="gx-shot" data-a><div class="ge-device ge-device--dark" style="--ge-w:64px"><div class="ge-device__screen"><div class="ge-prompt-pill ge-prompt-pill--glass" style="--ge-h:12px; min-width:0; width:50px; position:absolute; left:4px; bottom:16px"></div></div></div></div><div class="gx-shot" data-b><div class="ge-prompt-pill ge-prompt-pill--glass" style="--ge-h:30px; min-width:0; width:126px"><span class="ge-prompt-pill__lead">{{i:add}}</span><span class="ge-prompt-pill__text">Ask</span></div></div><span class="gx-k__label" style="color:#fff"></span></div>`,
    build(v, tile) {
      const a = $(v, '[data-a]'), b = $(v, '[data-b]');
      const dev = $(a, '.ge-device');
      animate(tile, {
        duration: 1.6, hold: 0.3, poster: 0.9,
        update(t) {
          const cut = t >= 0.7;
          show(a, !cut); show(b, cut);
          // grow around the bar's centre (bottom of the device) on an accelerating push
          dev.style.transformOrigin = '50% 82%';
          dev.style.transform = `scale(${(1 + 0.45 * progress(t, 0.1, 0.7, 'accelerateIntoCut')).toFixed(3)})`;
          b.firstChild.style.transform = `scale(${lerp(1.18, 1, EASE.settleCamera(clamp((t - 0.7) / 0.9))).toFixed(4)})`;
          lab(tile, cut ? '×2.5 on the bar · pull-back' : 'push toward the bar');
        },
      });
    },
  },
  {
    id: 'K3', name: 'color-wash-cut', origin: 's04 17.10, 17.65', mode: 'field',
    spec: 'Three frames: outgoing 50%, then 75% covered by the next field colour, then a hard cut (about 50 ms). It hides aspect-ratio jumps.',
    html: `<div class="gx-k ge-mode-field"><div class="gx-shot" data-a><div class="ge-image-card" style="--ge-aspect:4/3; --ge-hgt:96px; --ge-r:12px"><img loading="lazy" decoding="async" src="${IMG('alaska-mountains')}" alt=""></div></div><div class="gx-shot ge-mode-field ge-field--red" data-b><div class="ge-image-card" style="--ge-aspect:3/4; --ge-hgt:96px; --ge-r:10px"><img loading="lazy" decoding="async" src="${IMG('red-parka')}" alt=""></div></div><div class="gx-abs" data-w style="background:var(--ge-field-signal-red)"></div><span class="gx-k__label"></span></div>`,
    build(v, tile) {
      const a = $(v, '[data-a]'), b = $(v, '[data-b]'), w = $(v, '[data-w]');
      animate(tile, {
        duration: 1.6, hold: 0, poster: 0.72,
        update(t) {
          const cut = t >= 0.75;
          show(a, !cut); show(b, cut);
          w.style.opacity = t >= 0.717 && t < 0.734 ? '0.5' : t >= 0.734 && t < 0.75 ? '0.75' : '0';
          lab(tile, t >= 0.717 && t < 0.75 ? 'wash' : cut ? 'next field' : 'card on sky field');
        },
      });
    },
  },
  {
    id: 'K4', name: 'defocus-out', origin: 's03 13.78–14.02', mode: 'navy',
    spec: 'Blur 0 to 16 px and brightness 1 to 0, both linear over 233 ms. A single bright element above the blur carries the eye.',
    html: `<div class="gx-k ge-mode-navy"><div class="gx-k__layer" data-cloud><div class="gx-row gx-row--tight" style="max-width:220px"><span class="ge-icon-button ge-icon-button--navy">{{i:mic}}</span><span class="ge-pill-button ge-pill-button--tonal" style="--ge-h:40px">Generate</span><span class="ge-icon-button ge-icon-button--primary">{{i:add}}</span><span class="ge-assist-chip">{{i:image}}Imagine</span></div></div><div class="gx-k__layer" data-spark style="color:#fff">{{s:30}}</div><span class="gx-k__label"></span></div>`,
    build(v, tile) {
      const c = $(v, '[data-cloud]'), s = $(v, '[data-spark]');
      animate(tile, {
        duration: 1.3, hold: 0.4, poster: 0.75,
        update(t) {
          const p = clamp((t - 0.5) / 0.233);
          c.style.filter = p > 0 ? `blur(${(16 * p).toFixed(2)}px) brightness(${(1 - p).toFixed(3)})` : '';
          s.style.opacity = String(progress(t, 0.55, 0.7));
          s.style.transform = `translateY(${(40 - 60 * progress(t, 0.55, 1.3, 'settle')).toFixed(1)}px)`;
          lab(tile, p > 0 && p < 1 ? 'defocus 233 ms linear' : p >= 1 ? 'a bright element carries the eye' : 'cloud');
        },
      });
    },
  },
  {
    id: 'K5', name: 'blur-dissolve', origin: 's08 38.87–39.25', mode: 'lavender',
    spec: 'Outgoing blur 0 to 30 px with a fade over 380 ms (emphasizedAccel); incoming blur 16 to 0 and scale 1.04 to 1 over 110 ms, starting 60 ms in.',
    html: `<div class="gx-k" style="background:#E9F3FD"><div class="gx-k__layer" data-a><div class="ge-chat-bubble ge-chat-bubble--transcript" style="font-size:13px; line-height:18px; padding:12px 14px">What date is my flight?</div></div><div class="gx-k__layer" data-b><div class="ge-status-pill ge-status-pill--shimmer" style="--ge-h:46px"><span class="ge-status-pill__text" style="--ge-sweep:60%">Reviewing your request.</span></div></div><span class="gx-k__label" style="color:#444746"></span></div>`,
    build(v, tile) {
      const a = $(v, '[data-a]'), b = $(v, '[data-b]');
      animate(tile, {
        duration: 1.4, hold: 0.3, poster: 0.95,
        update(t) {
          const o = EASE.emphasizedAccel(clamp((t - 0.4) / 0.38));
          a.style.filter = o > 0 ? `blur(${(30 * o).toFixed(1)}px)` : ''; a.style.opacity = (1 - o).toFixed(3);
          const i = clamp((t - 0.46) / 0.11);
          b.style.opacity = i.toFixed(3); b.style.filter = i < 1 ? `blur(${(16 * (1 - i)).toFixed(1)}px)` : ''; b.style.transform = `scale(${lerp(1.04, 1, i).toFixed(4)})`;
          lab(tile, t < 0.4 ? 'transcript' : t < 0.78 ? 'blur dissolve' : 'status resolves');
        },
      });
    },
  },
  {
    id: 'K6', name: 'dip-to-white', origin: 's08 34.73–35.17', mode: 'lavender',
    spec: 'The surface brightens over 250 ms, cuts to near-white, and the new layer ghosts in over 170 ms.',
    html: `<div class="gx-k"><div class="gx-k__layer ge-aura--live" data-a></div><div class="gx-k__layer" data-b style="background:#FDFEFF"><p class="ge-greeting" style="margin:0; font-size:20px">Hi Jordan,<br>start talking to Mail</p></div><span class="gx-k__label" style="color:#444746"></span></div>`,
    build(v, tile) {
      const a = $(v, '[data-a]'), b = $(v, '[data-b]');
      animate(tile, {
        duration: 1.3, hold: 0.4, poster: 1.1,
        update(t) {
          const cut = t >= 0.65;
          a.style.filter = `brightness(${(1 + 0.35 * progress(t, 0.4, 0.65)).toFixed(3)}) saturate(${(1 - 0.6 * progress(t, 0.4, 0.65)).toFixed(3)})`;
          show(a, !cut); show(b, cut);
          $(b, 'p').style.opacity = progress(t, 0.65, 0.82).toFixed(3);
          lab(tile, t < 0.4 ? 'live surface' : !cut ? 'brighten 250 ms' : 'ghost in 170 ms');
        },
      });
    },
  },
  {
    id: 'K7', name: 'perspective-exit', origin: 's07 30.80–30.95', mode: 'light',
    spec: 'perspective(1600px) rotateY(9°) scale(.78) with blur 10 px and a fade in 150 ms on exitRecede, overlapping the next card by 50 ms.',
    html: `<div class="gx-k ge-mode-light" style="perspective:600px"><div class="gx-k__layer" data-a><div class="ge-prompt-card" style="--ge-w:200px; --ge-h:76px; --ge-fill:#ECF0F3; font-size:13px"><div class="ge-prompt-card__text">Ask anything</div></div></div><div class="gx-k__layer" data-b><div class="ge-image-card" style="--ge-aspect:4/3; --ge-hgt:110px; --ge-r:20px"><img loading="lazy" decoding="async" src="${IMG('aurora-lake')}" alt=""></div></div><span class="gx-k__label"></span></div>`,
    build(v, tile) {
      const a = $(v, '[data-a] > *'), b = $(v, '[data-b] > *');
      animate(tile, {
        duration: 1.2, hold: 0.4, poster: 0.53,
        update(t) {
          const e = EASE.exitRecede(clamp((t - 0.4) / 0.15));
          a.style.transform = `perspective(1600px) rotateY(${(9 * e).toFixed(2)}deg) scale(${lerp(1, 0.78, e).toFixed(4)})`;
          a.style.filter = e > 0 ? `blur(${(10 * e).toFixed(2)}px)` : ''; a.style.opacity = (1 - e).toFixed(3);
          const i = progress(t, 0.5, 0.65);
          b.style.opacity = i.toFixed(3);
          b.style.transform = `perspective(1600px) rotateY(${(-19 * (1 - progress(t, 0.5, 0.92, 'tiltSettle'))).toFixed(2)}deg)`;
          lab(tile, t < 0.4 ? 'card' : t < 0.55 ? 'recede 150 ms' : 'next card');
        },
      });
    },
  },
  {
    id: 'K8', name: 'tilt-settle', origin: 's08 30.93–31.33, 32.95–33.58, 35.0–35.93', mode: 'lavender',
    spec: 'rotateY −16…−19° (or rotateX +10°) with scale 1.15–1.22 settling flat over 420–900 ms on tiltSettle.',
    html: `<div class="gx-k" style="background:#fff"><div class="gx-k__layer"><div class="ge-image-card" style="--ge-aspect:4/3; --ge-hgt:110px; --ge-r:22px"><img loading="lazy" decoding="async" src="${IMG('aurora-forest')}" alt=""></div></div><span class="gx-k__label" style="color:#444746"></span></div>`,
    build(v, tile) {
      const c = $(v, '.ge-image-card');
      animate(tile, { duration: 0.9, hold: 0.8, update(t) { const e = progress(t, 0.1, 0.52, 'tiltSettle'); c.style.transform = `perspective(900px) rotateY(${(-19 * (1 - e)).toFixed(2)}deg) scale(${lerp(1.18, 1, e).toFixed(4)})`; lab(tile, 'rotateY −19° to 0 · 420 ms'); } });
    },
  },
  {
    id: 'K9', name: 'shape-match-cut', origin: 's08 31.27–31.40', mode: 'lavender',
    spec: 'An accelerating shrink (cubic-bezier(.4,0,1,1), 140 ms) while the corner radius collapses to 0, matching the next shot’s rectangle.',
    html: `<div class="gx-k" style="background:#fff"><div class="gx-k__layer" data-a><div class="ge-image-card" style="--ge-aspect:4/3; --ge-hgt:120px; --ge-r:24px"><img loading="lazy" decoding="async" src="${IMG('aurora-lake')}" alt=""></div></div><div class="gx-k__layer" data-b><div class="ge-device ge-device--light" style="--ge-w:72px"><div class="ge-device__screen" style="background:#000"><img loading="lazy" decoding="async" src="${IMG('aurora-lake')}" alt="" style="position:absolute; left:0; right:0; top:38%; width:100%; aspect-ratio:4/3; object-fit:cover"></div></div></div><span class="gx-k__label" style="color:#444746"></span></div>`,
    build(v, tile) {
      const a = $(v, '[data-a] .ge-image-card'), b = $(v, '[data-b]'), al = $(v, '[data-a]');
      const ease = E.cubicBezier(0.4, 0, 1, 1);
      animate(tile, {
        duration: 1.1, hold: 0.5, poster: 0.5,
        update(t) {
          const e = ease(clamp((t - 0.35) / 0.14)), cut = t >= 0.49;
          a.style.transform = `scale(${lerp(1, 0.44, e).toFixed(4)})`;
          a.style.setProperty('--ge-r', `${(24 * (1 - e)).toFixed(2)}px`);
          show(al, !cut); show(b, cut);
          lab(tile, cut ? 'next shot: the image inside a device' : t > 0.35 ? 'shrink 140 ms · radius to 0' : 'photo card');
        },
      });
    },
  },
  {
    id: 'K10', name: 'container-transform', origin: 's08 34.20–34.48', mode: 'lavender',
    spec: 'Field to full surface in 283 ms: height first (0–60%), width 20–100%; background crossfade at 50–70%; placeholder out by 30%; new label in from 50%.',
    html: `<div class="gx-k" style="background:#E0EAF4"><div class="gx-ct" style="position:absolute; left:50%; top:50%; translate:-50% -50%; overflow:hidden; display:grid; place-items:center"><div class="gx-ct__bg ge-aura--live" style="position:absolute; inset:0"></div><span class="gx-ct__ph" style="position:absolute; left:14px; top:50%; translate:0 -50%; font:400 13px/1 var(--ge-font-sans); color:#444746">Ask Mail</span><span class="gx-ct__new" style="position:relative; font:500 14px/1 var(--ge-font-sans); color:#1F1F1F">Voice</span></div><span class="gx-k__label" style="color:#444746"></span></div>`,
    build(v, tile) {
      const c = $(v, '.gx-ct'), bg = $(v, '.gx-ct__bg'), ph = $(v, '.gx-ct__ph'), nw = $(v, '.gx-ct__new');
      animate(tile, {
        duration: 1.0, hold: 0.6,
        update(t) {
          const p = clamp((t - 0.3) / 0.283);
          const hp = EASE.emphasizedDecel(clamp(p / 0.6)), wp = EASE.emphasizedDecel(clamp((p - 0.2) / 0.8));
          c.style.width = `${lerp(150, 280, wp).toFixed(1)}px`; c.style.height = `${lerp(32, 160, hp).toFixed(1)}px`;
          c.style.borderRadius = `${lerp(16, 0, hp).toFixed(1)}px`;
          c.style.background = '#fff';
          bg.style.opacity = clamp((p - 0.5) / 0.2).toFixed(3);
          ph.style.opacity = (1 - clamp(p / 0.3)).toFixed(3);
          nw.style.opacity = clamp((p - 0.5) / 0.5).toFixed(3);
          lab(tile, p <= 0 ? 'field' : p < 1 ? 'container transform 283 ms' : 'full surface');
        },
      });
    },
  },
  {
    id: 'K11', name: 'camera-rig', origin: 's01 · s03 · s04 · s05 · s07 · s08', mode: 'navy',
    spec: 'settle pull-back (1200 ms) · macro push ×1.77 to 3 with roll −1.3° to 0 (550 ms) · spring hop with parallax ×0.8/.95/1.05/1.25 · drift 2–3%/s. Never a bounce.',
    html: `<div class="gx-k ge-mode-navy"><div class="gx-k__layer" data-l="0.8"><div class="gx-row" style="gap:70px; opacity:.55">${pill(36, 36, '#14255C')}${pill(50, 24, '#14255C')}${pill(30, 30, '#14255C')}</div></div><div class="gx-k__layer" data-l="0.95"><div class="gx-row" style="gap:46px">${pill(44, 44, '#1A2F76')}${pill(70, 30, '#151419')}</div></div><div class="gx-k__layer" data-l="1.05"><div class="gx-row" style="gap:60px; transform:translateY(34px)">${pill(56, 28, '#17161B')}${pill(28, 28, '#1A2F76')}</div></div><div class="gx-k__layer" data-l="1.25"><span class="ge-icon-button is-hero" style="--ge-size:44px">{{s:18}}</span></div><span class="gx-k__label" style="color:#fff"></span></div>`,
    build(v, tile) {
      const layers = $$(v, '[data-l]');
      const rigs = ['settle pull-back', 'macro push + roll', 'spring hop · parallax', 'drift'];
      animate(tile, {
        duration: 6.4, hold: 0, poster: 0.9,
        update(t) {
          const i = Math.min(3, Math.floor(t / 1.6)), u = t - i * 1.6;
          layers.forEach((l) => {
            const f = +l.dataset.l;
            let s = 1, x = 0, r = 0;
            if (i === 0) s = lerp(1.15, 1, EASE.settleCamera(clamp(u / 1.2)));
            if (i === 1) { const e = progress(u, 0.1, 0.65, 'push'); s = lerp(1, 1.7, e); r = -1.3 * (1 - e); }
            if (i === 2) x = -60 * f * springStep(u - 0.1, 'cameraPan');
            if (i === 3) s = 1 + 0.025 * u;
            l.style.transform = `translateX(${x.toFixed(2)}px) scale(${(1 + (s - 1) * f).toFixed(4)}) rotate(${r.toFixed(3)}deg)`;
          });
          lab(tile, rigs[i]);
        },
      });
    },
  },
  {
    id: 'K12', name: 'staggered-reveal', origin: 's05 19.8 · s08 36.47', mode: 'night',
    spec: 'The stagger ladder: rows 33 ms (opacity .1 to 1, rise 9 px), words 50 ms and letters 68 ms (blur 10 to 0).',
    html: `<div class="gx-k" style="background:#000; color:#fff"><div class="gx-k__layer"><div class="gx-row" style="gap:22px; align-items:center"><div class="gx-k-rows"><i></i><i></i><i></i><i></i><i></i></div><div data-w style="font:400 14px/1.3 var(--ge-font-sans); width:80px"></div><div data-l style="font:400 20px/1 var(--ge-font-sans)"></div></div></div><span class="gx-k__label"></span></div>`,
    build(v, tile) {
      const rows = $$(v, '.gx-k-rows i');
      const w = E.createBlurReveal($(v, '[data-w]'), { text: 'Words at fifty ms', mode: 'word' });
      const l = E.createBlurReveal($(v, '[data-l]'), { text: 'Letters', mode: 'letter' });
      animate(tile, {
        duration: 1.1, hold: 0.8,
        update(t) {
          rows.forEach((r, i) => { const e = progress(t, 0.05 + i * 0.033, 0.3 + i * 0.033, 'rowReveal'); r.style.opacity = lerp(0.1, 1, e).toFixed(3); r.style.transform = `translateY(${(9 * (1 - e)).toFixed(2)}px)`; });
          w.setTime(t - 0.05); l.setTime(t - 0.05);
          lab(tile, '33 · 50 · 68 ms');
        },
      });
    },
  },
  {
    id: 'K13', name: 'chrome-dim', origin: 's07 28.13', mode: 'light',
    spec: 'Secondary chrome (header, footer) fades linearly toward 0 over 250 ms or more when the primary control gets intent.',
    html: `<div class="gx-k" style="background:#fff"><div data-c style="position:absolute; left:12px; right:12px; top:12px; height:10px; border-radius:5px; background:#E6E9EC"></div><div class="gx-k__layer"><span class="ge-mode-chip ge-edge-light" style="--ge-h:34px">{{i:search}}C Mode</span></div><div data-c style="position:absolute; left:0; right:0; bottom:0; height:26px; background:#F2F6F7"></div><span class="gx-k__label" style="top:auto; bottom:8px; color:#444746"></span></div>`,
    build(v, tile) {
      const cs = $$(v, '[data-c]'), chip = $(v, '.ge-mode-chip');
      animate(tile, {
        duration: 1.4, hold: 0.6, poster: 1.2,
        update(t) {
          const d = progress(t, 0.5, 0.8);
          cs.forEach((c) => { c.style.opacity = (1 - 0.8 * d).toFixed(3); });
          chip.style.setProperty('--ge-edge-intensity', progress(t, 0.45, 0.75).toFixed(3));
          chip.style.setProperty('--ge-edge-len', '230deg');
          chip.style.setProperty('--ge-edge-head', `${(200 - 90 * progress(t, 0.45, 1.0, 'push')).toFixed(1)}deg`);
          lab(tile, t < 0.45 ? 'rest' : 'intent: chrome dims');
        },
      });
    },
  },
  {
    id: 'K14', name: 'directional-smear', origin: 's02 icon parade · s06 22.05–22.48', mode: 'paper',
    spec: 'Blur only along the direction of motion, only on the moving part: the lower half slides in with an x-only smear (energy.js axisBlur) decaying over 170–250 ms.',
    html: `<div class="gx-k ge-mode-paper"><span class="gx-k__label"></span></div>`,
    build(v, tile) {
      const c = canvas($(v, '.gx-k'), 280, 160, { className: 'gx-canvas gx-abs' });
      const icon = gicon('cloud', 'low');
      animate(tile, {
        duration: 1.0, hold: 0.6, poster: 0.26,
        update(t) {
          const u = t - 0.2, s = u < 0 ? 0 : 16 * Math.exp(-u / 0.07);
          const x = u < 0 ? -60 : -60 * Math.exp(-u / 0.08);
          c.clear();
          icon.draw(c.g, { cx: 140, cy: 80, s: 0.96, parts: [{ dx: x, sx: s }] });
          lab(tile, u > 0 && u < 0.25 ? 'x-only smear decays' : 'clean');
        },
      });
    },
  },
  {
    id: 'K15', name: 'pointer-demo', origin: 's07 27.80–28.78', mode: 'light',
    spec: 'A scripted cursor sprite: the arrow becomes a hand in one frame when its tip crosses the control’s edge. Real interfaces use cursor: pointer.',
    html: `<div class="gx-k" style="background:#fff"><div class="gx-k__layer"><span class="ge-mode-chip" style="--ge-h:36px">{{i:search}}C Mode</span></div><span class="ge-cursor" aria-hidden="true"><svg class="ge-cursor__arrow" viewBox="0 0 18 22"><path d="M1 1 L1 17 L5.2 13.2 L8.2 20 L11 18.8 L8.1 12.2 L14 12.2 Z"/></svg><span class="ge-cursor__hand">{{i:pan_tool_alt}}</span></span><span class="gx-k__label" style="color:#444746"></span></div>`,
    build(v, tile) {
      const cur = $(v, '.ge-cursor'), chip = $(v, '.ge-mode-chip'), k = $(v, '.gx-k');
      animate(tile, {
        duration: 1.4, hold: 0.6, poster: 1.2,
        update(t) {
          const e = progress(t, 0.1, 1.0, 'emphasizedDecel');
          const x = lerp(230, 150, e), y = lerp(130, 78, e);
          E.setVars(cur, { '--ge-cursor-x': `${x.toFixed(1)}px`, '--ge-cursor-y': `${y.toFixed(1)}px` });
          const kb = k.getBoundingClientRect(), cb = chip.getBoundingClientRect(), z = kb.width / k.offsetWidth || 1;
          const inside = x >= (cb.left - kb.left) / z && x <= (cb.right - kb.left) / z && y >= (cb.top - kb.top) / z && y <= (cb.bottom - kb.top) / z;
          cur.classList.toggle('is-hand', inside);
          lab(tile, inside ? 'hand (one frame swap)' : 'arrow');
        },
      });
    },
  },
  {
    id: 'K16', name: 'glow-ignite', origin: 's05 20.37–20.92', mode: 'underglow',
    spec: '--glow 0 to 1 with a 150–200 ms ease-out, staggered 70 ms starting from the item nearest the light.',
    html: `<div class="gx-k ge-mode-underglow"><div class="gx-k__layer"><div class="gx-row" style="gap:8px; align-items:flex-end; transform:translateY(16px)">${[[26, 26], [30, 40], [36, 62], [44, 96], [52, 120]].map(([w, h]) => `<div class="ge-slab ge-slab--underglow ge-underlight" style="--ge-slab-w:${w}px; --ge-slab-h:${h}px; width:${w}px; height:${h}px; --ge-glow:0"></div>`).join('')}</div></div><span class="gx-k__label" style="color:#EBECF5"></span></div>`,
    build(v, tile) {
      const s = $$(v, '.ge-slab');
      animate(tile, { duration: 0.9, hold: 0.9, update(t) { s.forEach((el, i) => el.style.setProperty('--ge-glow', progress(t, 0.2 + (s.length - 1 - i) * 0.07, 0.38 + (s.length - 1 - i) * 0.07, 'emphasizedDecel').toFixed(3))); lab(tile, '70 ms right to left'); } });
    },
  },
  {
    id: 'K17', name: 'hue-drift', origin: 's04 · s08', mode: 'ember',
    spec: 'A slow background hue rotation per shot: about 1 s red to violet in ember mode, restarting at every cut; seconds-long sky to lavender in voice mode.',
    html: `<div class="gx-k" style="background:#000"><span class="gx-k__label" style="color:#fff"></span></div>`,
    build(v, tile) {
      const host = $(v, '.gx-k');
      const c = canvas(host, 280, 160, { className: 'gx-canvas gx-abs' });
      const hs = E.createHalftoneSparkle(c.g, { width: 280, height: 160, pitch: 14, hole: { x: 140, y: 80, r: 50, dark: 0.5 } });
      animate(tile, { duration: 3.0, hold: 0, poster: 0.8, update(t) { const u = mod(t, 1.0); c.clear('#000'); hs.render(u); lab(tile, `shot ${Math.floor(t) + 1} · drift restarts at the cut`); } });
    },
  },
];
