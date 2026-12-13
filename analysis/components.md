# Components: master catalogue

Every reusable component found in segments s01–s08, with duplicates merged. Names are neutral kebab-case. Times are true video seconds (frame/60). Sizes are **web px (= dp)** unless marked `stage` (1920x1080 frame px). Token paths refer to `tokens.json`. **TM** marks an item derived from a trademark or product UI; its **Neutral** line is the only form a public build may ship.

Contents: A. Light and edge primitives · B. Backgrounds and textures · C. Inputs · D. Buttons and controls · E. Status and progress · F. Cards and surfaces · G. Conversation and text · H. Devices and app chrome · I. Selection · J. Glyph techniques · K. Motion and transition utilities · **Set pieces** (full-screen recipes).

---

## A. Light and edge primitives

### A1 `comet-border` (dark)
- **Origin:** s01 1.83–4.35 (hero pill); s03 13.28–13.77 (Generating rim).
- **Anatomy:** a fixed-length arc of light travelling around a rounded shape that has **no static border**. It has a core line, a symmetric halo at head and tail, and an **outward-only flare** in the body with a sharp inner edge. The head tapers to a needle.
- **Sizes:** core 4 px; halo 50% at ±7, 10% at ±35; flare 0.7 at 30 px and 0.35 at 60 px outside, 0.25 at 30 px inside. Head FWHM is 3 px at the tip and 20 px 300 px behind. Both ends fade from 50% to 3% within 60 px of arc. Length: hero 50.7% of the perimeter; rim variant 35–45%.
- **States:** `off` (shape invisible) · `drawing` (tail pinned at start, head runs) · `orbit` · `retract`.
- **Motion:** hero orbit speed goes 500, then 140, then 1300 px/s. The arc centre follows `c = 751.7 + 706.3τ − 487.8τ² + 138.5τ³` (stage px, τ = t − 1.833). The working loop (rim) is linear at **1.05 s per lap**, clockwise.
- **Tokens:** `glow.cometNight`, `glow.rimComet`, `color.spectrumLight.comet*`, `color.mode.navyField.rimComet`.
- **Build:** canvas or SVG: sample the path every 5 px. Draw four passes with `globalCompositeOperation='lighter'`: core 4 px; halo 10 px blur 6; flare 40 px blur 28 clipped outside the shape (even-odd); wash 30 px blur 24 at α 0.25 clipped inside. CSS fallback: a `conic-gradient(from var(--a))` border ring masked with `mask-composite: exclude`, plus a blurred copy, with `@property --a` animated. Conic angle ≠ arc length on long pills, so use SVG `pathLength=100` with dasharray when constant speed matters.
- **TM:** the technique is generic. A centred pill with a rainbow comet and "Ask anything" reads as a product's AI prompt. **Neutral:** different copy, and a non-wheel ramp (`#7CC4FF → #9B8CFF → #FF8FB1 → #FFC66B`) or a single accent.

### A2 `edge-light-conic` (light)
- **Origin:** s07 27.92–30.45 (mode pill hover, phone card, soft card); s08 32.08–32.93 (selection halo).
- **Anatomy:** a blurred conic halo **behind an opaque fill**, so light escapes outward only. The hue is fixed to angle around the shape (red top, yellow top-right, green right, blue bottom/left, violet top-left). An arc mask with head and tail reveals it. After the sweep a crisp 2–3 px rim lingers.
- **Sizes (at 1x):** pill core 5 px, 50% at +4, 10% at +22, inner bleed ≤3. Card head 50% at +17, 10% at +60; tail 50% at +30, 10% at +85; inner bleed 10–15 (stage, card 1108×311). Scale radii with the short side (`00-overview` d5).
- **States:** `idle` (none) · `hover` (fade in 300 ms; arc rotates 90° CCW over 570 ms on `push`) · `sweep` (head runs 1.13 laps in 720 ms on `cometSweep`; tail lags 0.4–0.6 lap) · `retract` (150–170 ms, blue goes first) · `rim` (2–3 px, fades in 450 ms linear).
- **Tokens:** `gradient.edgeLightConic`, `color.edgeLightSource.*`, `glow.edgeLightPill`, `glow.edgeLightCard`, `motion.easing.cometSweep`, `motion.easing.push`.
- **Build:** `::before` layer `inset:-3px; background: conic-gradient(...); filter: blur(6–18px); opacity: .75` under an opaque fill. Mask it with `conic-gradient(from calc(var(--head) - var(--len)), transparent 0, #000 calc(var(--len)*.35), #000 var(--len), transparent ...)`, animating `--head` and `--len` (`@property <angle>`). The rim is a second layer at `blur(2px)`, masked to a 3 px ring.
- **Neutral:** use the `edgeLightSource` stops, not exact brand hex.

### A3 `underlight`
- **Origin:** s05 18.65–21.38 (all slabs); also s06 24.98 (task card bottom line), s06 25.55 (watch chip), s04 15.48 (glow under the in-app bar).
- **Anatomy:** a near-black slab lit by a strip light just below its baseline. A screen-blended vertical gradient with **fixed pixel stops**, about 1.4× brighter at the side rims, climbing the side edges. On a pill it is an all-round inset rim light biased bottom-left.
- **Sizes:** stops 3/10/20/40/80/120 px → `#6AA1F1 / #5381DA / #3955A3 / #1F2E53 / #151B29 / body`. 50% at 13–18 px, 10% at 50–60 px. Hero close-up = 2× (camera zoom).
- **States:** `off` · `igniting` (`--glow` 0→1 in 150–200 ms ease-out; lineups stagger 70 ms right→left) · `on` · `rim-creep` (light travels from the bottom up the sides in 430–450 ms, for pills).
- **Tokens:** `gradient.underlight`, `glow.underlight`, `glow.insetRimPill`, `color.mode.underglowNight.*`, `motion.stagger.glowIgnite`.
- **Build:** `.surface::after{mix-blend-mode:screen; background: var(underlight)}` plus `::before` with an inset box-shadow masked to the lower 55%. Drive `opacity` from `@property --glow`. Teal variant: a 2 px `#73DAD5` bottom line plus a 4 px-pitch halftone spill 40 px below.

### A4 `light-streak`
- **Origin:** s01 0.90–1.68.
- **Anatomy:** a tapered streak with a needle head and a warm, bloomy, multicolour tail. It pops on already ~230 stage px long and becomes the outline of a shape.
- **Motion:** the head travels ~1100 px/s while the tail stays pinned at the start. It stalls at 10 o'clock on the cap (1.53–1.68), then the far edge wipes on in 150 ms. Inherits the scene's leftward velocity.
- **Tokens:** `glow.cometNight`, `color.spectrumLight`.
- **Build:** the same renderer as A1 in `drawing` state. Taper is 3→28 px FWHM from tip to tail.

### A5 `stroke-draw-glow`
- **Origin:** s02 42.08–42.35.
- **Anatomy:** a thick white round-capped stroke drawn on with a dash offset. A mint screen-blend glow rides the tip (`#83FFDA` at +10, `#5EFAB2` at +40, `#49E39F` at +80, gone by 120 px). The background is a vertical sky→green gradient that rises ~180 px during the shot.
- **Motion:** ~280 ms ease-out, about 70 stage px per frame. The first 3 frames of the trailing start are motion-blurred.
- **Tokens:** `glow.tipGlow`, `gradient.macroSkyGreen`.
- **Build:** SVG path with `stroke-dashoffset`. A radial-gradient circle on `offset-path` follows the end, `mix-blend-mode: screen`.
- **TM:** source is a messaging app's smile. **Neutral:** a check mark, arc or underline.

### A6 `hero-focus` (behaviour)
- **Origin:** s03 10.72–12.35 (FAB, mic).
- **Anatomy:** the control that receives focus scales ×1.47–1.49, flashes cyan, then rests on a bottom-lit blue gradient. The previous hero shrinks ×0.64–0.77 and dims to navy, faster than the new one grows.
- **Motion:** grow uses `spring.heroGrow` (ω 8.6, ζ 0.95; t50 233 ms, t90 500 ms). The `#94E4FB` overlay peaks at +170–200 ms and is gone by +350 ms. Shrink uses `spring.heroShrink` (90% in 350 ms) with colour `#3C6CEC → #2D4CB6 → #2A3D78 → #1C2D73`. No idle float.
- **Tokens:** `glow.heroFocus`, `gradient.heroLit`, `color.mode.navyField.hero*`.
- **Build:** stack two backgrounds (navy and hero gradient) and crossfade them; add a cyan overlay at keyframe 28%. Scale with a JS spring or the `linear()` export.

