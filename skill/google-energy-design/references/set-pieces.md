# Set pieces SP1-SP18

Full-screen choreographies from the film, written so an agent can rebuild them. Brackets give absolute video times (t = frame / 60); bullet times are relative to the set piece start unless absolute. Coordinates are 1920 x 1080 film px. Every G in the film becomes the **C mark**; every product name and icon becomes its neutral form (see `trademark-and-licensing.md`). Rebuilt scenes: https://energy.daishuge.win/scenes/ (`film-atlas.md` maps shots to scenes).

Build pattern for all of them: one `render(t)` that is pure in t (see `motion.md` section 6), a canvas for light and glyphs, DOM for type and UI.

---

## SP1 Aurora bloom -> comet pill [0.000-4.350] · night

1. 0-0.083: black. 0.083: `createAurora(...).render(t - 0.083)`: bottom rainbow strip slides right -> left (red stop x 4099 -> -205) over 1417 ms on `lightSweep`; brightness peaks 0.27-0.40, falls to 0.13 by 1.37; violet haze `#160C17` holds to ~2.5 s, gone by 3.25.
2. 0.90: light streak pops on at the pill's bottom edge already ~230 px long; head runs ~1100 px/s along the bottom and up the left cap (tail pinned), stalls at 10 o'clock 1.53-1.68; the whole group (pill, "+", text) slides from +443 px to 0 over 2500 ms on `expoOutLong`.
3. 1.68-1.83: far (top) edge wipes on in 150 ms. 1.62-1.95: "+" de-blurs (10 -> 0 px). 1.70-2.95: placeholder letters reveal (68 ms stagger, 450 ms each, `createBlurReveal` letter mode).
4. 1.83-4.35: comet orbit at constant length 50.7% of the perimeter, clockwise, slow-middle speed (arc centre `c = 751.7 + 706.3 tau - 487.8 tau^2 + 138.5 tau^3` px, tau = t - 1.833, for a 1068 x 185 pill; scale by perimeter); from 2.9 s the camera pulls back to x0.964.
5. 4.367: hard cut to white while comet and zoom still accelerate.

Neutral: copy "Describe your idea" (not "Ask anything" on this hero), neutral comet ramp (`COMET_NEUTRAL_TRAIL`) or one accent. Starter: `examples/dark-prompt-hero.html`.

## SP2 Macro C sweep + centre-out wipe [4.367-5.383] · paper

1. 4.367-4.850: 12x close-up of the C arc on white (top-left part of a huge C: `cMarkPath({ size: ~2800 })` clipped to frame, filled with the C conic). It draws counter-clockwise at 255 deg/s; a hue front races toward the leading end green -> yellow -> orange -> red -> pink in 333 ms; only the moving end is smeared (directional blur).
2. 4.867-5.367: cut; a second macro of the C stroke slides left with horizontal smear while a **centre-out wipe** steps through hues every 67 ms (film: green -> yellow -> red -> pink -> violet -> blue; rebuild: steps around the C mark's own wheel, `CONIC_STOPS.cmark`, never the glyph's four flat colours); each new hue grows from the stroke's medial axis and the old hue remains as a rim. **Never add a crossbar** (that is the G).
3. 5.383: cut to the whole mark (SP3 entry).

## SP3 C mark arrive -> ring + orbit particles [5.383-7.583] · paper

