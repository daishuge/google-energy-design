# s01-dark-intro — 0.00–4.35 s (frame 0–261 @ 60 fps)

Source: `source/sizzle.mp4`, 1920x1080, 60 fps, bt709. All px are at 1920x1080. Frame `n` (0-based) = `t = n/60`. Tags: **(m)** measured with code on 60 fps frames, **(e)** estimated.

Window note: the dark shot actually runs to **frame 261 (t = 4.350)**. The first white frame is **frame 262 (t = 4.367)**. The cut is hard, with no transition frames **(m)**. (The 4 fps contact sheet shows white at "4.25" only because of how the fps filter picks frames.)

Scripts are in `work/s01-dark-intro/py/` and the raw 60 fps frames are `work/s01-dark-intro/f60_NNNN.jpg` (file NNNN = frame n+1).

## Reference images (work/s01-dark-intro/ref/)

| file | what |
|---|---|
| `aurora_t0400.png` | full frame at t=0.400, aurora at peak spread |
| `streak_t1250.png` | crop x400–1800, y520–720 at t=1.25: tapered streak entering |
| `leftcap_t2500_x3.png` | 3x LANCZOS crop of the left cap at t=2.5: outer flare vs inner wash, plus icon |
| `text_t3000_x3.png` | 3x crop of "+  Ask anything" at t=3.0: glyph shapes, plus caps |
| `pill_t3000.png` | pill at rest (t=3.0) |
| `pill_t4333_lastdark.png` | second-to-last dark frame: comet on top edge, right cap lit |
| `geometry_overlay_t3100.png` | fitted pill centreline (magenta) drawn over t=3.1. Fits within ~1 px |
| `perimeter_spacetime.png` | space-time map: rows = frames 0.933–4.35 s, columns = arc length round the pill (white lines = bottom/cap/top/cap joins) |
| `perimeter_lut.json` | rendered stroke colour per 20 px of arc per 0.05 s (69 x 117), so a rebuild can match the footage exactly |

## Shot list

| t0 | t1 | description |
|---|---|---|
| 0.000 | 0.083 | Pure black, frames 0–4 (m) |
| 0.083 | 1.50 | **Spectral aurora**: a horizontal rainbow strip glows up from the bottom edge. It enters at the bottom right and slides left: blue/teal lead, then green, yellow, orange, red, magenta, violet, and a blue tail. Peak 0.27–0.40 s, then it fades (m) |
| 1.40 | 3.25 | Residual violet haze `#150a17` at bottom left. Holds 1.5–2.5, gone by 3.25 (m) |
| 0.900 | 1.68 | **Light streak** pops on at y=631, already ~230 px long. It has a needle head and a bloomy warm tail. The head draws left along what becomes the pill's bottom edge and curls up the left cap. Meanwhile the whole pill group slides left (m) |
| 1.62 | 2.95 | Top edge lights up (1.68–1.83). The plus icon de-blurs in (1.62–1.95). "Ask anything" reveals left to right, each letter going from blurred to sharp (1.70–2.95) (m) |
| 1.83 | 4.35 | **Comet orbit**: a fixed-length (~1190 px) multicolour comet circles the otherwise invisible pill outline clockwise. It slows to ~140 px/s near 3.0 s, then speeds up to >1300 px/s. From 2.9 s the whole group scales down ~3.7% (a pull-back) (m) |
| 4.350 | 4.367 | Hard cut to white (next segment: big blurred multicolour arcs) (m) |

---

## 1. Black stage (`bg`)

- Colour `#000000` **(m)**. Corners stay at RGB 0,0,0 for the whole window, and the floor of empty areas is `#000000`–`#010101`. No vignette, grain, noise or texture **(m)**.
- Recipe: `background:#000`.

## 2. Spectral aurora (`aurora`), 0.083–3.25 s

**Anatomy.** One horizontal rainbow strip sits along the bottom edge, multiplied by a vertical falloff. Hue boundaries are **vertical** (no fan or rays). The x position of each hue changes by less than 40 px between y=1070 and y=700 **(m)**. There is no vertical motion: the "rising" look is only the brightness envelope.

**Vertical falloff** (encoded value relative to the bottom row, the same at every x and t) **(m)**: 75% at 65 px, 50% at 140 px, 25% at 305 px, 10% at 520 px above the bottom edge. This is almost exactly `I(h) = I0·exp(−h/215 px)`.

