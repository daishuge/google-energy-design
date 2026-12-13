# Principles: the 19 rules with film evidence

Times are true video seconds (t = frame / 60) in the 50 s source film. "Scene" links point at the rebuilt scenes on https://energy.daishuge.win/scenes/ (see `film-atlas.md`). Every effect you add should be justifiable by one of these rules; if it is not, remove it.

---

## 1. Light is the only ink

On dark stages, controls have no outline, fill or chrome until moving light touches them; the shape is implied by where the light runs.

- **Evidence:** the hero pill outline exists only under the comet (1.83-4.35); near-black slabs on black separated only by their under-glow (18.65-21.38); teal UI drawn with rim light and bottom edge lines instead of strokes (24.52-25.60).
- **Do:** draw a dark input as nothing but its comet; separate slabs with under-light.
- **Don't:** add a grey 1 px border "so it is visible". A hairline at `--ge-line` (white 14%) is the maximum for an idle input that must stay discoverable.

## 2. Glow is state

Idle surfaces are calm and unlit. Working means moving light (a comet orbits, a sweep runs). Done means the light retracts, a crisp 2-3 px rim lingers about 450 ms, then fades.

- **Evidence:** Generating rim comet (13.28-13.77); soft prompt card comet, retract, rim fade (29.28-30.45); hero focus flash plus bottom-lit gradient (10.85, 11.80); glow ignition when the lineup arrives (20.37-20.92); activation lens turns mint dots cyan (22.50-23.57).
- **Do:** tie every glow to a state transition (`edgeLightAt` gives sweep -> retract 160 ms -> rim fade 450 ms).
- **Don't:** leave a glow on an idle button, add "breathing" pulses, or shimmer placeholder text forever.

## 3. Spectral edges: a fixed hue map revealed by a moving mask

Hue is bound to angle around the shape (light cards: red top, yellow top-right, green right, blue bottom/left, violet top-left). Motion comes from an arc mask whose head and tail travel, not from cycling hues. Heads are tight and warm, tails broad and cool.

- **Evidence:** mode-pill hover glow (27.92-28.77); phone card sweep (28.85-29.25); soft card 1.13 laps (29.28-30.0); selection halo (32.08-32.93). The dark intro comet (1.83-4.35) follows the same idea with a lagging colour field.
- **Do:** `conic-gradient(from var(--ge-edge-from), var(--ge-edge-stops))` masked by an arc that moves (`.ge-edge-light`). Border comets run clockwise; only lasso/selection gestures run counter-clockwise.
- **Don't:** `filter: hue-rotate()` over time, or animate gradient stop colours.

## 4. Light comes from below

Surfaces are lit by a strip light under the baseline; auras pool at the bottom of screens.

- **Evidence:** aurora rising from the bottom edge (0.08-1.5); hero gradient brighter at the bottom (11.45); halftone glow under the in-app bar (15.48); under-glow with fixed px stops on every slab (18.65-21.38); task card bottom line plus halftone spill (24.98); watch chip lit from below (25.55); screen auras at the bottom of every voice screen (37.2-42.07).
- **Do:** `.ge-underlight` (stops 3/10/20/40/80/120 px -> `#64A0F5 #4E82DE #3557A7 #1D2F55 #141B2A`), 2 px `#6AD0D6` bottom line in teal, `.ge-aura` blobs at `--y: 100-115%`.
- **Don't:** top-left "studio" lighting, glows centred behind objects, top-anchored auras.

## 5. One continuous hue wheel; never grey

Four plateaus (blue, green, yellow, red) joined by bright bridges (teal, lime, orange, pink, magenta, violet, periwinkle). Blends travel around the wheel at high chroma.

- **Evidence:** conic ring (6.5-7.4); macro arc hue front (4.37-4.85); bubble-grid colour field (9.62-10.70); dome gradients (7.58-9.60); every parade icon (42.88-46.3).
- **Do:** `spectrum(angle)`, `mixOklab(a, b, t)`, the 12-stop `--ge-spectrum-*` wheel.
- **Don't:** linear RGB mixes that pass through grey/brown, or the four plateau hues as flat blocks (that reads as a famous logo).