1. 5.383-6.383: hero C centred: size 150 -> 233 px on `arrive` (870 ms) while the conic turns +75 deg -> 0 (counter-clockwise into rest). At rest the magenta/violet band is hidden in the opening and the visible arc is one continuous ramp. (The film's glyph rests on four flat plateaus; do not copy that: it is the G's arrangement.)
2. 6.400-6.483 (6 frames): glyph -> ring morph at peak velocity: `drawCMarkMorph(ctx, p, { cx, cy, angle, ringAngle })` with p 0 -> 1; the opening closes to a 3-degree hairline, size grows back-loaded to 356, blur rises to 2 px on the last frame, the ring fades in only on the last frame (0.4), hue direction flips (measured table `CMARK_MORPH_FRAMES`). Then particles: per-group births (`ORBIT_TIMING`), streaks drawn first (`orbitParticleStreaks`).
3. 6.500-7.400: `drawConicRing(ctx, { cx, cy, outer: R, inner: 0.55 * R, angle })`: spins 342 deg clockwise while R grows 201 -> 354 on `settle` (930 ms). 12 particles (4 hues x 1 big d ~0.2 R + 2 satellites ~0.12 R) peel off onto an orbit at 1.21 R: `drawOrbitParticles(ctx, orbitParticles(t - 6.5, { cx, cy, R: 354 }))`.
4. 7.400-7.567: collapse: ring and particles implode on `collapse` (ease-in, 170 ms) with radial smear (`orbitParticles(..., { collapse: 0..1 })`); cut mid-implosion.

## SP4 Planet + moons beat cycle [7.583-9.600] · paper

- A half-dome (R 718 at (950, 1440)) carries a horizontal 9-stop hue gradient centred on the beat hue and scrolls 140 px per 500 ms beat (expo-out) in the satellites' direction.
- A big ball (d ~0.18 H) rack-focuses blur 80 -> 0 px over 370 ms; two satellites ride an orbit concentric with the dome (r ~935) and spiral outward (tau ~220 ms); the second is born from the ball 12-16 frames in.
- Four 500 ms beats, each starting on a hard cut: green 7.583, red 8.133, blue 8.617, yellow 9.133; direction alternates R, L, R, L. The outgoing hue smears on the leading side for 10-15 frames.

## SP5 Bubble-grid ripple -> match cut [9.617-10.717] · paper

1. Staggered grid of AI-action bubbles (238 px, pitch 274 x 236.5, odd rows +137), outline glyphs with a small spark badge; the wave is already in progress at the top-left at the cut.
2. Diagonal ripple at 36 deg below horizontal, 67 ms per column, 500 ms sweep. Per bubble: anticipation -5% (70 ms) -> pop x1.26 into a squircle (r 0.20-0.28) pushed 60-90 px along the wave (130 ms) -> hold 67 ms -> relax to a circle at x1.155 (100 ms) -> drift back (tau 160 ms). Fill turns from flat to an energised two-tone gradient.
3. The centre spark bubble accelerates toward camera (237 -> 267 px in 133 ms). 10.717: cut to SP6 on the same centre, sold by an additive `#2E4FBE` flash decaying over 167 ms.

## SP6 Component-cloud spring tour [10.717-13.783] · navy

1. ~55 floating controls (icon buttons, pill buttons, chips, segmented group, toggle, slider, list group, loader ring, dark prompt field) on black across 3-4 parallax layers (x0.8 / 0.95 / 1.05 / 1.25, far layers 6-10% darker), no idle float.
2. Dolly-in x1.42 (`dollyIn`, 800 ms). Hero 1 (spark FAB) gets hero focus: x1.49 on `heroGrow`, cyan flash, bottom-lit blue.
3. 11.633: spring pan (+380, -200) with `cameraPan` (omega 12, zeta 1.1) to hero 2 (mic stadium); the previous hero shrinks (`heroShrink`) and dims to navy faster than the new one grows.
4. 12.717: spring pan (-380, -270) to the tonal "Generate" button -> SP7.
5. 13.783-14.017: defocus-out (blur 0 -> 16 px, brightness 1 -> 0, linear 233 ms) while SP8 rises above it.

## SP7 Generate -> Generating [12.683-13.283] · navy