**Hue strip** (bottom 12 px, peak frames) **(m)**. Positions are relative to the red stop (estimated layout from the t=0.233/0.4/0.5/0.6 frames, rigid within ±15%):

| stop | x rel. red | hex |
|---|---|---|
| black lead | −2000 (e) | — |
| navy lead | −1700 | `#1b436d` |
| teal | −1500 | `#127763` |
| green | −1190 | `#1ba24d` |
| lime | −950 | `#9bbe2e` |
| yellow (brightest, value 203) | −700 | `#cbaf15` |
| orange | −360 | `#c88715` |
| red-orange | −180 | `#c04a25` |
| red | 0 | `#b52632` |
| crimson | +120 | `#b32844` |
| magenta | +330 | `#a03677` |
| violet | +520 | `#6e4aae` |
| blue | +700 | `#3754b0` |
| deep blue | +950 | `#214992` |
| navy tail | +1200 | `#183567` |
| black tail | +1500 (e) | — |

Measured spacing between consecutive named hues is ≈350 px, and each hue-to-hue transition is ~300 px wide.

**Motion.**
- translateX: red sits at x = 1891@0.333, 1602@0.40, 1131@0.50, 742@0.60, 448@0.70, 211@0.80, 79@0.90, 6@1.00 **(m)**. Earlier positions come from the green anchor. Fit: red x goes **4099 → −205 px from t=0.083 to 1.50 (1417 ms), `cubic-bezier(0.25,0.9,0.55,1)`**, RMS 26 px **(m fit)**.
- Brightness (max channel anywhere): 0@0.083, 78@0.10, 166@0.167, 199@0.233, 205@0.27–0.37, 196@0.5, 186@0.6, 172@0.7, 154@0.8, 132@0.9, 109@1.0, 87@1.1, 62@1.2, 41@1.3, 26@1.37 **(m)**. As opacity: 1 at 0.27–0.40 → 0.13 at 1.37 (ease-in-out, **e**; part of the drop comes from the cooler hues being darker).
- Floor: dim haze `#150a17` (bottom-left 300 px) holds 1.5–2.5 s, then fades linearly to 0 between 2.50 and 3.25 s **(m)**.

**Recipe.** A 3500 px wide layer with `left:0; bottom:0; height:100vh`, background `linear-gradient(90deg, transparent 0%, #183567 9%, #127763 14%, #1ba24d 23%, #9bbe2e 30%, #cbaf15 37%, #c88715 47%, #b52632 57%, #a03677 67%, #6e4aae 72%, #3754b0 77%, #214992 84%, #183567 91%, transparent 100%)`.
- Mask: `mask-image: linear-gradient(to top, #000 0, rgba(0,0,0,.75) 65px, rgba(0,0,0,.5) 140px, rgba(0,0,0,.25) 305px, rgba(0,0,0,.1) 520px, transparent 900px)`.
- Add `filter: blur(20px)` (e) and `mix-blend-mode: screen`.
- The red stop sits at 1995 px inside the strip, so animate `translateX` from 2104 px to −2200 px over 1417 ms starting at 83 ms, with `cubic-bezier(0.25,0.9,0.55,1)`. Opacity keys are as above.
- In canvas or WebGL: `rgb(x,y) = strip(x − offset(t)) · exp(−(1080−y)/215) · env(t)`.

**Neutral variant.** Spectral light is generic. To move away from Google's four-colour feel, reorder the stops (violet → cyan → lime → amber) or use a duotone.

## 3. Prompt pill (`pill-outline`), 0.90–4.35 s

**Geometry at rest** (t≈3.1, scale 1) **(m)**:
- Centreline stadium. Cap centres at **(516.6, 538.8)** and **(1399.6, 538.8)**. **r = 92.5**. Centreline box **1068 x 185**. The pill is centred on the frame: centre x 958–960 (±1.5 px), y 538.8. Perimeter 2347 px.
- The left cap is fitted from the stroke peak on row 540 (x=423.7–424.1) and from plus-to-cap distances of 92–94 px. The top and bottom straights are fitted from sub-pixel stroke peaks (446.0–447.8 and 630.5–631.5). The right cap comes from the last-frame peak at x=1473 corrected for the scale. The overlay image confirms the fit.
- Outer box including the ~4 px stroke: ≈ **1072 x 189** **(e)**. Radius = height/2.
- **There is no static outline and no fill.** Where the comet is not passing, the outline is invisible and the interior equals the background: `#000000` at (1300,540) at t=3.0 **(m)**. Near lit stroke the interior gets only a faint wash (`#182615` → `#0d1212` over 65 px at t=2.5) **(m)**.

