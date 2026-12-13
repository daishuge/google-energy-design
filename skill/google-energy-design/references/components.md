# Components catalogue

61 components in groups A-J plus motion utilities (K). For each: what it is, anatomy and sizes, states, motion, and how to build it with `assets/energy.css` / `assets/energy.js`. Sizes are web px (= dp) unless marked "film px" (1920 x 1080 frame px; ~2 film px per dp for device UI). Times are true video seconds in the source film. **Neutral** lines give the only naming/form you may ship.

Setup for every snippet: `energy-fonts.css` + `energy.css` loaded, a `.ge-mode-*` class on an ancestor, and `import { ... } from './assets/energy.js'` (heavier film-grade versions: `./assets/energy-fx.js`, see `fx.md`). `[icon]` means an inline Material Symbols SVG (`await loadIcon(name)`). Colours are BT.709-true (`tokens.md`). Components with a light and a dark look use `light-dark()` and follow the nearest mode (`pitfalls.md`).

Added in assets 0.2.0: A1 off states, A2 hover, A3 per-side pill rim, A5 `.ge-stroke-draw`, C7 `.ge-wave`, E3 `.ge-halftone-halo`, F2 star, F6 icon wrappers, F8 `.ge-map-card`, F9 `.ge-glass-tile` / `.ge-media-stack`, H1 `--dp`, H2 `.ge-top-bar` + `.ge-monogram`, H4 `.ge-inbox`, H5 `.ge-search-home`, H6 `.ge-overlay` / `.ge-tray`, J3 `.ge-action-bubble`, K15 `.ge-cursor`.

---

## A. Light and edge primitives

### A1 comet-border (dark)
- **What:** a fixed-length arc of light travelling around a shape that has no static border. Core line, symmetric halo, outward-only flare, faint inner wash; needle head. Film 1.83-4.35 (hero), 13.28-13.77 (Generating rim).
- **Sizes:** core 4 px; halo 50% at +-7, 10% at +-35; flare 0.7 at 30 px, 0.35 at 60 px outside; ends fade within 60 px of arc. Length 50.7% of perimeter (hero) or 35-45% (working rim).
- **States:** off -> drawing (tail pinned, head runs) -> orbit -> retract.
- **Motion:** working loop linear, **1.05 s per lap, clockwise, constant arc-length speed**. Hero intro: slow-middle (500 -> 140 -> 1300 px/s).
- **Build (canvas, preferred):**
  ```js
  const path = pillPath(cx, cy, w, h);                       // arc 0 = bottom-right tangent, clockwise
  const comet = createComet(ctx, { path, trail: COMET_NEUTRAL_TRAIL });
  comet.render({ head: path.length * (t / 1.05), length: 0.4 * path.length });
  ```
  Models: `model: 'trail'` (colour along the stroke, `COMET_NIGHT_TRAIL` / `COMET_NEUTRAL_TRAIL` / `COMET_LASSO_TRAIL`) or `'conic'` (hue fixed to angle, `conic: 'night'|'edge'|'ring'`), or data-driven `colorAt(arc, f)` / `glowAt(arc, f)` returning a CSS colour or `[r, g, b]`. `core <= 0.3` skips the core line (pure-glow comet). On light grounds pass `composite: 'source-over'`. Hero-size comets: `energy-fx` `createSectionComet` (measured cross-section) or `createStadiumLight` (WebGL light field), see `fx.md`.
- **Build (CSS fallback):** `.ge-comet-border` (+ `__glow` child), drive `--ge-comet-head` / `--ge-comet-len` (angles); modifiers `--neutral`, `--rim` (navy, 2 px), `--wheel` (ring order, `--ge-spectrum-stops`). Uneven speed on long pills.
- **Off states:** a zero-length comet still leaves a hairline. `--gated` reads `--ge-comet-on` (registered number 0..1, default 1) as the opacity of the ring and glow, so the comet can fade; `--off` stops painting both.
  ```html
  <div class="ge-prompt-pill ge-prompt-pill--comet ge-comet-border ge-comet-border--neutral ge-comet-border--gated"
       style="--ge-comet-head:120deg; --ge-comet-len:160deg; --ge-comet-on:1"><span class="ge-comet-border__glow"></span>...</div>
  ```
  Done: retract `--ge-comet-len` to 0 over 160 ms while `--ge-comet-on` goes 1 -> 0, then add `.ge-comet-border--off` (or keep `--ge-comet-on: 0`).
- **Neutral:** a centred pill + rainbow comet + "Ask anything" reads as a product's AI prompt. Use other copy ("Describe your idea") and the neutral ramp `#7CC4FF -> #9B8CFF -> #FF8FB1 -> #FFC66B` or a single accent.

### A2 edge-light-conic (light)
- **What:** a blurred conic halo **behind an opaque fill**, so light escapes outward only; hue fixed to angle (red top, yellow top-right, green right, blue bottom/left, violet top-left), revealed by a moving arc mask; leaves a crisp 2-3 px rim. Film 27.92-30.45, 32.08-32.93.
- **Sizes:** pill core 5 px, 50% at +4, 10% at +22; card head 50% +17 / 10% +60, tail 50% +30 / 10% +85 (film px on a 1108 x 311 card). Scales with the short side.
- **States:** idle (none) -> hover (fade in 300 ms; arc rotates 90 deg CCW over 570 ms on `push`) -> sweep (head 1.13 laps in 720 ms on `cometSweep`, tail lags 0.4-0.6 lap) -> retract (150-170 ms) -> rim (2-3 px, fades 450 ms linear).
- **Build:**
  ```html
  <div class="ge-prompt-card ge-edge-light" style="--ge-short:156px"> ... </div>
  ```
  ```js
  applyEdgeLight(card, edgeLightAt(t - tStart));   // writes --ge-edge-head/len/intensity/rim
  ```
  Host needs `--ge-fill` (opaque) and a border-radius (prompt pill/card set both). Options: `edgeLightAt(t, { from, laps: 1.13, duration: .72, tailLag: .5, retract: .16, rimHold: 0, rimFade: .45 })`. Variables: `--ge-edge-opacity` (.7), `--ge-edge-rim-width` (2.5px), `--ge-edge-from`. Modifiers `--mono` (single `--ge-glow-color`), `--wheel` (ring-order wheel).
- **Hover on live pages:** add `.ge-edge-light--hover`: at rest intensity 0; on `:hover`, `:focus-visible` or `.is-hover` the light fades in over 300 ms (linear) and the head pushes 90 deg counter-clockwise in 570 ms on `push`. Reduced motion switches in one step. Not for time-driven views (drive `applyEdgeLight` there).
- **Wide cards (film-grade):** `energy-fx` `createEdgeLight` places the hue by normalised angle (red top centre, yellow top-right corner, green down the right edge) with measured halo and rim passes; see `fx.md`.