- 0 ms: press: label goes cream `#F3E5BA`, fill warms on the right (~100 ms).
- +130 ms: width grows x1.8 on `pillWiden` (+3-5% overshoot; a shape, so allowed).
- +167 ms: label swaps to "Generating"; a blue -> cyan sweep (`#348AFF -> #49C6FC`) enters from the left, the left cap bulging taller ("speed squash").
- +350 ms: sweep full. +400 ms: drains left -> right.
- +600 ms: body dark `#17161B`; rim comet `#4A7ADD` circulates at 1.05 s per lap (clockwise, ~45% occupancy); 3 white avatars step every 300 ms.
- Build: `.ge-status-pill--generating` + `.ge-sweep` (`--ge-sweep-from/--ge-sweep-to`), `createComet` on `pillPath`, `avatarCarousel(t)`.

## SP8 Spark toss [13.933-14.833] · black

- A spark (the 6-point `sparkPath`, or a 2-3 colour ramp of your own; never a 4-point multicolour star) enters from below, decelerates to an apex at (950, 200) at 14.383 (rise 450 ms `cubic-bezier(.15,.75,.3,1)`), grows x2, spins ~230 deg clockwise (550, then 190, then 245 deg/s), bloom ~12 px, 1-D motion blur at speed; then falls out the bottom (450 ms `cubic-bezier(.6,0,.9,.4)`) landing where the next shot's input bar sits (position match cut at 14.850).

## SP9 Halftone typing -> colour-field reveal [14.850-18.650] · ember -> field

1. 14.850-15.483: phone home on the sparkle halftone (`createHalftoneSparkle`): "Hi Jordan, what's on your mind?" fades grey -> white in 80 ms; the keyboard rises in 250 ms and pushes the bar up; camera pulls back from x1.6 (tau 280 ms); halftone hue drifts ember -> violet.
2. 15.500: scale match cut (x2.56) onto the glass prompt bar (`.ge-prompt-pill--glass`). "Help me imagine Alaska" types at 50 ms/char with the accent trail (`createTypewriter`, accent `#A34856 -> #944B9D`, decay 420 ms); the bar widens symmetrically; caret off at 16.500; pull-back tau 315 ms.
3. 16.583: hard cut to `.ge-mode-field` sky `#B1E5FE`: 4:3 image card develops from fog `#82D1ED` (dark/near first), scale 0.82 -> 0.97, radius 89.5 -> 69, ~450 ms.
4. 17.100-17.133: colour-wash cut (50% / 75% / cut) -> red `#FC4D40` field, 3:4 portrait from `#23110D`, radius 73.5 -> 54.
5. 17.650-17.683: wash -> lilac `#E0BDF6`, ~1:1 flower revealed from white (stalk, flat silhouettes, texture, background) over 750-800 ms, radius 67.5 -> 48. 18.650: cut to black.

Photos: your own or public domain (e.g. Alaska mountains, red parka, fireweed); never film frames.

## SP10 Device-continuum keyline lineup [18.650-21.383] · underglow

1. Three ~0.5 s hero close-ups with keylines on their bbox: 18.650 "Create" glow pill (width springs with 11% overshoot, rim light creeps up 440 ms, then accelerating zoom +21%); 19.233 analog watch (10:10 hands, ice-blue bottom light, 5-bar listening wave); 19.783 "Packing list" checklist card (rows 33 ms stagger, bottom glow ignites). Consecutive heroes size-matched (pill width ~ watch diameter ~ card width), each entering on expo-out and accelerating into the cut.
2. 20.250: checklist exits right (+80 px ease-in), 1-2 frame dissolve into the lineup: 7 underglow surfaces bottom-aligned on y 1017, heights x1.55 per step, gaps 24-28 px.
3. Lineup pans right and settles (`lineupSettle` 1100 ms; gaps compress 41.7 -> 25 px). Glows ignite right -> left at 70 ms stagger (`--ge-glow` 0 -> 1, 150-200 ms). Keylines track every bbox (`keylineSVG(rectsInStage(...))`). Cut at 21.400.

## SP11 Liquid blob genesis [21.400-22.483] · teal

