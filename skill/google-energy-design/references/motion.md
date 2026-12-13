# Motion

Energy motion is measured, metronomic and exponential: things enter already moving, settle with tau 150-330 ms, and accelerate into exits. Cameras and layout never overshoot; shapes may. All numbers come from the 60 fps source (t = frame / 60).

## 1. Curves

Five canonical curves cover almost everything. In JS: `EASE.<name>` (with `.css` and `.duration`), `progress(t, t0, t1, '<name>')`. In CSS: `var(--ge-ease-<kebab-name>)` and `var(--ge-dur-<kebab-name>)`.

| Curve | Bezier | Duration | Use |
|---|---|---|---|
| `settle` | (0.12, 0.5, 0.35, 1) | 930 ms | Objects arriving at rest: ring scale/spin, end mark, card settles |
| `settleCamera` | (0.21, 0.84, 0.48, 0.96) | 1200 ms | Camera pull-backs, image card scale 0.82 -> 1 (cut at ~0.97) |
| `emphasizedDecel` | (0.05, 0.7, 0.1, 1) | 500 ms | UI arrivals: sources card rise, push-ups, chips |
| `push` | (0.2, 1, 0.5, 0.9) | 550 ms | Macro push-ins, hover arc rotation |
| `accelerateIntoCut` | (0.55, 0, 0.9, 0.45) | 333 ms | Exits that end on a hard cut |

Named aliases for set pieces (same API): `arrive` (.08,.95,.6,1 · 870 ms, hero glyph grow), `expoOutLong` (.1,.8,.05,1 · 2500 ms, hero group slide), `lightSweep` (.25,.9,.55,1 · 1417 ms, aurora), `lift` (.1,1,1,1 · 400 ms, search lift), `pop` (.2,1,.9,1 · 170 ms, send button), `slideUp` (.3,1,.8,1 · 133 ms), `emphasizedAccel` (.3,0,.8,.15 · 380 ms, blur-dissolve out), `sheet` (.1,.1,0,1 · 450 ms), `blurReveal` (.2,0,0,1 · 450 ms), `rowReveal` (.45,0,.55,1 · 250 ms), `cometSweep` (.1,.6,.2,.8 · 720 ms), `cometDraw` (.3,.4,.4,.8 · 550 ms, lasso), `lineupSettle` (.05,.2,.1,1 · 1100 ms), `dollyIn` (0,.2,.3,1 · 800 ms), `blobStretch` (.2,.1,.05,1 · 333 ms), `collapse` (.55,0,1,.45 · 170 ms), `exitRecede` (.6,0,1,1 · 150 ms), `tiltSettle` (.2,0,0,1 · 420 ms), `pillWiden` (.7,0,.15,1.05 · 450 ms, the only bezier with overshoot: a shape), `linear`.

**Component curves.** Some components carry their own measured bezier (task card push-in `[.25,.6,.4,1]` ~450 ms, checklist card entrance `[.15,.8,1,1]` 317 ms, keyboard `[.1,.9,.2,1]` 250 ms, shape match cut `[.4,0,1,1]` 140 ms, spark toss `[.15,.75,.3,1]` / `[.6,0,.9,.4]`). Pass them as arrays (`progress(t, a, b, [.25, .6, .4, 1])`); they are as canonical as the named curves. The rule is "no invented curves", not "no arrays".

`cameraPanMeasured` (1150 ms) is the film's measured camera pan as an exact monotone curve through 19 samples (`CAMERA_PAN_SAMPLES`): use `EASE.cameraPanMeasured(p)` or its `.css` (`linear()` with 31 points). Its tuple in `EASING_TOKENS` is only the best no-overshoot bezier fit (rms 0.037) and exists so every token has the same shape; do not use the tuple when accuracy matters. `SPRING.cameraPan` lags it by 30-60 ms mid-move.

### Measured curves

When you have per-frame measurements (a position, a size, an RGB triple), do not approximate them with keyframes and a bezier: keyframes kink at every sample and Catmull-Rom splines overshoot. Use `monotoneCurve([[t, v], ...], { extrapolate: 'hold' | 'linear' })` (Fritsch-Carlson: through every sample, never overshooting; values may be arrays for one curve per channel; a repeated t is a hard step). `linearCSS(f, samples)` turns any easing function into a CSS `linear()` string for live pages.

