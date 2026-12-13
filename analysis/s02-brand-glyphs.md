# s02-brand-glyphs — gradient-glyph brand technique

Windows: **4.25–9.50 s** and **42.00–50.00 s** of `source/sizzle.mp4` (1920x1080, 60 fps).

Tags: **(m)** = measured with code on 60 fps frames; **(e)** = estimated by eye or inferred. All pixel values are at 1920x1080. Frame numbers are true 60 fps indices `n` (t = n/60). Analysis frames are in `work/s02-brand-glyphs/a_NNNN.jpg` (n = 240–584) and `b_NNNN.jpg` (n = 2505–2999).

> **Timing caveat for downstream agents (m):** the 4 fps frames `work/frames/f_*.jpg` and the contact sheets are not uniformly aligned to n/60. `f_0018` (labelled 4.25 s) is frame **262** (4.367 s). `f_0197` (49.00 s) is frame 2940. Use 60 fps indices for timing.

> **Trademark notice.** Every mark in this segment is a Google trademark or a product icon: the multicolour **G**, Google Messages bubble, Google Cloud, Gmail **M**, Maps pin, Drive triangle, Gemini sparkle, Docs, Home, Calendar "31", Meet camera, Slides, Photos pinwheel, Fit heart, Keep bulb, Wallet, Play/TV card, plus a green card that may be Sheets or Chat (identity uncertain). The public rebuild must **not** draw any of these silhouettes. Each element section below has a **Neutral variant** that keeps the technique (gradient blending, layering, motion) on a generic shape.

---

## 1. Shot list