### A3 underlight
- **What:** a near-black slab lit by a strip light just under its baseline; screen-blended vertical gradient with fixed px stops, ~1.4x brighter at the side rims. Film 18.65-21.38 (all slabs), 24.98, 25.55, 15.48.
- **Sizes:** stops 3/10/20/40/80/120 px -> `#64A0F5 / #4E82DE / #3557A7 / #1D2F55 / #141B2A / body`; 50% at 13-18 px, 10% at 50-60 px.
- **States:** off -> igniting (`--ge-glow` 0 -> 1 in 150-200 ms ease-out; lineups 70 ms stagger from the item nearest the light) -> on -> rim-creep for pills (bottom -> up the sides in 430-450 ms).
- **Build:** `<div class="ge-slab ge-slab--underglow ge-underlight" style="--ge-slab-w:240px; --ge-slab-h:320px; --ge-glow:1">`. Modifiers `--pill` (all-round inset rim, bottom-biased), `--hero` (x2), `--teal` (2 px `#6AD0D6` line + spill). `.ge-underlight` also lights `.ge-device--slab`, `.ge-watch` and any element with a dark fill and a radius.
- **Scale:** the band is a fixed 120 px (the film's stops on a 1080 stage), multiplied by `--ge-underlight-scale` (default 1, `--hero` = 2). On small items set it so the band stays under ~35% of the item's height (a 213 px watch: 0.6); in a lineup use one value for the whole family (the lineup's own scale), not one per item.
- **Pill rim per side:** `.ge-underlight--pill` reads `--ge-pill-rim-bottom` (1), `--ge-pill-rim-top` (0.4), `--ge-pill-rim-left` (0.8), `--ge-pill-rim-right` (0.8) as multipliers on each inset rim; they inherit, so set them on a parent. Lineup rest values `.9 / .4 / .85 / .55`; animate them independently for the rim creep. The film's top rim is weaker (about 0.15) if you need a close-up.
- **Film-grade texture:** `energy-fx` `underlightTexture` draws the band per pixel so it wraps the rounded corners and climbs the side rims (presets suggestion / image / packing / phone / heroCard); see `fx.md`.

### A4 light-streak
- **What:** a tapered streak that pops on ~230 film px long and becomes a shape's outline; head ~1100 px/s, tail pinned, stalls at 10 o'clock on the cap (1.53-1.68), far edge wipes on in 150 ms. Film 0.90-1.83.
- **Build:** `createComet(...).render({ tail: 0, head })` with `head` growing (drawing state). Taper 3 -> 28 px FWHM.

### A5 stroke-draw-glow
- **What:** thick white round-capped stroke drawn on with a dash offset; a mint screen-blend glow rides the tip (`#79F1DA` +10, `#52E7B1` +40, `#3DD09E` +80, gone by 120 film px) over a sky -> green gradient. ~280 ms ease-out. Film 42.08-42.35.
- **Markup:** `.ge-stroke-draw` draws the path with `--ge-draw` 0..1 (needs `pathLength="1"`; the path is hidden at length 0 so the round cap leaves no dot):
  ```html
  <div class="ge-stroke-draw" style="--ge-draw:.6; --ge-tip:1; --ge-tip-x:133.5px; --ge-tip-y:74.1px">
    <svg class="ge-stroke-draw__svg" viewBox="0 0 240 132" aria-hidden="true">
      <path class="ge-stroke-draw__path" pathLength="1" d="M64 70 L104 102 L178 32"/></svg>
    <span class="ge-stroke-draw__tip"></span>
  </div>
  ```
  Per frame set `--ge-draw`, `--ge-tip` (tip opacity) and `--ge-tip-x/-y` in element px (`path.getPointAtLength(draw * L)` x clientWidth / viewBox width). Size `--ge-stroke-w/-h/-r` (240/132/22px); `--ge-stroke-field` (sky -> green gradient), `--ge-stroke-color`, `--ge-stroke-width` (22, user units), `--ge-tip-size` (120px), `--ge-tip-blend` (screen; use `plus-lighter` inside rounded clipped hosts), `--ge-field-y` (background drift). `--plain`: transparent field, stroke in `--ge-accent`.
- **Neutral:** a check mark, arc or underline (never a messaging-app smile).

### A6 hero-focus (behaviour)
- **What:** the focused control scales x1.47-1.49, flashes cyan, rests on a bottom-lit blue gradient; the previous hero shrinks x0.64-0.77 and dims to navy, faster. Film 10.72-12.35.
- **Motion:** grow `SPRING.heroGrow` (omega 8.6, zeta 0.95; t50 233 ms, t90 500 ms); `#8DDEFD` overlay peaks +170-200 ms, gone +350 ms; shrink `SPRING.heroShrink`. No idle float.
- **Build:** `.ge-hero-button` with `--ge-hero` (0..1) and `--ge-flash` (0..1); `scale` from `springStep(t - t0, 'heroGrow')`.

### A7 additive-flash
- **What:** full-frame `#2E4FBE` added on top (linear dodge), 1 -> 0 over 167 ms, to sell a match cut. Film 10.717.
- **Build:** `<div class="ge-flash">` (`plus-lighter`), `el.style.opacity = flashAlpha(t - tCut)`; `--ge-flash-color` to change.

---

## B. Backgrounds and textures

### B1 spectral-aurora
- One horizontal rainbow strip along the bottom edge, vertical hue boundaries, falloff `I = exp(-h / 215 px)`, sliding right -> left over 1417 ms on `lightSweep`, peak at 0.27-0.40 s, then violet haze until ~3.25 s. Film 0.08-3.25.
- **Build:** `createAurora(ctx, { width, height, xFrom: 4099 * W / 1920, xTo: -205 * W / 1920, falloff: 215 * H / 1080, blur: 20 * H / 1080 }).render(t)` (t = 0 at the first lit frame). `AURORA_STOPS` exported. `render(t, { opacity, x })` overrides the envelope and position; `duration` and `envelope` are creation options.
- **Use:** a one-shot intro (page load, splash), never a sustained "listening" light (`modes.md` 1).
- **Neutral:** fine as is for your own intro; or reorder hues / use a duotone.

### B2 halftone-sparkle-field (ember)
- 45 deg lattice of concave 4-point star dots (a texture, not a glyph), size modulated by a soft noise light field (0-0.75 x pitch), warped like cloth, darker behind the hero, bottom ~20 deg bluer. Pitch 22.5 film px. Hue drifts `#3D1816 -> #612630 -> #6C3862 -> #4D3C70` once per shot; gain 0.45 -> 1 over 500 ms. Film 14.85-16.57.
- **Build:** `createHalftoneSparkle(ctx, { width, height, hole: { x, y, r: 420 } }).render(t, { gain })`. Measured knobs: `lo` / `hi` (size range), `octaves`, `shadow: {scale, lo, hi, speed}`, `hole.sx` / `hole.inner`, `bottomRamp: [lo, hi, amount]`, `bands`; render params `color`, `tint`. Flat colour, no bloom. ~4k stars per 1920 x 1080 frame; shrink the canvas for 60 fps on weak devices. The option `drift` is seconds for one full hue drift; the render param `drift` is 0..1 progress. Web sizes (pitch, hole, idle gain, keeping the hue warm): `modes.md` 4.

### B3 halftone-dot-field (teal)
- Staggered round-dot lattice (19 x 8 film px), dots up to 6 px, `#265656` on `#01080C`, diagonal ribbons hugging the frame edges, fading behind the hero. Fine 4 px variant on lit edges. Film 23.58-27.78.
- **Build:** `createHalftoneDots(ctx, { width, height, hole: { x, y, r } }).render(t, { gain })`; ribbons that follow your layout: `{ warp: 26, field: 'ribbon', regions }` (or `regions` per render; edge fade and hole then default off); fine edge: `.ge-halftone-fine` (`--ge-halftone-color`) masked to the lit edge.

### B4 keyline-grid
- Full-bleed 1 px hairlines tangent to every element's bbox (left, right, top + shared baseline), drawn under surfaces, moving with them every frame. `rgba(255,255,255,.22)`, horizontals slightly violet. Film 18.65-21.38.
- **Build:** `host.innerHTML = keylineSVG(rectsInStage(els, root), { width, height, baseline })` per frame, or `drawKeylines(ctx, rects, opts)`. Class `.ge-keyline-grid`.

### B5 aura-field
- 2-5 large blurred radial blobs anchored at the bottom over white + a white centre spotlight; hue rotates mint -> sky -> periwinkle -> lavender; warm call variant purple -> magenta -> coral with a red under-glow. Film 32.95-42.07.
- **Build:** `<div class="ge-aura"><i class="ge-aura__blob" style="--x:50%; --y:110%; --s:80%; --c:#A5BFFF; --b:70px"></i></div>`; `.ge-aura--screen` (spotlight over `--ge-aura`), `.ge-aura--live` (Live surface). Drift 8-12 s loops; hue shift 380 ms for state changes.
- **Measured target (s08 37.2-41.8, phone screen):** top 35-40% white; bottom and sides at the aura colour (`#A7C9FF` sky -> `#A5BFFF` periwinkle -> `#B8BEFE` lavender over seconds); white spotlight funnel from the content to the buttons, `radial-gradient(38% 30% at 50% 62%, #fff, transparent)` (`#EAF3FD` at 700 film px). `.ge-aura--screen` is exactly this base: start from it and add 2-3 blobs for drift (`examples/lavender-voice.html`).
- **Responsive:** `--s` is a percentage of the container **width**, so blobs that fill a 1440 desktop (`--s` 55-80%, `--b` 70px) almost vanish on a 390 phone: use `--s` 140-170% and `--b` 50px below 600 px. Check by sampling: bottom-corner pixels within about 10 levels of the aura colour, the top third >= `#FAFBFF`. Faint contour arcs in big blurred gradients are 8-bit banding; keep `--b` <= 80px and avoid stacking more than three blobs.

### B6 color-field-stage
- Perfectly flat full-bleed field in the result's key hue. Film 16.58-18.63.
- **Build:** `.ge-mode-field` (`--ge-field`, `--ge-fog`) or `.ge-color-field`.

---

## C. Inputs

### C1 prompt-pill
- **Anatomy:** full-radius pill: leading "+" centred on the left cap's arc centre, text (cap-height centre on the axis), caret, trailing mic (+ optional mode chip on light). Proportions x H: icon 0.25 H, text 0.21-0.24 H, padding-start 0.37 H, icon -> text 0.29-0.40 H. Aspect 3.6 empty -> 4.6 typed (widens symmetrically). Web H 56-64.
- **Markup:**
  ```html
  <div class="ge-prompt-pill ge-prompt-pill--light" style="--ge-h:60px">
    <span class="ge-prompt-pill__lead">[add icon]</span>
    <span class="ge-prompt-pill__text">Ask anything</span>
    <span class="ge-prompt-pill__trail">[mic icon]<span class="ge-mode-chip">[spark]C Mode</span></span>
  </div>
  ```
- **Variants:** `--comet` (night: no fill, no border, outline is A1 only, white 400 text; the idle hairline is yours to add: `box-shadow: inset 0 0 0 1px var(--ge-line)`, off while the comet runs); `--glass` (ember: `rgba(6,3,8,.9)` + backdrop blur 0.25 H, speculars, text `#989698`); `--field` (navy `#101012`, placeholder `#3A3B3D`); `--teal` (`#012521`, ~20 px feathered edge, placeholder `#9BB6B3`); `--light` (white, 1 px `#EBEBEB`, search-bar shadow).
- **States:** idle; focus (caret); typing (`.is-typed` text + C5 trail, width grows); voice; **running** (`--teal.is-running`: fill `#0A3232`, bottom light to `#4CA8AA`, status text "Estimating task...", `.ge-stop-disc`); pop-in (scale 0.43 -> 0.78 in 67 ms, then long ease-out, contents de-blur).
- **Motion:** keyboard push-up 250 ms `cubic-bezier(.1,.9,.2,1)`; bar lift -53 px on `lift` 400 ms with 2:1 parallax against the wordmark.
- **Neutral:** "Ask C" / "Ask anything" / "Describe your idea"; 4-5 bar voice glyph or plain mic, never 3 bars beside a mic; no G inside.

### C2 prompt-card (light)
- Multi-line card, r = 0.267 h. Placeholder top-left; bottom row: "+" chip left; mic, scan and send right. Film 28.78-30.90.
- **Markup:** `.ge-prompt-card` (`--ge-w`, `--ge-h`) > `.ge-prompt-card__text` + `.ge-prompt-card__row` > `.ge-prompt-card__add` (`.is-stop` turns it into a stop square), `.ge-spacer`, icons, `.ge-prompt-card__send`.
- **States:** new (`#FEFEFE`, pillowy inset; arrives ~1.1x, settles in 130 ms) -> focus (`.is-focus`, fill to `#ECF0F3` over 330 ms; A2 sweep; controls pop; caret `#1A73E8`) -> voice (+ becomes stop in one frame; mic fades 80 ms; C6 track grows; camera x1.08) -> done (retract, rim fades, exit).
- **Parts:** send `#2C7FFB` white arrow, pops 0.64 -> 1 in 170 ms on `pop`, no overshoot.
- **Neutral:** generic scan icon (corner brackets + dot), never a lens-style camera.

### C3 mode-chip
- Raised pill inside a search bar; icon 14 px-ish + label 500 13 px; border lit from top-left (`#E9E9E9 -> #FBFBFB`), shadow `0 2px 10px rgba(0,0,0,.06)`. Hover: cursor to hand, A2 glow, chrome dims.
- **Markup:** `<span class="ge-mode-chip">${sparkSVG({size:16})}C Mode</span>`.
- **Neutral:** "C Mode" / "Deep mode"; never "AI Mode" or a magnifier-with-sparkle icon.

### C4 caret
- Width 0.011 H (>= 1 px), height ~1.4x cap. Text grey on dark, `#1A73E8` on light. Solid while typing and 500 ms after, then 530/530 blink.
- **Build:** `<span class="ge-caret">` inside the text; `caret.style.opacity = caretOn(t, lastKeyTime)`.

### C5 typewriter-accent-trail
- 50 ms per char; each new glyph starts in the accent (ember `#A34856 -> #944B9D`) and decays to text grey over ~420 ms. Film 15.50-16.50.
- **Caret:** solid while typing and `caretHold` (0.5 s) after the last key, then `caretBlink: {on: .53, off: .53}`. A 1 ms `epsilon` keeps keystrokes on the 60 fps grid.
- **Build:** `const tw = createTypewriter(el, { text, cadence: .05, decay: .42, accent: (t) => mixOklab('#A34856', '#944B9D', clamp(t / 1.0)), ink: '#989698' }); tw.setTime(t)`. "Early -> late" is time: the accent itself drifts wine -> violet across the typing (an `accent` function of local t), and each glyph mixes from the current accent to ink by its own age over 420 ms (per glyph by age, not by index). Scripted text only: it writes its own spans. For a real `<input>` use the mirror recipe in `motion.md` section 7.

### C6 voice-waveform-track
- One row of cells at 27.5 film px (~13.5 web) pitch, fading over 8% at both ends; cells morph dot (12 px, `#C8D0E7 -> #7086C0`) -> dash (24 wide, 12 -> 19 px high over 120 ms, `#3B78EE` ageing to `#A69AF4` over 0.25-0.9 s) -> bar (25 wide, r 12.5, up to 0.45 x card height, `VOICE_BAR_STOPS` `#BD95F6 / #5A82F4 / #447FF3 / #5583F1 / #7C88EC`, symmetric). Playhead at 0.81 of the width; dots grow from two seeds (0.088 / 0.913) over 100 ms; a burst pre-lights the next cells (bars within 34 px, dash flash within 80 px) and lights older cells with left-spreading bar and dash fronts (`VOICE_TRACK_FRONTS`); bars attack 67 ms, decay tau ~400 ms; track scrolls left ~270 film px/s. Film 29.73-30.90.
- **Where:** the voice state of a light prompt card (C2, s07). The film's lavender voice screens show no track (they use `.ge-listening`, the aura and the transcript); a track there is your choice, not the film's.
- **Build:** `createVoiceTrack(ctx, { x, y, width, height, amplitude: (i, t) => ... }).render(t)` (mic RMS or noise). Options `playhead`, `seeds`, `scrollStart`, `fronts` (`null` = old dots-only behaviour), `preLight` (`null` = off), `barWidth`, `barStops`, `dashColors`, `dotColors`. `render` restores `globalAlpha = 1` when it returns; it never clears.
- **Units are film px.** Dot radius 6, dash 24 x 12-19 and the 25 px bar are fixed; `pitch`, `speed`, `barWidth` are options in the same units. On a web page draw on a context scaled by 0.5 and pass film-px geometry (two film px per CSS px), never `pitch: 13.5`:
  ```js
  const FILM = 2, dpr = Math.min(devicePixelRatio, 2);       // two film px per CSS px
  canvas.width = cssW * dpr; canvas.height = cssH * dpr;
  const track = createVoiceTrack(ctx, { x: 0, y: cssH * FILM / 2, width: cssW * FILM,
    height: cssH * FILM * 2,            // tallest bar = 0.45 x height = 0.9 x the canvas height
    scrollStart: 0, voiceStart: 0, fronts: null, preLight: null, amplitude });
  // per frame
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(dpr / FILM, 0, 0, dpr / FILM, 0, 0); track.render(t);
  ```
- **`height`** is the card height the film measured against: the tallest bar is `0.45 x height` (minimum 20 film px). Both forms agree: `cssH * FILM * 2` gives bars up to 90% of the canvas, `cssH * FILM / 0.45` exactly 100%. Dots are 12 film px (6 CSS px), so keep the canvas at least 24 CSS px tall.
- **Levels:** `amplitude` below 0.12 draws a dot, 0.12-0.3 a dash, 0.3 and up a bar. **Before speech** return 0: a dotted track whose dots grow from the two seeds over the first 100 ms.
- **Continuous speech:** the defaults model the film's single burst at `voiceStart` (cells that crossed the playhead earlier are lit by left-spreading fronts and the next cells are pre-lit). For speech that starts and stops, pass `fronts: null, preLight: null`. A cell holds the level it got when it crossed the playhead, so drive `amplitude` from that time, not from `t`: cell `i` crosses at `tau = scrollStart + (i * pitch + pitch / 2 - width * playhead) / speed`, so `amplitude: (i) => envelope(tau(i))` with a deterministic speech envelope (e.g. `noise1`-modulated segments). `tau`, `scrollStart`, `voiceStart` and the `t` passed to `amplitude(i, t)` are all on the clock you pass to `render`: if you call `track.render(t - t0)`, cell `i` reaches the playhead at page time `t0 + tau(i)`, so evaluate your page-time envelope at `t0 + tau(i)`. Lit cells keep 55% of their level as they scroll left (bars decay with tau 0.4 s to that floor), so old speech stays visible until it leaves the track.
- **On a lavender screen** (optional, not in the film): centred between the transcript and the dock, 48 CSS px tall, `min(480px, 100% - 48px)` wide, its centre 24 px above the dock's top; dots only until the user speaks; it dissolves with the conversation into the thinking screen. Reduced motion: draw one static frame (a fixed `t` with a fixed envelope), no scrolling.

### C7 waveform-glyph
- 4-5 bars jittering +-20% at 6-8 Hz (watch: heights 12/40/50/26/10 film px, pitch 11.75). `waveGlyphHeights(t, { base })`.
- **Markup:** `<span class="ge-wave" style="--ge-wave-h:24px; --ge-wave-w:4px; --ge-wave-gap:3px"><i></i><i></i><i></i><i></i><i></i></span>`; bars in `currentColor` (`--ge-wave-color`), per-bar `style.height` from `waveGlyphHeights(t)` each frame or a static `--h` (50%); a bar never shrinks below a dot.
- **Neutral:** never 3 bars beside a mic.

### C8 virtual-keyboard
- Dark keys 31 x 42.6 `#252526`, glyphs `#AAAAAB`, r ~6, no shadows; teal variant panel `#021F1A -> #0B332E`, caps `#26665C`, glyphs `#ACE9E1`, glowing top line. Rises 250 ms strong ease-out, pushing the input up.
- **Markup:** `.ge-keyboard > .ge-keyboard__row > .ge-key` (`--wide`, `--space`), `.ge-keyboard--teal`.

---

## D. Buttons and controls

### D1 icon-button
- Shapes: circle, wide stadium (1.5-1.8), tall stadium (0.6-0.65), rounded tile (r 0.17-0.30 x short side), squircle. Glyph 0.33-0.40 x short side.
- **Markup:** `<button class="ge-icon-button ge-icon-button--light" style="--ge-size:64px">[icon]</button>`; shapes `--wide --tall --tile --squircle`; tones `--navy` (`#1A2F76` / `#9EBFF8`), `--primary` (`#3269ED`), `--neutral`, `--ember` (40 px `#1F1F1F`), `--underglow`, `--dock` (60 `#2C998B`), `--light` (64 `#F5F8FD`, glyph `#44474A`), `--close` (X `#B3261E`), `--ghost`; states `.is-hero`, `.is-disabled`.
- **Pressed and toggled (shape is the status channel, principle 8):** press (s08 33.33-33.50, measured on the Video call pill): width 77.5 -> 92-94 dp and radius 28 -> 12-13 dp within 33 ms, held about 100 ms, back in 33 ms; neighbours move apart so the gaps stay 7 dp. Toggled on (not in the film; follows the same rule): keep the fill, square the shape to radius 0.3 x size (`style="border-radius: 19px"` on a 64 px circle), swap the glyph to its `_fill` or `_off` variant when one is vendored, set `aria-pressed="true"`. No tint, no glow, no ring.
- **Call controls:** voice screen (s08 S8/S10): two 64 dp `.ge-icon-button--light` circles 17 dp apart, mic `#44474A` and close `--close`, centred above the home bar (`examples/lavender-voice.html`). Live call (s08 S4): three `.ge-pill-button--translucent` stadiums 78 x 56 dp, 7 dp apart, outlined 24 dp glyphs (`mic`, `videocam`, `article`) in `#1F1F1F`, labels 11 sp 400 ("Mute", "Video", "Transcript") whose cap top sits 15 dp below the pill (13 px gap with an 11/11 label). Label ink by ground: white on the film's dark or saturated call aura; `--ge-ink-2` (`#444746`) on the pale lavender aura, where white is unreadable. The near-white pills only read over the aura's coloured bottom band, which is where the dock sits; over plain white they vanish. End call: `call_end` or `close` in `#B3261E` on the same fill; never a red filled button.
  ```html
  <div class="call-dock" style="display:flex; justify-content:center; gap:7px">
    <div style="display:grid; justify-items:center; gap:13px; font:400 11px/1 var(--ge-font-sans); color:var(--ge-ink-2)">
      <button class="ge-pill-button ge-pill-button--translucent" type="button" aria-pressed="false" aria-label="Mute">[mic]</button><span aria-hidden="true">Mute</span></div>
    <!-- same for Video ([videocam]) and End ([call_end], style="color:#B3261E", no aria-pressed) -->
  </div>
  ```
  The dock sits 40 px above the bottom (28 px at <= 600 px) and is about 84 px tall: give the content above it `padding-bottom: 160px`.
- **Toggle glyphs:** the shape carries the state; the glyph says what the control is. Mute on = `mic_off` (vendored) + toggled shape (`border-radius: 17px` on the 56 px pill) + label "Unmute". Camera off: `videocam_off` is not vendored, so keep `videocam`, apply the toggled shape and `aria-pressed="true"` and change the label to "Video off". Never use `videocam_fill` for "on" and `videocam` for "off" (it reads reversed).
- **Ended call** (not in the film): on End, the dock and conversation blur-dissolve out (0 -> 30 px, 380 ms `emphasizedAccel`), the aura drains to white over 450 ms, then a centred "Call ended" (16/24 400 `--ge-ink-2`) and one `.ge-pill-button--primary` "Call again" pop in (0.64 -> 1, 170 ms).
- **Neutral:** Material Symbols `call`, `chat_bubble`, `public`, `photo_camera` for docks.

### D2 hero-button
- Circle (146) or wide stadium (x1.23); navy at rest; hero = bottom-lit `gradient.heroLit`. Motion A6. `.ge-hero-button` (`--ge-size`, `--ge-hero`, `--ge-flash`, `.is-hero`, `--wide`). Glyph: spark, never a 4-point star.

### D3 pill-button
- `--tonal` (`#151419`, label `#A3A3A9`; `.is-pressed`: label cream `#F3E5BA`, fill warms right ~100 ms); `--glow` (underglow slab + inset rim; enters with a width spring `shapeStretch` 11% overshoot while height eases with no overshoot; rim creeps 440 ms; text fades 400 ms); `--outlined` (1.5 px `rgba(107,146,145,.35)`, label `#52B8AD` 500, 34 high); `--primary` (`#2C7FFB`, pop 0.64 -> 1 in 170 ms); `--translucent` (78 x 56, white -> 80% alpha so the aura shows).
- **Markup:** `<button class="ge-pill-button ge-pill-button--outlined">Stop task</button>` (`--ge-h`).
- **One filled primary per screen, by mode:** light, lavender, paper: `--primary` (`#2C7FFB`, white label). Teal: filled mint, `style="--ge-fill: var(--ge-accent); color: var(--ge-on-accent)"` (`#01B5A1`-family fill, `#011E19` label), 40-44 px, next to `--outlined` secondaries (mint is the at-rest/done hue; cyan `--ge-accent-2` is reserved for "active now"). Navy: `.ge-icon-button--primary` / `.ge-hero-button`. Underglow: `--glow`. Ember and night: no filled buttons; the prompt is the action.

### D4 assist-chip / input-chip
- Full pill, leading filled icon (0.36 h), label 400-500; neutral `#17161B`, primary `#2A58C4 -> #3069E3` with label `#B4CAF2`. Input chip: r 0.41 h, `#1D1F23`, truncated label, close circle `#585C5D`.
- **Markup:** `.ge-assist-chip` (`--primary`, `--light`); `.ge-input-chip > .ge-input-chip__label + .ge-input-chip__close`.

### D5 segmented-button-group
- Connected pills, gaps ~2-3 px, inner radius 0.75 x outer; selected lighter with a leading check. `.ge-segmented > .ge-segmented__item (.is-selected)`.

### D6 toggle-labeled
- Track `#12265B` full radius, thumb `#9FA2AF` with dark check, inline label `#7D97C3` 500. `.ge-toggle (.is-on) > .ge-toggle__track > .ge-toggle__thumb`.

### D7 slider-expressive
- Active track (rounded outer end, tight inner end) `#3069EA`, gap, tall bar handle, gap, inactive `#1B3179` with end icon. `.ge-slider` (`--ge-value`, `--ge-w`) > `__active __handle __rest`.

### D8 list-group-expressive
- Rows with 2 px gaps, outer r 16, inner r 6; `#181C1D`, label 400 `#A8A8AD`, trailing arrow. `.ge-list-group > .ge-list-group__row`.

---

## E. Status and progress

### E1 status-pill
- **generating (dark):** stadium `#17161B`, label 400 white, E2 avatars, A1 rim comet `#4A7ADD` 1.05 s/lap. Enter (Generate -> Generating, SP7): press, hold ~130 ms, widen x1.8 on `pillWiden` (+3-5% overshoot), blue -> cyan sweep in and drain over 470 ms. Markup: `.ge-status-pill.ge-status-pill--generating > .ge-sweep (--ge-sweep-from/--ge-sweep-to %) + label + .ge-avatar-carousel`.
- **shimmer (light):** white pill on `#E9F3FD`, no shadow, icon + text 500. Each message swap restarts a 400 ms sweep across text and icon; dots tick 200 ms; message holds 450-520 ms; enters blur-in 100 ms (15 -> 0); exits blur 0.8 -> 6.2 px, opacity -> 40%. Markup: `.ge-status-pill--shimmer > [spark] + .ge-status-pill__text`; drive `--ge-sweep` 0 -> 100%; text from `statusDots(t)`. Colour path (measured): grey `#3C4043` -> blue `#4571D5` mid-sweep -> rests **lavender `#A7AAE9`**. The light resting text is film-true: the message only lasts 450-520 ms; do not darken it, and do not use the shimmer for text that must stay readable.
- **running (teal):** `.ge-status-pill--running` or `.ge-prompt-pill--teal.is-running` + `.ge-stop-disc`.
- **Copy:** "Reviewing your request." then "Scanning your inbox." (light); "Generating" (dark); "Estimating task..." (teal).
- **Neutral:** avatars are white circles with generic glyphs or dots `#5B8DEF #F2B33D #E8566C #3CC48F`, never product icons.

### E2 avatar-carousel
- 3 overlapping white circles; every 300 ms a new one fades in at the left (40% -> 100% in ~60 ms), the stack shifts right, the rightmost fades out. `avatarCarousel(t)` -> `{index, phase, enter}`; `.ge-avatar-carousel > .ge-avatar` (`--ge-avatar-size`).

### E3 morph-shape-loader
- Glossy gum-drop: radial `#13DCD1` centre -> `#0DAEA0` edge, `#16D2CC` rim, faint halftone halo. Shapes cookie -> rounded square -> pebble -> clover (polar `r = R(1 + a2 cos2 + a4 cos4 + a8 cos8 + a10 cos10)`). Each morph 100 ms ease-in-out with +40 deg spin; idle spin 20-26 deg/s; **morph only on milestones**.
- **Build:**
  ```js
  const m = morphLoaderAt(t, [[0,'cookie'], [1.2,'roundedSquare'], [2.4,'pebble'], [3.6,'clover']]);
  path.setAttribute('d', morphShapePath(m.from, m.to, m.p, { radius: 50, rotation: m.rotation }));
  ```
  `<svg class="ge-morph-loader" viewBox="-60 -60 120 120">` with a `<radialGradient id="ge-teal-gloss">` in its `<defs>` (the CSS fills `url(#ge-teal-gloss)`). Also `SHAPES`, `shapePath`. The clover's 8th harmonic is half a harmonic off the 4th (`a8 -0.02`): round lobes, sharp notches. `spin` also takes measured keyframes `[[t, deg], ...]` or `(t) => deg`.
- **Glow:** `.ge-morph-loader` carries a faint teal `drop-shadow(0 0 18px rgba(19,220,209,.25))`: emitted light, allowed on dark (no elevation shadow). **Done:** morph to `'circle'` and settle the spin with `rotation - settle * (rotation % 90)` (`examples/teal-agent-status.js`); that is seamless only for a round end shape: for another end shape, settle `spin` with measured keyframes instead.
- **Halo:** wrap the svg in `<div class="ge-halftone-halo">` for the faint 4 px halftone ring: `--ge-halo-size` (128px), `--ge-halftone-color` (default: `--ge-glow-color` mixed 65% into `--ge-bg`, so it suits teal, navy and lavender), `--ge-halo` opacity (0.8), `--ge-halo-in` / `--ge-halo-peak` (62% / 72%).

### E4 loader-ring-expressive
- Thick ring (stroke ~0.2 d, round caps), active arc `#254DAA` shrinking ~20 deg/s (300 -> 240 deg), detached track capsule `#15275D` in the gap with 10-15 deg clearances. `.ge-loader-ring` with two circles `pathLength=360` (`__arc`, `__track`) and dasharrays.

### E5 split-progress
- Thin 3 px spent line (`#415A5B -> #5B7979`), a gap, thick rounded remaining bar `#839190`; moves linearly; the remaining bar shrinks from its left end. Default in teal; `--thick` elsewhere.
- **Markup:** `.ge-split-progress (--ge-progress 0..1) > __spent + __gap + __rest`.

### E6 progress-counter
- "NN% complete", proportional digits, secondary colour; +1 every 62-77 ms with hard swaps (no rolling digits); paired with a title "Crafting your itinerary..." (500, 22).
- **Build:** `.ge-progress-title` + `.ge-progress-counter`; `createCounter(el, { from: 14, to: 100, tick: .07 }).setTime(t)`.
- **Pacing and milestones:** the tick never changes: 14 -> 100 % takes 6.02 s, 0 -> 100 % 7.0 s. Step i of N completes at `from + (to - from) * (i + 1) / N` %, reached at `t0 + (pct - from) * tick`; the loader morphs and the step's check pops at those times. For longer real work, hold the value at the last finished milestone and tick on at 70 ms when the next one lands. When done, the title swaps to the result sentence and develops (word reveal).

### E7 listening-indicator
- Three 6 film px dots (9 pitch), 21 px gap, "Listening" (13 sp, `#3F4344`); dot opacity 0.3 -> 1 on a 600 ms loop, 150 ms stagger. The class uses `#3F4344` on light grounds and the mode's `--ge-ink-2` on dark ones (`light-dark()`); `--ge-listening-ink` overrides both.
- **Build:** `.ge-listening > .ge-listening__dots > i x3` + text; `listeningDots(t)` -> 3 opacities.

---

## F. Cards and surfaces

### F1 slab-surface
- Tones: `--underglow` (`#16151A` + faint rim + top highlight + A3), `--teal-glass` (`#111D1A` + radial bloom under actions + side rims + bottom edge light), `--frost` (white 62% + 20 px backdrop blur, on aura), `--soft` (`#ECF0F3` + card shadow). Radii: portrait 0.168 w, wide 0.267 h (`--wide`).
- **Markup:** `.ge-slab.ge-slab--underglow` with `--ge-slab-w` / `--ge-slab-h`.

### F2 checklist-card
- Lineup size 188 x 262 web, r 0.168 w. Header (icon + kebab), title 400, rows on a ~20 px pitch: radio ring, label, optional small spark right.
- **Motion:** scale 0.88 -> 1 over 317 ms `cubic-bezier(.15,.8,1,1)`; rows 33 ms stagger, 250 ms each on `rowReveal`, opacity .1 -> 1, rise 9 px; under-light ignites with the rows.
- **Markup:** `.ge-checklist-card > __head, __title, __row (.is-done) x N`; a favourite marker at the row end is `.ge-checklist-card__star` (five-point `star_fill`, `--ge-star-size` 13.5px, `--ge-star-color`), distinct from the AI `.ge-spark`. Copy: "Packing list" items (thermal layers, red parka, boots...).
- **Scope:** this card is the underglow lineup card (188 x 262, `#16151A`, 12 px rows, 8 px rings). It has no teal variant; do not restyle it for a task UI.

### F2b task checklist (teal, inside F4)
- **What:** the steps an agent works through, ticking over while the counter runs. Not a film component: it composes F4's teal-glass card, E6's milestones and F2's row rhythm. Live markup and CSS: `examples/teal-agent-status.html`.
- **Anatomy:** inside `.ge-agent-task-card`, after `__title`: `<ol class="steps">` of rows 36 px high (32 at <= 480 px), 12 px gap, label 400 15/20; a 20 px ring (`box-shadow: inset 0 0 0 1.5px currentColor`) holding a 14 px `check` icon; then the split progress (12 px above) and the actions.
- **States:** pending = `--ge-ink-3` label and ring; **active** (one row) = label `--ge-ink`, ring `--ge-accent-2` (cyan = active now); **done** = label `--ge-ink-2`, ring filled `--ge-accent` (mint) with the check in `--ge-on-accent`. No spinner, no glow on rows: the running pill is the screen's lit element.
- **Motion:** rows reveal 33 ms apart, 250 ms `rowReveal`, opacity .1 -> 1, rise 9 px; a check pops 0.64 -> 1 in 170 ms (`pop`, the measured send-button pop) at its milestone; state classes swap on the frame (no colour tween).

### F3 suggestion-card (+ media)
- Small card (82 x 75 web, r 18) with icon, micro label "Suggestion", 2-line body; media variant with an inset image. `.ge-suggestion-card`, `--media`, `__label`, `__media > img`.
- **Neutral:** generic star/dot icon; your own image or an SVG gradient sky + tree line.

### F4 agent-task-card
- 412 web wide, r ~32: white AI badge top-left, brand badge top-right, title 500, 2-line body, E5 split progress, two outlined pill buttons. Tone teal-glass.
- **Motion:** push-in 0.80 -> 1 over ~450 ms `cubic-bezier(.25,.6,.4,1)`; progress linear.
- **Markup:** `.ge-agent-task-card > __badges > __badge (spark) + __badge--brand ("T")`, `__title`, `__body`, `.ge-split-progress`, `__actions`.
- **Neutral:** monochrome spark badge (`sparkSVG({ size: 22, preset: 'bold' })`), monogram circle ("T" for Trailhead), copy "Preparing your trip" / "Comparing aurora tours...".
- **Done -> result in place:** the card keeps its size (stack the progress part and the result in one grid cell, `grid-area: 1 / 1`). DONE + 250 ms: progress part blur-dissolves out (0 -> 30 px + fade, 380 ms `emphasizedAccel`); result in from 60 ms later (blur 16 -> 0, scale 1.04 -> 1, opacity, 120 ms `emphasizedDecel`), its rows rise 9 px 33 ms apart; title text swaps on the frame; actions swap to an outlined secondary + the teal filled primary (D3), popping 0.64 -> 1 in 170 ms. Meanwhile the running pill retracts: bottom light 1 -> 0 in 160 ms, fill `#0A3232` -> `#012521`, stop-disc glow fades 450 ms, a mint `check` pops in its place, status text swaps ("Itinerary ready").
- **Responsive:** `--ge-w: 100%` in a `min(440px, 100% - 32px)` column; at <= 480 px padding 18 / 20 px, radius 28, body 14/20.

### F5 generative-image-card
- Centred rounded image, no border or shadow, target height ~0.6 x viewport, aspect changes only at cuts.
- **Motion:** scale 0.82 -> 1 on `settleCamera` (cut at ~0.97); radius tightens 23-29% (89.5 -> 69 film px); fog reveal `mix(fog, photo, 1 - smoothstep(T - .18, T, map))` with map = luminance (dark first) or bottom-to-top, T 0.15 -> 1.15 over 450 ms (750-800 ms detailed), blur 24 -> 0.
- **Markup:** `.ge-image-card` (`--ge-reveal`, `--ge-fog`, `--ge-aspect`, `--ge-hgt`, `--ge-r`) > `img`. `--ge-hgt` defaults to a fixed 648 px: in a responsive column set `--ge-hgt: auto` and give the card a definite width (`width: min(720px, 100%)` in a block parent; a percentage inside a shrink-to-fit flex row collapses it). Its CSS reveal is blur + fade only; for the film's dark-first fog reveal draw the image on a canvas inside the card:
  ```js
  // once per image: a small, blurred luminance map (blur = a soft front, no contour rings)
  const mw = 96, mh = Math.round(96 * img.naturalHeight / img.naturalWidth);
  const m = Object.assign(document.createElement('canvas'), { width: mw, height: mh });
  const mg = m.getContext('2d', { willReadFrequently: true });
  mg.filter = 'blur(3px)'; mg.drawImage(img, 0, 0, mw, mh);
  const src = mg.getImageData(0, 0, mw, mh), mask = new ImageData(mw, mh);
  const lum = (k) => (0.2126 * src.data[k] + 0.7152 * src.data[k + 1] + 0.0722 * src.data[k + 2]) / 255;
  // per frame, p = progress(t, t0, t0 + .45, 'linear') (.75-.8 s for detailed images)
  const T = 0.15 + p;                                            // threshold runs 0.15 -> 1.15
  for (let k = 0; k < src.data.length; k += 4) mask.data[k + 3] = 255 * (1 - smoothstep(T - 0.18, T, lum(k)));
  mg.filter = 'none'; mg.putImageData(mask, 0, 0);
  g.globalCompositeOperation = 'source-over'; g.fillStyle = fog; g.fillRect(0, 0, W, H);
  g.save(); g.globalCompositeOperation = 'destination-out'; g.drawImage(m, 0, 0, W, H); g.restore();  // fog leaves where dark
  g.globalCompositeOperation = 'destination-over'; g.drawImage(img, 0, 0, W, H);                       // photo underneath
  ```
  The small mask is upscaled with smoothing, which keeps the reveal front soft. On the card: `filter: blur(24 -> 0 px)`, `scale` 0.82 -> 1 on `settleCamera`, radius tightening 23-29%, all from the same `p`. Bottom-to-top variant: replace `lum(k)` with `1 - y / mh`.

### F6 sources-card
- Frost container `#EBEFF8` (r 24, padding 7); header 23 px: link icon, "3 sources" 14/500, "View all" link `#0B57D0`; white rows r 20: icon 24, title 16/500 ellipsis, meta 12 `#444746`.
- **Motion:** container fade + blur 8 -> 0 in 150 ms; rows rise ~21 px over 430 ms on `emphasizedDecel`; content above pushed up ~65 px over 500 ms (same curve).
- **Layout for the push (measured: the answer's text top moves 65 dp, s08 40.92-41.47):** the card is in the layout from the start (reserve its space, `visibility: hidden` until it fades in), directly under the answer; the answer and its chip are drawn `translate: 0 65px` and slide to 0. Do not translate a whole bottom-anchored thread by the card's height (a 3-row card would push about 250 px). In a voice screen show 1-2 rows (film: one row, card 127 dp high); the full 3-row card belongs on a light answer page (`examples/light-search-answer.js`, `examples/lavender-voice.js`).
- **Push height:** 65 px is a motion amount, not the card's height: with the card's space reserved it stays 65 px for one or two rows.
- **Alignment:** the card does not break the frame. Under an answer bubble that overhangs the column by ~45 dp, the card keeps the column's edges (film: bubble 45 dp outside the screen, card about 35 dp inside it); do not shift it to the bubble's edge.
- **Hidden / entering:** there is no state class; drive `opacity`, `filter: blur()` and row `translate` from `t`, and hide it with `visibility: hidden` / `''` before it starts.
- **Markup:** `.ge-sources-card > .ge-sources-card__head ([icon], text, a.ge-sources-card__more) + .ge-sources-card__row (<span class="ge-sources-card__icon">[icon]</span>, __title, __meta) x N`. Title and meta are pinned to column 2; any other child (bare svg, icon span, link, img) sits in column 1 across both rows. Long titles ellipsize.
- **Neutral:** envelope/flight/hotel glyphs tinted with the accent, never a mail-app M.

### F7 result-sheet
- Bottom sheet, top r 28, handle 32 x 4 `#C4C7C5`; query field pill (`#F0F2F5`) with mic; tabs (13 px, active underline 2 px); summary header (spark + label 500); body 15/22; link chip `#E7EEF9`; image strip r 16.
- **Motion:** translateY 90 -> 0 over 450 ms on `sheet`, starting 33 ms before the cut; text fades in 130 ms.
- **Markup:** `.ge-result-sheet > __handle __field __tabs (> .is-active) __summary __body __chip __strip`.
- **Neutral:** tabs "All", "Similar", "Shopping"; summary "Smart summary".

### F8 map-result-card
- Dark shaded relief, 2 px white route, place labels 12-13 px 500 white with dark halo. **Neutral marker:** a 14 px `#E97385` dot with a 3 px white ring (`--ge-map-marker`), never a teardrop pin.
- **Markup** (filter id unique per page; the relief colours come from CSS, so it follows light/dark):
  ```html
  <div class="ge-map-card"><svg viewBox="0 0 150 198" role="img" aria-label="Map from Coldfoot to Wiseman">
    <defs><filter id="map-relief" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.024" numOctaves="4" seed="7" result="n"/>
      <feDiffuseLighting class="ge-map-card__shade" in="n" surfaceScale="4" result="lit"><feDistantLight azimuth="315" elevation="35"/></feDiffuseLighting>
      <feFlood class="ge-map-card__ground" result="ground"/>
      <feComposite in="lit" in2="ground" operator="arithmetic" k2="1" k3="1"/>
    </filter></defs>
    <rect class="ge-map-card__relief" width="150" height="198" filter="url(#map-relief)"/>
    <path class="ge-map-card__route" d="M40 160 C52 140 46 122 62 108 S88 92 84 74 S98 46 108 38"/>
    <circle class="ge-map-card__marker" cx="40" cy="160" r="4.5"/><circle class="ge-map-card__stop" cx="108" cy="38" r="2.6"/>
    <text class="ge-map-card__label" x="48" y="166">Coldfoot</text><text class="ge-map-card__label" x="78" y="30">Wiseman</text>
  </svg></div>
  ```
  Variables `--ge-map-ground` (light `#BCC7D3` / dark `#161B34`), `--ge-map-shade`, `--ge-map-route`, `--ge-map-marker`, `--ge-map-label`, `--ge-map-halo`, size `--ge-map-w/-h/-r` (150/198/12.5px). `--dark` / `--light` force a side.

### F9 glass-tile / media-stack
- **Glass tile:** nearly transparent, bright specular on the bottom-right edge, 20 px backdrop blur. `<div class="ge-glass-tile">[icon]</div>`; `--ge-size` (78px), radius 0.256 size, speculars `--ge-glass-spec` / `--ge-glass-spec-soft` (blue-white on dark, white on light). Needs something behind it to blur (blobs, a photo).
- **Media stack:** two cards, the back one rotated +4 deg in `--ge-accent-2`, the front in `--ge-surface-3` with an image and a label chip: `<div class="ge-media-stack"><div class="ge-media-stack__card"></div><div class="ge-media-stack__card"><img src="..." alt=""><span class="ge-media-stack__label">Main image</span></div></div>`; `--ge-size` (110px), `--ge-media-back`, `--ge-media-front`.

---

## G. Conversation and text

### G1 chat-bubble
- **Variants:** `--query` (dark `#202427`, full radius); `--transcript` (light, user: white, r 14, 16/24, shadow `--ge-elevation-bubble`, **right-anchored**, grows leftward as words pop at ~150 ms, no tween, may overhang ~50 dp); `--answer` (light, AI: left-anchored, overhangs left ~45 dp, 110 ms per word, with a 34 px white `.ge-sparkle-chip` 7 px above it whose spark drifts blue -> `#92A2FA`); `--teal-in` `#082F2A` / `--teal-out` `#03B19E`; `--watch` `#0D2725`.
- **Build:** `createWordPop(bubble, { text, cadence: .15 })` for the user, `cadence: .11` for the AI; measured timings: `words: [['What date', 37.2], ...]`; `anchor: 'right'` keeps a transcript bubble growing leftward. Both bubbles pop (measured: "Instant pop, no fade" for the answer too); the AI bubble is distinguished by its cadence, its sparkle chip (spark drifting `#558EF7` -> `#92A2FA` over 1.8 s) and the screen resolving from blur 22 -> 0 px in 120 ms as it cuts in. Blur reveal is for display lines (G2, G3), not bubbles.
- **Responsive:** the bubbles have fixed 18/20 px padding and 16/24 type; at <= 600 px use 14/16 px padding, 15/22 type and an overhang of about 10 px.
- **Neutral:** initials avatar, generic names (Maya Chen), "Message", never "RCS Message".

### G2 greeting
- Centred, 400, line height 1.24-1.34; the name may carry a slowly drifting blue <-> periwinkle gradient (500).
- **Motion:** quick fade grey -> ink in 80 ms (ember); name gradient fades in ~100 ms after the text lands (light); full reveal (lavender): word blur reveal, then ink shift `#A6BBF3 -> #436AD1` (peak) -> black over 600 ms starting ~300 ms after the first word; block rises 28 film px.
- **Markup:** `<h1 class="ge-greeting">Hi <span class="ge-greeting__name">Jordan</span></h1>` (`--hero`; `--ge-name-x` drifts the name gradient).
- **Build:** `createBlurReveal(h1, { text: 'Hi Jordan,\nstart talking to Mail', mode: 'word', ink: [[0,'#A6BBF3'],[.3,'#A6BBF3'],[.6,'#436AD1'],[.9,'#0B0B0B']] })`.
- **Copy:** "Hi Jordan, what's on your mind?", "Hi Jordan, / start talking to Mail", quote "What can C do in Mail?".

### G3 blur-reveal-text
- `letter`: 68 ms stagger, 450 ms each (<= 3-word hero lines). `word`: 50 ms stagger, 350 ms each, +70-100 ms per line. Both blur 10 -> 0 and opacity 0 -> 1 on `blurReveal`. Icons de-blur 10 -> 0 in 330 ms.
- **Build:** `createBlurReveal(el, { text, mode: 'letter' | 'word' }).setTime(t)`. Units are inline spans (kerning kept; rise via `top`), each line wrapped in `span.ge-reveal-line`; `display: 'inline-block'` restores transform-based units. Measured timing: `timing: [[start, dur], ...]` or `(i, {text, line, index}) => [start, dur]`; `ghost` (seconds or a function, a blurred copy that lingers); `inkLag` per line or `(line, t)`; `lineRise` per-line keyframes.

---

## H. Devices and app chrome

### H1 device-frame
- Default geometry: aspect 0.459, outer r 0.105 w, screen r 0.083 w, bezel 0.025 w; status bar ("9:30" 500, small centred punch-hole, signal/wifi/battery), home indicator; optional edge fade over ~26% of the height.
- **Markup:** `.ge-device (--ge-w) > .ge-device__screen > .ge-device__status (> time, .ge-device__status-icons) + content + .ge-device__home`; tones `--light --dark --teal --slab`; `--fade-bottom`, `--fade-top`. The screen is a container (`cqw` units).
- **dp geometry:** add `.ge-device--dp` for the film's exact phone: outer 434 x 945.5, bezel 10.85, r 45.6; screen 412.3 x 923.8, r 36, isolated and clipped (`isolation: isolate; clip-path: inset(0 round 36px)`) so blended or transformed children do not leak; status bar 58 dp; home bar 108 x 3. Scale and tilt the whole device with one `transform` per frame (no `will-change`). JS-built version with tilt-settle about the bottom edge: `energy-fx` `createDeviceDP` / `placeDevice`.
- **Slab status bar:** `.ge-device--slab` has a 0.22 w corner radius, and the status bar's 7 cqw padding puts the time inside the corner, so "9:30" is clipped at every size. Give it `style="padding: 3cqw 12cqw 0"` (checked on a 118 px slab) or leave the status bar out on slabs.
- **Lineups** (SP10): bottom-align every item on one baseline, heights x1.55 per step (watch h, phone 1.55 h, tablet or laptop screen 2.4 h), gaps 24-28 px, keylines on every box, ignite right -> left 70 ms apart. There is no laptop class: build it as a dark screen (`background: var(--ge-surface)`, 16:10, radius 0.035 x width) with `.ge-underlight`, on a 6 px base bar 1.1 x the screen width in `--ge-surface-2`. A wide device takes its width from its own aspect; if the row is too wide, scale the whole lineup with one transform rather than breaking the ladder. Miniature UI inside the devices is the real component at its normal size scaled down as one unit (`zoom` or `scale`), not re-typeset at 7 px.
- **Neutral:** generic slab, small punch-hole, no island or OEM cues.

### H2 app-top-bar
- Dark: two 40 px circles (menu, new). Light mail: hamburger, "Ask" field pill with a spark, avatar. **Neutral:** plain pencil or "+", "Ask C" / "Ask your inbox".
- **Markup:**
  ```html
  <div class="ge-top-bar"><button class="ge-top-bar__btn" aria-label="Menu">[menu]</button>
    <span class="ge-top-bar__field">[spark 16]Ask Mail</span><span class="ge-monogram">J</span></div>
  <div class="ge-top-bar ge-top-bar--split"><span class="ge-icon-button ge-icon-button--ember">[menu]</span><span class="ge-icon-button ge-icon-button--ember">[edit]</span></div>
  ```
  `--ge-top-bar-w` (100%), `--ge-top-bar-field`, `--ge-top-bar-icon` (both pick light or dark values).
- **Monogram avatar:** `<span class="ge-monogram">J</span>`: `--ge-monogram-size` (36px; letter 0.42 size), `--ge-monogram-bg` / `--ge-monogram-ink` (light `#C9D7F2` / `#1F3B73`, dark `#2D3A57` / `#D3E0FA`); override both together. Not `.ge-avatar` (the E2 carousel circle).

### H3 watch-surface
- Analog listening face (bezel-less circle, ice-blue bottom light, skeleton hands at 10:10, 5-bar waveform) or round teal display with an action chip. `.ge-watch (--ge-size)`, `--analog` (`.ge-watch__hand--hour/--minute`), `--display` (`.ge-watch__chip`). Plain `.ge-watch` has no fill: pick a modifier or set `background: var(--ge-surface)` for your own face.

### H4 inbox-row
- Card `#F6FAFD` on `#E0EAF4`, avatar 48, sender 16/600, time 500 + unread dot, subject 600, snippet 400 `#5F6368`. Lower rows blur and fade. App name "Mail".
- **Markup:**
  ```html
  <div class="ge-inbox ge-inbox--fade">
    <div class="ge-inbox__row"><span class="ge-monogram">M</span>
      <span class="ge-inbox__from">Maya Chen <span class="ge-inbox__count">2</span></span><span class="ge-inbox__time">10:02 AM</span>
      <span class="ge-inbox__subject">Alaska!</span><span class="ge-inbox__snippet">Here is the plan for March...</span>
      <span class="ge-inbox__chip">[description]Trip to Alaska.pdf</span></div>
    <div class="ge-inbox__row ge-inbox__row--far is-read">...</div></div>
  ```
  `--ge-inbox-bg`, `--ge-inbox-w` (300px), `--ge-inbox-unread` (light `#0B57D0`, dark accent); `.is-read` greys the time and drops the dot; `--far` blurs (`--ge-inbox-far-blur` 3px) and fades; `--fade` masks the bottom 38%.

### H5 search-home-chrome
- Header links, centred wordmark, C1 light search bar, footer band. Chrome dims when the primary control gets intent (K13). Wordmark: `.ge-wordmark` "Cameron" (Flex 500, spectrum fill).
- **Markup:**
  ```html
  <div class="ge-search-home" style="--ge-lift:1; --ge-chrome:1">
    <div class="ge-search-home__head"><span>Docs</span><span>Pricing</span><span class="ge-spacer"></span><span>Mail</span><span>Images</span>[grid_view]<span class="ge-monogram">J</span></div>
    <div class="ge-search-home__mark"><span class="ge-wordmark">Cameron</span></div>
    <div class="ge-search-home__bar"><div class="ge-prompt-pill ge-prompt-pill--light">... <span class="ge-mode-chip ge-edge-light">[search]C Mode</span></div></div>
    <div class="ge-search-home__foot"><span>Privacy</span><span>Terms</span><span>Contact</span></div>
  </div>
  ```
  Header and footer copy are your own; never the film page's footer lines, a Labs flask, or a leaf-plus-mission line. The mode chip carries a plain magnifier or the spark, never a magnifier-with-sparkle.
  `--ge-lift` 0..1 (mark rises 13.5px, bar 26.5px: the film's 1:2 parallax, drive with `lift` 400 ms); `--ge-chrome` 0..1 (head and foot opacity; 0.25 when the chip gets intent). Size `--ge-home-w/-h/-r` (360/230/14px). Use `.ge-prompt-pill--light` on light modes.

### H6 overlay-tray
- Frosted tray (white ~70%, blur 16, full radius, padding 10) with nested white pills; translucent top bar with a centred name; scrim turns white into `#D2DBD8`. Use a monochrome lens glyph, never a G.
- **Markup:**
  ```html
  <div class="ge-overlay"><img src="..." alt=""><div class="ge-overlay__scrim"></div>
    <div class="ge-overlay__top"><span class="ge-overlay__btn">[close]</span><span class="ge-overlay__name">[center_focus_weak]Cameron</span><span class="ge-overlay__btn">[more_vert]</span></div>
    <div class="ge-tray"><span class="ge-tray__pill">[search]Add to search</span><span class="ge-tray__circle">[mic]</span></div></div>
  ```
  The overlay fills its host (`--ge-overlay-w/-h` 100%, `--ge-overlay-r` 0), `--ge-scrim` 0..1. The tray is frosted white on light schemes, graphite on dark (`--ge-tray-bg`, `--ge-tray-pill`, `--ge-tray-ink`); on its own it flows statically, inside `.ge-overlay` it pins to the bottom.

---

## I. Selection

### I1 lasso-comet
- Opaque near-white head disc (52 film px, `#F8F8FA`, `#DCF3FF` rim) leading a stroked trail (`#9FA5FC` last ~90 deg, then `#2A85E1`, oldest `#2C6FCD`); rotated ellipse (153 x 110 film px, 33 deg) drawn **300 deg counter-clockwise** in 550 ms on `cometDraw`.
- **Build:** `createComet(ctx, { path: ellipsePath(cx, cy, rx, ry, { rotation: 33, ccw: true }), trail: COMET_LASSO_TRAIL, composite: 'source-over' })`, plus a head disc at `path.pointAt(head)`.

### I2 selection-brackets
- 4 white corner brackets (5 film px stroke, round caps, corner r ~28, arms ~35) around a rect; outside darkened 30%; spectrum halo outside (50% +12, 10% +32, screen). Brackets appear at full size ~150 ms after the cut; halo intensifies over 400 ms.
- **Markup:** `<div class="ge-selection-brackets ge-selection-brackets--halo" style="--ge-sel-w:240px; --ge-sel-h:180px"><i></i><i></i><i></i><i></i></div>`.
- **Neutral halo:** violet `#8B85FB` -> cyan `#30BCEB` -> lime `#97D358` -> amber `#FDB446` (the built-in `--halo`), never a blue/green/yellow/red ring.

---

## J. Glyph techniques

### J1 conic-glyph (the C mark)
- A crisp silhouette masking a full-wheel conic; the magenta/violet bridge is parked in the glyph's opening, the visible arc is one continuous ramp (coral to blue, hue rising clockwise, no flat plateaus) and the bridge shows only while spinning. See `logo-c-mark.md`.
- **Build:** `.ge-cmark` (`--ge-cmark-size`, `--ge-cmark-angle`), `drawCMark(ctx, { cx, cy, size, angle })`, `cMarkSVG({ size })`, `assets/c-mark.svg`.
- **Motion:** arrive: size 150 -> 233 on `arrive` (870 ms) while the conic turns +75 deg -> 0; end card: 266 -> 232 px on `settle` (~1.08 s), conic +225 deg -> 0 decelerating (~0.55 s).

### J2 gradient-icon
- Path-following multi-hue blends (80-120 px transitions) as blurred colour regions **clipped by a crisp silhouette**; single-hue icons get a soft tint blob of a neighbouring hue (35-50% of size); depth from an offset back layer (40-60 px, 8-15% lighter or darker), never a shadow; white cut-outs. Entry: one sub-part arrives with a directional smear (`feGaussianBlur stdDeviation="0 12"` decaying 150-300 ms) while the icon pushes in 3-9% on `settle`.
- **Build:** `energy-fx` `createGradientIcon(gradientIconPreset('cloud'))` (10 neutral presets, pre-blurred fields clipped by a crisp path, sub-part entry smear); see `fx.md`.
- **Neutral subjects only:** chat bubble (no smile), cloud, envelope, push pin (solid round head on a needle, no hole), music note, house, calendar (no "31"), picture frame, heart, clipboard; one two-colour ramp per icon, never four-colour plateaus.

### J3 ai-action-bubble
- Circle (238 film px), outline glyph at 0.36 d plus a small filled spark badge top-right; tonal ink; energised fill `linear-gradient(135deg, A 20%, B 85%)` + soft radial highlight.
- **Markup:**
  ```html
  <div class="ge-action-bubbles">
    <span class="ge-action-bubble ge-action-bubble--green"><span class="ge-action-bubble__fill"></span><span class="ge-action-bubble__lit"></span>[icon]<span class="ge-action-bubble__badge">[spark 11]</span></span>
  </div>
  ```
  Per frame: `--ge-lit` 0..1 (flat -> two-tone), `--ge-inner` 0..0.45 (white core flash), `border-radius` 50% -> 26% at the pop peak, `transform` for the 1.26 scale and the push. `.is-lit` = settled. Tones `--green --mint --teal --blue --cyan --indigo --pink --yellow` (or `--ge-action-pre / -a / -b / -on`); `--ge-bubble-size` (64px). `.ge-action-bubbles`: 4 columns, even rows offset half a cell.
- **Motion:** anticipation -5% (70 ms) -> pop x1.26 into a squircle (r 0.20-0.28) pushed 60-90 px along the wave (130 ms) -> hold 67 ms -> relax to circle (100 ms) at x1.155 -> drift back tau 160 ms. Diagonal ripple 67 ms per column.

### J4 energy-ring + orbit-particles
- Conic ring (hue increases clockwise), inner/outer 0.55; 12 particles in 4 hue groups on an orbit at 1.21 R, born from the rim, stretched by angular velocity. Spin 342 deg CW + scale on `settle` (930 ms); collapse ease-in 170 ms.
- **Measured timing:** groups are born at 0.3 / 0.367 / 0.35 / 0.333 s (blue, green, yellow, red) and spin 91 / 60 / 65 / 75 deg; satellites split 0.07 / 0.18 s after their parent (`ORBIT_TIMING`). Each particle carries `key`, `group`, `rank`.
- **Build:** `drawConicRing(ctx, { cx, cy, outer: R, angle })`; `const ps = orbitParticles(t, { cx, cy, R })`; streaks first: `drawOrbitParticles(ctx, orbitParticleStreaks(t, { cx, cy, R }), { stretch: false })`, then `drawOrbitParticles(ctx, ps)`; glyph -> ring morph `drawCMarkMorph(ctx, p, {...})`.

### J5 spark
- The only AI glyph besides the C mark: `sparkSVG({ size })` / `sparkPath()` - six rounded tips with a long vertical pair, concave flanks. Mono fill (`currentColor`) or a 2-3 stop ramp of your own. **Never** a 4-point star that is multicoloured, conic-filled or with sharp 0.53 valleys.
- Shapes: `sparkSVG({ size, preset: 'default' | 'bold' | 'plump' })` (`SPARK_PRESETS`). **Size rule:** `default` (short diagonals 0.66, valley 0.27) only from about 32 px up; at 24 px and below its diagonals shrink to slivers and it reads as a thin 4-point cross, too close to the banned mark. Use `bold` (0.84 / 0.42) for badges, chips, row markers and buttons.
- Toss motion (if used): rise 450 ms `cubic-bezier(.15,.75,.3,1)`, fall 450 ms `cubic-bezier(.6,0,.9,.4)`, scale x2, spin ~230 deg CW, bloom ~12 px.

---

## K. Motion and transition utilities

| # | Utility | Spec |
|---|---|---|
| K1 | cut-on-motion | Swap scenes while the outgoing move still accelerates and the incoming one is already moving (exp settle tau 150-330 ms). |
| K2 | match-cut-zoom | Keep one element's centre; scale jumps x2.5 or zooms through a screen (x2.48); sell with K3/A7. |
| K3 | color-wash-cut | 3 frames: outgoing 50%, then 75% covered by the next field colour, then hard cut (~50 ms). |
| K4 | defocus-out | blur 0 -> 16 px and brightness 1 -> 0, both linear over 233 ms; one bright element above carries the eye. |
| K5 | blur-dissolve | Out: blur 0 -> 30 px + fade over 380 ms `emphasizedAccel`; in: blur 16 -> 0, scale 1.04 -> 1 over 100-120 ms starting 60 ms in. |
| K6 | dip-to-white | Surface brightens over 250 ms, cut to near-white, new layer ghosts in over 170 ms. |
| K7 | perspective-exit | `perspective(1600px) rotateY(9deg) scale(.78)` + blur 10 px + fade, 150 ms `exitRecede`, overlapping the next fade-in by 50 ms. |
| K8 | tilt-settle | rotateY -16...-19 deg (or rotateX +10) with scale 1.15-1.22 -> flat over 420-900 ms `tiltSettle`. |
| K9 | shape-match-cut | Accelerating shrink (`cubic-bezier(.4,0,1,1)`, 140 ms) while the radius collapses to match the next shot's rect. |
| K10 | container-transform | Pill field -> full surface in 283 ms: height first (0-60%), width 20-100%; background crossfade at 50-70%. |
| K11 | camera-rig | Pull-back `settleCamera` 1200 ms; macro push x1.77 -> x3 + roll -1.3 -> 0 deg on `push` 550 ms; spring hop `SPRING.cameraPan` with parallax layers x0.8/0.95/1.05/1.25; drift 2-3%/s linear; exit `accelerateIntoCut` +10-21%. |
| K12 | staggered-reveal | rows 33 / words 50 / letters 68 ms; opacity .1 -> 1 + 9 px rise or blur 10 -> 0. |
| K13 | chrome-dim | Secondary chrome fades linearly toward 0 over >= 250 ms when the primary control gets intent. |
| K14 | directional-smear | Blur only along the motion direction, only on the moving part (`stdDeviation="x 0"`), decaying 170-250 ms; or a ghost copy trailing 60-95 px. |
| K15 | pointer-demo | Scripted cursor sprite swaps arrow -> hand in one frame at the control edge (demos only): `<span class="ge-cursor" aria-hidden="true" style="--ge-cursor-x:250px; --ge-cursor-y:215px"><svg class="ge-cursor__arrow" viewBox="0 0 18 22"><path d="M1 1 L1 17 L5.2 13.2 L8.2 20 L11 18.8 L8.1 12.2 L14 12.2 Z"/></svg><svg class="ge-icon ge-cursor__hand">[pan_tool_alt]</svg></span>`; move with `--ge-cursor-x/-y`, toggle `.is-hand`. |
| K16 | glow-ignite | `--ge-glow` 0 -> 1, 150-200 ms ease-out, 70 ms stagger from the item nearest the light. |
| K17 | hue-drift | Slow background hue rotation per shot (~1 s red -> violet in ember; seconds-long sky -> lavender in voice). |