```js
import { monotoneCurve } from './assets/energy.js';
const scale = monotoneCurve([[0, 0.82], [0.1, 0.9], [0.25, 0.97], [0.45, 1]]);
el.style.scale = scale(t);
```

## 2. Springs

Closed-form damped springs (`springStep(t, spec)` returns 0 -> 1; `springTo(t, t0, from, to, spec)`; CSS export `--ge-spring-<name>` as `linear(...)` with `--ge-spring-<name>-duration`).

| Spring | omega (rad/s) | zeta | Use |
|---|---|---|---|
| `cameraPan` | 12 | 1.1 (+50 ms delay) | Camera hops between heroes; never overshoots |
| `heroGrow` | 8.6 | 0.95 | Focused control grows x1.48 (t50 233 ms, t90 500 ms) |
| `heroShrink` | 20 | 1.4 | Previous hero shrinks (90% in 350 ms), faster than the grow |
| `shapeStretch` | 22 | 0.57 | Pill width / blob pulse, ~11% overshoot, peak at ~142 ms |
| `bubbleDrift` | 6.3 | 1 | Gentle position drift |

Rule: **cameras and layout: zeta >= 1, no overshoot. Shape stretch: may overshoot** (zeta 0.57). Height eases with no overshoot while width springs.

## 3. Cadences

| Event | Value | Token |
|---|---|---|
| Typed character (AI or demo typing) | 50 ms | `--ge-cadence-type-char` |
| User word (transcript bubble) | 150 ms (+-30), instant pop | `--ge-cadence-type-word-user`, `createWordPop` `.15` |
| AI word (answer bubble) | 110 ms, instant pop (measured: no fade) | `--ge-cadence-type-word-ai`, `createWordPop` `.11` |
| AI display line (headline, greeting) | blur reveal: words 50 ms stagger / 350 ms each, letters 68 / 450 (section 4) | `createBlurReveal` |
| Status dots `.` `..` `...` | 200 ms | `--ge-cadence-status-dot`, `statusDots(t)` |
| Status message hold | 450-520 ms (480) | `--ge-cadence-status-hold` |
| Avatar carousel step | 300 ms | `--ge-cadence-avatar-step`, `avatarCarousel(t)` |
| Percent tick | 62-77 ms (70), never slower: 14 -> 100 % = 6.0 s, 0 -> 100 % = 7.0 s | `--ge-cadence-counter-tick`, `counterValue(t)`; milestones: `components.md` E6 |
| Rim comet lap | 1050 ms, linear, clockwise | `--ge-cadence-rim-comet-period` |
| Caret | solid while typing + 500 ms, then 530 on / 530 off | `caretOn(t, lastKey)` |
| Listening dots | 600 ms loop, 150 ms stagger, 0.3 -> 1 | `listeningDots(t)` |
| Morph loader | 100 ms per morph, +40 deg, idle 20-26 deg/s | `morphLoaderAt` (`spin`: deg/s, measured `[[t, deg], ...]` keyframes, or `(t) => deg`) |
| Parade holds | 550, 433, 317, 217, 183, 167, 133, 117, 83, 83 ms (x~0.8 per cut), then 12 fps strobe (83 ms) | - |

## 4. Stagger ladder

| Unit | Stagger | Each | Notes |
|---|---|---|---|
| Letters | 68 ms | 450 ms | Lines of <= 3 words; blur 10 -> 0, opacity 0 -> 1 |
| Words | 50 ms | 350 ms | Sentences; +70-100 ms per line break |
| Rows | 33 ms | 250 ms | `rowReveal`, opacity .1 -> 1, rise 9 px |
| Glow ignite | 70 ms | 150-200 ms | From the item nearest the light |
| Grid columns / hue steps | 67 ms | - | Ripples, centre-out wipes |

## 5. Transitions

