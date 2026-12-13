# s04 · Prompt → Image (window 14.70–18.70 s)

Source: `source/sizzle.mp4`, 1920x1080, 60 fps. All coordinates are at 1920x1080. Every number is tagged **(m)** = measured with code on the 60 fps frames, or **(e)** = estimated or inferred.

> **Timestamp warning for anyone else working on this.** I extracted the 60 fps frames with `ffmpeg -ss 14.5` and checked them against exact frame indices (`select=eq(n,1000)` lands on f60_0131, so t = 16.667 s). The 4 fps frames in `work/frames` and the contact sheets do **not** line up with their labels. They run **+0.117 s late**: the frame labelled 16.50 s is really t = 16.617 s. All times in this report are true video times (t = frame_index / 60).

Working files are in `work/s04-prompt-to-image/` (f60_0001.jpg is t = 14.500 s, so f60_k is t = 14.500 + (k−1)/60).

---

## 1. Shot list

| # | t0 → t1 (s) | Frames (60 fps) | Description | In / out |
|---|---|---|---|---|
| 0 | 14.700 → 14.833 | 13–21 | Tail of the previous segment. The multicolour 4-point spark falls straight down to bottom centre and fades. It lands about where the next shot's input bar sits. | Hard cut (m) at 14.850 |
| 1 | 14.850 → 15.483 | 22–60 | **Phone / assistant home.** The phone opens at about 1.6x the size it settles at and pulls back. The greeting "Hi Jordan, what's on your mind?" fades from grey to white in about 80 ms. The keyboard slides up and pushes the input bar from the bottom of the screen to above the keyboard. Behind it is a dark halftone star field whose hue drifts ember red → crimson → violet. | Hard **match cut** onto the input bar (bar scale ×2.56) (m) at 15.500 |
| 2 | 15.500 → 16.567 | 61–125 | **Prompt bar close-up.** A standalone glass pill bar, centred. The text "Help me ima" is already typed when the shot opens. The rest is typed at a constant 50 ms per character until "Help me imagine Alaska" (last character at 16.033). The newest characters arrive tinted in the background hue and fade to grey. The camera keeps pulling back (exponential settle) and the bar widens as the text grows. The caret blinks off at 16.500. The halftone again runs dark red → magenta → violet and fades up in brightness. | Hard cut (m) at 16.583 |
| 3 | 16.583 → 17.083 | 126–156 | **Image card 1 (4:3 mountain)** on a flat sky-blue field (#b6e9fc). The card scales 0.82 → 0.97 of its target size. A depth/luminance-ordered "fog" reveal goes from flat cyan to the full photo while blur resolves. The corner radius tightens from 89.5 to 69 px. | **Colour-wash cut**: 50 % red at 17.100, 75 % at 17.117, new shot at 17.133 (m) |
| 4 | 17.133 → 17.633 | 159–189 | **Image card 2 (3:4 portrait)** on a flat red field (#ed3c42). The card starts as flat dark maroon. Red, blurry forms emerge near-first and sharpen into a red-lit portrait. Radius 73.5 → 54 px. | Colour-wash cut: 50 % lilac at 17.650, 75 % at 17.667, new shot at 17.683 (m) |
| 5 | 17.683 → 18.633 | 192–249 | **Image card 3 (~1:1, ends at 0.95)** on a flat lilac field (#ddb5f4). The card starts pure white. The foreground stalk shows first, then the flowers as flat lavender silhouettes, then texture, then the background turns white → mint → green/brown. Radius 67.5 → 48 px. | Hard cut (m) to black at 18.650 (next segment, "Create" button) |

---

## 2. Elements

### E1 · Halftone star field (world background, shots 1–2)

**Anatomy.** A near-black frame, overall mean luminance 1.9–5.0 / 255 (m). It is covered by a **lattice of small 4-point concave "sparkle" stars** (diamonds with concave sides, tips pointing up, down, left and right). Star size and brightness are modulated by a soft, low-frequency light field. Where the field is dark the stars shrink to nothing, which leaves large black blobs. It reads like a halftone render of a shaded, rippling cloth or terrain surface: grid lines visibly bend and the local pitch varies.

**Geometry.**
- Lattice: a square lattice rotated 45°. In the 2D FFT its two dominant directions are at **±45° ±7°** (m).
- Nearest-neighbour (diagonal) star spacing in the bar close-up: **22.5 ± 2 px** (m), range 19–26 px because of the warp. Horizontal neighbours sit √2 further apart, **≈32 px** (m). In the phone shot the pitch is **16–19 px at 14.88 s** and **13–15 px at 15.48 s** (m), because the background scales with the camera.
- Star shape: tip-to-tip span **≈16 px** in a bright area of the close-up (m), which is about 0.7 × the nearest-neighbour pitch. The concave inner waist is about 3 px from the centre (e). Size ranges from 0 to about 0.75 × pitch (e).
- Warp: low-frequency displacement with a wavelength of about 400–700 px (e) and amplitude of about ±8–12 px (e), so rows visibly undulate.
- Light field (blob pattern): soft blobs about 300–600 px across (e). There is a darker zone behind the centre object (the phone or the bar) and brighter zones top-left, top-right and bottom-left.

**Colour (star peak colours, local maxima, 75th–100th percentile).**

| t (s) | sides (m) | top/bottom (m) | read |
|---|---|---|---|
| 14.883 | #361b17 | #473034 | ember red-orange (dim, fading in) |
| 15.067 | #3f141a | — | crimson |
| 15.233 | #4e2539 | — | raspberry |
| 15.483 | #4d345f / #463652 | — | violet |
| 15.500 (new shot) | #2c1018 | #341422 | dark crimson (colour restarts) |
| 15.733 | #59233c | bottom #5c274f | crimson-magenta |
| 15.983 | #683061 | bottom #603067 | magenta-purple |
| 16.233 | #5f3367 | bottom #56336d | purple |
| 16.483 | #52366c | top #532d5d, bottom #483772 | violet-indigo (bottom is bluer) |

- Spatial gradient: the bottom of the frame is bluer and the top more magenta, about 15–25° of hue apart (m at 16.48).
- Brightness ramp: the 99th-percentile background luminance goes 21.5 → 49.7 between 15.50 and 16.00 s, then holds around 47–49 (m). In the phone shot it goes 22 → 39 between 15.05 and 15.45 (m).
- Stars are flat-coloured with soft (compression-blurred) edges, and there is no glow bloom (m: no halo around peaks).

**Motion.**
- **Hue drift**: about 1.0 s from red to violet (m), restarting at each shot. Use one hue keyframe track per shot: 0 % → hsl(350°), 50 % → hsl(320°), 100 % → hsl(265°) (e).
- **Camera scale**: the background zooms out with the camera. In the phone shot it moves at about 0.25 %/frame while the phone moves at about 0.54 %/frame (m), so it reads as a deeper parallax layer at about half the zoom rate. In the bar shot background and bar both move at about 0.15 %/frame (m).
- **Field evolution**: phase-correlation peaks are low (0.07–0.35) (m), so the light field and dot sizes keep changing as well as translating. Treat it as slow noise drift, about 20–40 px/s (e).

**Recipe (WebGL fragment shader, recommended).**
```glsl
// uniforms: u_res, u_time, u_pitch (22.5px @1080p), u_hueA,u_hueB (vec3), u_prog (0..1 per shot), u_gain
vec2 p = gl_FragCoord.xy;
// 1) warp: low-freq displacement (simulate rippled surface)
vec2 w = p + 10.0*vec2(fbm(p/550.0 + u_time*0.05), fbm(p/550.0 + 7.3 - u_time*0.04));
// 2) 45°-rotated lattice
mat2 R = mat2(0.7071,-0.7071,0.7071,0.7071);
vec2 q = R*w / u_pitch;  vec2 cell = fract(q) - 0.5;  // star centred in cell
// 3) shading field (what sets dot size): soft fbm + centre darkening
float L = smoothstep(0.25, 0.85, fbm(w/480.0 + u_time*0.03));
L *= 1.0 - 0.55*exp(-dot((p-u_res*0.5)/(u_res.y*0.35), (p-u_res*0.5)/(u_res.y*0.35)));
// 4) 4-point concave star SDF in the un-rotated frame (tips on x/y axes)
vec2 s = abs(transpose(R)*cell);                  // rotate cell back so tips point up/down/left/right (screen axes)
float n = 0.6;                                    // superellipse exponent <1 = concave sides
float star = pow(pow(s.x,n)+pow(s.y,n), 1.0/n);   // 0 at centre
float r = 0.36 * L;                               // radius in pitch units (0..0.36 ≈ 0..0.72 pitch span)
float a = 1.0 - smoothstep(r-0.03, r+0.03, star);
vec3 hue = mix(u_hueA, u_hueB, clamp(u_prog + 0.25*(p.y/u_res.y-0.5), 0.0, 1.0)); // bottom bluer
gl_FragColor = vec4(hue * a * u_gain, 1.0);       // peak ≈ #683061 at full gain
```
- Hue stops for `u_hueA→u_hueB` along `u_prog`: #3a1416 → #5c1f30 → #683061 → #4c376e (m-derived).
- Canvas 2D fallback: draw stars as paths (4 quadratic curves through the tips with control points at the centre) every `pitch` on a rotated grid. Set size from a precomputed low-res noise texture, then `ctx.globalCompositeOperation='source-over'` on black.
- Ramp `u_gain` from 0.45 to 1.0 over the first 500 ms of the shot, ease-out (m: luminance 21.5 → 49.7).

**Neutral variant.** No brand content. This is a generic technique; keep it.

---

### E2 · Phone device frame (shot 1)

**Anatomy.** A generic tall smartphone, centred, with a thin rim that picks up the environment colour (it reflects the halftone hue), a dark ~10 px bezel band, and a black screen. There is a centred punch-hole camera, styled like a Dynamic Island dot.

**Geometry (at 15.483 s, phone width 430 px).**
- Outer bbox x 745–1174 (w ≈ 430), y 94–992 (h ≈ 898) (m). Aspect ratio **2.09** (m).
- Screen: x ≈ 757–1163 (406 px), y ≈ 105–981 (m). Screen aspect 2.16 (m), which is a 393 × 852 pt logical screen at **1.033 px/pt** (e, used below to convert to pt).
- Rim: 1–2 px highlight #2b1f33–#33253c (m; red-tinted #3a1a1a-ish at 14.9 s (e)), then a bezel band of about 10 px at #170a1c (m).
- Corner: continuous-curvature (squircle) corner. The straight edges start about 70 px from the corner (m by inspection). Equivalent circular radius **≈56 px ≈ 13 % of width** (e; a circle fit was unstable on the faint rim).
- Camera hole: circle **28 px** (27 pt), centre (959.5, 134.5), fill #0f0f0f (m).

**Motion (camera pull-back).** Phone outer width over time (m): 14.850: 688 · 14.867: 640 · 14.883: 613 · 14.900: 593 · 14.917: 578 · 14.950: 554 · 14.983: 535 · 15.017: 521 · 15.050: 508 · 15.083: 497 · 15.150: 480 · 15.217: 465 · 15.283: 455 · 15.350: 445 · 15.417: 437 · 15.483: 429.
The best fit (rms 1.2 px) (m) is two exponentials: w = 410 + 75·e^(−t/28 ms) + 202·e^(−t/280 ms), so a fast snap followed by a **τ ≈ 280 ms settle**. Scale about the frame centre (960, 543) (m). Implementation: `transform: scale()` from 1.68 → 1.0, 1200 ms, `cubic-bezier(0.21,0.84,0.48,0.96)`, starting at the cut. The cut at 15.50 happens at about 0.62 of that animation.

**Recipe.**
```css
.phone{width:430px;aspect-ratio:430/898;border-radius:56px;/* use squircle mask if available */
  background:#000;padding:11px;position:relative;
  box-shadow:inset 0 0 0 1.5px color-mix(in oklab,var(--env-hue) 35%,#000),
             inset 0 0 0 11px #170a1c;}
.phone .screen{border-radius:46px;overflow:hidden;background:#000;height:100%}
.phone .cam{position:absolute;top:29px;left:50%;width:28px;height:28px;margin-left:-14px;border-radius:50%;background:#0f0f0f}
```
**Trademark.** The proportions plus the island-style camera evoke a specific phone brand. **Neutral variant:** keep the generic rounded slab, a small punch-hole (not a pill island), a neutral status bar, and no brand hardware cues.

---

### E3 · Status bar + app top bar (shot 1)

- "9:30" at the left, white, cap height **10 px** (m), so about 14 px semibold (e). Bbox x 789–816, y 130–139 (m).
- On the right: signal bars, Wi-Fi and battery glyphs, white, bbox x 1058–1130, y 129–141 (m).
- Top bar, y centre 187.5 (m) (≈ 80 pt from the screen top):
  - **Menu button**: filled circle **42 px** (≈ 40 pt) at #1f1f1f (m), centred at x 795 (≈ 37 pt from the screen edge) (m). Hamburger glyph 24 × 15 px, three 2 px lines, white (m).
  - **New-chat button**: same 41–42 px circle at #1f1f1f (m), centred at x 1123.5, with a pencil inside a dashed circle (28 × 25 px glyph) (m).
  - A very faint title text sits next to the menu button at about 8–10 % contrast (e). It is effectively invisible.

**Recipe.** `.icon-btn{width:40px;height:40px;border-radius:50%;background:#1f1f1f;display:grid;place-items:center;color:#fff}` with a 24 px stroke icon.

**Trademark.** The dashed-circle pencil is a product-specific "new chat" glyph. **Neutral:** use a plain pencil or a "+ new" icon.

---

### E4 · Assistant greeting (shot 1)

- Copy (exact): **"Hi Jordan, what's on / your mind?"** in two lines, centred, with a curly apostrophe (’).
- Font: Google Sans style (geometric humanist sans, double-storey a, single-storey g), Regular 400 (e), white #ffffff (m).
- At 15.483 s: cap height **22 px**, x-height 15.5 px, stem 2.5–3 px (m), so font-size about **30.7 px ≈ 29.7 pt** (e; cap ratio 0.716). Line pitch **38 px** (m), so line-height about 1.24 (e). Block bbox x 819–1094, y 342–408 (m), centre x 958 (m).
- Vertical position: the cap top sits at 0.264 of phone height (m), 0.37 of the screen once the keyboard is up.
- **Motion:** at the cut the greeting is mid-fade. Its 99.9th-percentile brightness runs 69 → 214 → 235 → 246 → 251 → 255 over frames 22–27 (m), about **80 ms ease-out**. It moves up together with the content as the keyboard rises (see E7).

**Recipe.** `font: 400 30px/38px "Google Sans", "Product Sans", system-ui; color:#fff; text-align:center;` Animate in with `@keyframes greetIn{from{color:#444}to{color:#fff}}`, 100 ms, `cubic-bezier(0.2,0.8,0.2,1)`.

**Neutral:** "Hi Jordan" is generic copy and fine. Use any name.

---

### E5 · In-app prompt bar (inside phone, shot 1)

- Pill bbox at 15.483 s: x 774–1145 (w **371 px** ≈ 359 pt), y 538–616 (h **78 px** ≈ 75.5 pt) (m). Radius = h/2 (pill). Side margin to the screen edge is 17 px (16 pt) (m).
- Fill: vertical gradient **#0c080e (top) → #141220 (bottom)** (m), with a faint magenta-red radial tint in the centre-right at 15.07 s (e).
- Top edge: a 1 px highlight line that is brighter in the middle (see E9 for the same rim in the close-up) (m).
- Contents: "+" 19 × 19 px at x 804–823 (m); placeholder "Ask Gemini", cap 12.5 px, so about **17 px** (e), colour **#827b88** (m; nominal #808088 plus glow tint); mic glyph 14 × 19 px at x 1050 (m); voice-waveform glyph 14 × 19 px at x 1097 (m). Icons are white.
- **Ambient halftone glow** behind the bar inside the screen: a band about 100 px tall above the bar top, ramping #0a0a12 (y 440) → #362b61 (y 520) (m at 15.48). It is textured with the same star halftone (E1 in miniature, pitch about 8–10 px (e)), and a rim glow under the bar (#343777 at y 620) (m). Hue follows the world background: red at 15.07, violet at 15.48 (m).

**Trademark.** "Ask Gemini" is a product name. **Neutral:** use "Ask anything".

---

### E6 · Virtual keyboard (shot 1)

Measured at 15.483 s (m), with pt values ÷1.033:
- Panel top y ≈ 629 (m). Panel colour goes from **#221626 at the top (halftone-tinted purple) to #090d15 / #0a0e17 at the bottom (navy)** (m). The panel shares the screen's rounded bottom.
- Letter keys **32 × 44 px** (31 × 42.6 pt), horizontal pitch **38.3 px** (gap 6–7 px), row pitch **55 px** (row gap 11 px) (m). Row tops at y 654, 709, 764, 820 (m). Left and right margin 14 px (m).
- Row 1: q w e r t y u i o p (10 keys). Row 2: a s d f g h j k l (9 keys, indented by half a key). Row 3: shift 43 px, z x c v b n m, backspace 43 px. Row 4: "ABC" 89 px, space 185 px, return 89 px (m).
- Bottom strip: emoji glyph 25 px at x 798, mic glyph 18 × 27 at x 1101, y about 890–917 (m).
- Key fill **#252526** (m). Glyph colour **#aaaaab** (m), lowercase, about 20 px (e). Key radius about 6 px (e). No key shadows (m).
- **Motion:** the keyboard slides up from below the screen and pushes the input bar up. Bar position as a fraction of phone height goes 0.846 → 0.539 (m): at 14.883 0 %, 14.917 38 %, 14.950 64 %, 14.983 79 %, 15.083 97 %, 15.217 100 %. That is about **250 ms** with a strong ease-out (τ ≈ 60 ms) (e: cubic-bezier(0.1,0.9,0.2,1)).

**Trademark.** It looks like a stock mobile keyboard and is generic enough. **Neutral:** fine as is. Don't add a vendor logo key.

---

### E7 · Prompt bar, close-up "glass pill" (shot 2), the hero component

**Anatomy.** A floating pill, centred at (960, 544.5) (m), containing: a "+" icon, a typed text field, a caret, a mic icon and a 3-bar voice icon. The body is **frosted dark glass**: the halftone behind it is blurred into a smooth hue wash, then darkened about 88–92 %. It has a hairline rim with **two specular highlights**: top edge peaking left of centre, bottom edge peaking right of centre.

**Geometry (proportions in units of bar height H; all (m)).**

| | t = 15.500 (H = 265) | t = 16.483 (H = 188) | in H units |
|---|---|---|---|
| bar bbox | x 486–1435, y 412–677 | x 528–1392, y 450–638 | — |
| width / H | 949 / 265 = 3.58 | 864 / 188 = 4.60 | grows with text |
| radius | 132.5 | 94 | 0.5 H (pill) |
| "+" icon | 68 × 68, stroke 5 px, centre 0.51 H from the left end | 47 × 47, centre 0.495 H | size 0.25 H, stroke 0.019 H, centred in the end cap |
| text start | 0.925 H from the left end | 0.904 H | gap "+"→text ≈ 0.29 H |
| text cap height | 40 px | 28 px | 0.15 H, so font-size ≈ 0.21 H |
| caret | 3 × 57 px | 2 × 40 px | 0.21 H tall, ≈1.4 × cap, 0.011 H wide |
| mic icon | 49 × 69 | 33 × 47 | 0.25 H tall, 0.18 H wide |
| voice icon | 3 bars, w 5–6 px; heights 40 / 69 / 18; x 1262 / 1286 / 1310 (pitch 24) | 36 px wide | bar heights 0.15 / 0.26 / 0.07 H, bar pitch 0.09 H, round caps |
| mic → voice centre pitch | 155 px | 108.5 px | 0.58 H |
| voice centre → right end | 147 px | 101.5 px | 0.55 H |
| caret → mic gap | — | 62 px | 0.33 H |

- At H = 64 px (suggested web size) this works out to: "+" 16 px icon with 1.25 px stroke, text 13.5–14 px, caret 1 × 13.5 px, mic 16 px, voice icon 9 px wide. The bar is about 230 px wide when empty and grows with the content (e).
- **Layout behaviour:** the bar stays centred and **widens symmetrically as text is typed**. The mic and voice icons slide right with the caret, and the "+" slides left. Between 15.50 and 15.98 the mic's left edge moves from 1110 to 1166 px even while the camera zooms out (m).

**Colour.**
- Fill: #060201 → #020001 at 15.5 (m), rising to #0b040b–#0a050b with the purple bg at 16.2 (m). So the fill is roughly `rgba(6,3,8,0.9)` over a heavily blurred copy of the backdrop (e). Once the bg is brighter (6× boost, ref 04), the fill shows a smooth purple wash plus the dark blob region bottom-right, which shows it is translucent and blurred.
- Rim: top highlight peaks at **lum 119 (#504a49)** around x = 0.33 of the width and fades to 0 by about 0.65 of the width and toward the left cap. The bottom highlight peaks at **lum 116 (#444244)** around x = 0.7 of the width and fades out by about 0.38 (m). Rim thickness is 2–3 px at H = 265 (core about 2 px) (m), so about 0.6 px at H = 64 (draw 1 px).
- Text grey **#989698** (m). Caret **#939091** (m). Icons pure **#ffffff** (m).
- There is no outer drop shadow or halo: background stars run right up to the edge (m, ref 04).

**Typography.** Google Sans / Google Sans Text style, Regular 400, tracking about 0 (e). Copy (exact, final): **"Help me imagine Alaska"**.

**Effects recipe.**
```css
.prompt-bar{--H:64px;height:var(--H);border-radius:calc(var(--H)/2);
  display:inline-flex;align-items:center;gap:calc(var(--H)*.29);
  padding:0 calc(var(--H)*.42) 0 calc(var(--H)*.37);
  background:rgba(6,3,8,.9);
  -webkit-backdrop-filter:blur(calc(var(--H)*.25)) saturate(1.2);backdrop-filter:blur(calc(var(--H)*.25)) saturate(1.2);
  position:relative;isolation:isolate;
  font:400 calc(var(--H)*.21)/1 "Google Sans Text","Google Sans",system-ui;color:#989698}
.prompt-bar::before{ /* hairline rim with two speculars */
  content:"";position:absolute;inset:0;border-radius:inherit;padding:1px;
  background:
    radial-gradient(40% 2px at 33% 0%, rgba(255,255,255,.47), transparent 100%),
    radial-gradient(35% 2px at 70% 100%, rgba(255,255,255,.45), transparent 100%),
    linear-gradient(rgba(255,255,255,.06),rgba(255,255,255,.06));
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;
  pointer-events:none}
.prompt-bar .caret{width:max(1px,calc(var(--H)*.011));height:calc(var(--H)*.21);background:#939091;margin-left:.3em}
.prompt-bar .ico{width:calc(var(--H)*.25);height:calc(var(--H)*.25);color:#fff}
```
Voice icon SVG (24 × 24 viewBox, matching the measured bar heights): `<path d="M5 8.4v7.2M12 5v14M19 10.5v3" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`.

**Trademark.** The three-bar "live voice" glyph next to a mic is a product-specific cue for a voice mode. **Neutral:** use a generic sound-wave glyph (for example 4 bars with a different rhythm) or a headphone icon. The pill/glass technique itself is generic.

---

### E8 · Typewriter text with accent-tinted trail + caret (shot 2)

**Cadence (m).** Characters appear at frames 63, 66, 69, 72, 75 (space), 78, 81, 84, 87, 90, 93. That is **one character every 3 frames = 50 ms (20 chars/s), perfectly regular, linear**. The shot opens with 11 characters already present ("Help me ima"), which implies typing began at about 14.95 s, during the phone shot, off-screen (e). The last character "a" lands at 16.033.

**Tint trail (m).** Each new glyph is drawn in the current accent hue and decays to text grey #989698 as it ages. Colour by glyph age at 16.033 (frames since typed):

| age | 0 | 3 | 6 | 9 | 12 | 15 | 21+ |
|---|---|---|---|---|---|---|---|
| colour | #8e3e9a | #913e96 | #8d4c93 | #8f5d91 | #916d92 | #957b96 | #989297 → #989698 |

The decay to neutral takes about **350–450 ms**. Even 450 ms after typing stops the last glyph is still faintly tinted (#867d91), so the tail is roughly an ease-out (e). The accent colour follows the background hue over time: **#9b3d56** at 15.50 → **#97466e** at 15.73 → **#8f4688** at 15.95 → **#8e3e9a** at 16.03 (m). These are about the halftone peak colours lifted to about 60 % lightness.

**Caret (m).** 3 px × 57 px at H = 265, colour #939091, about 6–8 px right of the last glyph (a space-width gap appears after the space key, so the caret sits after the space). It stays solid for the whole typing run and for 467 ms after it, then turns **off at 16.500**. The cut comes before it would come back on, so the blink period is estimated at ≥ 1000 ms (e) (use 530 ms on / 530 ms off, starting 500 ms after the last keystroke).

**Recipe (JS + CSS).**
```js
// per glyph span: color animates accent -> grey
span.animate([{color: accentNow}, {color:'#989698'}], {duration: 420, easing:'cubic-bezier(.3,0,.4,1)', fill:'forwards'});
// typing loop: setInterval(addChar, 50)
// accentNow = mix(halftoneHueNow, white, 0.35) e.g. #9b3d56 → #8e3e9a over the shot
```
**Neutral:** fine as is. "Help me imagine Alaska" can stay or become any prompt.

---

### E9 · Camera pull-back on the bar (shot 2)

Bar height H(t) (rim to rim) over 15.500 → 16.567 (m): 265, 257, 251, 246, 242, 239, 236, 233, 230, 228, … 200 (16.00), … 188 (16.35), 186 (16.55). Fit (m): **exponential settle τ = 315 ms**, asymptote H = 185, start 258.5, rms 1.35 px. Recipe: `scale 1.43 → 1.0` (ratio of start to asymptote), 1200 ms, `cubic-bezier(0.21,0.84,0.48,0.96)`, origin at the frame centre. The background zooms at the same rate here (about 0.15 %/frame) (m).

---

### E10 · Flat colour field stage (shots 3–5)

- Fully flat, no noise, no gradient, std 0.0–0.6 (m):
  - **Sky blue #b6e9fc** (16.583–17.083)
  - **Signal red #ed3c42** (17.133–17.633)
  - **Lilac #ddb5f4** (17.683–18.633)
- Each field colour matches the key hue of its image: blue for the sky, red for the red-lit portrait, lilac for the fireweed petals (e: design intent).
- No vignette and no drop shadow under the cards (m: background pixels next to the card edge are identical to the far background).

---

### E11 · Generated-image card with "depth-fog" reveal (shots 3–5), the core technique

**Anatomy.** A single rounded-rectangle photo card, exactly centred at (959.5, 540) (m). It has no border, no shadow and crisp 1 px anti-aliased edges (m).

**Geometry and motion (m).**

| Card | Aspect | Start (w × h) | End in shot | Fitted asymptote | τ (scale) | Radius start → end |
|---|---|---|---|---|---|---|
| Mountain | 1.333 (4:3) | 724 × 545 | 858 × 644 | 885 × 665 | 280–290 ms | 89.5 → 69 px |
| Portrait | 0.751 (3:4) | 411 × 547 | 485 × 645 | 500 × 666 | 275–285 ms | 73.5 → 54 px |
| Flower | 0.989 → 0.951 | 522 × 528 | 603 × 634 | 608 × 640 | 330–335 ms | 67.5 → 48 px |

- All cards **share the same target height (about 640–666 px ≈ 60 % of frame height)** (m). The aspect ratio changes only at the cuts. There is no continuous morph between shots; the "morph" is implied by height constancy plus the wash cut (m). Inside the flower shot the aspect does drift slightly, 0.989 → 0.951 (height grows 20 %, width 15.5 %) (m).
- Scale: each card enters at **0.82 × target** and eases out toward 1.0 with an exponential settle. It is cut at about 0.97 (m).
- Radius **tightens as the image resolves**, by about 23–29 % per shot (m). Radius over time for the portrait: 73.5, 70, 68.5, 61.5, 62, 59, 56.5, 54 at frames 159–189, every 4 frames (m), so it follows the scale settle.

**Reveal analysis (m: pixels binned by their final luminance, mix fraction toward the final photo).**
- **Mountain:** at the cut the whole card is flat **#89d7eb** (a deeper version of the field). The darkest bins (L < 96, the foreground trees and ridges) reach ≥ 85 % by 16.70 s, about 120 ms in. Mid bins (L 112–175, mountain faces and sky) reach 65–75 % by 16.82. The brightest bins (L > 176, sunlit snow and the warm cloud plume) only reach 50 % at 16.92 and 99 % at 17.02. Spatially the reveal climbs **from the bottom foreground to the far peak and sky**, like haze burning off. The warm cloud colour arrives last.
- **Portrait:** it starts flat **#210f0d** (which is the photo's own dark background). The nearest form, the jacket at bottom right, appears first as soft red blobs (blur σ ≥ 25 px). The hood and head appear next, then the face last. Detail sharpens to σ ≈ 4 px by 17.40 and about 1 px by 17.57 (m, blur-match estimate). The overall red tint drops slightly at the end (17.55–17.63) as the background picks up some magenta.
- **Flower:** it starts pure **#ffffff**. The foreground stalk on the right shows at once, in pink/red. Next the flowers appear as **flat, texture-less lavender silhouettes** (#c8b4f0-ish (e)) at 17.78–17.88. Petal texture and the bee come in around 17.98–18.07. The background goes white → mint (#bfeedd-ish (e)) → green/brown bokeh by 18.32–18.48.
- **Interpretation:** a **depth-ordered fog reveal**. Each pixel blends from a flat "fog" colour (the far-plane or overexposed tone of that image) to the photo as a threshold sweeps from near to far. A depth-of-field-like blur shrinks at the same time. When no depth map is available, luminance (dark first) or a bottom-to-top gradient approximates it well for landscapes. Durations: about **450 ms** (mountain, portrait) and about **750–800 ms** (flower) to essentially complete (m).

**Recipe (WebGL / canvas, recommended).**
```glsl
// inputs: u_img (photo), u_map (grayscale reveal map: depth, near=0; or luminance), u_fog (vec3), u_T (0→1.15), u_soft (≈0.18)
vec3 photo = texture2D(u_img, uv).rgb;               // optionally sample a mip/blurred level: lod = mix(5.0,0.0,u_T)
float k = texture2D(u_map, uv).r;
float m = 1.0 - smoothstep(u_T - u_soft, u_T, k);    // 1 = revealed
vec3 col = mix(u_fog, photo, m);
```
- Use `u_T` 0 → 1.15 over 450 ms with `cubic-bezier(0.25,0.6,0.35,1)` (e). Use blur level 5 → 0 (about 24 px → 0 at 1080p) over the same span. Start with `u_T` already at about 0.15 at the cut (m: the darkest bins are already 40 % revealed at the cut).

**CSS-only approximation.** Stack three layers in the card:
1. A flat fog colour.
2. The photo with `filter: blur(24px→0) saturate(.6→1)`.
3. A `mask-image` built from a pre-rendered reveal map (a PNG of the depth or luminance map). Animate it with `mask-size`/`mask-position`, or with an SVG mask whose `<feComponentTransfer><feFuncA type="linear" slope="6" intercept="…">` intercept is animated by SMIL/JS (a threshold sweep).

**Card container.**
```css
.gen-card{position:absolute;left:50%;top:50%;height:min(61.6vh,665px);aspect-ratio:var(--ar,4/3);
  translate:-50% -50%;border-radius:var(--r);overflow:hidden;
  animation:cardIn 1200ms cubic-bezier(.21,.84,.48,.96) both}
@keyframes cardIn{from{scale:.82;--r:90px}to{scale:1;--r:66px}} /* @property --r {syntax:'<length>'} */
```

**Trademark.** None. The photos are stock or generated imagery: **do not reuse these photos**. **Neutral variant:** your own images (or procedurally generated gradients and shapes) with their own depth or luminance maps. Keep the technique.

---

### E12 · Colour-wash cut (transition between image shots)

- Measured on several pixels. Frame N is the outgoing frame blended **50 %** toward the next field colour (normal alpha over everything, card included). Frame N+1 is **75 %**. Frame N+2 is a hard cut to the new shot (new field, new card at 0.82 scale) (m: mix fractions 0.49–0.51 and 0.74–0.77 at every sampled pixel, for both transitions).
- Timing: 17.100 / 17.117 → cut at 17.133, and 17.650 / 17.667 → cut at 17.683. Total **≈ 33–50 ms**. It reads as a colour "flash" that hides the aspect-ratio jump (m).
- Recipe: an overlay `div` with background = next field colour. Opacity keyframes over 3 frames: 0 → .5 → .75, then swap the scene and drop the overlay. In CSS that is `animation: wash 50ms steps(3,end)` with `@keyframes wash{0%{opacity:0}33%{opacity:.5}66%{opacity:.75}100%{opacity:1}}`, swapping scenes at the end.
- Neutral: generic.

---

### E13 · Shot hand-offs (summary)

- 14.833 → 14.850: the falling spark (previous segment) lands at bottom centre, and the new shot opens with the input bar at the bottom: a **position match cut** (e).
- 15.483 → 15.500: **scale match cut** from the in-phone bar (w 371) to the hero bar (w 949), both centred near y 544–577, and the halftone colour restarts at dark red (m).
- 16.567 → 16.583: hard cut to the blue field. No transition (m).
- 17.083 → 17.133 and 17.633 → 17.683: colour-wash cuts (E12) (m).
- 18.633 → 18.650: hard cut to a black grid scene (next segment) (m).

---

## 3. Design principles observed

1. **Dark, low-key stage for "thinking", saturated flat fields for "results."** The UI shots average luminance 2–5/255. The output shots are flat high-key colour (m).
2. **Colour is the narrative thread.** The halftone hue, the typed-text accent and the next field colour all move together (red → magenta → violet in the UI). Each result's field colour is lifted from its image's key hue.
3. **Halftone as light.** Glow is never an additive bloom. It is drawn as size-modulated sparkle dots: the same system serves as world background and in-app ambient glow (behind the bar and keyboard).
4. **One continuous camera language.** Every shot opens mid-motion in an exponential pull-back (τ ≈ 280–330 ms) and is cut before it settles (at about 0.97). Energy comes from cutting on velocity.
5. **Centre everything.** All heroes are centred to ±1 px (m). Variety comes from aspect and colour, not position.
6. **Loading reads as soft, done reads as crisp.** The image resolves from flat fog and blur to detail while its corner radius tightens by about 25 % (m).
7. **Constant height, changing aspect.** Successive cards keep about the same target height, so a hard swap from 4:3 to 3:4 to 1:1 feels like a morph.
8. **Micro-feedback in type.** New characters glow in the accent and decay to neutral (about 400 ms); typing is a metronomic 50 ms per character.
9. **Glass, not plastic.** The bar is frosted dark glass with two opposing hairline speculars. No drop shadows anywhere.
10. **Ultra-short transitions.** Cuts and 2-frame colour washes (≤ 50 ms) instead of long dissolves.

## 4. Proposed components

- `halftone-star-field`: WebGL or canvas background of warped 45° sparkle-dot halftone with a shaded noise field, per-shot hue drift and a parallax zoom.
- `halftone-glow`: the same halftone clipped to a soft gradient band, used as in-UI ambient glow (behind a prompt bar or keyboard).
- `device-frame`: a generic phone shell with an environment-tinted rim, bezel band and punch-hole, plus a screen slot.
- `status-bar`: time on the left, signal/Wi-Fi/battery glyphs on the right, white on black.
- `app-top-bar`: two 40 px circular #1f1f1f icon buttons (menu, new).
- `assistant-greeting`: a centred two-line 30/38 px greeting with a fast fade-in.
- `prompt-bar-glass`: a frosted dark pill input with dual specular rim, "+", text, caret, mic and voice icons. It widens with content. Proportions are in units of H.
- `typewriter-accent-trail`: a constant-cadence typer (50 ms per character) whose new glyphs fade from the accent to grey (about 420 ms).
- `caret-blink`: a thin grey caret, solid while typing, blinking after a 500 ms idle.
- `virtual-keyboard-dark`: a dark keyboard (#252526 keys on a purple→navy panel) with a slide-up that pushes the input.
- `camera-settle`: a utility for exponential pull-back zoom (scale k→1, 1200 ms, cubic-bezier(.21,.84,.48,.96)), cut early.
- `match-cut-zoom`: a scene switch that keeps one element's centre and scales it up about 2.5× at the cut.
- `color-field-stage`: a full-bleed flat colour stage, with the colour taken from the image's key hue.
- `generative-image-card`: a centred rounded card with a depth- or luminance-keyed fog reveal, a blur→sharp resolve, scale 0.82→1 and a radius-tighten.
- `color-wash-cut`: a 3-frame (≈50 ms) 50 %/75 % overlay of the next scene colour, then a hard cut.

## 5. Reference frames (saved in `work/s04-prompt-to-image/ref/`)

1. `01_phone_ui_t15.483.png`: phone UI crop (status bar, top bar, greeting, bar, keyboard, halftone glow).
2. `02_halftone_star_lattice_t16.483_x5.png`: halftone star lattice at 5× (shape, pitch, size modulation).
3. `03_prompt_bar_tinted_typing_t15.733.png`: hero bar with the accent-tinted typing trail and caret after a space.
4. `04_prompt_bar_glass_boost6x_t16.483.png`: brightness ×6, showing the translucent blurred fill, rim and dark-blob show-through.
5. `05_bar_icons_t15.500_x2.png`: "+", tinted text, caret, mic and 3-bar voice icon geometry.
6. `06_reveal_mountain_sequence.png`: mountain fog reveal, frames 126–156.
7. `07_reveal_portrait_flower_sequence.png`: portrait (159–190) and flower (192–240) reveals.
8. `08_color_wash_transitions.png`: 50 %/75 % colour-wash cuts (frames 156–159, 189–192).

## 6. Trademark flags (summary)

| Item | Where | Neutral replacement |
|---|---|---|
| "Ask Gemini" placeholder | E5 | "Ask anything" |
| Product-style new-chat glyph (pencil in a dashed circle) | E3 | plain pencil / "+" |
| 3-bar live-voice glyph | E5, E7 | generic waveform or headphone icon |
| Island-style camera and phone silhouette | E2 | generic slab with a small punch-hole |
| Multicolour 4-point spark (tail of the previous segment) | Shot 0 | generic 4-point star in a single brand-free gradient |
| Stock or generated photos (mountain, portrait, fireweed) | E11 | own imagery |