### A7 `additive-flash`
- **Origin:** s03 10.717.
- **Anatomy:** a full-frame `#324BB9` added on top of everything (linear dodge), decaying linearly 1→0 over 167 ms. Surfaces then hold a warm residual `#221D19` for ~120 ms.
- **Build:** overlay with `mix-blend-mode: plus-lighter`, opacity keyframes 1→0, 167 ms linear. Use it to sell a match cut.

---

## B. Backgrounds and textures

### B1 `spectral-aurora`
- **Origin:** s01 0.08–3.25.
- **Anatomy:** one horizontal rainbow strip along the bottom edge, with vertical hue boundaries and an exponential vertical falloff `I = exp(−h/215 px)` (50% at 140 px, 10% at 520 px). No rays.
- **Motion:** translateX runs over 1417 ms on `lightSweep` (red stop x 4099→−205 stage). Brightness peaks at 0.27–0.40, falls to 0.13 by 1.37 s, then a violet haze holds 1.5–2.5 s and fades by 3.25 s.
- **Tokens:** `gradient.auroraStrip` (+ mask), `color.spectrumLight.*`, `motion.easing.lightSweep`.
- **Build:** a 3500 px-wide div, `mix-blend-mode: screen`, `blur(20px)`, masked to the bottom. WebGL: `rgb = strip(x − offset(t)) · exp(−(H − y)/215) · env(t)`.
- **Neutral:** reorder the hues (violet→cyan→lime→amber) or use a duotone.

### B2 `halftone-sparkle-field`
- **Origin:** s04 14.85–16.57 (world), s04 15.48 (in-app glow band ~100 px above the bar, pitch 8–10 px).
- **Anatomy:** a 45°-rotated lattice of 4-point concave stars. A soft noise light field modulates star size (0–0.75 × pitch), the lattice is warped like rippled cloth, and it is darker behind the hero. Flat colour, no bloom. The bottom of the frame is about 20° bluer.
- **Sizes:** nearest-neighbour pitch 22.5 stage px (≈11 web px); superellipse n = 0.6; warp λ 400–700, amplitude ±10.
- **Motion:** hue drifts `#3A1416 → #5C1F30 → #683061 → #4C376E` once per shot (~1 s) and restarts at each cut. Gain ramps 0.45→1 over the first 500 ms. The field evolves at about 20–40 px/s. Background parallax zooms at about half the camera rate.
- **Tokens:** `texture.halftoneSparkle`, `color.mode.emberHalftone.dot*`.
- **Build:** a WebGL fragment shader (fbm warp, rotated lattice, star SDF `pow(|x|^n + |y|^n, 1/n)`, size = 0.36·L); recipe in s04 §E1. Canvas fallback: paths on a rotated grid sized from a low-res noise texture.

### B3 `halftone-dot-field`
- **Origin:** s06 23.58–27.78; fine 4 px variant on lit edges at 24.98, 25.55, 25.62+.
- **Anatomy:** a staggered round-dot lattice (vectors ±9.5, 8 stage px), dots up to 6 px, peak `#2A5B56` on `#02090C`. Dot size forms diagonal ribbons hugging the frame edges and fades behind the hero.
- **Tokens:** `texture.halftoneDot`, `color.mode.tealAgentic.halftoneDot`.
- **Build:** shader: `q = p + 12·vec2(sin(p.y/180 + .3t), cos(p.x/220 + .25t))`; `I = smoothstep(.35, .9, fbm(q/420 + .03t)) · edgeMask`; radius 3.2·I. Edge variant: `radial-gradient(circle, #5FCFC4 .8px, transparent 1.4px) 0 0/4px 4px`, masked to the lit edge.

### B4 `keyline-grid`
- **Origin:** s05 18.65–21.38.
- **Anatomy:** full-bleed hairlines tangent to every element's bounding box (left, right and top, plus the shared baseline). They are drawn **under** the surfaces and move with them every frame. This is not a regular grid.
- **Sizes:** 1 px `rgba(255,255,255,.22)`; horizontal lines very slightly violet.
- **Build:** a full-viewport SVG updated in the same rAF as the animation from `getBoundingClientRect()`, with `vector-effect: non-scaling-stroke` and `shape-rendering: crispEdges`.

### B5 `aura-field`
- **Origin:** s08 32.95–33.60 (call, warm), 34.4–34.98 (Live surface), 35.0–36.15 (lavender retreat), 36.4–37.2 (full-frame), 37.2–42.07 (screen aura + spotlight).
- **Anatomy:** 2–5 large blurred radial blobs anchored at the bottom of the screen over white, plus a white centre spotlight that funnels from content down to the controls. Hue rotates slowly mint → sky → periwinkle → lavender; the warm call variant runs purple → magenta → coral and keeps a red under-glow when a photo crossfades over it.
- **Motion:** blob drift on 8–12 s loops (e). Hue shift 380 ms linear (call). Retreat: translate down 40% over 900 ms ease-out. Photo crossfade 217 ms.
- **Tokens:** `gradient.liveSurface`, `gradient.screenAura`, `gradient.callAura`, `glow.aura`, `color.mode.lavenderVoice.aura*`.
- **Build:** absolutely positioned `radial-gradient(closest-side, var(--c), transparent)` blobs with `filter: blur(40–80px)` and `@property --c` colour transitions. For the photo state, set the gradient layer to `mix-blend-mode: multiply` under the photo.

### B6 `color-field-stage`
- **Origin:** s04 16.58–18.63.
- **Anatomy:** a perfectly flat full-bleed field whose colour is the key hue of the result shown on it. No noise, vignette or shadow.
- **Tokens:** `color.mode.colorField.*`.
- **Build:** `background: var(--key)`. Derive `--key` from the image (dominant saturated hue lifted toward L 0.85, or a deep saturated version for warm images).

---

## C. Inputs