- On `#000D0F` a 220 px mint `#01B5A1` circle stretches to 692 x 322 (`blobStretch` 333 ms; height settles in 167 ms), creeps, then pulses to 962 wide and back with `shapeStretch` (zeta 0.57). A cyan sheen sweeps left cap -> top -> right cap. From +650 ms a blurred cyan ghost smears 60 -> 95 px to the right. Radius always h/2.

## SP12 Dot-to-pill activation lens [22.500-23.567] · teal

- One column of discs (size x1.15 per step upward). A fixed screen-space band reshapes discs passing through it: width x(1 + 1.12 w) up to aspect 2.12, colour mint -> cyan, where w is a smoothstep window. Band centre moves 860 -> 760, half-width 110 -> 600 px.
- Camera: exponential zoom (max 5.75% per frame, total x2.9) plus a downward pan accelerating to 100 px per frame; the last pill match-cuts (23.583) into the next shot's prompt pill, which slides down 131 px (tau 200 ms) and pops 0.43 -> 1 with "Ask C".

## SP13 Agent progress with shape morph [24.517-27.783] · teal

1. 24.517: agent task card pushes in 0.80 -> 1 (~450 ms); split progress advances linearly at ~750 px/s; two outlined buttons ("Stop task", "View progress"); bottom edge light plus halftone.
2. 25.067: round watch zooms out (638 -> 523 px); content scrolls the action chip to centre (tau 150 ms).
3. 25.617: device mosaic pulls back x0.81 into a drift. "Crafting your itinerary..." with the counter 14 -> 31% (+1 per ~62 ms). Morph loader: cookie -> rounded square (100 ms, +40 deg) -> pebble; neighbours show the running prompt pill with the glowing stop disc, a mini task card and a teal chat thread with keyboard.
4. 26.700: 5-device row settles; 44 -> 57%; pebble -> clover, idle spin 20 deg/s. 27.800: cut to white.

Starter: `examples/teal-agent-status.html`.

## SP14 Hover -> macro push -> comet sweep -> voice [27.800-30.950] · light

1. 27.800-28.217: light homepage: "Cameron" wordmark and search bar lift 27 / 53 px (2:1 parallax, `lift` 400 ms). The cursor becomes a hand on the "C Mode" chip at 27.883; the spectral edge glow fades in; header and footer dim from 28.133.
2. 28.217-28.783: macro push x1.77 -> x3.0 with roll -1.29 -> 0 deg (`push` 550 ms) onto the chip; its conic glow arc rotates ~90 deg CCW.
3. 28.783-29.283 (soft cut): light phone "Hi Jordan" (gradient name). The prompt card slides up 198 px in 133 ms (`slideUp`); a comet runs across its top edge in 230 ms; the phone dollies out.
4. 29.283-29.750: soft prompt card: comet 1.13 laps in 720 ms (`cometSweep`, `edgeLightAt`); fill tints `#FEFEFE -> #ECF0F3`; +, mic and blue send pop in (`pop` 170 ms); caret.
5. 29.750 (state change, no cut): + becomes stop (1 frame), mic fades, the dotted voice track grows from two seeds and bars burst at 29.833, scrolling left ~270 px/s (`createVoiceTrack`); camera x1.08 then pull-back; glow retracts to a thin rim and fades by 30.45.
6. 30.80-30.95: perspective exit (rotateY + shrink + blur) cross-dissolving into SP15.

## SP15 Tilt -> lasso -> visual result [30.917-32.933] · lavender

1. 30.917-31.383: photo card tilt-settles (rotateY -19 -> 0 deg in 420 ms); its radius 96 stays, then collapses to 0 in the last 120 ms (shape match cut at 31.400 into a post image inside a phone).
2. 31.400-31.900: lasso comet (white head disc, lavender -> blue trail, `COMET_LASSO_TRAIL`) draws a 300 deg **counter-clockwise** ellipse (153 x 110 px, rotated 33 deg) in 550 ms on `cometDraw` over the subject while the device pulls back. Overlay bar carries the "Cameron" wordmark.
3. 31.917: cut: four white corner brackets snap on at full size with a neutral spectrum halo (`.ge-selection-brackets--halo`); outside dims 30%; the result sheet rises (`sheet` 450 ms: query field, tabs "All / Similar / Shopping", "Smart summary", body, image strip) and the photo scrolls up in sync.