**Group motion** (pill + plus + text move together; plus-to-cap distance is constant at 93 ± 1.5 px) **(m)**:
- **Slide in**: translateX **+443 px → 0** from **0.90 to 3.40 s (2500 ms)**, `cubic-bezier(0.1,0.8,0.05,1)` (strong expo-like ease-out). Fit RMS 3.2 px against the streak tail end, the left-cap peak and the plus centroid **(m fit)**. At t=0.90 the pill's right edge is at about x=1937, just past the frame edge. Measured plus-centre x: 563@1.683, 550@1.85, 538@2.05, 524@2.45, 518@2.85, 516.6 minimum @3.13 **(m)**.
- **Pull-back**: scale about the frame centre (960, 538): 1.0027@2.9, 1.000@3.1, 0.996@3.3, 0.992@3.5, 0.987@3.7, 0.981@3.9, 0.974@4.1, 0.965@4.3, ≈0.964@4.333 **(m)**, from text width 256.26 → 246.72 px and height 43.46 → 41.75 px. The curve is ease-in and still accelerating at the cut: `cubic-bezier(0.55,0,0.9,0.5)` over 2.9–4.35 s **(e)**.

**Recipe.** A wrapper `.prompt-pill { width:1068px; height:185px; border-radius:92.5px; background:transparent; }`. Draw the outline only through the comet layer (canvas or SVG path: line, arc, line, arc). Group transform keyframes: `0.90s translateX(443px) → 3.40s translateX(0)` with the easing above, then `2.9s scale(1) → 4.35s scale(.963)`.

**Trademark flag.** A centred pill with a rainbow comet and "Ask anything" is the Google AI Mode / Gemini prompt look. **Neutral**: keep the geometry and the light technique, but use generic placeholder copy ("Describe what you need"), a non-Google hue order or a mono-to-accent comet, and no G mark anywhere nearby.

## 4. Comet stroke (`comet-stroke`), 0.90–4.35 s

**Path parameter.** Arc 0 = the bottom-right tangent point (1399.6, 631.3). Arc increases **clockwise on screen**: bottom straight right→left (0–883), left cap (883–1173.6), top straight left→right (1173.6–2056.6), right cap (2056.6–2347.2).

**Cross-section** **(m)**:
- Core about 4 px wide (top straight at t=3.0, x=1000: 83% / 100% / 100% / 71% at y = 446/448/450/452). Peak core blue `#3c80c1`–`#468cca`.
- Tight halo, symmetric (head and tail parts): 50% at ±7 px, 25% at ±15 px, 10% at ±35 px.
- **Outward flare** in the comet body (the middle ~10–95% of its length): relative intensity 0.85@15 px, 0.6–0.75@30 px, 0.3–0.4@60 px *outside*. Inside it is only 0.25–0.5@15 px and 0.2–0.3@30 px. Light spills outward and is clipped sharply at the inner edge (at t=2.5 on the left cap: 70% → 40% within 3 px inside).
- The head tapers in width to a needle. On the streak at t=1.25: FWHM 3 px at the tip, 5 px 50 px behind it, 11 px at 150 px, 20 px at 300 px, 28 px at the tail including bloom (bloom biased downward = outward).
- Both ends fall from 50% to ~3% within ~60 px of arc.

**Comet colours** (rendered on black, the brightest 10% of stroke samples per hue) **(m)**:
- Tail end to head: indigo `#474a7d`, violet `#67497b`, magenta `#7d4063`, rose `#873f51`, red `#8d4441`, orange `#93562b`, amber `#977021`, olive-yellow `#8f9025`, lime `#779d36`, green `#43ac6a`, sea-green `#37ad84`, cyan `#39acb2`, **head blue `#438ac2` / `#3f7cbb`**.
- Brighter values in the last frames: amber `#a18c22`, green `#47bf7a`, cyan `#3dbcbd`, sky `#53abdc`, right cap `#4694d0`.
- Head order: blue leads, then cyan → green → yellow → orange → red → magenta → violet/indigo at the tail.