| # | Frames | Time (s) | Description |
|---|---|---|---|
| — | 255–261 | 4.250–4.350 | Tail of the previous "Ask anything" black shot (belongs to s01). Hard cut at 262 (m). |
| S1 | 262–291 | 4.367–4.850 | **Macro arc.** White ground. The top-left arc of a huge G (about 12x hero size) draws counter-clockwise. Its leading end has a tangential motion smear. Hue flows along the arc: green, yellow, orange, red, pink. |
| S2 | 292–322 | 4.867–5.367 | **Macro crossbar.** The G's bar and right bowl. The bar slides/extends left with a horizontal smear. A **centre-out colour wipe** runs green → yellow → red → pink → violet → blue, about 4 frames per hue. Each outgoing hue stays as a rim. |
| S3 | 323–383 | 5.383–6.383 | **Hero G.** Centred and small (150 px) after a hard cut. It scales to 233 px with a strong ease-out while its conic gradient rotates into rest position. Then it holds. |
| S4 | 384–389 | 6.400–6.483 | **G → ring morph** at peak velocity. The bar retracts left with blur, the terminal closes and size jumps from 236 to 360 px. |
| S5 | 390–444 | 6.500–7.400 | **Rainbow ring.** Outer R grows 201 → 354 and the conic gradient spins 342° clockwise, both decelerating. Twelve particles (4 hue groups × 1 big + 2 small) peel off the rim and settle on an orbit of r≈425. |
| S6 | 444–454 | 7.400–7.567 | **Collapse.** Ring and particles scale down (ease-in) with radial smear. Hard cut. |
| S7a | 455–487 | 7.583–8.117 | **Dome + moons, GREEN beat.** Bottom half-dome and a big ball with 2 satellites. Rack-focus in; satellites travel right along an orbit concentric with the dome. |
| S7b | 488–516 | 8.133–8.600 | **RED beat** (satellites go left). |
| S7c | 517–547 | 8.617–9.117 | **BLUE beat** (satellites go right). |
| S7d | 548–576 | 9.133–9.600 | **YELLOW beat** (satellites go left). Hard cut at 577 to the icon grid (next segment). |
| S8 | 2525–2541 | 42.083–42.350 | **Macro smile stroke.** A white round-capped stroke draws on over a sky→green vertical gradient, with a mint glow at the tip. This is an extreme close-up of the chat-bubble smile. |
| S9 | 2542–2572 | 42.367–42.867 | **Chat bubble** (Messages). The back layer slides up into place and the icon pushes in. |
| S10 | 2573–2724 | 42.883–45.400 | **Icon parade, decelerating holds** (hard cuts): cloud 15f, M 33f, pin 26f, triangle 19f, sparkle 13f, doc 11f, house 10f, calendar 8f, green card 7f, camera 5f, slides 5f. Each icon enters with a partial directional smear and a 3–9 % push-in. |
| S11 | 2725–2779 | 45.417–46.317 | **Stop-motion burst at 12 fps.** Each icon holds exactly 5 frames and is static: cloud, triangle, chat, play card, pin, heart, pinwheel, bulb, doc, wallet, house. |
| S12 | 2780–2939 | 46.333–48.983 | **End card G.** Enters at 266 px with its gradient spinning and settles to 232 px by about 2845 (47.42 s), then holds. |
| S13 | 2940–3000 | 49.000–50.000 | Hard cut to pure black (#000000) (m). |

---

## 2. Global colour system (the "four-hue blend")

Every glyph in both windows uses the **same twelve-step hue wheel**. The four brand hues (blue, green, yellow, red) are *plateaus*, and they are joined by bright **bridge hues** rather than by muddy RGB midpoints:

```
blue #3A87F9 → teal #14B7BB → green #1BD560 → lime #92EF44 → yellow #F8D40C
→ orange #F47B27 → red #EB2F3E → pink #EB3661 → magenta #EA52C6 → violet #B465EC
→ periwinkle #697BFB → blue
```
(all measured (m) on the settled ring, frame 442)

Rules observed (m):
- **Plateaus** last about 45–60° of arc. **Transitions** span about 25–35° (soft, not banded). There is no grey or brown anywhere. Blends travel *around the hue wheel* at high chroma; in OKLCH terms, interpolate hue with chroma held around 0.17–0.22.
- **Flat across the stroke.** Colour is constant across the stroke width (radial profile at 6 angles varies by under 3 RGB levels (m)). It is a pure angular (conic) or path-following gradient. Any "inner light" belongs to separate effects: the centre-out wipe, the tint blobs in icons, the tip glow.
- **Edges are crisp.** The 90 %→10 % edge is 2–4 px (m) when nothing is moving. All softness comes from motion smear or defocus, never from a feathered static edge.
- The colours are brighter and more saturated than standard brand values: blue #3A87F9 vs #4285F4, green #1BD560 vs #34A853, yellow #F8D40C vs #FBBC05, red #EB2F3E vs #EA4335.
- **Satellite / accent tints** are the neighbouring bridge hue, lighter: green→#2CE38C, #47E7F3; red→#F14E8B, #ED4AA6; blue→#6679F9, #9D96FA; yellow→#FBF627, #DAFE57 (m).

---

## 3. Elements

### E1 Macro arc sweep (S1, 262–291) — trademark (part of the G)
- **Anatomy:** One thick annular arc, the top-left of the G, on white #FFFFFF.
- **Geometry (m):** The circle centre is off-screen bottom-right at about (1620, 1230) and drifts to (1650, 1250). Inner R is about 790–856 and grows (slow zoom), outer R about 1390–1470. The inner/outer ratio is about 0.58–0.60, the same as the hero G (0.607). That makes the arc about **12x** hero scale.
- **Draw-on (m):** The leading (lower-left) end advances CCW. At mid-radius (r=1120) the 50 % coverage point moves 133° → 167° (math angle) across frames 262–270, about **4.25°/frame (255°/s)**. It exits the frame by 272. The smear tail from 50 % to 10 % coverage is about 11° (about 215 px).
- **Colour flow (m):** A hue front moves along the arc toward the leading end at about 11°/frame. Sampled at a fixed point (r=1120, 125°): #1FD662 (264) → #9BEF41 (268) → #F5E416 (270) → #F7D009 (274) → #F6B90E (276) → #F48D20 (278) → #F0652E (280) → #EE4B35 (282) → #EB2F3E (286) → #EB3E7E pink at the top end (290). Green to red takes about 20 frames (333 ms).
- **Effects:** Directional (tangential) motion blur only at the moving end. The trailing side is crisp.
- **Recipe:** A huge SVG `<path>` arc (stroke-width = 0.39 R, `stroke-linecap: butt`). Animate `stroke-dashoffset` over 330 ms with cubic-bezier(0.3,0,0.2,1) (e). Fill with a conic gradient (CSS `conic-gradient` on a masked div, or a WebGL shader) whose `from` angle animates −150° over 480 ms. Apply motion blur by layering 6–8 copies of the leading-end mask at −0.6° steps and decreasing opacity, or with a canvas angular blur.
- **Neutral variant:** The same macro sweep on a plain open ring or circle segment with no G bar. It works as an "energy arc" section transition.

### E2 Centre-out colour wipe on the crossbar (S2, 292–322) — trademark (part of the G)
- **Geometry (m):** The bar's top edge rises 331 → 287 px and its right edge moves 1541 → 1617 (slight zoom-in). The left smeared end slides 575 → 310 px with a decelerating horizontal smear (about 300–450 px long, (e)).
- **The key technique (m):** A new hue *grows from the shape's medial axis outward*, and the previous hue stays as a rim along every edge. Vertical sample at x=1200:
  - f300: rim #E16052, core #EB2F3E (red has filled; yellow is a thin rim)
  - f304: core #ED52C6 (pink), edges #EB2F3E/#EC2F48 (red rim)
  - f308: core #7C73F8 (violet), rim #C95DCE, lower #D65ADC
  - f312: core #3A87F8 (blue), rim #9C7CED, bottom still #8D6EF8
  - f316–320: blue everywhere except a 1–2 % violet rim
  - Sequence: green(292) → yellow #F7D009(296) → red #EB2F3E(300) → pink #ED52C6(304) → violet #7C73F8(308) → blue #3A87F9(312–320). **About 4 frames (67 ms) per hue (m).**
- **Recipe (distance-field wipe):** Build an SDF of the shape: in canvas, blur the alpha mask with about 40 px Gaussian blurs and take the inverse of the blurred alpha (SVG `feMorphology erode` steps or a JS distance transform). The colour at a pixel is `hueAt(t − k·dist_to_edge)`, so deep pixels advance first. CSS approximation: stack N copies of the shape, each with `filter: blur()` plus a mask inset by `feMorphology erode radius` = 10, 20, 30 … px. Colour each the next hue and fade each in 67 ms apart. Rim width at mid-wipe is about 30–60 px on a 780 px tall bar (e).
- **Neutral variant:** Apply it to any thick geometric glyph (rounded square, pill, letterless hook) as a "charge-up" state change: `energy-fill`.

### E3 Hero gradient G (S3 323–383; S12 2780–2939) — TRADEMARK
- **Geometry (m):** The bbox at rest is 233x237 (S3) or 232x237 (S12), bbox centre (959,540). Fitted outer circle R = 117.7 at centre (961,540); inner R = 71.4; stroke 46 px; ratio 0.607. Hero size is 21.9 % of frame height.
- **Rest colours** (m, f375, mid-radius 94.5), as CSS conic angle (0° = 12 o'clock, clockwise):
  `0 #EF364A · 15 #ED3646 · 30 #ED3A57 (terminal) · [30–75 gap: no ink] · 75–105 #3A88F7 (bar + bowl) · 120 #348DEC · 135 #23A1CD · 150 #1CB7A3 · 165 #20C77A · 180 #22CD68 · 195 #24CF61 · 210 #3BD446 · 225 #73DA1C · 240 #BAD910 · 255 #EDD711 · 270 #F6DA17 · 285 #F8D514 · 300 #F7B616 · 315 #F3712B · 330 #EF403E · 345 #ED3646`.
- **Hidden-gap trick (m):** During motion (f335, f2785–2800) the G shows **magenta #E152CC / violet #7B73E8 / #946ACF** bands. At rest those bands sit in the G's 30–75° opening, so a full-wheel conic reads as four clean colours once it settles.
- **Entrance S3 (m):** Width 150 → 233 over frames 323→375. Best fit **cubic-bezier(0.08, 0.95, 0.6, 1), 867 ms** (max error 1.4 %). The conic rotates about 75° CCW into rest, settling by about f365.
- **Entrance S12 (m):** The G cuts in at 266x273 and shrinks to 232 by about f2845 (1.08 s). Its conic spins CCW: the red peak goes from 225° (math) at 2780 → 315° (2785) → 360° (2790) → 60° (2795) → rest 75–90° (2810+). That is about 225° in 30 frames, decelerating. Between 2780 and 2800 the bar and right bowl are pink/violet; the bar ends blue at rest.
- **Recipe:** An SVG G-like outline used only as a *mask* over a div with `background: conic-gradient(from var(--a), …stops…)`. Animate `--a` with `@property --a {syntax:'<angle>'}` from −75deg to 0 with cubic-bezier(0.08,0.95,0.6,1) over 870 ms, together with `transform: scale(.64→1)` on the same curve.
- **Neutral variant:** An open ring (C-shape, 300° arc, butt ends at 30°/75°) or a hook glyph with the identical conic stops and hidden-gap placement. **Do not** add the horizontal bar that makes it a G.

### E4 G→ring morph (S4, 384–389) — trademark source, generic result
- **(m)** Bbox 232 → 245 → 293 → 353 → 360 (frames 383–389). Ring at 390 has outer R 201, inner 121. The bar fades and smears leftward (horizontal blur about 20–40 px (e)) while the terminal arc extends clockwise to close the circle.
- **(m) Gradient mirror:** On the ring, hue *increases* clockwise (green → blue → magenta → red → yellow). On the G it *decreases* clockwise. The flip happens inside these 6 blurred frames.
- **Principle:** Morph at peak velocity, so blur and speed hide the topology change.
- **Recipe:** Crossfade two masks over 100 ms (6 frames) while scale accelerates. Apply `filter: blur(6px)` peaking at the midpoint, plus a directional smear on the departing bar.
- **Neutral variant:** C-ring → full ring (close the gap) at peak velocity.

### E5 Conic rainbow ring (S5, 390–444)
- **Geometry (m):** Centre (960.5, 540.5). Outer R 201 → 354, inner R 121 → 195. The inner/outer ratio drifts 0.60 → **0.55** (the stroke thickens slightly). Rest stroke = 159 px, which is 45 % of the outer R.
- **Rest colours** (m, f442, r=274), CSS conic angle (clockwise from top):
  `0 #2BD95E · 15 #1BD560 · 30 #1AD26C · 45 #14B7BB · 60 #27A7D8 · 75 #3D96F0 · 90 #428FF9 · 105 #3C89F9 · 120 #697BFB · 135 #B465EC · 150 #EA52C6 · 165 #EB3661 · 180 #EC303F · 195 #EB2F3E · 210 #EC313C · 225 #F04B35 · 240 #F47B27 · 255 #F7C10F · 270 #F8D40C · 285 #F8DB11 · 300 #FBE216 · 315 #E0E823 · 330 #92EF44 · 345 #5BE453 · 360 #2BD95E`.
- **Motion (m):** The gradient spins 342° clockwise between f390 and f446: 48° at +2f, 120° at +6f, 194° at +12f, 258° at +20f, 304° at +30f, 328° at +40f, 338° at +48f. Best fit **cubic-bezier(0.12, 0.5, 0.35, 1), 933 ms** (max error 0.46 %). It is equivalent to exponential decay with τ ≈ 14 frames (233 ms). Scale shares the same decay (outer R progress 0.52 at +10f, 0.89 at +30f, 0.99 at +46f).
- **Recipe:** `div.ring{width:708px;aspect-ratio:1;border-radius:50%;background:conic-gradient(...);mask:radial-gradient(circle, transparent 54.9%, #000 55.2%)}`. Animate `--a` from 342deg to 0 and scale from 0.568 to 1 over 930 ms with cubic-bezier(.12,.5,.35,1).
- **Neutral variant:** Use it as is (a generic colour wheel). It is not a trademark on its own.

### E6 Orbiting colour particles (S5–S6, 408–454)
- **Count/layout (m, f440):** 12 discs on an orbit r ≈ 424–428 (ring outer R + 72; orbit = 1.21 × R). There are 4 hue groups, each with **1 big disc d≈72 px** plus **2 small discs d≈43 px**:
  - blue: big #3F8DF9 @13°, small #6678F9 @3°, #9D96FA @337°
  - green: big #4CE154 @94°, small #2CE38C @66°, #47E7F3 @54°
  - yellow: big #F7DB10 @162°, small #FBF627 @149°, #E5FF66 @139°
  - red: big #EB2E3E @259°, small #F14E8A @289°, #EE4AA6 @300°
  - (math angles, CCW from +x). Each big disc's hue matches the ring hue at its angle. Satellites are the next bridge hue, lighter.
- **Birth (m):** Big discs appear at f408–412 at r≈375–390, *from the ring's outer rim*. They are stretched tangentially (149x65 px at f410) by motion blur and orbit clockwise with the ring. The first satellite splits from its big disc at about f412–418 and the second at about f430–434. Blur length shrinks with angular velocity: about 150 px at f410, 70 px at f440. The orbit radius grows from 375 to 428 on the same 930 ms curve as the ring. The blue big disc travels 102° → 11° (about 91° CW).
- **Collapse (S6, m):** Ring outer R 354 → 351 → 342 → 323 → 293 → 241 across f444–454 (progress 0, .02, .11, .27, .54, 1). This is a strong ease-in (≈ t^2.7), **cubic-bezier(0.55, 0, 1, 0.45), about 170 ms** (e fit). Particles follow with lag (r/R goes 1.21 → 1.35) and stretch *radially* (54x87 px). The hard cut lands mid-motion.
- **Recipe:** Canvas 2D or SVG circles. `θ_i(t) = θ_i,rest + 91°·(1−ease(t))`, `r(t) = R(t)+72`. Draw motion blur as 6 alpha-stacked copies along the tangent, or as an ellipse stretched by `k·ω`. Satellites spawn by lerping from the parent's position with a 4–22 frame stagger.
- **Neutral variant:** Generic (no mark).

### E7 Half-dome + moons (S7, 455–576)
- **Dome geometry (m):** A circle with **R ≈ 718 px, centre ≈ (950, 1440)**. The visible cap runs from y≈721 at the top to the frame bottom (chord 400–1500 at y=971–987). Fitted from the edge profile x=500…1500: 885, 816, 768, 738, 723, 723, 736, 764, 809, 875, 971.
- **Dome fill:** A horizontal multi-hue linear gradient. The beat colour sits at the top centre and its wheel neighbours at the sides (m, last frame of each beat, row y=1060, x = 440 … 1560 step 140):
  - green f487: #DDE824 #B0EC38 #7FEC4A #4BE156 #20D661 #1AD562 #15C493 #17B4C1 #25ABCE
  - red f516: #C361E3 #E553C5 #EC3B72 #EB2F40 #EB2F3E #EC3C39 #EE5A2F #F37A25 #F4961B
  - blue f547: #12BEA8 #1AB2C5 #28A7D8 #3D95F3 #3E8CF9 #537FF9 #A269F1 #D35BDA #EB6AC6
  - yellow f576: #55E455 #77EC49 #B8EB35 #F5E317 #F8DB11 #F8D20B #F6BB0F #F3971C #EF8333
  - The gradient **scrolls** in the satellites' direction during each beat, about 8 px/frame decelerating (m, green beat).
- **Beat transition (m):** Each beat starts with a hard cut. The new hue is already in place. On the side the satellites head toward, the old hue is *smeared*: the edge 90→10 % width is 100–280 px at the cut and falls to 3–4 px within 10–15 frames. The dome top sits about 10 px high at the cut (709–720) and settles to about 723–732.
- **Balls (m):** The big ball has its centre about (955–958, 490–497), d ≈ 183–195 px, colour = beat hue (#4CE154 / #EB2E3E / #408DF9 / #F7DC10). At each cut it is **defocused**: blur extent 250–360 px at threshold 235 shrinks to 195 over about 22 frames (370 ms). That is a rack focus with blur radius about 80 px → 0, decaying exponentially.
- **Satellites (m):** d ≈ 84–93 px, colours as in §2. They ride an orbit **concentric with the dome, r ≈ 935** (big ball at 90°). The outer satellite is already moving at the cut; the inner one is born from the big ball 12–16 frames in. Green outer: 72.6° → 54.0° over f455–487 with radius 904 → 955, so it spirals outward ("bounce" off the dome). Velocity 1.45 → 0.13 °/frame gives τ ≈ 13 frames (≈ the same curve as the ring). Final angles: green 67°/54° (right), red 113°/125° (left), blue 74°/56° (right), yellow 106°/115° (left). The direction alternates R, L, R, L.
- **Recipe:** `div.dome{position:absolute;width:1436px;height:1436px;left:232px;top:722px;border-radius:50%;background:linear-gradient(90deg, …9 stops…);background-size:200% 100%}`, with background-position animated by 140 px over the 500 ms beat (expo-out). Balls are absolutely positioned and placed by angle on r=935 around (950,1440). Animate rack focus with `filter: blur(80px→0)` on the big ball, cubic-bezier(.12,.5,.35,1), 370 ms. Beat length is **500 ms** (30 frames) with hard cuts.
- **Neutral variant:** Generic (no mark). Use it as a "planet + moons" hero loop that cycles the four hues.

### E8 Macro stroke draw-on with tip glow (S8, 2525–2541) — trademark source (Messages smile)
- **Background (m):** A vertical linear gradient that shifts upward during the shot. At f2541 (x=100), top→bottom: #7BCFF1 (y5), #5FCDCC (185), #45CEA5 (365), #31CE82 (545), #22D36B (725), #1AD560 (995). At f2525 the same rows were #80D6E7 → #23D36D, so green rises about 180 px in 16 frames.
- **Stroke (m):** White #FFFFFF, round caps, about 165 px thick (vertical cut at the bottom). It draws left→right from bbox 511–676 (f2525) to 378–1502 (f2541), roughly 70 px/frame.
- **Tip glow (m):** At the leading cap the colour is mint #83FFDA at +10 px, #5EFAB2 at +40, #49E39F at +80 and background at +120 px. It reads as an additive or screen glow. The trailing start of the stroke is smeared (motion blur) for the first 3 frames.
- **Recipe:** SVG path with `stroke-dasharray`, then animate `stroke-dashoffset` over 280 ms with ease-out. A `circle` with radial-gradient (#B9FFE8 at 0, transparent at 120 px) rides the path end (`offset-path`), using `mix-blend-mode: screen`.
- **Neutral variant:** A generic smile or arc stroke, or any check-mark, drawn the same way.

### E9 Layered soft-gradient app icons (S9–S11) — ALL TRADEMARK
Shared anatomy (m unless noted):
1. **Path-following multi-hue blends.** Hue travels along the stroke or silhouette in wheel order with 80–120 px soft transitions. Examples: M: left cap #F24D9D → left leg #E82F41, V #EB2F3E, right cap #F9D811 → #35DB68 → #11BFA6 → bottom #4491F7. Cloud arc: #D5488A → #EC343A → #F5951F → #DEDF1D → #4DD95E → bottom-left #4686F8. House: apex #ED3B56, left #F3D912, bottom #21D65F, right #23AEC7 → #5980F7.
2. **Flat single-hue icons get a tint blob:** a soft radial patch of a neighbouring hue inside the body. Doc: body #3A87F9 with bottom #9DA0FB lavender. Calendar: top #A4A1FA lavender to body #4390F9. Camera: yellow #F9E33F with a pink #F8ABE2 core. Drive: blue/yellow seam #8C9BFA. Bulb: #F7CF12 with a white and pink #FFFFFF glow at the neck. Blob radius is about 35–50 % of icon size (e).
3. **Back-layer stacking:** a darker or lighter copy sits behind and is offset up or left. Chat: back #0FC858 sticks out 50 px above the front. Front top gradient: #7BCFF2 (edge) → #4DCEAF (+45 px) → #2CCF7E (+90) → #1CD35F (+150) → #1AD560. Calendar: a back tab #BFE5FC rises from behind during f2700–2703. Green card: back #0DAD53 sticks out left. Play card: back #D2D8FC (two ghost layers). Slides: a back card tilted about −5° (e).
4. **Corners (m):** Doc r≈50 at 370 w (13.5 %). Doc small r≈28–30 at 245 w. Wallet r≈42 at 275 w (15 %). Calendar r≈55 at about 450 w. The corner insets fit a superellipse better than a circle (e).
5. **Glyph cut-outs** (smile, hole, house door, doc bars) are pure white #FFFFFF with crisp edges.
6. **Sizes (m)**, bbox at rest: chat 519x434, cloud 522x421, M 484x396, pin 403x514, triangle 487x453, sparkle 507x506, doc 369x508, house 432x445, calendar 469x502, green card 513x374, camera ~573x470, slides ~503x493, play 372x398, heart 404x354, pinwheel 376x376, bulb 285x362, doc(12 fps) 245x336, wallet 275x241, house(12 fps) 257x257. The 12 fps run **shrinks** from about 500 px to about 250 px, converging on the 232 px end G.
- **Entry transitions (m/e):** Hard cut. In the first 3–10 frames **one sub-part arrives with a directional smear** while the rest is already crisp:
  - chat: back layer slides up with vertical blur
  - cloud: top arc
  - M: right leg grows down, blurred
  - triangle: blue left segment slides in from the left
  - house: right wall
  - calendar: bottom edge blurred and back tab rises
  - green card: the "+" stroke draws left→right
  - camera: body slides from the left
  - slides: the card rotates and settles, about −8° → −3° (e)
  - Simultaneously the whole icon pushes in: chat 488→519 w (+6.4 %), M 445→484 (+8.8 %), pin 385→403 (+4.7 %), sparkle 488→507 (+3.9 %), green 498→513 (+3 %). The push-in is ease-out over the hold, roughly cubic-bezier(.12,.5,.35,1).
  - Some icons drift their internal gradient: on the Maps-pin head the red peak goes 45° → 90° → 135° over f2622–2641, about **4.5°/frame (270°/s)**, roughly linear.
  - The M also slightly shrinks out (484→477) in its last 10 frames (m).
- **Hold-time rhythm (m):** 550, 433, 317, 217, 183, 167, 133, 117, 83, 83 ms, then 83 ms × 11 (12 fps stop-motion, icons completely static). It is a decelerating cut rate that accelerates into a strobe, then lands on the G.
- **Recipe (per icon):** One SVG per icon. Build each colour region as a `path` filled with a `linearGradient` or `conic` and run `filter: blur(18–30px)` *inside a clipPath of the silhouette*. That gives soft internal blends with crisp outer edges. Back layers are separate paths 40–60 px offset, 8–15 % darker or lighter. Tint blobs are `radialGradient` circles at 50–70 % opacity clipped to the body. For entry, give one sub-path `transform: translate(…)` plus an SVG `feGaussianBlur stdDeviation="0 12"` (directional) decaying over 150–300 ms, with the whole icon on `scale(.94→1)` across the hold.
- **Neutral variant:** Generic shapes built the same way: speech bubble without a smile (or with three dots), cloud with no inner hook, rounded document, house outline, generic calendar showing a non-"31" number or dots, location pin, triangle *not* split into three Drive segments, plain 4-point star with concave sides (generic, but see the Gemini note), heart, lightbulb, wallet, play card. Avoid the exact Google layouts: the M letter, the 3-segment triangle, the 4-colour pinwheel, the "31" calendar, the Home house + G-colour order, the G.

### E10 Calendar digits "31" — TRADEMARK context
- **(e)** Digit cap height is about 225 px (crop f2706, y≈420–645), so font-size is about 310 px. White #FFFFFF, geometric grotesque in Google Sans / Product Sans style, medium weight. A fold seam runs horizontally at mid-height.
- **Neutral variant:** Use any number in an open-licence geometric sans (e.g. "Outfit", "Manrope" or "Inter Display" at weight 500) or dot glyphs.
- No other copy appears in either window (m: no text detected on the end card).

### E11 End black (S13)
- Hard cut from the white G card to #000000 at frame 2940 (49.000 s), held to the end (m). There is no fade.

---

## 4. Motion tokens

| Token | Duration | Easing | Used for |
|---|---|---|---|
| `energy-settle` | 930 ms (m) | cubic-bezier(0.12, 0.5, 0.35, 1) (m fit, err 0.5 %) ≈ exp decay τ 233 ms | ring spin, ring scale, particle orbit, satellite travel, icon push-in |
| `hero-arrive` | 870 ms (m) | cubic-bezier(0.08, 0.95, 0.6, 1) (m fit, err 1.4 %) | hero G scale-in after cut |
| `collapse-in` | 170 ms (m) | cubic-bezier(0.55, 0, 1, 0.45) (e fit) | ring/particle implosion into a hard cut |
| `morph-at-peak` | 100 ms (m) | linear crossfade + blur peak 6 px (e) | G → ring topology change |
| `hue-step` | 67 ms per hue, 400 ms for green→blue (m) | stepped, centre-out | colour wipe (E2) |
| `arc-draw` | ~330 ms (e) | cubic-bezier(0.3, 0, 0.2, 1) (e) | macro arc draw-on, 255°/s (m) |
| `stroke-draw` | ~280 ms (m: 16 frames) | ease-out (e) | smile stroke with tip glow |
| `rack-focus` | 370 ms (m) | exp-out (energy-settle curve) (e) | dome-beat ball defocus 80 px → 0 |
| `dome-beat` | 500 ms (m) | hard cut + energy-settle inside | four-hue cycling |
| `smear-decay` | 170–250 ms (m: 10–15 frames) | exp-out | directional blur on arriving sub-parts / outgoing hue |
| `gradient-drift` | continuous, 270°/s (m) | linear | idle spin of conic inside icons |
| `parade-cadence` | 550→83 ms holds (m) | geometric ratio ≈ 0.8 | icon cut rhythm |
| `stop-motion-12` | 83 ms (5 frames) (m) | steps(1) | strobe burst before end card |
| `end-settle` | 1080 ms scale, ~500 ms spin (m) | energy-settle | end card G 266→232 px, conic CCW ~225° |

---

## 5. Design principles observed
1. **One hue wheel for everything.** Four brand plateaus joined by bright bridge hues (teal, lime, orange, pink, magenta, violet). Never interpolate through grey.
2. **Colour lives along the path.** Gradients follow the stroke or silhouette (conic, path-following), never a generic diagonal.
3. **Crisp silhouette, soft interior.** Static edges are 2–4 px AA. All softness comes from blends, motion smear or defocus.
4. **Hide the seams.** The magenta/violet bridge parks in the G's opening at rest; topology morphs happen at peak velocity under blur.
5. **Exponential settle.** Nearly every move decelerates with the same τ ≈ 220–235 ms curve, which gives the "energy" a physical, magnetic feel.
6. **Directional smear, not uniform blur.** Motion blur is applied only to the part that moves, in its direction of travel.
7. **Macro → hero.** Introduce a glyph through extreme close-ups of its parts (arc, bar, smile), then cut to the whole.
8. **Colour as state.** New colour grows from the centre and the old colour remains as a rim (centre-out wipe).
9. **Satellite echo.** Particles and moons carry the parent hue plus two lighter neighbours, in groups of 1 big + 2 small.
10. **Rhythm accelerates into a strobe, then lands.** Hold times shrink geometrically, then a 12 fps burst of static frames, then a long calm hold on the mark, then a hard cut to black.
11. **Layer depth without shadows.** Depth comes from offset back layers and in-body tint blobs, never from drop shadows (no shadows measured on white).
12. **White stage.** The background is pure #FFFFFF. The only exceptions are the full-bleed macro colour fields.

## 6. Proposed components
- `hue-wheel-tokens` — the 12-stop wheel (plateaus + bridges) as CSS custom properties and an OKLCH interpolation helper.
- `conic-glyph` — any SVG silhouette masked over an animatable conic gradient (`@property --angle`) with hidden-gap stop placement.
- `energy-ring` — conic rainbow ring with spin/scale settle and collapse states.
- `orbit-particles` — canvas or SVG particle groups (1 big + 2 satellites per hue) with motion-blur stretch tied to angular velocity.
- `energy-fill` — SDF/erode-stack centre-out colour wipe that leaves an outgoing-hue rim.
- `macro-arc-sweep` — full-bleed close-up arc draw-on with leading-edge tangential smear, used as a section transition.
- `stroke-draw-glow` — dash-offset stroke with a screen-blend tip glow.
- `planet-moons` — half-dome with a scrolling hue gradient, a rack-focused big ball and spiralling satellites cycling 4 beats.
- `soft-glyph-icon` — generic icon builder: clipped blurred colour regions, offset back layer, tint blob, white cut-out.
- `icon-parade` — sequencer with geometric hold cadence, per-icon partial smear entry, push-in and a 12 fps strobe finale.
- `directional-smear` — SVG `feGaussianBlur stdDeviation="x y"` utility with exp-decay animation.
- `end-card-mark` — neutral mark spin-settle plus a hard cut to black.

## 7. Reference files
- `work/s02-brand-glyphs/ref/01_macro_arc_f270.png` — S1 macro arc, green→yellow flow, leading-end smear.
- `work/s02-brand-glyphs/ref/02_bar_inner_colour_wipe_f308.png` — S2 centre-out wipe (violet core, red/pink rim, horizontal smear).
- `work/s02-brand-glyphs/ref/03_G_settled_f375_2x.png` — hero G at rest, 2x LANCZOS.
- `work/s02-brand-glyphs/ref/04_ring_particles_f440.png` — settled ring and 12 particles.
- `work/s02-brand-glyphs/ref/05_dome_balls_blue_entry_f520.png` — dome beat entry: defocused ball, smeared outgoing red.
- `work/s02-brand-glyphs/ref/06_icon_parade_montage.png` — every icon at rest (S8–S12).
- `work/s02-brand-glyphs/ref/07_icon_entry_frames.png` — first 0/1/3/6/10 frames of each S9–S10 icon (partial smear entries).
- `work/s02-brand-glyphs/ref/08_endG_gradient_spin_f2780-2800.png` — end G conic spin, magenta band visible before settle.

Measurement scripts (reusable): `diff.py` (cut detection), `bbox.py`, `fitring.py` (circle fits), `ringcol.py` / `ringrot.py` (conic sampling and rotation tracking), `blobs.py` (particle tracking).
