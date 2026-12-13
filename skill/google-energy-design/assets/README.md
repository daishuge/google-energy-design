# Energy assets

The reusable kit of the Google Energy Design skill: tokens, CSS, two dependency-free ES modules
(`energy.js`, and the optional `energy-fx.js` which imports it), the C mark and self-hosted fonts. Plain HTML + CSS + vanilla ES
modules; no build step, no network. Assets version 0.2.0 (`VERSION` in energy.js).
Copy this folder next to your page and link it relatively (`assets/...`); the starters in `../examples/`
link `../assets/` only because they sit beside it.

Unofficial study; not affiliated with Google. Everything here is MIT except `fonts/` (SIL OFL 1.1)
and `icons/` (Material Symbols Rounded, Apache-2.0).

## Files

| File | What it is |
|---|---|
| `tokens.json` | All measured tokens (colour tiers, nine mode palettes, gradients, glows, radii, spacing, type, motion, blur, textures) with provenance. Cleaned copy of `analysis/tokens.json` plus `color.cmark`. Colours are BT.709-true (`$meta.colorSpace`; BT.601-sampled analysis values were converted with `tools/fix709.py` in the source repo; never run that tool on these values again). |
| `energy.css` | Every token as a `--ge-*` custom property (generated block, `python tools/tokens-to-css.py`), nine `.ge-mode-*` surface classes, `.ge-type-*` roles, light primitives and catalogue components. |
| `energy-fonts.css` | `@font-face` for Google Sans Flex (latin + latin-ext, wght 300-800, opsz 6-144, ROND 0-100). |
| `fonts/` | `GoogleSansFlex-latin.lite.woff2`, `GoogleSansFlex-latin-ext.lite.woff2`, `OFL.txt`. |
| `energy.js` | Motion math, colour, hue wheel, deterministic drawing primitives, the C mark. |
| `energy-fx.js` | Optional film-grade light primitives (under-light texture, wide-card edge light, colour fields, gradient icons, dp device, WebGL stadium light, measured comet section). Imports `./energy.js`; keep both files together. Guide: `../references/fx.md`. |
| `c-mark.svg` | Static C mark at rest (232 px, wedge-approximated conic clipped to the crisp silhouette). |
| `c-mark-mask.svg` | C silhouette used as the CSS mask of `.ge-cmark`. |
| `icons/` | About 140 Material Symbols Rounded SVGs (list the folder) (Apache-2.0). The installed skill has no fetch tool; see `icons/README.md` for adding one by hand. |

Load order on a page:

```html
<link rel="icon" href="assets/c-mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="assets/energy-fonts.css">
<link rel="stylesheet" href="assets/energy.css">
<script type="module" src="app.js"></script>   <!-- external module: CSP script-src 'self' safe -->
```

```js
// app.js
import { EASE, drawCMark, loadIcon } from './assets/energy.js';
import { underlightTexture } from './assets/energy-fx.js';   // optional
```

## Hard rules baked into the kit