**How the colour behaves (important).** The space-time map shows the hue field is **not rigidly attached** to the comet (positions relative to the head drift by up to 400 px). It is not attached to the path either (the red→yellow spacing goes 330 → 73 → 48 → 246 px over time). It is not a rigid conic about the cap centre or the pill centre either: I tested both and the angular separations are not constant.

Observed behaviour:
- 1.9–2.6 s: the warm band (purple→red→orange→yellow→green) spans 3–60% of the comet length, measured from the tail.
- 2.6–3.6 s: the warm band compresses into the left cap (red ≈ arc 950–990, yellow ≈ 1000–1030, green ≈ 1050–1100) while the comet slides through it. The comet is mostly blue ahead and violet behind.
- 3.6–4.35 s: the warm band slides back to 12–30% of the length, and green/cyan spread along the top straight. In the last frame the top straight runs orange → yellow → green → cyan → blue evenly from left to right.

So the warm hues "linger" where the comet body sits longest, as if dragged by a slower colour field. For an exact match use `perimeter_lut.json` or the compact keyframes in the JSON (`colorKeyframes_arcStep100px`, every 0.5 s, every 100 px of arc).

Averaged profile across the comet (f = 0 tail → 1 head, 50% points; window 2.6–3.6 s) **(m)**:

| f | 0.03 | 0.12 | 0.23 | 0.33 | 0.38 | 0.43 | 0.48 | 0.58 | 0.72 | 0.88 | 0.97 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| hex | `#3f4573` | `#544170` | `#65365b` | `#793b32` | `#6d5c25` | `#41733b` | `#227065` | `#276b8d` | `#316fa2` | `#3c7cb9` | `#2f6095` |

Brightness is lowest at f 0.15–0.3 (~105/255) and highest at f 0.85–0.93 (~190/255), just behind the head.

**Motion** **(m)**:
1. **Pop-on, 0.900 s.** Frame 53 is empty. Frame 54 already shows a 230 px streak at x 1528–1791, y 630–631, with no fade-in.
2. **Draw-on, 0.90–1.68 s.** The tail is pinned at the path start: its 50% point stays at arc ~100–110 until 1.73 s, meaning the first ~200 px ramp up alpha. Head (50% point) arc: 295@0.933, 380@0.983, 500@1.083, 615@1.183, 740@1.283, 840@1.333, 965@1.433, 1050@1.533, 1070@1.633, 1085@1.683. Average ~1100 px/s. The head **stalls at about 10 o'clock on the left cap** (1.53–1.68). The streak's screen position also includes the group slide. On screen the head is at x ≈ 1528, 1318, 1151, 1008, 888, 790, 625, 553, 524 at t = 0.917, 0.983, 1.05, 1.117, 1.183, 1.25, 1.317, 1.383, 1.45.
3. **Top light-up, 1.68–1.83 s (150 ms).** The head's 50% point jumps 1085 → 1355. The top straight wipes on with a long faint needle taper (visible by 1.617 as a faint line).
4. **Orbit, 1.83–4.35 s.** The comet length stays ~1190 px (50.7% of the perimeter) between 50% points. Centre c(t): 765@1.833, 840@1.983, 950@2.233, 1038@2.483, 1100@2.733, 1135@2.983, 1172@3.233, 1220@3.483, 1278@3.733, 1378@3.983, 1528@4.233, 1660@4.333.
   - Fit: **c = 751.7 + 706.3τ − 487.8τ² + 138.5τ³** (τ = t − 1.833 s), RMS 13.6 px.
   - Speed: ~500 px/s @1.9 → **~140 px/s @2.9–3.1** → ~400 @3.85 → ~1300 px/s @4.3. That is 0.21 → 0.06 → 0.55 rev/s.
   - The head reaches the right cap at ~4.25 s. The cut lands while the comet is accelerating.