## 6. Crisp silhouette, soft interior

Static edges are 2-4 px anti-aliased. Softness comes only from internal blends, motion smear or defocus, never from a feathered resting edge.

- **Evidence:** hero glyph at rest (5.9-6.38); icons with blurred internal colour regions clipped by a sharp outline (42.37-46.3). The one deliberate exception is the feather-edged teal prompt pill (24.2).
- **Do:** blur colour inside a clip path; blur only while moving (directional smear `feGaussianBlur stdDeviation="x 0"`, decaying in 170-250 ms).
- **Don't:** `box-shadow` halos as edges, `filter: blur` on a resting shape, glassmorphism on everything.

## 7. Colour grows from the centre

A new state floods outward from the medial axis or the press point, and the old colour survives as a rim.

- **Evidence:** centre-out wipe on the macro bar (4.87-5.37, one hue every 67 ms); Generate sweep and drain (12.85-13.28); bubble squircle pop with inner glow (9.62-10.33).
- **Do:** grow a new fill from the press point with a radial or inset clip; keep a 2-4 px rim of the previous colour.
- **Don't:** crossfade the whole surface at once.

## 8. Expressive shape is a status channel

Circles, stadiums, rounded tiles and squircles, plus organic loader shapes (cookie, rounded square, pebble, clover), change shape to say "something is happening".

- **Evidence:** circle -> squircle -> circle pop (9.62-10.33); the shape family of the component cloud (10.72); Generate -> Generating widen x1.8 (12.82-13.28); blob stretch and pulse (21.40-22.08); morph loader (25.62-27.78); glyph -> ring at peak velocity (6.40-6.48).
- **Do:** morph in 100 ms with +40 deg spin, idle spin 20-26 deg/s, morph only on progress milestones (`morphLoaderAt`); change topology at peak velocity.
- **Don't:** morph continuously or on a timer unrelated to progress.

## 9. Halftone atmospheres

Empty space carries energy as a texture of size-modulated dots or sparkles, warped like cloth and dark behind the hero. It never sits behind the focal object.

- **Evidence:** 45 deg sparkle halftone (14.85-16.57); teal staggered dot field (23.58-27.78); fine 4 px halftone on lit edges and around the morph shape (24.98, 25.62+).
- **Do:** `createHalftoneSparkle` (ember) or `createHalftoneDots` (teal) with a `hole` around the hero; `.ge-halftone-fine` masked to a lit edge.
- **Don't:** a uniform dot grid wallpaper, or dots behind body text.

## 10. Results arrive as colour fields

Output sits on a flat full-bleed field taken from the image's key hue, and develops from a flat fog colour, near or dark first and far last, while the blur clears and the corner radius tightens 23-29%.

- **Evidence:** three generated images on sky `#B1E5FE`, red `#FC4D40`, lilac `#E0BDF6` (16.58-18.63).
- **Do:** `.ge-mode-field` + `.ge-image-card` with `--ge-reveal` 0 -> 1 over 450 ms (750-800 ms for detailed images), scale 0.82 -> 1 on `settleCamera`, radius 89.5 -> 69 (film px).
- **Don't:** a spinner then a pop-in; borders or shadows on the result card.

## 11. Cut on motion, settle exponentially, accelerate into exits

Every shot enters already moving and decays with tau about 150-330 ms. Exits speed up (zoom or comet) into a hard cut, so energy carries across the cut.

- **Evidence:** 4.35, 15.50, 19.22, 19.77, 23.58, 27.80 and almost every row of the shot table.
- **Do:** start entrances mid-curve (cut at ~3-10% progress), end exits on `accelerateIntoCut`.
- **Don't:** ease-in-out both ends of every transition, or hold still before a cut.

## 12. The camera breathes, and never bounces

Pull-backs, 2-3% per second drifts and critically damped spring hops keep held frames alive. Overshoot is reserved for shapes, never for the camera or layout.