### C1 `prompt-pill`
- **Origin:** s01 0.90–4.35 (comet hero), s03 13.0–13.77 (dark field), s04 14.85–16.57 (in-app + glass close-up), s06 23.58–24.50 (teal, feather-edged) and 25.62–26.68 (running), s07 27.80–28.78 (light search bar).
- **Anatomy:** a full-radius pill containing a leading "+" (centred on the left cap's arc centre), a placeholder or typed text whose cap-height centre sits on the pill axis, a caret, and trailing mic plus voice glyph (each centred in the right cap). Light variants add a trailing mode chip (C3).
- **Proportions (×H):** icon 0.25 H, stroke 0.019 H; text 0.21–0.24 H; "+"→text 0.29–0.40 H; mic→voice pitch 0.58 H; voice centre→end 0.55 H; padding-start 0.37 H. Empty aspect ≈3.6, typed ≈4.6 (it **widens symmetrically** as text grows). Hero stage 1068×185; web default H = 56–64.
- **Variants:**
  - `comet` (Spectral Night): no fill, no border, outline is A1 only, white 400 text.
  - `glass` (Ember): `rgba(6,3,8,.9)` over `backdrop-filter: blur(.25H)`, 1 px rim with two speculars (top peaks at 33% of width, bottom at 70%), text `#989698`, no shadow.
  - `field-dark` (Navy): `#101012`, r 79 stage, placeholder `#3A3B3D`.
  - `teal`: `#042921`, edges feathered ~20 px (no stroke), placeholder `#9DB9B3`, mic on a soft `#2B826F` disc.
  - `light` (search bar): white, 1 px `#EBEBEB`, `0 3px 14px rgba(32,33,36,.10)`, 1265×97 stage.
- **States:** `idle` · `focus` (caret appears) · `typing` (C5 trail, width grows) · `voice` (mic/wave active) · `running` (teal: lighter `#0D3632` fill with bottom light up to `#54B1A9`, status text, glowing stop button; gaps.md G6) · `pop-in` (scale 0.43→0.78 in 67 ms, then a long ease-out; contents de-blur, contrast 33→100%).
- **Motion:** comet variant enters with the group slide (`expoOutLong`, +443 px). Keyboard push-up 250 ms `cubic-bezier(.1,.9,.2,1)`. Bar lift −53 px on `lift` (400 ms) with 2:1 parallax against the wordmark.
- **Tokens:** `layout.promptPill`, `typography.rule.promptText`, `glow.glassRim`, `color.mode.*`, `blur.glassBackdrop`.
- **TM:** "Ask Gemini" copy, the 3-bar live-voice glyph next to a mic, and a G inside the pill. **Neutral:** "Ask anything" / "Describe what you need", a 4-bar or headphone glyph, no G.

### C2 `prompt-card`
- **Origin:** s07 28.78–29.28 (phone card), 29.28–30.90 (soft card).
- **Anatomy:** a multi-line rounded card (r = 0.267 h). Placeholder top-left; bottom row with a "+" chip at left and mic, scan and send at right. Soft card stage size 1108×311 (r 83); phone card 791×223 (r 59).
- **States:** `new` (`#FEFEFE` with a pillowy inset shading; arrives at ~1.1× and settles in 130 ms; left half washed out) · `focus` (fill tints to `#ECF0F3` over 330 ms; A2 sweep; controls pop; caret `#1A73E8` 4×61 stage) · `voice` (the + chip becomes a stop square in one frame; mic fades 80 ms; C6 track grows; camera ×1.08) · `done` (glow retracts, rim fades, exit).
- **Parts:** add/stop chip 138×105 stage `#DBDFE2`, glyph `#0A0E10`, stop square 40 stage r 4–5 `#070808`. Send pill 134×102 `#347FF5` with a white arrow; pops 0.64→1 in 170 ms on `pop`, no overshoot. Mic 42×57 `#0C0D0F`.
- **Tokens:** `color.mode.lightSearch.*`, `elevation.card`, `elevation.pillowInset`, `radius.rule.cardWide`, `motion.easing.pop`, `motion.easing.slideUp`.
- **TM:** the lens-style camera icon. **Neutral:** a generic scan icon (corner brackets plus dot).

### C3 `mode-chip`
- **Origin:** s07 27.80–28.78.
- **Anatomy:** a raised pill inside a search bar (inset 14 px top/bottom, 12 px right at stage). Icon (magnifier + small star) 28 stage, label 500 weight ~13 web px, 1 px border lit from the top-left (`#E9E9E9 → ~#FBFBFB`), outer shadow `0 2px 10px rgba(0,0,0,.06)`.
- **States:** `rest` · `hover` (cursor becomes a hand in one frame; A2 hover glow; header/footer dim; macro push).
- **TM:** the "AI Mode" label and its magnifier-sparkle icon. **Neutral:** "Ask" / "Deep mode" with a separate magnifier and a neutral star.

### C4 `caret`
- **Origin:** s03 13.45 (on 90 / off 500), s04 15.5–16.5 (solid while typing, off 467 ms after the last key), s07 29.55 (blue, static).
- **Spec:** width 0.011 H (≥1 px), height 0.21 H (≈1.4× cap). Colour is the text grey on dark or `#1A73E8` on light. Solid while typing and for 500 ms after, then blinks 530/530 (`00-overview` d20).

### C5 `typewriter-accent-trail`
- **Origin:** s04 15.50–16.50.
- **Anatomy:** constant cadence of 50 ms per char (linear). Each new glyph is drawn in the current accent (the halftone hue lifted to ~60% L: `#9B3D56 → #8E3E9A`) and decays to text grey over ~420 ms. The tail still shows faintly 450 ms after typing stops.
- **Build:** per-glyph span `animate([{color: accent}, {color: '#989698'}], {duration: 420, easing: 'cubic-bezier(.3,0,.4,1)'})`; typing via `setInterval(50)`.

### C6 `voice-waveform-track`
- **Origin:** s07 29.73–30.90.
- **Anatomy:** one row of cells at a 27.5 stage px pitch (≈13.5 web), masked to fade over 8% at both ends. Each cell morphs by amplitude: dot (12 px, `#C9CFE6` far to `#7285BD` near) → dash (24×20, `#4176E8`) → bar (28 px wide, up to 0.45 × card height, gradient `#BA8AF2 / #4A7DEE / #7E83E8`, symmetric about the centre line, 1.5 px soft edge).
- **Motion:** dots grow out from two seeds over 100 ms. Bars burst at the playhead: attack 67 ms ease-out, decay τ ≈ 400 ms. The track scrolls left at a constant ~270 stage px/s (~9 cells/s). The voiced region spreads a little faster than the scroll.
- **Tokens:** `gradient.voiceBar`, `texture.voiceTrack`, `motion.cadence.waveScroll`.
- **Build:** Canvas 2D at 60 fps with one amplitude per cell (mic RMS, or noise for demos). Recipe in s07 §E22.

### C7 `waveform-glyph`
- **Origin:** s05 19.23–19.77 (watch: 5 bars, heights 12/40/50/26/10 stage, pitch 11.75); s04/s06 (3 bars in prompt pills, heights 0.15/0.26/0.07 H).
- **Motion:** each bar jitters ±20% toward random targets every ~50 ms (6–8 Hz).
- **TM:** 3 bars next to a mic is a product voice cue. **Neutral:** 4–5 bars with a different rhythm.

### C8 `virtual-keyboard`
- **Origin:** s04 14.85–15.48 (dark), s06 26.7–27.78 (teal).
- **Anatomy:** dark: keys 31×42.6 pt `#252526`, glyphs `#AAAAAB` ~20 px lowercase, r ~6, no shadows, panel `#221626 → #090D15`. Teal: panel `#04221A → #0E382E`, caps `#2B6D5C`, glyphs `#B1F0E1`, glowing teal line on the top edge.
- **Motion:** rise 250 ms with a strong ease-out, pushing the input up (0.846→0.539 of device height).

---

## D. Buttons and controls

### D1 `icon-button`
- **Origin:** s03 10.72–13.77 (shape family), s04 15.48 (top bar), s05 21.35 (glow icon button), s06 24.2 (dock discs) and 25.55 (reply discs), s08 37.2–42.07 (voice controls).
- **Shapes:** circle · wide stadium (aspect 1.5–1.8) · tall stadium (0.6–0.65) · rounded tile (r 0.17–0.30 × short side) · squircle. Glyph 0.33–0.40 × short side.
- **Tones:** `navy` (`#1C2D73`, glyph `#A1BFF5`) · `primary` (`#3866E7`, white glyph) · `neutral` (`#151419`, glyph `#D6D7E2`) · `ember` (40 px `#1F1F1F`, white 24 px glyph) · `underglow` (`#161B27` + rim glow, 60 stage) · `dock` (60 dp `#35A58B`, glyph `#0F3E36`) · `light` (64 dp `#F5F8FD`, glyph `#44474A`, close X `#B3261E`, gap 17 dp).
- **States:** rest · hero (A6) · pressed (warm cream label) · disabled (far-layer darken).
- **TM:** dock glyphs (phone/messages/browser/camera) appear in themed brand style. **Neutral:** Material Symbols `call`, `chat_bubble`, `public`, `photo_camera`.

### D2 `hero-button`
- **Origin:** s03 10.72–11.63 (sparkle FAB 308 stage at f130 = 146 at f86), 11.63–12.70 (mic stadium 370×300 hero / 252×205 rest).
- **Anatomy:** a circle or wide stadium with one glyph (0.22–0.33 × size). Rest is navy; hero is `gradient.heroLit` with the bottom ~20% glowing.
- **Motion:** A6.
- **TM:** a white 4-point star FAB is generic, but see the sparkle rule (`00-overview` d18). **Neutral:** rounded-tip star or plus-sparkle.

### D3 `pill-button`
- **Origin:** s03 12.68 (tonal "Generate"), s05 18.65–19.22 (glow "Create"), s06 24.98 (outlined "Stop task" / "View progress") and 26.7 ("Add now"), s07 29.5 (send), s08 33.25 (call controls).
- **Variants:**
  - `tonal`: `#151419`, label `#A3A3A9`, r full. Press: label goes to cream `#F1E6BC` and the fill warms on the right for ~100 ms.
  - `glow`: `#16151A` slab with A3 inset rim light. Label 500 at ≈0.24 H. Enters with a width spring (`shapeStretch`, 11% overshoot) while the height eases out with no overshoot; rim creeps up 440 ms; text fades 400 ms.
  - `outlined`: transparent fill, 1.5 px `rgba(110,150,145,.35)`, label `#5BC3AC` 500, H 85 stage (≈34 web), gap 36 stage.
  - `primary` (send): `#347FF5`, white arrow, pop 0.64→1 in 170 ms.
  - `translucent` (call): 78×56 dp, white falling to ~80% alpha at the bottom so the aura shows through; label sits under the button in white 11 sp, 15 dp below.
- **Tokens:** `color.mode.*`, `glow.insetRimPill`, `spring.shapeStretch`, `motion.easing.pop`.

### D4 `assist-chip` (+ `input-chip`)
- **Origin:** s03 10.72–13.77.
- **Anatomy:** a full pill (Imagine is slightly less than full) with a leading filled icon (0.36 h) and a label 400–500. Neutral `#17161B` / `#131316`; primary `#2F55BF → #3667DD`, label `#B6CAF0`.
- **Input chip (file):** r 0.41 h (not full), `#1D1F23`, doc+sparkle glyph, truncated label, 43 stage close circle `#585C5D` holding a dark ×.
- **Build:** `inline-flex; gap: .6em; padding: 0 1.1em 0 .9em; border-radius: 999px`.

### D5 `segmented-button-group`
- **Origin:** s03 10.72 ($ / ✓ $$ / $$$).
- **Anatomy:** connected pills with gaps of ~3 stage px. Outer radius full, inner ≈ 0.75 of the outer. Selected item is lighter and carries a leading check. Dark unselected `#16235A`, glyph `#7790B4`.

### D6 `toggle-labeled`
- **Origin:** s03 11.45 ("Yes").
- **Anatomy:** track 164×58 stage, full radius, `#142559`. Thumb is a 39 stage circle `#9FA1AE` holding a dark check, inset 4. Inline label `#8097C1` 500.

### D7 `slider-expressive`
- **Origin:** s03 11.45.
- **Anatomy:** active track (rounded outer end r 24–30, tight inner end r 6) `#3666E4`, a 4–6 px gap, a 14×96 stage vertical bar handle r 7 extending ±5 beyond the track, another gap, then the inactive track `#1D2E76` with an inset end icon `#D5E1F9`. Static in the video.

### D8 `list-group-expressive`
- **Origin:** s03 10.72–12.5 ("Create new" / "Templates").
- **Anatomy:** stacked rows with a 2 px gap. Outer corners r 32, inner r 13 (f86 stage; web ≈16/6). Row `#181C1D`: leading icon, label 400 `#A8A8AD`, trailing arrow. Leading icon centre 39, text at 72, arrow 40 from the right (f86).

---

## E. Status and progress

### E1 `status-pill`
One "the system is working" pill in three tones.
- **`generating` (dark):** s03 12.85–13.77. Stadium `#17161B`, 556×160 stage close-up. Label 400 white; padding-start ≈0.4 H. E2 avatar carousel; A1 rim comet (`#4F78D8`, 50% at 8 px, 10% at 19 px out, 25% at 16 px in, **1.05 s per lap**). **Enter** (Generate → Generating, 12.683–13.28): press, hold ~130 ms, widen ×1.8 on `pillWiden` (+3–5% overshoot); blue→cyan fill sweeps L→R and drains L→R over 470 ms (167 in / ~120 hold / 180 out); the left cap bulges taller during the sweep ("speed squash"); then only the rim comet remains.
- **`shimmer` (light):** s08 38.93–39.97. White 725×207 stage pill, flat on `#EAF3FC`, no shadow. Icon 47 stage, gap 39, text 500. Each message swap restarts a 400 ms gradient sweep (`gradient.statusShimmer`) across text and icon. Dots tick 200 ms (1→3), message holds 450–520 ms. Enters as a blur-in in 100 ms (σ 15→0); exits blur 0.8→6.2 px and opacity →40%.
- **`running` (teal):** s06 25.62–26.68 (gaps.md G6). Prompt pill with fill `#0D3632` and bottom light ramping to `#54B1A9`; status text ("Estimating task..."); trailing stop button = 27 stage rounded-square outline `#B2FAF6` on a radial `#1F9D8F` disc (50% at ~30 stage px).
- **TM:** generating avatars are product icons. **Neutral:** white circles with generic glyphs, or dots `#5B8DEF #F2B33D #E8566C #3CC48F`.

### E2 `avatar-carousel`
- **Origin:** s03 12.85–13.77.
- **Anatomy:** 3 overlapping white circles (43–44 stage, step 38, overlap ~6). Every 300 ms a new avatar fades in at the left slot (40% ghost → full in ~60 ms), the stack shifts right one slot, and the rightmost fades out.

### E3 `morph-shape-loader`
- **Origin:** s06 25.62–27.78.
- **Anatomy:** a glossy gum-drop shape: radial `#24F2D0` centre → `#1BC09F` lower edge, `#26E6CA` rim light, faint dotted halftone halo just outside the lit edge. Polar form `r(θ) = R(1 + a2·cos2 + a4·cos4 + a8·cos8 + a10·cos10)`.
- **Keyframes:** cookie (a10 .046) → rounded square (a4 .095, a8 .01) → pebble (a2 .08, a4 .03) → clover (a4 .15, a8 .02).
- **Motion:** each morph takes 100 ms ease-in-out with +40° spin. Idle spin 20–26°/s. Morph only on progress milestones.
- **Tokens:** `gradient.tealGloss`, `motion.cadence.shapeIdleSpin`.
- **Build:** SVG path regenerated from interpolated coefficients each frame; add `drop-shadow(0 0 18px rgba(36,242,208,.25))`.

### E4 `loader-ring-expressive`
- **Origin:** s03 10.72–13.77.
- **Anatomy:** thick ring (172 stage, stroke ≈0.2 d, round caps), active arc `#294BA6`. A short detached track capsule `#17255B` sits in the gap with 10–15° clearances. The arc shrinks ~20°/s (300→240°); the capsule drifts.
- **Build:** two SVG circles with `pathLength=360` and dasharrays.

### E5 `split-progress`
- **Origin:** s06 24.52–25.05.
- **Anatomy:** a thin 3 px "spent" line (`#435D5B → #5E7C79`), a 27 stage gap, then a thick 13 px rounded "remaining" bar `#849290`. The split moves linearly (~750 stage px/s). The remaining bar shrinks from its left end; its right end stays fixed.
- **Note:** default in Teal Agentic. Other modes use a conventional thick-active bar (`00-overview` d16).

### E6 `progress-counter`
- **Origin:** s06 25.62–27.75.
- **Anatomy:** "NN% complete", proportional digits, slight space before "%", secondary colour. Steps +1 every 62–77 ms with hard digit swaps (no roll). Usually paired with a title "Crafting your …" (500, ≈22 web).

### E7 `listening-indicator`
- **Origin:** s08 36.5–37.2.
- **Anatomy:** three 6 stage dots (9 pitch), a 21 px gap, then the label "Listening" (≈13 sp, `#3F4344`). Dot opacity pulses 0.3→1 on a 600 ms loop, staggered 150 ms.

---

## F. Cards and surfaces

### F1 `slab-surface` (base)
- **Origin:** s05 (underglow slab), s06 (teal glass), s08 (frost).
- **Tones:** `underglow` (`#16151A` + 1 px rim `rgba(255,255,255,.035)` + top `inset 0 1px 0 rgba(255,255,255,.06)` + A3) · `teal-glass` (`#121E1A` with a radial `#366A67` bloom under the actions, side rim glow, bottom edge light, halftone spill) · `frost` (`rgba(255,255,255,.62)` + `backdrop-filter: blur(20px)`, on aura) · `soft` (`#ECF0F3` + `elevation.card`).
- **Radii:** portrait cards 0.168 × w; wide cards 0.267 × h.

### F2 `checklist-card`
- **Origin:** s05 19.78–21.38.
- **Anatomy (lineup 376×524 stage, r 63):** padding 48/33/41. Header row: icon 27 + kebab. Title 35 stage (400). 8 rows on a 40.6 pitch: radio ring Ø20 (2 px stroke), 17 gap, label 24 stage 400, optional filled rounded star 22 right-aligned.
- **Motion:** entry scale 0.88→1 over 317 ms `cubic-bezier(.15,.8,1,1)`. Rows reveal with 33 ms stagger, each 250 ms on `rowReveal`, opacity .1→1 and rise 9 px. Under-light ignites with the rows.

### F3 `suggestion-card` (+ `media` variant)
- **Origin:** s05 20.27–21.38.
- **Anatomy:** small card 164×151 r 36 stage: icon 17, micro label "Suggestion" (11 stage, 500), 2-line body 18/22. Media variant 261×336 r 46: inset image (17–18 side, 16 top, r ≈24), title 24/29, micro label at the bottom.
- **TM:** sparkle icon and third-party photo. **Neutral:** generic star or dot icon; gradient sky + SVG tree line.

### F4 `agent-task-card`
- **Origin:** s06 24.52–25.05; mini version on the home screen at 26.7–27.78.
- **Anatomy (824×425 stage, r ~64):** white app badge (85) at top-left, brand badge (68) at top-right, title 500 (≈29 stage), 2-line body (30/43), E5 split progress, two D3 outlined buttons (85 tall, gap 36). Tone F1 teal-glass.
- **Motion:** push-in 0.80→1 over ~450 ms `cubic-bezier(.25,.6,.4,1)`; progress linear.
- **TM:** AI spark badge, travel brand name and badge. **Neutral:** monochrome asterisk badge, monogram circle, copy "Preparing your trip / Searching for local guides…".

### F5 `generative-image-card`
- **Origin:** s04 16.58–18.63.
- **Anatomy:** a centred rounded image with no border or shadow. Target height ≈0.6 × viewport. Aspect changes only at cuts (4:3, then 3:4, then ~1:1).
- **Motion:** scale 0.82→1 with `settleCamera` (cut at ~0.97). Radius tightens 23–29% as it resolves (89.5→69, 73.5→54, 67.5→48 stage). **Fog reveal:** `mix(fog, photo, 1 − smoothstep(T − .18, T, map))`, where `map` is depth (near = 0) or luminance (dark first) or a bottom-to-top ramp. T runs 0.15→1.15 over 450 ms (750–800 ms for detailed images), and blur goes 24→0 px at the same time.
- **Tokens:** `color.mode.colorField.*`, `blur.imageReveal`, `radius.rule.cardImageStart`.
- **Build:** WebGL shader, or CSS: fog layer + blurred photo + a pre-rendered map PNG as `mask-image` with an animated threshold (SVG `feComponentTransfer` intercept).
- **Neutral:** your own images and maps; never reuse the source photos.

### F6 `sources-card`
- **Origin:** s08 40.95–42.07.
- **Anatomy:** frost container `#EBEFF8` (716×251 stage, r ~24 dp, padding 7 dp). Header 46 stage: link glyph, "3 sources" 14 sp 500, "View All" link `#0B57D0` 500. Inner white row r ~20 dp: app glyph 24 dp, title 16 sp 500 single-line ellipsis, meta 12 sp `#444746`.
- **Motion:** container opacity and blur 8→0 in 150 ms; row rises 43 stage over 430 ms on `emphasizedDecel`; content above is pushed up 130 stage over 500 ms (same curve).
- **TM:** mail app M icon. **Neutral:** envelope glyph tinted with the accent.

### F7 `result-sheet`
- **Origin:** s08 31.92–32.93.
- **Anatomy:** bottom sheet, top radius 28 dp, handle 32×4 `#C4C7C5`. Contents: query field pill (320×48 dp `#F0F2F5`) with mic, a separate 48 dp circle; tabs (13 px `#444746`, active has a 2 px underline); summary header (star + label 500); body 15/22 `#1F1F1F` with bold runs; link chip 24×18 `#E8EEF8`; image strip r 16.
- **Motion:** translateY 90→0 over 450 ms on `sheet`, starting 33 ms before the cut. Text fades in 130 ms linear.
- **TM:** tab names and the summary label are product terms. **Neutral:** "Smart summary", "All", "Similar", "Shopping".

### F8 `map-result-card` (TM-derived)
- **Origin:** s05 21.35 (inside the phone slab).
- **Anatomy:** 297×393 stage, r ~25. Dark shaded relief (`#232743 … #393653`), 2 px white route line, marker, two place labels (12–13 px 500, white with dark halo).
- **Neutral:** SVG `feTurbulence` (baseFrequency .012, 4 octaves) → `feDiffuseLighting` (az 315, el 35) → colour matrix to `#232743…#3A3A5A`; a circular dot marker (Ø14 `#DF6685` with a 3 px white ring) instead of a teardrop pin.

### F9 `glass-tile` / `media-stack`
- **Origin:** s03 10.72 (blue-flash frame only).
- **Anatomy:** glass tile 156 stage r ~40, nearly transparent body with a bright specular on the bottom-right edge fading toward the top-left. Media stack: two overlapping cards, back one rotated +4°, labels at the corners.
- **Build:** `backdrop-filter: blur(20px); background: rgba(255,255,255,.04); box-shadow: inset -2px -3px 0 rgba(140,190,255,.7), inset -10px -14px 24px -12px rgba(90,150,255,.6)`.

---

## G. Conversation and text

### G1 `chat-bubble`
- **Origin:** s05 21.35 (query bubble), s06 25.08 (watch bubble), 26.7–27.78 (teal thread), s08 37.2–38.85 (transcript), 39.98–42.07 (answer).
- **Variants:**
  - `query` (dark): `#202427`, r full (36.5 stage), 18/23 stage text.
  - `transcript` (light, user): white, r 14 dp, padding 18/20 dp, 16 sp 400 `#0B0B0B`, shadow `elevation.bubble`. **Right-anchored**: it grows leftward as words pop in (mean 150 ms ±30, no tween, width snaps in one frame) and may **overhang the device** by ~50 dp.
  - `answer` (light, AI): left-anchored, overhangs left by ~45 dp, 110 ms per word. A 34 dp white sparkle chip sits 7 dp above it; its star drifts blue → `#949EF6`.
  - `teal-in` `#0B332A` / `teal-out` `#12C49D` (r ~28 stage), compose pill `#032119`, send disc `#12D3A8`.
  - `watch` `#0F2A25` r ~50 stage, 46/52 stage text `#DEFDF7`.
- **TM:** "RCS Message", real-person avatar and name. **Neutral:** initials avatar, generic name, "Message".

### G2 `greeting`
- **Origin:** s04 14.85 ("Hi Jordan, what's on your mind?"), s07 28.80 ("Hi Jordan" with gradient name), s08 35.9–37.2 (full-frame headline + quote + listening).
- **Anatomy:** centred, 400 weight, line height 1.24–1.34. The name may carry a slowly drifting blue↔periwinkle gradient (`gradient.nameShimmer`, 500 weight).
- **Motion:** quick fade grey→ink in 80 ms (s04). Name gradient fades in from black over ~100 ms after the text lands (s07). Full reveal (s08): G3 word mode, then **ink shift** `#A8BAF0 → #4767CC` (peak) → black over 600 ms, starting ~300 ms after the first word; block rises 28 stage.
- **TM:** product names inside greetings. **Neutral:** "start talking to your inbox".

### G3 `blur-reveal-text`
- **Origin:** s01 1.70–2.95 (letters), s08 36.47–36.87 (words); s01 1.62–1.95 (icon de-blur).
- **Spec:** `letter` = 68 ms stagger, 450 ms each. `word` = 50 ms stagger, 350 ms each, plus 70–100 ms between lines. Both run `filter: blur(10px) → 0; opacity 0 (or .25) → 1` on `blurReveal`. Icons de-blur 10→0 in 330 ms.

---

## H. Devices and app chrome

### H1 `device-frame`
- **Origin:** s04 14.85 (dark), s06 23.58 / 26.7 (teal), s05 21.35 (bezel-less slab), s07 28.78 (light), s08 31.4–42.07 (light).
- **Anatomy:** outer shell, screen, status bar ("9:30" 14 sp 500, punch-hole 28 dp centred, signal/wifi/battery cluster), home indicator 108×3 dp `#1E1F20` 26 stage above the bottom. Edge-fade masks: the top or bottom of the device fades to the canvas over ~26% of its height (linear alpha).
- **Default geometry (s08 fit):** aspect 0.459, outer r 0.105 w, screen r 0.083 w, bezel 0.025 w.
- **Tones:** `light` (`#ECF1F5` / `#EFF3F6`) · `dark` (environment-tinted 1–2 px rim + `#170A1C` 10 px band) · `teal` (`#000503`, 1.5 px `#1D473D` rim, screen inner highlight `#6DBAB2` sides / `#98E7E4` bottom, glowing wallpaper) · `slab` (no bezel, `#16151A`, r 0.22 w).
- **TM:** island-style camera, OEM proportions. **Neutral:** generic slab, small punch-hole, no hardware cues.

### H2 `app-top-bar`
- **Origin:** s04 15.48, s08 34.12.
- **Anatomy:** dark: two 40 pt `#1F1F1F` circles (menu, new). Light mail: hamburger `#444746`, Ask field pill (247×55 dp), a separate star button, 48 dp avatar.
- **TM:** dashed-circle pencil "new chat" glyph, "Ask <product>" copy. **Neutral:** plain pencil or "+", "Ask your inbox".

### H3 `watch-surface`
- **Origin:** s05 19.23–19.77 (analog listening face), s06 25.07–25.60 (round display with chip).
- **Analog face:** bezel-less circle `#151419`; bottom light as a vertical gradient (1.4% of d `#ABCCFA` → 22.8% `#1F2548` → body by 48%); 60 ticks, rotated numerals every 5 min, rounded hour bars, triangle at 12, dots at 3/9; skeleton hands at 10:10 (hour 0.59 r, minute 0.76 r); seconds hand sweeping 12.9°/s; C7 5-bar waveform.
- **Round display:** rim 1–2 px `#245349`, surface `#000C0A → #112825` at the edge, curved dim time at the top, edge scroll indicator. Content scrolls with τ 150 ms. **Action chip:** `#010C0D`, r ~80 stage, bottom rim light `#649793` + halftone, star glyph `#9DD0C5`, 2-line title 500 `#E0FAF6`, subtitle `#B3E2D9`. Reply discs ~115 stage `#1D4E46`.
- **TM:** chip star is AI-brand-adjacent. **Neutral:** 6-point asterisk or rounded plus.

### H4 `inbox-row` (TM context)
- **Origin:** s08 34.12–34.98.
- **Anatomy:** card `#F6FAFD` on `#E1EAF3`, top r 28 dp. Avatar 48 dp, sender 16 sp (600) + count, time 500 + unread dot `#0B57D0`, subject 600, snippet 400 `#5F6368`, star. Attachment chip: outlined pill 174×30 dp with a 1 dp `#8E9293` outline. Lower rows have depth-of-field blur 6–10 px and fade to white.
- **Neutral:** generic mail product name; senders and subjects are fictional and can stay.

### H5 `search-home-chrome` (TM context)
- **Origin:** s07 27.80–28.22.
- **Anatomy:** header links 23 stage 400 `#1F1F1F`, icon cluster, 50 stage avatar; centred wordmark (TM); search bar (C1 light); footer band `#F2F6F7` 74 stage tall with link groups.
- **Motion:** `chrome-dim` (K13) when the primary control is hovered.
- **Neutral:** one-word wordmark in Flex 500 with per-letter tints from `edgeLightSource`; neutral links; sprout icon.

### H6 `overlay-tray` (TM context)
- **Origin:** s08 31.4–31.9.
- **Anatomy:** a frosted outer tray (white ~70%, blur 16, r full, padding 10) holding nested white pills and circles; a translucent top bar with a centred wordmark and dark translucent circle buttons; a scrim over the app (white becomes `#D3DCD8`).
- **Neutral:** product name in Flex 600 white; a monochrome lens glyph instead of the G.

---

## I. Selection

### I1 `lasso-comet`
- **Origin:** s08 31.35–31.90.
- **Anatomy:** an opaque near-white head disc (52 stage ≈ 12.5% of screen width, `#F8F8FA`, 1–3 px `#DEF5FF` rim) leading a stroked trail: `#A0A0F8` in the last ~90°, then `#3388DC`, oldest `#3370C8`. Core 8 px; near the head 10–12 px with ~2 px soft edge; the newest 100 px is a 25 px blurred smear that collapses into the crisp line.
- **Path:** a rotated ellipse (stage semi-axes 153×110, 33°) drawn **300° CCW**, 833 px of arc.
- **Motion:** 550 ms on `cometDraw`, starting ~50 ms before the cut. The head stretches along the tangent at speed (×1.5, blur 2 px). The head stays until the next state.
- **Build:** SVG path twice (blurred underlay 14 px at .6, crisp 8 px round caps); colour by ~24 sub-paths or a tangent-aligned gradient; `stroke-dashoffset` L→0; head on `offset-path`.

### I2 `selection-brackets`
- **Origin:** s08 32.08–32.93.
- **Anatomy:** 4 white corner brackets (5 px stroke, round caps, corner r ~28, arms ~35 stage) around a rect. Outside darkened 30% (`box-shadow: 0 0 0 100vmax rgba(0,0,0,.3)`). Spectrum halo outside, colour by angle, 50% at +12 px, 10% at +32, screen blend.
- **Motion:** brackets appear at full size ~150 ms after the cut; halo intensifies over 400 ms.
- **TM:** the blue/green/yellow/red ring is brand-associated. **Neutral:** violet `#8B7CF6` → cyan `#3CC7E8` → lime `#9BE15D` → amber `#F6B44B`, or a single hue.

---

## J. Glyph techniques

### J1 `conic-glyph`
- **Origin:** s02 5.38–6.38, 46.33–48.98 (hero glyph, TM); s02 4.37–5.37 (macro).
- **Technique:** a silhouette used as a mask over `conic-gradient(from var(--a))` with the full wheel. Colour is flat across the stroke and edges are crisp. **Hidden gap:** park the bridge hues (magenta/violet) in the glyph's opening so it reads as clean plateaus at rest and shows the full wheel only while spinning.
- **Motion:** `arrive` (870 ms) scale 0.64→1 together with `--a` −75°→0. End-card variant: 266→232 px, CCW ~225° on `settle`.
- **TM:** the G silhouette and four-colour arrangement. **Neutral:** open C-ring (300° arc, butt ends at 30°/75°) or a letterless hook. Never add a crossbar.

### J2 `gradient-icon`
- **Origin:** s02 42.37–46.32 (all icons TM).
- **Technique:** path-following multi-hue blends (80–120 px transitions) built as blurred colour regions **clipped by a crisp silhouette**. Single-hue icons get a soft tint blob of a neighbouring hue (35–50% of size). Depth comes from an offset back layer (40–60 px, 8–15% darker or lighter), never a shadow. Cut-outs are white.
- **Entry:** one sub-part arrives with a directional smear (`feGaussianBlur stdDeviation="0 12"` decaying 150–300 ms) while the icon pushes in 3–9% on `settle`.
- **Neutral:** generic shapes (bubble without a smile, cloud, rounded doc, house outline, pin, heart, bulb, wallet, play card). Avoid the M letter, the 3-segment triangle, the 4-colour pinwheel, the "31" calendar and any G.

### J3 `ai-action-bubble`
- **Origin:** s03 9.62–10.70.
- **Anatomy:** circle (238 stage at rest, 206 pre-wave). Outline glyph at 0.36 d with a filled 4-point star badge at its top-right (28–32 stage). Ink is a tonal on-colour (dark tint on light bubbles, light tint on dark ones). The pre-wave fill is flat; the energised fill is `linear-gradient(135deg, A 20%, B 85%)` plus a soft radial highlight.
- **Motion (per bubble):** anticipation −5% (70 ms) → pop ×1.26 into a squircle (r 0.20–0.28) pushed 60–90 px along the wave (130 ms) → hold 67 ms → relax to circle (100 ms) at ×1.155 of pre-size → offset drifts back with τ 160 ms. Fill flashes brighter with an inner radial glow during the squircle.
- **Build:** the per-bubble colour table is in s03 §2.4. Swap flat→gradient by crossfading two layers. Squircle via SVG path or `border-radius: 26%`.

### J4 `energy-ring` (+ `orbit-particles`)
- **Origin:** s02 6.50–7.57.
- **Anatomy:** conic ring (`gradient.spectrumConic`, hue increases clockwise), inner/outer 0.55, stroke 0.45 R. 12 particles in 4 hue groups (big d ≈ 0.2 R, plus 2 satellites ≈ 0.12 R in the next lighter bridge hue) on an orbit at 1.21 R. Particles are born from the rim and stretched tangentially by angular velocity.
- **Motion:** spin 342° CW + scale 0.568→1 on `settle` (930 ms). Satellites split off with 4–22 frame staggers. Collapse is ease-in 170 ms with radial stretch.

### J5 `spark-star`
- **Origin:** s03 13.93–14.83 (multicolour toss, TM-adjacent); s03/s05/s06/s08 (monochrome sparkle glyphs).
- **Shape:** concave 4-tip star; source valley/tip = 0.53 and sharp tips.
- **Neutral (required):** valley 0.42 with rounded tips, or a 6/8-point twinkle. Fill is mono or a 2–3 colour ramp from your own palette (`#7AA2FF → #B48CFF → #FF9FD1`). Keep the toss technique: rise 450 ms `cubic-bezier(.15,.75,.3,1)`, fall 450 ms `cubic-bezier(.6,0,.9,.4)`, scale ×2, spin ~230° CW (550, then 190, then 245°/s), bloom σ ~12 px, 1-D motion blur at speed.

---

## K. Motion and transition utilities

| # | Utility | Origin | Spec |
|---|---|---|---|
| K1 | `cut-on-motion` | all segments | Swap scenes on a frame boundary while the outgoing move is still accelerating and the incoming one already moving (exp settle τ 150–330 ms). |
| K2 | `match-cut-zoom` | s03 10.717, s04 15.500, s04 14.85, s08 36.167 | Keep one element's centre; scale jumps ×2.5 (bar) or zooms through the screen (×2.48). Sell it with K3/A7 or continuous camera motion. |
| K3 | `color-wash-cut` | s04 17.10, 17.65 | 3 frames: outgoing frame 50%, then 75% covered by the next field colour, then a hard cut (≈50 ms). Hides aspect jumps. |
| K4 | `defocus-out` | s03 13.78–14.02 | blur 0→16 px and brightness 1→0, both linear over 233 ms. A single bright element above it carries the eye. |
| K5 | `blur-dissolve` | s08 38.87–39.25 | Outgoing blur 0→30 px + fade over 380 ms on `emphasizedAccel`; incoming blur 16→0, scale 1.04→1, over 100–120 ms starting 60 ms in. |
| K6 | `dip-to-white` | s08 34.73–35.17 | Surface brightens over 250 ms, cut to near-white, new layer ghosts in over 170 ms. |
| K7 | `perspective-exit` | s07 30.80–30.95 | `perspective(1600px) rotateY(9deg) scale(.78)` + blur 10 px + fade, 150 ms `exitRecede`, overlapping the next card's fade-in by 50 ms. |
| K8 | `tilt-settle` | s08 30.93–31.33, 32.95–33.58, 35.0–35.93 | rotateY −16…−19° (or rotateX +10°) with scale 1.15–1.22 → flat over 420–900 ms on `tiltSettle`. |
| K9 | `shape-match-cut` | s08 31.27–31.40 | Accelerating shrink (`cubic-bezier(.4,0,1,1)`, 140 ms) while the corner radius collapses 96→0 to match the next shot's rect. |
| K10 | `container-transform` | s08 34.20–34.48 | Pill field → full surface in 283 ms: height first (0–60%), width 20–100%; background crossfade at 50–70%; placeholder out by 30%; new label in at 50–100%. |
| K11 | `camera-rig` | s01, s03, s04, s05, s07, s08 | `settle` pull-back (scale k→1, `settleCamera` 1200 ms, cut at 0.97); `macro-push` (×1.77→×3 + roll −1.3°→0, `push` 550 ms); `spring-hop` (pan with `spring.cameraPan`, 3–4 parallax layers ×0.8/0.95/1.05/1.25, far layers 6–10% darker, no idle float); `speed-ramp` (enter `cubic-bezier(.12,.78,.95,1)` 317–383 ms → drift 0.3–0.6% per frame → `accelerateIntoCut` +10–21%); `drift` (2–3% scale per second, linear). |
| K12 | `staggered-reveal` | s05 19.8, s08 36.47 | Rows 33 ms / words 50 ms / letters 68 ms; opacity .1→1 plus a 9 px rise or a blur 10→0. |
| K13 | `chrome-dim` | s07 28.13 | Secondary chrome (header, footer) fades linearly toward 0 over ≥250 ms when the primary control gets intent. |
| K14 | `directional-smear` | s02, s06 22.05–22.48 | Blur only along the motion direction, only on the moving part: SVG `feGaussianBlur stdDeviation="x 0"`, decaying exponentially over 170–250 ms; or a blurred ghost copy trailing 60–95 px. |
| K15 | `pointer-demo` | s07 27.80–28.78 | Scripted SVG cursor sprite: the arrow swaps to a hand in one frame when its tip crosses the control edge. Real UIs use `cursor: pointer`. |
| K16 | `glow-ignite` | s05 20.37–20.92 | Animate `--glow` 0→1 with a 150–200 ms ease-out, staggered 70 ms from the item nearest the light. |
| K17 | `hue-drift` | s04, s08 | Slow background hue rotation per shot (~1 s red→violet in ember mode; seconds-long sky→lavender in voice mode). |

---

## Set pieces (full-screen recipes)

Each recipe is a self-contained choreography. Times are relative to the set piece start unless absolute times are given in brackets.

### SP1 Aurora bloom → comet pill (0.00–4.35)
1. Black for 83 ms. B1 aurora sweeps right→left for 1417 ms (`lightSweep`), peaking at 190–320 ms, then fading. Violet haze holds until 2.5 s and is gone at 3.25 s.
2. At 0.90 the A4 streak pops on (230 stage px, y = pill bottom). Its head runs ~1100 px/s along the bottom edge and up the left cap; the group (pill, icon, text) slides +443→0 px over 2500 ms on `expoOutLong`.
3. The far edge wipes on in 150 ms (1.68–1.83). The "+" de-blurs (1.62–1.95). Placeholder letters reveal with 68 ms stagger (1.70–2.95).
4. A1 orbit with a constant 50.7% length; speed slow-middle; a pull-back ×1→×0.964 eases in from 2.9 s.
5. Cut to the next scene while the comet and zoom are still accelerating.
Neutral copy and ramp per A1.

### SP2 Macro glyph sweep + centre-out wipe (4.367–5.38)
1. A 12× close-up of a thick arc on white draws CCW at 255°/s. A hue front races toward its leading end (green→red in 333 ms). Only the moving end is smeared (K14).
2. Cut. A second macro (thick bar) slides left with a horizontal smear while a **centre-out wipe** steps through hues every 67 ms. Each new hue grows from the medial axis (SDF or erode-stack) and the old hue remains as a rim.
3. Cut to the whole glyph (J1). Neutral: an open ring or abstract bar, not a G.

### SP3 Ring + orbit particles (6.40–7.58)
1. The glyph morphs into a ring at peak velocity: 6 frames, blur peaks at 6 px, the mask crossfades and the hue direction flips.
2. J4 ring spins 342° and scales on `settle`. Big particles are born from the rim at +300 ms and satellites split off.
3. Collapse with ease-in over 170 ms, particles lagging and stretching radially, then cut mid-implosion.

### SP4 Planet + moons beat cycle (7.58–9.60)
- A half-dome (R 0.665 × frame height, centre 1.33 × H below the top) carries a horizontal 9-stop hue gradient centred on the beat hue. It scrolls 140 px per 500 ms beat (expo-out) in the satellites' direction.
- A big ball (d ≈ 0.18 H) rack-focuses 80→0 px over 370 ms. Two satellites ride an orbit concentric with the dome (r ≈ 0.87 H) and spiral outward (τ ≈ 220 ms); the second is born from the ball 12–16 frames in.
- Four beats (green, red, blue, yellow) with hard cuts; direction alternates R, L, R, L. The outgoing hue is smeared on the leading side for 10–15 frames.

### SP5 Bubble-grid ripple → match cut (9.617–10.717)
1. A staggered grid of J3 bubbles on white; the wave front is already in progress at the top-left at the cut.
2. A diagonal ripple at 36° below horizontal, 67 ms per column, 500 ms sweep: anticipation → squircle pop → relax → drift back. The fill turns from flat to an energised gradient.
3. The centre bubble accelerates toward camera (237→267 in 133 ms). Cut to the cloud on the same centre with an A7 flash.

### SP6 Component-cloud spring tour (10.717–13.783)
1. ~55 floating controls (D1–D8, E4, C1 field-dark) on black across 3–4 parallax layers, with no idle float.
2. Dolly-in ×1.42 (`dollyIn`, 800 ms). Hero 1 gets A6.
3. Spring pan (`cameraPan`) to hero 2: the previous hero shrinks and dims faster than the new one grows.
4. Spring pan to the tonal button. It is pressed → widens → sweep → E1 `generating` (SP7).
5. K4 defocus-out while a single bright element (SP8) rises above the blur.

### SP7 Generate → Generating morph (12.683–13.283)
- 0 ms press: label goes cream, fill warms right. +130 ms: width grows (`pillWiden`, ×1.8, +3–5% overshoot). +167 ms: label swaps; a blue→cyan sweep enters from the left with the left cap bulging. +350 ms: sweep full (`#3C8BF9 → #54CFF9`). +400 ms: drain L→R. +600 ms: body dark; rim comet circulates at 1.05 s per lap; avatars step every 300 ms.

### SP8 Spark toss (13.933–14.833)
J5 neutral star enters from below the frame, decelerates to an apex at y ≈ 0.19 H after 450 ms, grows ×2 and spins CW. It then accelerates down and out the bottom, landing where the next shot's input bar sits (position match cut).

### SP9 Halftone typing → colour-field reveal (14.85–18.65)
1. A device on the B2 halftone pulls back (`settleCamera`). The keyboard rises and pushes the prompt up. Greeting fades in 80 ms.
2. Scale match cut onto the C1 `glass` bar. C5 typing at 50 ms per char with accent trail; the bar widens symmetrically; camera pull-back τ 315 ms; the halftone hue drifts red→violet and gain ramps up.
3. Hard cut to B6 + F5 card 1 (fog reveal ~450 ms, radius tighten). K3 colour wash → card 2 (different aspect, same height) → K3 → card 3 (750–800 ms reveal). Hard cut out.

### SP10 Device continuum keyline lineup (18.65–21.38)
1. Three ~0.5 s hero close-ups (D3 glow pill, H3 analog watch, F2 checklist), each with B4 keylines on its bbox. Each enters with an expo-out, drifts, then accelerates into the cut; consecutive heroes are size-matched (pill w ≈ watch d ≈ card w).
2. The checklist exits right (+80 px ease-in) and dissolves for 1–2 frames into the lineup: 7 F1 underglow surfaces bottom-aligned on one baseline, heights ×1.55 per step, gaps 24–28 stage.
3. The lineup pans right and settles (`lineupSettle`; gaps compress from 41.7 to 25 stage px). K16 glows ignite right→left. Keylines track every bbox. Hold 2 frames, then cut.

### SP11 Liquid blob genesis (21.40–22.48)
- On `#000E0F` a 220 px mint circle stretches to 692×322 (`blobStretch` 333 ms; height settles 167 ms), creeps, then pulses to 962 wide with `shapeStretch` overshoot and back. A cyan sheen sweeps left cap → top → right cap (a light source moving around it). From +650 ms a blurred cyan ghost smears 60→95 px to the right (anticipating the next motion). Radius is always h/2.

### SP12 Dot-to-pill activation lens (22.50–23.57)
- One column of discs (size ×1.15 per step upward). A fixed screen-space band reshapes discs passing through it: width ×(1 + 1.12·w) up to aspect 2.12, colour mint→cyan, where `w` is a smoothstep window. The band centre moves 860→760 and its half-width 110→600 stage px.
- Camera: exponential-decay zoom (max 5.75% per frame, total ×2.9) plus a downward pan that accelerates to 100 px per frame. The last pill match-cuts into the next shot's prompt bar, which slides down.

### SP13 Agent progress with shape morph (25.617–27.783)
- A device mosaic pulls back ×0.81 into a constant drift. Title "Crafting your …" plus E6 counter (+1 per 62–77 ms). E3 morphs on milestones: cookie → square (100 ms, +40°) → pebble → (cut) → clover, idle spin 20–26°/s. Neighbour devices show C1 `running`, F4 mini card and a G1 teal thread with C8 keyboard. A 5-device row settles after the cut.

### SP14 Hover → macro push → comet sweep → voice (27.80–30.95)
1. Light homepage: wordmark and bar lift (2:1 parallax, `lift`). The cursor becomes a hand on the C3 chip, the A2 hover glow fades in, K13 chrome dims.
2. Cut. Macro push ×1.77→3 + roll −1.29→0 (`push`); the glow arc rotates 90° CCW.
3. Soft cut. Light phone greeting; the C2 card slides up 198 px in 133 ms; the comet runs the top edge (230 ms).
4. Cut. C2 soft card: comet does 1.13 laps (`cometSweep`), fill tints, controls pop, caret.
5. State change (no cut): + becomes stop, C6 track grows and bars burst; glow retracts to a rim and fades by +700 ms; camera ×1.08 then pull-back.
6. K7 perspective exit into the next card.

### SP15 Lasso → visual result (30.92–32.93)
1. K8 tilt-settle on a photo card, then K9 shape match cut into a post image inside a device.
2. I1 lasso comet draws 300° CCW in 550 ms over the subject (device keeps pulling back).
3. Cut. I2 brackets snap on at full size; outside dims; the halo intensifies; the F7 sheet rises (`sheet` 450 ms) and the photo scrolls up in sync.

### SP16 Field → voice surface → greeting (34.12–37.20)
1. Push-in on a light app (`cubic-bezier(.3,.3,0,.9)` 700 ms). K10 container transform: the Ask field becomes the full-screen B5 surface (height first, 283 ms); the "Voice" header fades in.
2. K6 dip to white. A tilted device ghosts in and settles (900 ms); the lavender aura retreats to the bottom.
3. Zoom-through match cut to a full-frame G2 greeting: word blur reveal (50 ms), ink shift blue→black (600 ms), quote line, E7 listening; the background aura fades.

### SP17 Voice conversation: transcript → status → answer (37.20–42.08)
1. Device bottom close-up with B5 screen aura (periwinkle) and white spotlight; D1 light mic and close buttons. The G1 transcript bubble types at 150 ms per word, right-anchored, breaking out of the device.
2. K5 blur dissolve into `#EAF3FC`; the bubble resolves into E1 `shimmer` (two messages, 200 ms dots, 400 ms sweeps), then blurs out.
3. The device resolves from blur and pulls back. The G1 answer bubble types at 110 ms per word with a sparkle chip. F6 sources card rises and pushes the answer up 130 stage on `emphasizedDecel`. Aura drifts to lavender.

### SP18 Icon parade strobe → end mark (42.08–50.0)
1. A5 macro stroke draw over a gradient field, then cut to the whole J2 icon.
2. Hard cuts through J2 icons with holds of 550→83 ms (×≈0.8 per cut). Each enters with a partial directional smear and a 3–9% push-in.
3. 12 fps strobe: 11 static icons at 83 ms, shrinking from ~0.46 H to ~0.23 H, converging on the end-mark size.
4. End mark (J1 neutral form) cuts in at ×1.15, spins its conic ~225° CCW and settles over ~1.1 s, holds ~1.5 s, then hard cut to black.
**All icons in the source are TM.** Rebuild only with neutral J2 shapes and a neutral J1 mark.

---

## Count

Catalogue entries: A 7 + B 6 + C 8 + D 8 + E 7 + F 9 + G 3 + H 6 + I 2 + J 5 = **61 components**, plus **17 motion/transition utilities** (K1–K17) and **18 set pieces** (SP1–SP18).
