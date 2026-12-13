# energy-fx.js: film-grade light primitives

`assets/energy-fx.js` is an optional second module next to `energy.js`. It holds the heavier techniques that the 1:1 scene rebuilds needed to match the film closely, generalised and documented with JSDoc in the file. It imports only from `./energy.js`, so copy both files together and import it relatively:

```js
import { underlightTexture, createEdgeLight, createSectionComet } from './assets/energy-fx.js';
```

**Do you need it?** Usually not. The CSS classes and `energy.js` cover product UI: `.ge-underlight`, `.ge-edge-light` + `edgeLightAt`, `createComet`, `drawCMark`. Reach for `energy-fx.js` when a surface is large and close to the camera (hero cards, full-screen brand moments, marketing pages, demo films) and the cheap version visibly falls short: the under-light does not wrap the corners, the edge-light hue sits in the wrong place on a wide card, a comet looks like a stroke instead of light.

Conventions are the same as `energy.js`: seconds, px, CSS degrees for conic things (0 = 12 o'clock, clockwise), no `Date.now`, no `Math.random`; every render is a pure function of its arguments. Colours are BT.709-true (see `tokens.md`). Version: `FX_VERSION` ('0.1.0'). Canvases: size them to CSS px x `devicePixelRatio` (cap about 1.5-2) and `setTransform(dpr, 0, 0, dpr, 0, 0)` before drawing; nothing here clears your canvas except where noted.

| Primitive | Use it for | Instead of |
|---|---|---|
| `underlightTexture` | Near-black slabs lit from below, with the light wrapping the rounded corners and rims climbing the sides | `.ge-underlight` (CSS inset shadows) on big hero slabs |
| `createEdgeLight` | Spectral edge light on wide light-mode cards and pills, hue placed by normalised angle, offset halo passes | `.ge-edge-light` (conic halo) when the card is much wider than tall |
| `createColorField` | A smooth per-pixel hue field (conic, swirl, any function) filling a crisp mask, cheap at full HD | CSS `conic-gradient` when the hue must bend or flow |
| `createGradientIcon` | J2 gradient icons: pre-blurred colour fields clipped by a crisp silhouette, sub-part entry smear | hand-made SVG blurs per icon |
| `createDeviceDP`, `placeDevice` | A phone frame in exact dp units, tilt-settling about its bottom edge | `.ge-device` + ad-hoc transforms |
| `createStadiumLight` | The hero comet around a stadium as a true light field (WebGL, 2D fallback) | `createComet` when the pill is the hero |
| `createSectionComet` | A comet with the measured cross-section on any path (2D canvas) | `createComet` when the comet is large on screen |

## 1. Under-light texture

```js
import { underlightTexture, UNDERLIGHT_PRESETS } from './assets/energy-fx.js';
const p = UNDERLIGHT_PRESETS.image;                                   // suggestion | image | packing | phone | heroCard
const tex = underlightTexture(p.w, p.h, p.r, { ...p, target: myCanvas }, Math.min(2, devicePixelRatio));
slab.append(tex);   // canvas sized p.w x p.h px, transparent outside the rounded rect
// per frame: animate only tex.style.opacity (the glow-ignite), never re-draw while it moves
```

- The bottom band follows the rounded bottom edge; left and right rims climb `rimH` / `rimHr` px with gains `rimL` / `rimR` (right about 0.6x as bright and 0.65x as high, as in the film). `gs` scales the band (small items about 0.36). Body `UNDERLIGHT_SLAB` `#16151A`, rim `UNDERLIGHT_RIM`, bottom stops `UNDERLIGHT_STOPS`.
- Cached: without `target` the same arguments return the same shared canvas (use it as a `drawImage` source; never append it twice). With `target` it draws into your canvas and re-draws only when a parameter changes.

## 2. Edge light for light surfaces

```js
import { createEdgeLight, edgeSamples, edgeRingSamples, EDGE_PASSES } from './assets/energy-fx.js';
const rect = { x, y, w, h, r: 0.267 * h };                            // wide card radius rule
const halo = createEdgeLight(back.g, { rect, passes: EDGE_PASSES.halo });   // canvas behind the card
const rim  = createEdgeLight(front.g, { rect, passes: EDGE_PASSES.front }); // canvas above it
function render(t) {                                                  // you clear both canvases first
  const L = halo.path.length;                                          // arc 0 = top-left tangent, clockwise
  const head = L * 1.13 * progress(t, 0, 0.72, 'cometSweep'), tail = head - 0.5 * L;
  const samples = edgeSamples(tail, head, { tailFade: 0.3, headFade: 16 });
  halo.render({ samples }); rim.render({ samples });
}
// hover ring on a chip: chip.render({ samples: edgeRingSamples(chip.path, glow), from: 150, spread: 0.68 })
```

- The hue map uses the normalised angle `atan2(dx / hw, -dy / hh)`, so on wide cards red sits top centre, yellow at the top-right corner and green down the right edge, as in the film. A plain centre angle puts yellow far too early.
- `EDGE_PASSES`: `halo`, `front`, `phoneCard`, `chip`. Each pass is `{width, offset, blur, alpha, weight(f), clip}`. Hue tables `EDGE_CARD_HUES`, `EDGE_PILL_HUES`. `render({ matrix })` adds a camera transform; `render({ rect })` re-builds geometry for squash and stretch.
- The card itself stays an opaque fill between the two canvases (principle: light on white escapes outward only).

## 3. Colour fields

```js
import { createColorField } from './assets/energy-fx.js';
const field = createColorField({ x: 0, y: 0, width: W, height: H, pad: 240, divisor: 6 }); // LUT: C mark stops
function render(t) {
  field.paint((x, y) => hueDegAt(x, y, t));    // your function: LUT position in degrees
  g.fillStyle = '#000'; g.fill(markPath);       // crisp mask (any opaque shape)
  field.apply(g);                               // colours the mask (source-in)
}
```

The field is evaluated at 1/`divisor` resolution and upscaled smoothly, so a per-pixel hue function runs at full HD. `buildFieldLut(stops | 'cmark' | 'ring' ...)`; `field.draw(g, alpha, op)` draws it without a mask; one-shot `colorField(fn, lut, divisor, opts)`.

## 4. Gradient icons (J2)

```js
import { createGradientIcon, gradientIconPreset } from './assets/energy-fx.js';
// presets: chat cloud envelope pin note house calendar picture heart clipboard; parts = feathered sub-regions
const icon = createGradientIcon(gradientIconPreset('cloud', { parts: [{ region: 'M-20 -20H120V44H-20Z', feather: 8 }] }));
function render(t) {
  const u = Math.max(0, t);                                     // seconds since the icon's entry
  icon.draw(g, { cx, cy, s: 1, parts: [{ dy: -18 * Math.exp(-u / 0.08), sy: 12 * Math.exp(-u / 0.07) }] });
}
```

Each colour field is blurred once at build time and clipped by a crisp path; parts are feathered sub-regions that slide in with a directional smear. Presets are neutral subjects on a 100 x 100 grid with `SPECTRUM` colours and white cut-outs (never product icons). Each preset is one two-colour ramp (base plus blobs of one second colour); the pin is a push pin (solid head, no hole), the note replaces a play triangle, the clipboard replaces a folded-corner page. Renders are cached by their parameters.

## 5. dp device

```js
import { createDeviceDP, placeDevice, DEVICE_DP } from './assets/energy-fx.js';
const dev = createDeviceDP(host, { shell: '#ECF1F5', screen: '#FFFFFF' });   // content goes in dev.screen
placeDevice(dev.el, { X: cx, Y: bottom, s: scale, ox: DEVICE_DP.w / 2, oy: DEVICE_DP.h, rx: tiltDeg, P: 1800 });
```

`DEVICE_DP`: outer 434 x 945.5 dp, r 45.6, bezel 10.85, screen 412.3 x 923.8, r 36. With `oy = DEVICE_DP.h` the bottom edge stays put while the device tilt-settles (the film's motion). For a static device in normal flow, the CSS `.ge-device.ge-device--dp` has the same geometry.

## 6. Stadium light (WebGL)

```js
import { createStadiumLight } from './assets/energy-fx.js';
import { COMET_NIGHT_TRAIL } from './assets/energy.js';
const light = createStadiumLight(canvas, { cx1, cx2, cy, r: h / 2, x: 0, y: 0, width: W, height: H,
  onRestore: () => render(currentT) });
await light.settled();                       // waits out a WebGL context loss (max 3 s)
function render(t) {
  light.render({ head, length: light.perimeter * 0.5, trail: COMET_NIGHT_TRAIL, glow: { r1: 0.83, r2: 0.14, ri: 0.31 } });
}
```

- Every pixel gets the nearest point on the pill centreline (arc position and signed distance); brightness is the measured cross-section, bloom colours are blurred along the arc. Arc 0 is the bottom-right tangent point, clockwise (same as `pillPath`).
- The canvas output is **opaque** (default black): put it over other content with `mix-blend-mode: plus-lighter`.
- `webgl: false` or no WebGL: the same maths on the CPU at `fallbackScale` (0.5) inside the pill's bounding box.
- Headless Chromium can lose WebGL contexts about 70 ms after creation and restore them about 1 s later (console: `CONTEXT_LOST_WEBGL`). The module handles it; await `settled()` before a screenshot and re-render in `onRestore`.

## 7. Comet cross-section

```js
import { createSectionComet, scaleSection, COMET_SECTION_S01 } from './assets/energy-fx.js';
import { pillPath } from './assets/energy.js';
const comet = createSectionComet(g, { path: pillPath(cx, cy, w, h), section: scaleSection(COMET_SECTION_S01, w / 1490) });
comet.render({ head, length });              // additive ('lighter'); clear first
```

`COMET_SECTION_S01` is the hero comet's measured profile (core of two gaussians, outward-only bloom, inner wash), fitted to 658 film profiles (rms 4.3 levels). `createSectionComet` draws one butt-capped blurred pass per gaussian term and matches the model within about 4 levels. Do not combine `cometSectionOptions()` with `energy.js` `createComet` yet: `createComet` strokes round-capped segments whose alphas stack, so the mapped options come out far too bright (known issue, see `pitfalls.md`).