| Transition | Recipe |
|---|---|
| Cut on motion | Hard cut on a frame boundary while the outgoing move still accelerates; the incoming shot starts mid-curve (exp settle tau 150-330 ms) |
| Colour-wash cut | 3 frames (~50 ms): outgoing frame 50% covered, then 75%, then the new shot |
| Additive flash | `#2E4FBE`, `plus-lighter`, 1 -> 0 linear over 167 ms (`flashAlpha`) |
| Defocus out | blur 0 -> 16 px and brightness 1 -> 0, linear, 233 ms |
| Blur dissolve | out 0 -> 30 px + fade, 380 ms `emphasizedAccel`; in 16 -> 0 px, scale 1.04 -> 1, 100-120 ms starting 60 ms in |
| Dip to white | brighten 250 ms, cut, ghost in 170 ms |
| Perspective exit | rotateY 9 deg, scale .78, blur 10 px, fade, 150 ms `exitRecede` |
| Tilt settle | rotateY -16...-19 deg + scale 1.15-1.22 -> flat, 420-900 ms `tiltSettle` |
| Shape match cut | shrink `cubic-bezier(.4,0,1,1)` 140 ms while the radius collapses to the next rect |
| Container transform | 283 ms: height first (0-60%), width 20-100%, background crossfade 50-70% |
| Glyph -> ring morph | 6 frames (100 ms) at peak velocity, back-loaded growth, blur rises to 2 px on the last frame, hue order flips (`cMarkMorph`, measured table `CMARK_MORPH_FRAMES`) |
| Directional smear | blur along one axis only, on the moving part, decaying 170-250 ms: `axisBlur(src, sx, sy)` / `drawAxisBlur(ctx, src, x, y, w, h, sx, sy)` on canvas (exact 2:1 halvings, one axis only), `feGaussianBlur stdDeviation="x 0"` in SVG |

Camera rig: pull-back `settleCamera` 1200 ms; macro push x1.77 -> x3 with roll -1.3 -> 0 deg on `push` 550 ms; spring hop `cameraPan` with 3-4 parallax layers (x0.8 / 0.95 / 1.05 / 1.25, far layers 6-10% darker), no idle float; drift 2-3% scale per second; exits `accelerateIntoCut` +10-21%.

## 6. Time-driven, deterministic animation with energy.js

Write every animated view as a **pure function of one time value**. This gives scrubbing, `?t=` screenshots, identical frames on reload and trivial reduced-motion handling.

```js
import { progress, keyframes, springStep, edgeLightAt, applyEdgeLight, createWordPop } from './assets/energy.js';

const words = createWordPop(bubble, { text: 'Your trip is set for March 15 to 22.', cadence: 0.11 });

function render(t) {                                   // t = seconds since the state began
  card.style.scale = 0.8 + 0.2 * progress(t, 0, 0.45, 'emphasizedDecel');
  applyEdgeLight(card, edgeLightAt(t - 0.1));          // sweep -> retract -> rim fade, then unlit
  words.setTime(t - 0.6);                              // AI words at 110 ms
  pill.style.width = `${200 + 160 * springStep(t - 1.2, 'shapeStretch')}px`; // shape may overshoot
  sheet.style.translate = `0 ${keyframes(t, [[2, 90], [2.45, 0, 'sheet']])}px`;
}

const q = new URLSearchParams(location.search);
const fixed = q.has('t') ? +q.get('t') : null;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const t0 = performance.now();
if (fixed !== null || reduce) render(fixed ?? 99);      // frozen frame / end state
else (function loop() { render((performance.now() - t0) / 1000); requestAnimationFrame(loop); })();
```

Rules:

- No `Math.random`, `Date.now()` or accumulated state inside `render`; use `hash`, `rng(seed)`, `noise1/2`, `fbm2` for variation.
- `keyframes(t, [[time, value, ease?], ...])`: the ease on entry i shapes the segment that ends at i; `'hold'` makes a hard cut. Values may be numbers, arrays, objects or colours (mixed in OKLab).
- State machines (idle / working / done) are expressed as start times: `render` derives the state from `t - tWorkStart`. Swap text and glyphs on the frame the state changes; never tween a status word.
- Canvas primitives (`createComet`, `createAurora`, `createHalftone*`, `drawCMark`, `drawConicRing`) never clear; call `clearRect` first. Size canvases to CSS px x `devicePixelRatio` and `setTransform(dpr, 0, 0, dpr, 0, 0)`.
- Prefer driving `@property` custom properties (`--ge-edge-head`, `--ge-comet-head`, `--ge-glow`, `--ge-cmark-angle`, `--ge-sweep`, `--ge-progress`) from JS over CSS transitions. The `.ge-anim-comet / -cmark / -caret / -shimmer / -edge` classes are a shortcut for static docs pages only and are disabled under reduced motion.
- Reduced motion: a scripted flow renders its final state (done, answered; not a frozen mid-task frame); an interactive surface keeps its control usable (idle prompt) and swaps states instantly when the user acts. Keep state changes (text, a static 2 px rim while working) but drop travel, orbit, drift and parallax; a voice indicator shows one static frame.
- Support both clocks with one function: `render(fixedT ?? (performance.now() - t0) / 1000)` where `fixedT` comes from `?t=`; the clock read stays outside `render`.
- Inside a stage harness (1920 x 1080, `update(t)` in true video time), components measured in film px need `zoom: 2` on a wrapper.
- Frozen times compared against video: snap to the frame grid, `t = Math.round(t * 60) / 60`.
- Rendering gotchas that make frames depend on history (`will-change`, `visibility: visible`, GPU blur, blend modes in clipped containers, screenshot timing): `pitfalls.md`.

## 7. User input, live events and multi-section pages

`render(t)` stays pure when user events are data, not style changes.

```js
const log = [];                                  // [{type, t, ...}] in page seconds, appended by handlers only
const DEMO = [{ type: 'key', t: 0.6, ch: 'A' }, /* ... */ { type: 'submit', t: 3.65 }, { type: 'done', t: 7.25 }];
const clock = () => (performance.now() - t0) / 1000;
input.addEventListener('keydown', (e) => { if (e.key === 'Enter') log.push({ type: 'submit', t: clock() }); });
input.addEventListener('input', () => log.push({ type: 'key', t: clock(), value: input.value }));
function render(t) {
  const events = fixedT !== null ? DEMO : log;   // ?t= replays the script, so screenshots stay deterministic
  const submit = events.findLast((e) => e.type === 'submit' && e.t <= t);
  const state = !submit ? 'idle' : t < submit.t + GEN ? 'working' : 'done';
  // everything else from t - submit.t, key times, etc.
}
```

- **Events become start times.** Handlers only append to the log (key, submit, stop, new); `render` derives the state and every local time from it. A demo is the same log scripted; on a live page it plays until the user types, then the user's log takes over.
- **Accent trail on a real `<input>`.** `createTypewriter` writes its own spans and cannot drive an input. Keep the input for editing, focus and the caret (`color: transparent; caret-color: var(--ge-caret)`) and draw the text in an `aria-hidden` mirror on top with the same font, size and padding: glyph `i` gets `mixOklab(accent(t), ink, ease(clamp((t - keyT[i]) / 0.42)))`, where `keyT[i]` is the time that glyph was typed and `accent(t)` drifts `#A34856 -> #944B9D` over the typing.
- **Pill widening** (3.6 H empty -> 4.6 H typed, symmetric about the centre): measure the text in a hidden mirror span with `width: max-content` (`.ge-prompt-pill__text` is `flex: 1` with an ellipsis, so it reports its slot, not its text), then `width = clamp(3.6 H, lead + text + trail, maxWidth)`, centred; derive it in `render`, never with a CSS transition.
- **Several sections, several clocks.** Each section renders from its own local time. Live: its `t0` is the first frame its `IntersectionObserver` reports it at least 50% visible; until then it shows its idle state. Frozen: `?t=` drives the first section and later sections use documented offsets (`answer t = t - 10`) or their own parameter (`?t2=`).
- **Dark to light on scroll** is a family change: a hard edge between the sections (no gradient band, no fade of the page background), and the light section's first light (edge-light sweep, word reveal) starts as it enters, so the change still reads as a cut on motion.
- **Ready signal.** After `document.fonts.ready` and the first `render`, set `document.documentElement.dataset.ready = '1'` (the starters do). Screenshot after `html[data-ready]` plus two `requestAnimationFrame`s; with `?t=` the page renders once, so nothing changes after that.