- The logo is the **C mark** (C for Cameron): one continuous hue wheel, crisp silhouette, the
  magenta/violet bridge parked in the opening (52-128deg), hue rising clockwise with no flat
  plateaus (flat red/yellow/green/blue arcs would read as Google's G); spinning the conic reveals the full wheel. Use it wherever a brand glyph would appear.
- The AI glyph is the **spark** (`sparkSVG`): six rounded tips, never a 4-point star, never conic-filled.
- Three colour tiers, never mixed inside one effect: `SPECTRUM` (opaque fills), `SPECTRUM_LIGHT`
  (light on black, additive), `EDGE_LIGHT_SOURCE` (light on white, 45-70% behind opaque fills).
- Cameras and layout never overshoot; shapes may (`SPRING.shapeStretch`).
- Glow radii are component-local: set `--ge-short` to the control's short side.

## energy.js API

Time is in seconds (local to the effect unless noted). Angles are degrees; conic angles use CSS
convention (0 = 12 o'clock, clockwise). Canvas factories expect a context whose transform maps stage
px to device px (stage.js `ctx.canvas()` does this). `render()` never clears.

### Math, easing, springs, noise

| Export | Signature | Purpose |
|---|---|---|
| `clamp` | `(x, a=0, b=1) => number` | Clamp. |
| `lerp` / `invLerp` | `(a, b, t)` / `(a, b, x)` | Linear interpolation and its inverse. |
| `smoothstep` | `(e0, e1, x) => 0..1` | Hermite step, clamped. |
| `mod`, `rad`, `bell`, `expDecay` | `(x, m)`, `(deg)`, `(p)`, `(t, tau)` | Positive modulo; degrees to radians; sin² bell 0-1-0; `1 - e^(-t/tau)`. |
| `mix` | `(a, b, t)` | Numbers, arrays, objects, colour strings (OKLab). |
| `cubicBezier` | `(x1, y1, x2, y2) => f(p)` | CSS-identical bezier; `f.css`, `f.points`. |
| `EASING_TOKENS` | `{name: [x1, y1, x2, y2, ms]}` | Raw easing tokens. `cameraPanMeasured` is only an approximate bezier fit; use `EASE.cameraPanMeasured`. |
| `CANONICAL_EASINGS` | `['settle','settleCamera','emphasizedDecel','push','accelerateIntoCut']` | The five canonical curves. |
| `EASE` | `{name: f(p)}` incl. `linear` | Evaluators for every token (aliases: arrive, expoOutLong, lightSweep, lift, pop, slideUp, emphasizedAccel, sheet, blurReveal, rowReveal, cometSweep, cometDraw, lineupSettle, dollyIn, blobStretch, collapse, exitRecede, tiltSettle, pillWiden). |
| `EASE_DURATION` | `{name: seconds}` | Measured durations. |
| `CAMERA_PAN_SAMPLES` | `[[t, p], ...]` (19) | Measured camera pan progress 0-1.15 s; `EASE.cameraPanMeasured` is the exact monotone curve through it (`.css` = `linear()`). |
| `monotoneCurve` | `(samples, {extrapolate:'hold'\|'linear'}?) => f(t)` | Fritsch-Carlson curve through measured `[t, value]` samples (numbers or arrays), never overshoots; duplicate t = hard step; `f.domain`. |
| `linearCSS` | `(f, samples=24) => 'linear(...)'` | CSS `linear()` from any easing function. |
| `linear` | `(p) => p` | Identity ease. |
| `resolveEase` | `(name \| fn \| [4] \| 'hold') => f` | Ease resolver used everywhere. |
| `progress` | `(t, t0, t1, ease?) => 0..1` | Eased, clamped progress through a window. |
| `keyframes` | `(t, [[time, value, ease?], ...])` | Interpolate numbers/arrays/colours/objects; the ease on entry i shapes the segment ending at i; `'hold'` = hard cut. |
| `SPRING` | `{cameraPan, heroGrow, heroShrink, shapeStretch, bubbleDrift}` | `{omega, zeta, delay}` presets. |
| `springStep` | `(t, spec \| name) => number` | Closed-form damped spring 0 -> 1 (supports `v0`, `delay`). |
| `spring` | `(spec) => f(t)` | Bound evaluator. |
| `springTo` | `(t, t0, from, to, spec)` | Spring between values released at t0. |
| `springLinearCSS` | `(spec, duration=1.1, samples=24) => 'linear(...)'` | CSS export for live pages. |
| `hash`, `hash2`, `rng` | `(n, seed)`, `(i, j, seed)`, `(seed) => () => 0..1` | Deterministic randomness. |
| `noise1`, `noise2`, `fbm2` | `(x, seed)`, `(x, y, seed)`, `(x, y, octaves=3, seed)` | Smooth value noise, 0..1. |

### Colour and hue wheel

| Export | Signature | Purpose |
|---|---|---|
| `parseColor` / `toHex` / `withAlpha` | `(c) => [r,g,b,a]` / `([r,g,b,a]) => hex` / `(c, a) => rgba()` | Colour I/O. |
| `toOklab` / `fromOklab` / `oklch` | `(c)` / `([L,a,b,alpha])` / `(L, C, H, alpha?)` | OKLab conversions. |
| `mixOklab` (= `mixColor`) | `(a, b, t) => hex` | Perceptual mix, never through grey. |
| `sampleStops` | `([[pos, colour], ...], x) => hex` | Sample any stop table. |
| `SPECTRUM`, `SPECTRUM_SATELLITE`, `SPECTRUM_LIGHT`, `EDGE_LIGHT_SOURCE` | objects | The colour tiers. |
| `CONIC_STOPS` | `{ring, cmark, edge, night}` | Conic stop tables (CSS degrees). |
| `spectrum` | `(angleDeg, {plateau=50}?) => hex` | Continuous wheel; plateau centres blue 0, green 90, yellow 180, red 270; bridges between. |
| `spectrumStops` | `({plateau}?) => [[deg, hex]]` | Stop table behind `spectrum`. |
| `conicGradientCSS` | `({from, stops, direction, at, step, plateau}?) => string` | CSS conic string; `stops` = `'ring' \| 'cmark' \| 'edge' \| 'night' \| 'wheel' \| table`. |
| `conicCanvasGradient` | `(ctx, cx, cy, fromDeg, stops, {mirror}?)` | Canvas conic with CSS angle conventions. |

### Paths

| Export | Signature | Purpose |
|---|---|---|
| `PathSampler` | `new PathSampler(points, closed=true)`; `.length`, `.center`, `.pointAt(s)`, `.toPath2D()`, `.toSVG()` | Arc-length lookup. `pointAt` returns `{x, y, angle, nx, ny}`. |
| `pillPath` | `(cx, cy, w, h, {step}?)` | Stadium, clockwise, arc 0 at the bottom-right tangent (s01 parameterisation). |
| `roundedRectPath` | `(x, y, w, h, r, {step, start:'top-left'\|'bottom-right'}?)` | Rounded rect, clockwise. |
| `ellipsePath` | `(cx, cy, rx, ry, {rotation, startDeg, ccw, step}?)` | Ellipse (lasso). |
| `polylinePath` | `(points, closed=false)` | Explicit points. |
| `svgPathSampler` | `(d, {step, closed}?)` | Sample SVG path data (browser only). |
| `ctxScale` | `(ctx) => number` | Device px per stage px of a context. |
| `axisBlur` | `(src, sx, sy, {quality:'high'\|'mipmap'\|'low', target}?) => {canvas, ex, ey, width, height}` | One-axis smear by resampling (sigma about s source px, padded by ceil(3s)); `'high'` = exact 2:1 halvings. Without `target` the result lives in a shared buffer. |
| `drawAxisBlur` | `(ctx, src, x, y, w, h, sx, sy, o?)` | Draw `src` into a rect with the smear given in destination px. |

### Drawing primitives (deterministic in t)

| Export | Signature | Purpose |
|---|---|---|
| `createAurora` | `(ctx, {width, height, xFrom=4099, xTo=-205, duration=1.417, ease, falloff=215, envelope, blur=20, stops, composite}?) => {render(t, {opacity, x}?)}` | B1 spectral aurora, a one-shot intro; t = 0 at video 0.083 s. `xFrom`/`xTo`/`falloff`/`blur` are px on a 1920 x 1080 stage: scale them to your canvas. `AURORA_STOPS` exported. |
| `createComet` | `(ctx, {path, model:'conic'\|'trail', trail, conic, center, colorAt, glowAt, core=4, tipWidth=1, taper=150, fade=60, halo, flare, wash, shape, composite='lighter', profile, step}) => {render({head, length \| tail, alpha, from})}` | A1/A4/I1 comet stroke: core + halo + outward flare + inner wash. `colorAt(arc, f)` / `glowAt` return a colour or `[r,g,b]`; `core <= 0.3` skips the core (pure glow); `shape: null` drops the inside/outside split. `COMET_NIGHT_TRAIL`, `COMET_LASSO_TRAIL`, `COMET_NEUTRAL_TRAIL` exported. |
| `edgeLightAt` | `(t, {from, laps=1.13, duration=0.72, ease, tailLag=0.5, retract=0.16, rimHold, rimFade=0.45}?) => {head, len, intensity, rim}` | A2 sweep -> retract -> rim state. |
| `applyEdgeLight` | `(el, state)` | Writes `--ge-edge-head/len/intensity/rim` for `.ge-edge-light`. |
| `createHalftoneSparkle` | `(ctx, {width, height, pitch=22.5, span, valley, lo, hi, octaves, warpAmp, warpLen, fieldScale, fieldSpeed, hole: {x, y, r, sx, inner}, shadow: {scale, lo, hi, speed}, colors, drift=1, bottomTint, bottomRamp, bands, gain, seed}?) => {render(t, {drift, gain, offsetX, offsetY, scale, color, tint}?)}` | B2 ember halftone with hue drift and gain ramp. |
| `createHalftoneDots` | `(ctx, {width, height, dx=19, dy=8, maxR=3.2, color, hueDrift, drift, edge=0.6, hole, warp, field:'ribbon', regions, regionSoft, seed}?) => {render(t, {gain, offsetX, offsetY, scale, regions, color}?)}` | B3 teal staggered dot ribbons; with `regions` the edge fade and hole default off. |
| `keylines` | `(rects, {sides='ltr', baseline}?) => {v, h}` | B4 line positions (crisp 0.5 px snapped). |
| `drawKeylines` | `(ctx, rects, {width, height, color, hColor, sides, baseline, alpha}?)` | Canvas keylines. |
| `keylineSVG` | `(rects, opts?) => string` | SVG keylines (class `ge-keyline-grid`). |
| `rectsInStage` | `(els, stageRoot) => rects` | Element boxes in stage px. |
| `caretOn` | `(t, lastKey, {hold=0.5, on=0.53, off=0.53}?) => 0 \| 1` | C4 caret rule. |
| `createTypewriter` | `(el, {text, cadence=0.05, decay=0.42, accent, ink, ease, caret=true, caretHold=0.5, caretBlink:{on, off}, epsilon=0.001, stopAt}) => {setTime(t), count(t), duration, spans, caret}` | C5 typing with accent trail. |
| `createBlurReveal` | `(el, {text, mode:'letter'\|'word', stagger, duration, lineGap, blur=10, fromOpacity, rise, ease, ink, timing, ghost, display, inkLag, lineRise}) => {setTime(t), units, lines, starts, durations, duration}` | G3 letter (68 ms / 450 ms) and word (50 ms / 350 ms) reveals, optional ink keys. Units are inline spans (rise via `top`); `display: 'inline-block'` = old mode. `timing`: `[[start, dur], ...]` or a function. |
| `createWordPop` | `(el, {text, cadence=0.15, jitter, seed, words:[[text, t], ...], anchor:'right', epsilon}) => {setTime(t), times, spans, duration}` | User/AI word-by-word pop (no tween). |
| `waveGlyphHeights` | `(t, {base, hz=7, amount=0.2, seed}?) => number[]` | C7 bar jitter. |
| `createVoiceTrack` | `(ctx, {x, y, width, height, pitch=27.5, speed=270, playhead=0.81, seeds=[0.088, 0.913], seedGrow, voiceStart, scrollStart, amplitude, fade, fronts, preLight, barWidth=25, barStops, dashColors, dotColors}) => {render(t)}` | C6 dotted track -> dashes -> gradient bars, scrolling; measured fronts and pre-light (`VOICE_TRACK_FRONTS`, `VOICE_BAR_STOPS`; `fronts: null` / `preLight: null` = off). **Film px**: dot r 6, dash 24 x 12-19 are fixed; on a web page use a context scaled by 0.5. Tallest bar = 0.45 x `height`. A cell's level is set when it crosses the playhead at `scrollStart + (i * pitch + pitch / 2 - width * playhead) / speed`, on the clock passed to `render` (add your offset if you render `t - t0`); `amplitude` < 0.12 = dot, < 0.3 = dash, else bar; restores `globalAlpha` to 1. |
| `counterValue` / `createCounter` | `(t, {from, to, tick=0.07})` / `(el, {..., format}) => {setTime(t)}` | E6 hard-swap counter. |
| `flashAlpha` | `(t, duration=0.167)` | A7 additive flash opacity. |
| `listeningDots` / `statusDots` | `(t) => [3]` / `(t, tick=0.2) => '.'..'...'` | E7 dots; status ellipsis. |
| `avatarCarousel` | `(t, {step=0.3, fade=0.06}?) => {index, phase, enter}` | E2 timing. |
| `SHAPE_COEFFS`, `SHAPES` | objects | cookie, roundedSquare, pebble, clover, circle (+ squircle, stadium). |
| `shapeRadii` | `(shape, {samples, aspect, n}?) => Float64Array` | Polar radius samples. |
| `shapePath` | `(shape, {cx, cy, radius, rotation, samples, aspect}?) => d` | SVG path of a shape. |
| `morphShapePath` | `(a, b, p, opts?) => d` | Any-to-any shape morph. |
| `morphLoaderAt` | `(t, [[time, shape], ...], {morph=0.1, spin=22, kick=40}?) => {from, to, p, rotation}` | E3 loader state; `spin` also `[[t, deg], ...]` (monotone total rotation, no kick) or `(t) => deg`. Clover `a8` is -0.02 (sharp notches). |
| `drawConicRing` | `(ctx, {cx, cy, outer, inner, angle, stops, mirror, alpha})` | J4 ring. |
| `ORBIT_PARTICLES` / `ORBIT_TIMING` / `orbitParticles` / `orbitParticleStreaks` / `drawOrbitParticles` | tables / `(t, {cx, cy, R, orbit=1.21, born, spin, splitAfter, splitDur, orbitFrom, ghost, duration, collapse}) => particles` / `(t, o, {span, n, fade, power}) => discs` / `(ctx, particles, {stretch}?)` | J4 particles (t = 0 at ring start); per-group births and spins (`ORBIT_TIMING`); streaks are drawn first with `{stretch: false}`. |
| `SPARK_PRESETS` / `sparkPath` / `sparkSVG` | `{default, bold, plump}` / `({size, cx, cy, preset, short, valley, concave, round, rotation}?) => d` / `({size, preset, fill, title, className, ...}?) => svg` | The AI glyph. Use `preset: 'bold'` at 24 px and below (the default reads as a 4-point cross there). |

### The C mark

| Export | Signature | Purpose |
|---|---|---|
| `CMARK` | `{inner: 0.6, gapCenter: 90, gapHalf: 38, corner: 0.06, restSize: 232}` | Geometry. |
| `cMarkPath` | `({size, cx, cy, inner, gapHalf, gapCenter, corner, rotation}?) => d` | Crisp silhouette (gapHalf 0 = closed ring). |
| `cMarkSVG` | `({size, angle, spin, wedge, title, id, className, gapHalf}?) => svg` | Standalone SVG (wedge conic, clip). |
| `drawCMark` | `(ctx, {cx, cy, size, angle, spin, gapHalf, inner, alpha, blur, mirror, stops})` | True conic on canvas. `angle` = colour rotation from rest (cw +). |
| `CMARK_MORPH_FRAMES` | `[[p, sizeFraction, gapHalf/38, blur, ring], ...]` | Measured s02 morph frames. |
| `cMarkMorph` | `(p, {fromSize, toSize=356, blur=2, ring=0.4}?) => {size, gapHalf, inner, blur, ring}` | Glyph -> ring parameters from the measured table (`blur` = peak px, `ring` = final ring weight). |
| `drawCMarkMorph` | `(ctx, p, {cx, cy, angle, ringAngle, fromSize, toSize})` | One morph frame (hue order flips C -> ring). |
| `cMark` | `({size, angle, spin, format:'svg'\|'canvas', pixelRatio, title}?)` | SVG string, or `{canvas, render(angle, spin)}`. |

### DOM helpers

| Export | Signature | Purpose |
|---|---|---|
| `el` | `(tag, attrs, children) => Element` | Element factory (SVG tags handled; `--vars` and style objects supported). |
| `setVars` | `(el, {name: value})` | Set custom properties / styles. |
| `ICON_BASE` | `new URL('./icons/', import.meta.url).href` | Icons folder next to energy.js. |
| `loadIcon` | `async (name, {size, base=ICON_BASE}?) => svg` | Inline a vendored Material Symbols icon (`currentColor`; size from `--ge-icon-size`). |
| `VERSION` | `'0.2.0'` | |

## energy.css map

- Tokens: `--ge-spectrum-*`, `--ge-spectrum-sat-*`, `--ge-spectrum-light-*`, `--ge-edge-source-*`,
  `--ge-edge-blended-*`, mode palettes `--ge-{night|paper|navy|ember|field|underglow|teal|light|lavender}-*`,
  `--ge-cmark-stops`, `--ge-spectrum-stops`, `--ge-edge-stops`, `--ge-gradient-*`, `--ge-glow-*`,
  `--ge-radius-*`, `--ge-space-*`, `--ge-font-sans`, `--ge-type-{role}-{size|line|weight}`,
  `--ge-ease-*`, `--ge-dur-*`, `--ge-spring-*` (CSS `linear()`), `--ge-duration-*`, `--ge-stagger-*`,
  `--ge-cadence-*`, `--ge-elevation-*`, `--ge-blur-*`.
- Semantic (set by every `.ge-mode-*`): `--ge-bg --ge-surface --ge-surface-2 --ge-surface-3 --ge-ink
  --ge-ink-2 --ge-ink-3 --ge-placeholder --ge-accent --ge-accent-2 --ge-glow-color --ge-line --ge-caret
  --ge-chip --ge-on-accent`.
- Animatable (`@property`): `--ge-angle --ge-cmark-angle --ge-edge-head --ge-edge-len --ge-edge-from
  --ge-edge-intensity --ge-edge-rim --ge-comet-head --ge-comet-len --ge-comet-from --ge-comet-on --ge-glow
  --ge-sweep --ge-progress`.
- Scenes drive these from `update(t)`; `.ge-anim-*` classes and `.ge-edge-light--hover` are for live pages only.
- Components with a light and a dark look use `light-dark()` (follows the nearest `.ge-mode-*`, which sets
  `color-scheme`; browser floor Chrome 123, Safari 17.5, Firefox 120).
- 0.2.0 classes: `.ge-comet-border--gated / --off`, `.ge-edge-light--hover`, `--ge-pill-rim-{bottom,top,left,right}`
  on `.ge-underlight--pill`, `.ge-stroke-draw`, `.ge-wave`, `.ge-halftone-halo`, `.ge-checklist-card__star`,
  `.ge-sources-card__icon`, `.ge-map-card`, `.ge-glass-tile`, `.ge-media-stack`, `.ge-device--dp`, `.ge-monogram`,
  `.ge-top-bar`, `.ge-inbox`, `.ge-search-home`, `.ge-overlay`, `.ge-tray`, `.ge-action-bubble(s)`, `.ge-cursor`.
  Markup for each: `../references/components.md`.

## energy-fx.js API (summary)

Full guide with usage: `../references/fx.md`; every export has JSDoc in the file. `FX_VERSION` '0.1.0'.

| Group | Exports |
|---|---|
| Under-light | `underlightTexture(w, h, r, opts, k)`, `underlightRimProfile`, `UNDERLIGHT_STOPS`, `UNDERLIGHT_STOPS_S05` (scene literal, BT.601), `UNDERLIGHT_SLAB`, `UNDERLIGHT_RIM`, `UNDERLIGHT_PRESETS` |
| Edge light | `createEdgeLight(ctx, {rect \| path, hues, passes, ...})`, `edgeSamples(tail, head, o)`, `edgeRingSamples(path, a)`, `buildHueLut`, `EDGE_CARD_HUES`, `EDGE_PILL_HUES`, `EDGE_PASSES` |
| Colour field | `createColorField(o)`, `buildFieldLut(stops, res)`, `paintField`, `applyField`, `colorField` |
| Gradient icons | `createGradientIcon(spec)`, `gradientIconPreset(name, o)`, `GRADIENT_ICON_PRESETS`, `makeIconField`, `paintSoft` |
| Device | `DEVICE_DP`, `deviceTransform(o)`, `placeDevice(el, o)`, `createDeviceDP(parent, o)` |
| Stadium light | `createStadiumLight(canvas, o)` -> `{render, resize, settled, perimeter, mode, destroy}` |
| Comet section | `COMET_SECTION_S01`, `cometSection`, `scaleSection`, `cometSectionTerms`, `strokeForGaussian`, `createSectionComet`, `cometSectionOptions` |
| Maths | `erf`, `normalCdf` |