- **Evidence:** spring hops (11.63, 12.72; omega 12, zeta 1.1); slow drift (31.4-42); width springs with 11% overshoot (18.65, 21.80) and pill widen +3-5% (13.28).
- **Do:** `SPRING.cameraPan` for pans, `settleCamera` for pull-backs, `SPRING.shapeStretch` (zeta 0.57) for a pill width.
- **Don't:** elastic page transitions, bouncy modals, overshooting scroll.

## 13. AI output develops; user input pops

Machine display text and marks resolve through blur, an accent-colour trail, an ink shift or a gradient sweep. User words appear instantly. Conversation bubbles are the measured exception on the AI side: the answer bubble's words also pop, at 110 ms (s08 39.98-40.55, "instant pop, no fade"); the bubble resolves from blur as it cuts in and carries the sparkle chip.

- **Evidence:** letter blur reveal (1.70-2.95); typed accent trail (15.53-16.5); word reveal plus ink shift (36.47-37.07); user transcript pops word by word (37.20-38.10); status shimmer (39.43-39.80).
- **Do:** `createBlurReveal` / `createTypewriter` for AI headlines, greetings and prompts; `createWordPop` for bubbles (user 150 ms, AI 110 ms, no tween).
- **Don't:** fade or slide in the user's own words; pop an AI headline in with no development; blur-reveal a chat bubble word by word.

## 14. Metronomic rhythm

50 ms per character; 150 ms (user) and 110 ms (AI) per word; 200 ms status dots; 300 ms avatar steps; 62-77 ms per percent tick; a 68 / 50 / 33 ms stagger ladder; a parade cadence that shrinks by about x0.8 per cut into a 12 fps strobe (holds 550, 433, 317, 217, 183, 167, 133, 117, 83, 83 ms).

- **Do:** reuse `--ge-cadence-*` and `--ge-stagger-*`.
- **Don't:** invent per-component timings or randomise them.

## 15. Construction made visible

Bounding-box keylines extended to the frame edges turn the frame into a spec sheet that moves with the layout.

- **Evidence:** device-continuum lineup (18.65-21.38).
- **Do:** `keylineSVG(rects)` / `drawKeylines` with 1 px `rgba(255,255,255,.22)`, drawn under the surfaces, updated every frame.
- **Don't:** a static background grid.

## 16. Near-black on black, near-white on white, no shadows in the dark

Contrast lives in type and light. Dark modes use zero drop shadows; light modes only very soft cool shadows. "Shadow" means a dark offset that fakes elevation: a coloured glow emitted by a lit element (the morph loader's faint teal glow, the stop disc, the teal pill's feather) is light and is allowed.

- **Evidence:** `#16151A` slabs on `#000` (18.65-21.38); `#ECF0F3` card on white (29.6); no shadow anywhere on black (0-27.8).
- **Do:** `--ge-elevation-*` only in light/lavender/paper.
- **Don't:** `box-shadow: 0 10px 30px rgba(0,0,0,.5)` on a dark card.

## 17. Centre and scale ladder

Heroes are centred to +-1 px. The same component family is shown from watch to phone to desktop, and consecutive heroes are size-matched at cuts.

- **Evidence:** lineup on one baseline, heights x1.55 per step (20.27-21.38); phone, watch and mosaic in teal (23.6-27.8).
- **Do:** a single centred hero per screen; when switching heroes, match the outgoing size.

## 18. Hide the seams

Seams are buried in motion and light.

- **Evidence:** hidden hue gap in the glyph opening (5.9); glyph -> ring morph at peak velocity (6.40); 50 ms colour wash (17.10); additive `#2E4FBE` flash (10.717); blur dissolve (38.87); dip to white (34.75).
- **Do:** park bridge hues where the shape is open; cover cuts with a 3-frame wash or 167 ms additive flash.

## 19. Conversation breaks the frame

Transcript and answer bubbles overhang the device edge by about 50 dp to bring the dialogue toward the viewer.

- **Evidence:** transcript bubble overhangs the phone by 104 film px (37.2-38.85); answer bubble overhangs left (39.98-42.07).
- **Do:** right-anchor the user transcript with a negative margin; left-anchor the AI answer.
- **Don't:** clip conversation inside a rigid card.