**Recipe (canvas, faithful).**
1. Build the pill path (cap centres above, r 92.5) and sample 470 points every 5 px of arc.
2. Each frame: in the orbit phase, tail = c − 595 and head = c + 595. In draw-on, tail = 0 and head follows the keys. Per-sample alpha = `smoothstep` over 60 px at both ends. Colour = LUT (lerp over t and arc).
3. Set `globalCompositeOperation='lighter'`, then draw four passes:
   - (a) core: `lineWidth 4`, round caps, width tapering to 1 px over the last 150 px at the head;
   - (b) halo: `lineWidth 10`, `filter: blur(6px)`, α 0.5;
   - (c) outer flare: `lineWidth 40`, `blur(28px)`, α = bell(f) peaking at 0.9 around f = 0.55 and ~0 below f 0.1 or above 0.95, **clipped outside the pill** (even-odd clip of frame minus pill);
   - (d) inner wash: `lineWidth 30`, `blur(24px)`, α 0.25, clipped inside.

**Recipe (CSS approximation).**
- `@property --a {syntax:'<angle>'; initial-value:0deg; inherits:false}`.
- The pill has a 4 px "border" made of `conic-gradient(from var(--a), …stops…)` on `border-box`, masked with `mask: linear-gradient(#000 0 0) padding-box, linear-gradient(#000 0 0); mask-composite: exclude`.
- Add a second mask (or a parent `mask-image`) with `conic-gradient(from var(--a), transparent 0 48%, #000 52% 96%, transparent 100%)` for the comet alpha.
- Add a duplicate layer behind it with `filter: blur(28px)` and opacity .8 for the flare, kept outside by masking it with the pill shape inverted.
- Drive `--a` with keyframes that copy the slow-middle / fast-ends profile, e.g. `0%{--a:0} 45%{--a:150deg} 70%{--a:190deg} 100%{--a:330deg}`. Note that conic angle ≠ arc length on a long pill, so expect a mismatch on the straights.

**Neutral variant.** The technique is generic. Use a neutral ramp (e.g. head `#7cc4ff` → `#9b8cff` → `#ff8fb1` → `#ffc66b` tail) or a single brand accent, and keep the 50% length and the speed profile.

## 5. Plus icon (`plus-icon`), 1.62 s →

- Size **45.3 x 45.3 px**, stroke **~4.0 px**, ends slightly rounded, colour `#ffffff` (254–255) **(m)**.
- Centre at **(516.6–516.9, 539.25)** at rest, which is the **left cap's arc centre** (within ~1 px) **(m)**. That is a deliberate layout rule.
- Entrance: peak brightness 9%@1.617, 27%@1.717, 65%@1.817, 93%@1.917, 99%@1.967 **(m)**. Blur σ ≈ 10 px@1.667 → 4 px@1.717 → 2 px@1.817 → 0 by 1.95 **(e, from peak/edge-gradient ratios)**. Duration 330 ms, `cubic-bezier(0.2,0,0,1)` **(e)**.
- Recipe: `<svg viewBox="0 0 45 45" width=45><path d="M22.5 2v41M2 22.5h41" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`, animated with `filter: blur(10px) → blur(0)` and `opacity: 0 → 1`.
- Trademark: none (generic). Neutral: same.

## 6. Placeholder text (`placeholder-text`), 1.70 s →

- Copy: **"Ask anything"** (exact, sentence case).
- Metrics at rest **(m)**: cap height 32.3 px (A/k/h top 522.4 → baseline 554.73). x-height 23.75 (n; s and a overshoot to 24.5). Descender 10.5 (g → 565.2). Stem ~3.7 px. Advance width ≈ 256 px. Bbox x 589.8–845.4.
- Layout: the text starts **73.4 px right of the plus centre**, a 50.7 px gap from the plus edge to "A". The cap-height centre (538.6) equals the pill centre (538.8) **(m)**.
- Typeface: **Google Sans / Google Sans Text, weight 400** (single-storey g, straight-tailed y, slanted t terminal, geometric round a/n) **(e)**. Size ≈ **46 px** (cap 32.3 ÷ 0.70) **(e)**. Colour `#ffffff` **(m)**. Tracking 0 **(e)**.
- Reveal **(m)**: per-glyph full brightness at A 2.15, s 2.25, k 2.30, a 2.35, n 2.45, y 2.55, t 2.60, h 2.65, i 2.75, n 2.80, g 2.95. That is a **68 ms stagger per character** (counting the space). Each glyph takes **~450 ms** to go from 10% to 100% (A: 14%@1.717 → 100%@2.167), with sharpness recovering at the same time, so each glyph goes blur → sharp plus fade. Blur start ≈ 10 px **(e)**.
- Recipe: split into spans; `animation: reveal 450ms cubic-bezier(.2,0,0,1) both; animation-delay: calc(1.70s + var(--i)*68ms)`; `@keyframes reveal{from{opacity:0;filter:blur(10px)}to{opacity:1;filter:none}}`; `font: 400 46px/1 "Google Sans", system-ui; color:#fff`.
- **Trademark flag.** "Ask anything" is the Google AI Mode / Gemini placeholder, and Google Sans is proprietary. **Neutral**: generic copy ("Type a question") in an open geometric sans (Outfit / Manrope / Inter Tight), same metrics (cap ≈ 0.70 em at 46 px).