## SP16 Field -> voice surface -> greeting [32.950-37.183] · lavender

1. 32.950-34.100: call controls tilt-settle (rotateX); aura shifts purple -> coral in 380 ms; a dark forest photo crossfades in (33.38-33.60) keeping a red under-glow.
2. 34.117-34.983: Mail app push-in (`cubic-bezier(.3,.3,0,.9)` 700 ms). The "Ask C" field container-transforms into the full-screen voice surface in 283 ms (height first); mint/sky gradient; then a dip to white.
3. 35.000-36.150: a tilted phone ghosts in and settles over 900 ms; the lavender aura retreats to the bottom; the greeting starts revealing inside the screen.
4. 36.167 (zoom-through match cut): full-frame greeting "Hi Jordan, / start talking to Mail": word blur reveal (50 ms stagger), ink `#A6BBF3 -> #436AD1 -> black` over 600 ms, quote line "What can C do in Mail?", "... Listening".

## SP17 Voice conversation: transcript -> status -> answer [37.200-42.067] · lavender

1. 37.200-38.850: phone bottom close-up on a periwinkle aura with a white spotlight; light mic and red close buttons. The transcript bubble "What date is my flight to Fairbanks?" pops word by word (mean 150 ms, no tween), right-anchored, overhanging the device by ~50 dp.
2. 38.867: blur dissolve into `#E9F3FD`; the status shimmer pill resolves in 100 ms: "Reviewing your request." -> "Scanning your inbox." (dots 200 ms, each message restarts a 400 ms sweep, holds 450-520 ms); then it blurs out (0.8 -> 6.2 px, opacity -> 40%).
3. 39.983-42.067: the answer bubble with a sparkle chip types at 110 ms per word ("Your trip is set for March 15 to 22."); at 40.95 the sources card rises (430 ms, `emphasizedDecel`) and pushes the answer up 130 px (500 ms). Aura drifts to lavender.

Starters: `examples/lavender-voice.html` (steps 1-2), `examples/light-search-answer.html` (answer + sources).

## SP18 Icon parade strobe -> end mark [42.083-50.000] · paper

1. 42.083-42.350: macro stroke draw (white, 165 px thick, round caps) over a sky -> green gradient with a mint tip glow (A5); neutral subject: a check mark or arc. 42.367-42.867: a chat-bubble gradient icon; back layer slides up, icon pushes in.
2. 42.883-45.400: hard cuts through gradient icons (chat bubble, cloud, envelope, location pin, play triangle, house, calendar, picture frame, heart, document; rebuild: push pin, music note, clipboard in the pin, play and document slots) with decelerating holds 550, 433, 317, 217, 183, 167, 133, 117, 83, 83 ms (cuts at 43.133, 43.683, 44.117, 44.433, 44.650, 44.833, 45.000, 45.133, 45.250, 45.333). Each enters with one sub-part arriving under a directional smear and a 3-9% push-in.
3. 45.417-46.317: 12 fps strobe: 11 static icons at 83 ms each, shrinking from ~500 to ~250 px, converging on the end-mark size.
4. 46.333-48.983: the C mark cuts in at 266 px, size -> 232 by 47.42 on `settle` (~1.08 s), conic +225 deg -> 0 decelerating (~0.55 s), then holds. 49.000: cut to black; hold to 50.0.

```js
// end card, local t from 46.333
const size = 266 + (232 - 266) * progress(t, 0, 1.08, 'settle');
const angle = 225 * (1 - progress(t, 0, 0.55, 'settle'));
drawCMark(ctx, { cx: 960, cy: 540, size, angle });
```