## 7. Cut to white (`cut-to-white`)

Frame 261 is dark (mean 3.7). Frame 262 is white with arcs (mean 223) **(m)**. There are no fade, flash or blur frames. The pull-back scale and the comet are both still accelerating at the cut, so motion energy carries across the hard cut. Recipe: swap scenes on a frame boundary.

---

## Design principles observed

1. **Light is the only ink.** On pure black there are no outlines, fills or chrome. The UI shape exists only where moving light touches it.
2. **Leftward energy carries through.** Aurora, streak and pill slide all run right → left with strong ease-out. Each element inherits the previous one's direction and speed (streak initial velocity ~1400 px/s, aurora ~800 px/s at the 0.9 s handoff).
3. **Long expo-style ease-outs, ease-in exits.** Entrances decelerate for 1.4–2.5 s (`cubic-bezier(0.1,0.8,0.05,1)`, `(0.25,0.9,0.55,1)`). The exit (comet speed, pull-back) accelerates into a hard cut instead of settling.
4. **Spectral order is Google-like but continuous.** Blue → cyan → green → yellow → orange → red → magenta → violet, rendered as soft light (moderate saturation, values ~120–200/255), never flat brand swatches.
5. **Outward light spill.** Glows are asymmetric: strong outside the shape, weak inside, with a crisp inner edge. That keeps the interior calm and legible.
6. **Comet = 50% of the perimeter**, a needle head with a thick blooming body. The colour lags behind the motion, which gives an organic, "liquid" feel.
7. **Geometric layout rules.** The pill is exactly centred. The icon sits at the cap's arc centre. Text cap height is centred on the pill's axis. Spacing: 73 px from icon centre to text.
8. **Blur-to-focus reveals.** Text and icon arrive from ~10 px blur, letter by letter (68 ms stagger, 450 ms each). The type "develops" like a photo.
9. **Large, calm type.** A single 46 px regular-weight placeholder, white on black, with nothing else on screen.

## Proposed components

- `spectral-aurora`: full-width rainbow light strip blooming up from the bottom edge, sliding sideways and fading (opening backdrop).
- `light-streak`: tapered needle-head light streak with a bloomy multicolour tail that races in and becomes an outline.
- `comet-border`: fixed-length multicolour comet orbiting a rounded shape's outline (core + halo + outward flare); the shape has no static border.
- `glow-prompt-pill`: large centred pill input (icon centred in the left cap, white placeholder) whose only outline is comet light.
- `blur-reveal-text`: per-character blur-to-sharp fade with a left-to-right stagger.
- `icon-deblur`: 330 ms icon entrance from 10 px blur.
- `pull-back-camera`: slow ease-in scale-down of the whole composition that continues through a cut.
- `hard-cut-to-light`: black-to-white scene change on a frame boundary with motion still in progress.

## Uncertainties

- Before 1.48 s the group slide is inferred from the streak's tail end converging on the pill's bottom-right corner, fitted together with later plus and cap data (RMS 3.2 px). The exact start (0.90 s, +443 px) is a fit result, not directly observed.
- Font size (46 px) and family are estimated from metrics. Blur radii are estimated from peak and edge-gradient attenuation.
- Comet colours are rendered values (core + halo mixed at the stroke peak). The source stroke colours are probably more saturated and drawn at < 100% opacity with additive blending.
