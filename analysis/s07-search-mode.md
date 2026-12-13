# s07-search-mode — window 27.70–31.00 s

Source: `source/sizzle.mp4` (1920x1080, 60 fps). All coordinates are frame pixels at 1920x1080. Every number is tagged **(m)** = measured with code on decoded frames, **(e)** = estimated / inferred. Local 60 fps frame `f60_NNNN.jpg` in `work/s07-search-mode/` maps to t = 27.5 + (NNNN-1)/60 s; the global source frame is round(t·60).

Scripts used: `work/s07-search-mode/*.py` (diff.py cut detection, a*.py homepage, b*.py AI Mode zoom + glow ring, c*.py phone, d*.py soft card, e*.py voice/waveform, fit.py cubic-bezier fitter, glowpath.py perimeter hue sampler).

---

## 1. Shot list

| # | t0 (s) | t1 (s) | global frames | dur | Description |
|---|---|---|---|---|---|
| — | 27.700 | 27.800 | 1662–1667 | 100 ms | Tail of previous segment (dark teal phone itinerary grid). Not part of this design language; hard cut out. |
| A | 27.800 | 28.217 | 1668–1692 | 417 ms (m) | **Light search homepage.** Hard cut in from dark (frame diff 215.7 (m)). Logo + search bar lift (parallax), pointer arrow becomes hand on the mode button at 27.883 (m), rainbow edge glow grows on the button, header/footer chrome starts fading at 28.133 (m). |
| B | 28.217 | 28.783 | 1693–1726 | 567 ms (m) | **Macro push-in on the mode button.** Hard cut (diff 3.15 (m)). Camera starts at ~1.77x of shot A, tilted -1.29° (m), pushes to 3.0x (m) and levels to 0°, centred on the button (cx ≈ 961–964 (m)). The conic glow arc rotates counter-clockwise around the pill. |
| C | 28.783 | 29.283 | 1727–1756 | 500 ms (m) | **Phone greeting card "Hi Jordan".** Cut with a ~3-frame soft dissolve residue (diff 2.80 then 1.45 (m)). Input card slides up 198 px in ~133 ms, phone dollies out 1030→895 px wide, greeting fades in, glow comet sweeps clockwise across the input card's top edge. |
| D | 29.283 | 29.750 | 1757–1784 | 467 ms (m) | **Soft input card build.** Hard cut (diff 2.73 (m)). Blank white embossed card, blue→rainbow comet sweeps clockwise ~1.1 laps, fill tints white→#ECF0F3, controls (+ chip, mic, blue send) pop in, blue caret appears. |
| E | 29.750 | 30.900 | 1785–1854 | 1150 ms (m) | **Voice capture state** (same shot as D; state change, not a cut, at 29.750 (m)). + becomes stop square, mic fades, dotted track grows from two seeds, waveform bars burst at 29.833 and scroll left; camera push 1.0→1.08 then pull back to 0.90; glow retracts leaving a thin right-edge rim that fades. |
| E-exit | 30.800 | 30.950 | 1848–1857 | ~150 ms (m) | Card swings in rotateY (right side recedes), shrinks, blurs, and cross-dissolves into the next segment's tilted aurora photo card (frames diff 13–16 at 30.917–30.950 (m)). |

---

## 2. Elements

### E01 page-canvas-light (shots A–E)
- Background pure white `#FFFFFF` (m) in every shot; no texture, no noise, no grain (patch std ≈ 0 (m)).
- The entire segment is a light, airy counterpoint to the dark teal segment before it. All depth comes from soft shadows and coloured light, never from greys on the canvas.
- Recipe: `background:#fff`.

### E02 homepage-header (shot A)
- Anatomy: left text links "About" (x 24–82, cap top y 40, baseline 56 (m)), "Store" (x 123–171 (m)); right cluster "Gmail" (x 1497–1550 (m)), "Images" (x 1591–1659 (m)), a lab-flask icon (bbox 1702–1730 × 36–62, 29×27 (m)), a 3×3 dot app-grid icon (1779–1802 × 37–61, dots ≈7 px, pitch ≈9.5 px (m)), round avatar photo 50 px (1846–1895 × 24–74 (m)).
- Type: Google Sans Text style, Regular, cap height 16–17 px → font-size ≈ 23 px (e, cap ratio 0.716). Anti-aliased core colour #333333 (m), intended ≈ #1F1F1F (e). Gaps: link spacing ≈ 41 px between "About" and "Store" (m); right cluster item gaps ≈ 40 px (m).
- Icons stroke ≈ 3 px, ink core #454545–#484848 (m).
- Motion: from 28.133 (frame 1688) header text fades toward white: darkest pixel 23→159 in 5 frames (m) ≈ opacity 1→0.4 in 83 ms and still fading at the cut (e: target 0). Linear-ish (e).
- Recipe: `display:flex;justify-content:space-between;padding:0 24px;height:100px;align-items:center;font:400 23px/1 "Google Sans Text",…;color:#1f1f1f` ; avatar `width:50px;height:50px;border-radius:50%`. Fade: `transition:opacity 250ms linear` (e) triggered on hover of the mode button.
- Trademark: "Gmail", the flask (Labs) icon and the app-grid launcher are Google UI. Neutral: links "Docs", "Pricing", a generic beaker/spark icon, generic 3×3 grid, initials avatar.

### E03 wordmark (shot A)
- Multicolour 6-letter wordmark centred, bbox x 709–1206, y 385–535 at 27.800 (498×151 (m)); after lift y 359–508 (m). Letter colours (m, centre patches): blue #4888E8, red #D84B55, yellow #EEC62B, green #0DC95B (approx brand blue/red/yellow/green).
- **Trademark: the Google logo. Do not reproduce.** Neutral variant: a one-word wordmark in a geometric sans (Google Sans–like, weight 500, ~150 px cap) using a four-stop gradient fill or per-letter tints from the neutral glow palette, e.g. "energy" with letters in #4C8DF6 / #F06A6A / #F4C23C / #34C77B.

### E04 search-bar (shot A, also visible in B)
- Geometry (27.800): x 327–1592, y 620–717 → 1265×97 px (m), full pill (radius 48.5 (m, ends are semicircles)). After lift y 567–664 (m); size constant (m).
- Fill #FFFFFF (m). Edge: 1 px hairline, top darkest 235 → `#EBEBEB` (m); left/right edge 235–236 (m); below: shadow from y 718 (231) fading to 255 by y 735 → offset ≈ 2 px, visible spread ≈ 18 px (m) ⇒ `box-shadow:0 3px 14px rgba(32,33,36,.10)` (e).
- Leading "+" glyph: 26×26 bbox at x 361–386, y 658–683 (m), stroke ≈ 4 px (m), ink #2E2E2E (m). Left padding to glyph 34 px (m).
- Text caret: x 415–418 (≈3.5 px wide), y 647–690 (44 px tall) (m), colour #4B78B7 (m, compressed) → intended ≈ #1A73E8 (e). Static during the shot (no blink seen in 417 ms) (m).
- Recipe: `width:1265px;height:97px;border-radius:999px;background:#fff;border:1px solid #ebebeb;box-shadow:0 3px 14px rgba(32,33,36,.10);display:flex;align-items:center;padding:0 12px 0 34px;gap:30px`.

### E05 mode-pill-button "AI Mode" (shots A, B)
- Geometry (27.800): x 1398–1580, y 634–702 → 182×68 (m), radius 34 (full pill). Inset from bar: 14 px top/bottom, 12 px right (m).
- Edge: 1 px border #E9E9E9 on left/top (233 (m)), fading to ~251 on bottom/right (m) ⇒ light-from-top-left gradient border.
- Icon: magnifier with a 4-point sparkle at its top-right, 28×28 bbox (1424–1451 × 653–680) (m), stroke ≈ 3.5 px (m), ink #141414 (m). Icon→label gap ≈ 8 px (m).
- Label "AI Mode": Google Sans Medium (stem/cap 0.157 (m) ⇒ weight 500 (e)), cap height 18 px → 25 px (e), ink core #1B1B1B–#1F1F1F (m). Label right padding ≈ 26 px (m).
- In shot B (3.0x): pill 547×206 (x 690–1237, y 440–646 at 28.767) (m) — aspect 2.66 equals shot A 2.68 (m). A soft grey halo fills the 12 px gap to the bar edge (bar interior 235–247 around the pill vs 255 elsewhere (m)) ⇒ the pill has an outer shadow `0 2px 10px rgba(0,0,0,.06)` (e) and sits "raised".
- Trademark: "AI Mode" is a Google product feature name; the magnifier+sparkle is its icon. Neutral: label "Deep mode" / "Ask", icon = generic magnifier + separate 4-point star (both stroke 1.75/24 viewBox).

### E06 pointer-cursor (shot A, B)
- System arrow (black fill, 1–2 px white outline, ~22×32 px (e)) at tip (1447,717) at 27.800 (m); travels up with the button to (1451,635) by 28.200 (m).
- Swaps to the hand (pointing finger, black outline, white fill, ≈34×44 px at 1x (e); 78×105 px at 3.0x in shot B (m)) on frame 1673 = **27.883 s** (m), exactly when the arrow tip crosses the button's bottom edge. Swap is a hard 1-frame replace (m).
- In shot B the hand stays parked at the button's lower right, drifting with the camera (m).
- Recipe: real CSS `cursor:pointer` on the pill; for video-style demos draw an SVG cursor sprite with a 1-frame swap at hover.

### E07 conic-edge-glow on the mode pill (shots A, B) — "hover energy"
- Appears on hover: saturation around the pill rises from 7 (27.800) to 18 at 27.917 and 59 at 28.200 (m) ⇒ fade-in ≈ 300 ms+ continuing into shot B.
- Colour order going **clockwise** around the pill: blue → (violet) → red → orange → yellow → green → cyan (m, perimeter hue sampler). At 28.767: blue top/top-right, red right end, yellow bottom-right, green along the bottom (m). The arc covers ~70–80 % of the perimeter; the top-left quadrant stays white (m).
- Rotation: red centroid sits at ≈ 95° (bottom) at 28.200, ≈ 40° at 28.350, ≈ 10° at 28.483, ≈ 5° at 28.767 (m; 0° = +x, angles clockwise) ⇒ the arc **rotates counter-clockwise ≈ 90°** in ~570 ms with strong ease-out (e: same curve as the camera push).
- Profile across the bottom edge at 3.0x (28.767, x=900): peak at the pill edge y 646, colour #97E8B6, chroma 81 (m); outward 50 % at +13 px, 25 % at +30 px, 10 % at +65 px (m) ⇒ at 1x: core ≈ 5 px FWHM, 50 % at +4 px, 10 % at +22 px; inward bleed only ≈ 8 px at 3x (≈3 px at 1x) because the white pill fill sits on top (m). A very faint bloom (chroma 6–9) persists 100 px+ below at 3x (m).
- Blended peak colours (over white) (m): green #8BE5B4 / #97E8B6, yellow #F5EDA9, orange #FAE0B0, red #F7C2C5, cyan #86D2CD, blue #93C5E9. These are low-opacity: estimated source stops at ~45 % opacity (e).
- Recipe (CSS):
  ```css
  .pill{position:relative;isolation:isolate;background:#fff;border-radius:999px}
  .pill::before{content:"";position:absolute;inset:-3px;border-radius:inherit;z-index:-1;
    background:conic-gradient(from var(--a,200deg),#4C8DF6 0deg,#9B72F2 40deg,#F06A6A 80deg,#F7A23B 115deg,#F4D23C 140deg,#34C77B 185deg,#3BC3C3 230deg,transparent 260deg 360deg);
    filter:blur(6px);opacity:.75}
  .pill::after{/* outer bloom */content:"";position:absolute;inset:-14px;border-radius:inherit;z-index:-2;background:inherit-from-before;filter:blur(22px);opacity:.25}
  @property --a{syntax:'<angle>';inherits:false;initial-value:200deg}
  .pill:hover::before{animation:glowIn 300ms ease-out forwards, glowSpin 600ms cubic-bezier(.2,1,.5,.9) forwards}
  @keyframes glowSpin{from{--a:290deg}to{--a:200deg}} /* 90° CCW */
  ```
  Keep the pill fill opaque so the glow only escapes outward.
- Neutral: technique is generic; use on any chip.

### E08 camera-push-tilt (shot B)
- Scale relative to shot A: 1.77x at 28.217 → 3.00x at 28.767 (m, from text width and pill width). Progress samples (m): 0, .16, .28, .37, .46, .53, .59, .64, .69, .73, .77, .79, .82 … .97 (28.65), 1.0. Best fit `cubic-bezier(0.20,1.00,0.50,0.90)` rmse 0.006 (m-fit), duration 550 ms. Starts at peak velocity (the cut lands mid-move).
- Roll: -1.29° at 28.217 → -0.86° (28.300) → -0.43° (28.417) → 0° by ~28.583 (m) (right side of bar higher, i.e. CSS `rotate(-1.29deg)` → 0).
- Recipe: wrap the stage in `transform:scale(s) rotate(r)` with `transform-origin` at the pill centre; keyframes 0% `scale(1.77) rotate(-1.3deg)` → 100% `scale(3) rotate(0)`, 550 ms, cubic-bezier(.2,1,.5,.9). Render the pill at final size and scale down, never upscale bitmaps.

### E09 logo-bar-lift (shot A)
- Bar top 620 → 567 (-53 px) and logo top 386 → 359 (-27 px) between 27.800 and 28.200 (m): **parallax 2:1** (bar moves twice as far as the logo; gap shrinks 26 px).
- Bar progress samples (m): 0, .23, .36, .45, .53, .58, .64, .70, .74, .75, .79, .83 … 1.0 over 400 ms. Fit `cubic-bezier(0.10,1.00,1.00,1.00)` rmse 0.009 (m-fit). Logo follows the same curve at half amplitude (m).
- Recipe: `translateY(-53px)` on the bar and `translateY(-27px)` on the logo, 400 ms, cubic-bezier(.1,1,1,1) (or any expo-out), both started together on "focus intent".

### E10 homepage-footer (shot A)
- Band y 1006–1080 (74 px tall (m)), fill **#F2F6F7** (m, identical at 5 sample points), hard top edge (no shadow) (m).
- Copy (left): "Advertising" (x 24–132), "Business" (174–258), "How Search works" (300–478); centre: leaf icon (698–725 × 1028–1058, green #26863E core (m)) + "Applying AI towards science and the environment" (744–1226); right: "Privacy" (1611–1679), "Terms" (1719–1777), "Settings" (1817–1894) (m). Cap 16 px → 23 px (e); ink #323637 (m) (slightly cool).
- Motion: fades with the header from 28.133 (footer fill 245→252 by 28.200 (m)).
- Trademark: copy is Google's. Neutral: "Advertising"→"Docs", centre message "Built with light, not noise", leaf → generic sprout icon.

### E11 phone-frame-light (shot C)
- Light, frameless-looking device: outer rounded rect bezel `#EFF3F6` (m) ≈ 26 px wide (left 512–538, right 1382–1407, bottom 924–950 at 29.267 (m)), screen #FFFFFF. Outer corner radius ≈ 104 px at 895 px device width (m, 2 point solves 104/104.5) ⇒ radius ≈ 11.6 % of width. Inner screen radius ≈ 78 px (e).
- The bezel **fades to white toward the top**: min value 255 at y≤20, 252 at y 100, 248 at y 160, 242 from y≈300 down (m) ⇒ vertical alpha mask 0→1 over y 20→300.
- Motion: width 1030 → 895 px (scale 0.87) 28.783 → 29.267 (m), fit `cubic-bezier(0.20,1.00,0.90,0.90)` (m-fit), ≈ 480 ms ease-out dolly out.
- Recipe: `border:26px solid #eff3f6;border-radius:104px;background:#fff;mask:linear-gradient(to bottom,transparent 2%,#000 28%)`.

### E12 greeting-text "Hi Jordan" (shot C)
- Centred at y 378–424 (cap 45 px (m)) → font-size ≈ 63 px at this device scale (e); width 830–1088 (m). Weight: stem/cap 0.162 (m) ⇒ Medium 500 (e), Google Sans display style, tracking ≈ 0.
- "Hi" ink #090909–#0B0B0B (m). "Jordan" gradient fill, final colours by letter (m, 29.267): J #5B89E4, o #668ADE, d #5787E2, n #678ADF; mid-shot (29.0) letters alternate bluer (#5989DA) and more periwinkle (#7184CD) ⇒ a gently moving blue↔periwinkle gradient.
- Motion: text appears 28.800→28.850 (grey 197 → black in ~4 frames (m)); the name's gradient fades in from black: #29293C (28.850) → #4C466E (28.883) → #6F6AA4 (28.917) → #5B87DE (28.950) (m) ⇒ ≈ 100 ms colour reveal after the text lands.
- Recipe: `<span class=hi>Hi</span> <span class=name>Jordan</span>`; `.name{background:linear-gradient(90deg,#4F86E8,#7A86D8 45%,#4F86E8 90%);background-size:200% 100%;-webkit-background-clip:text;color:transparent;animation:shimmer 2.4s linear infinite}` (e: slow drift); reveal with `opacity 0→1 80ms` then gradient `filter:brightness(0)→none 100ms`.
- Neutral: any greeting + first name; personalised-name gradient is a reusable pattern.

### E13 prompt-input-card (phone, shot C)
- At 29.267: card x 566–1357, y 675–898 → 791×223 (m); corner radius ≈ 58–60 px (m, two-point solve) ⇒ 0.26 × height. Fill #FFFFFF (m) with a faint outer shadow (left side 246–248 vs 255 ≈ 25 px spread (m)) ⇒ `0 6px 24px rgba(30,40,60,.06)` (e).
- Placeholder "Ask anything": x 619–805, cap 24 px (m) → ≈ 33 px Google Sans Text Regular (stem/cap ≈0.125 (m)), colour #828388 (m). Left padding 53 px, top padding 49 px to cap (m).
- Bottom row: "+" chip pill 94×68 (x 593–686, y 804–872 at 29.267 (m)), fill #F6F8F8 (m) with + glyph 29×29, stroke ≈ 3.5 px (m); mic icon 28×38 (1193–1221) (m); camera/lens icon 39×38 (1272–1311) (m); icon ink #090909 (m).
- Motion: card slides up 198 px (placeholder top 930 → 732) between 28.783 and 28.917 (m): samples 0,.32,.56,.73,.85,.92,.97,.995,1; fit `cubic-bezier(0.30,1.00,0.80,1.00)` rmse 0.006 (m-fit), ≈ 133 ms. Then rides the phone dolly.
- Trademark: the camera-with-dot icon is Google Lens. Neutral: generic "scan" icon (rounded square corners + dot) or a plain camera.

### E14 comet-edge-glow sweep (phone card, shot C)
- A rainbow arc that travels **clockwise** along the card edge. Head (green) leads, tail (blue) follows. Order tail→head: blue, violet, magenta, red, orange, yellow, green (m).
- Head positions (perimeter sampler, 72 samples, 0 = top-left start of top edge): 28.850 idx 17, 28.883 idx 22, 28.950 idx 29, 29.017 idx 31, 29.150 idx 32 (m) ⇒ head runs over the top edge into the top-right corner in ≈ 230 ms then stops. Tail retracts from 29.0 to 29.25: blue disappears first, then violet/red (m); by 29.267 only a thin rim remains on the right edge (m).
- Profile above the top edge (x=900, 28.983): peak pink #DFC0D3 at the edge, 50 % ≈ 12 px out, 10 % ≈ 50 px out (m); nothing inside the card (card stays pure white) (m).
- Blended peaks (m): red #EFB6A7, orange #E9BE94, yellow #E5DA99, green #93E0AF, blue #B5D2F1.

### E15 soft-input-card (shots D, E) — main hero component
- Settled geometry (29.683): x 406–1514, y 379–690 → **1108×311** (m); corner radius **83 px** (m, 7-point solve 80.9–83.6) ⇒ r = 0.267 h.
- Fill: starts #FEFEFE at 29.283, #F8F8FA (29.35), #F0F4F5 (29.417), #EDF1F4 (29.55), settles **#ECF0F3** (m, 29.617+). No hairline border. Soft drop shadow below (bottom edge 239 → 255 within ≈ 10 px (m)) ⇒ `0 8px 24px rgba(40,60,90,.06)` (e).
- Entry (29.283–29.40): the card arrives ~1.1x and settles to 1.0 in ≈ 130 ms (right edge 1575 → 1514 (m)); its left half is washed out (opacity ramp left→right) on the first frames (m-visual), plus an **inset shading** along the bottom/right that makes it read as a pillowy white slab (e): `box-shadow: inset 0 -10px 24px rgba(120,140,180,.10), inset -6px 0 18px rgba(120,140,180,.06)`.
- Padding (m): controls row bottom inset 33 px, left 36 px, right 35 px; caret 53 px from left, 61 px from top.
- Recipe:
  ```css
  .soft-card{width:1108px;height:311px;border-radius:83px;background:#ecf0f3;position:relative;isolation:isolate;
    box-shadow:0 8px 24px rgba(40,60,90,.06);transition:background 330ms cubic-bezier(.2,1,.9,1)}
  .soft-card.is-new{background:#fefefe;box-shadow:inset 0 -10px 24px rgba(120,140,180,.10)}
  ```
- Neutral: generic.

### E16 comet-edge-glow sweep (soft card, shots D–E) — the signature
- Colours are **fixed to angular position** (a conic gradient around the card centre) and revealed by an arc mask whose head and tail travel clockwise:
  - right edge = green, bottom-right/bottom = blue (cyan transition), left & top-left = blue, top-left→top = violet→magenta, top centre = red/pink, top-right = orange→yellow, right = green (m).
- Head path (perimeter idx, 72 per lap): 29.283 ≈25 (TR) → 29.333 ≈50 (bottom) → 29.383 ≈70 (bottom-left) → 29.433 ≈74 (top-left) → 29.483 ≈80 → 29.583 ≈89 → 29.733 ≈96 → 29.833 ≈101 → 29.933 ≈103 → 30.0 ≈106 (right edge) (m) ⇒ **1.13 laps in ≈ 720 ms**, very fast start (≈180 px/frame) then long deceleration into the top-right corner. Fit `cubic-bezier(0.10,0.60,0.20,0.80)` rmse 0.019 (m-fit) (expo-out family).
- Tail: lags the head by ≈ 0.4–0.6 lap while sweeping; retracts 30.00→30.15 (blue gone first, then red) (m).
- Thin rim: after retraction a crisp 2–3 px rainbow rim stays on the right edge (red at TR → yellow → green → cyan/blue at BR) and fades out 30.0 → ~30.45 (m-visual, frames 150–180).
- Falloff (m): red at top (29.683, x=1000) peak #ED9BAB at the edge, 50 % at ≈17 px out, 10 % at ≈60 px; blue tail on the left (29.417, y=520) peak #95BDF8 a few px inside the edge, 50 % at ≈30 px out, 10 % at ≈85 px; inner bleed 10–15 px (m). The blue tail is broad and diffuse, the warm head is tighter.
- Blended peak colours (m): blue #86B1EF / #95BDF8 / rim core #8DB7FB, violet #AD88F3, magenta #EBA4BE, red #ED8C8B, orange #EBA266 / #FAD28D, yellow #F0E171, green #6DD89C, cyan #69C4B9.
- Recipe (CSS + @property, no JS):
  ```css
  @property --head{syntax:'<angle>';inherits:false;initial-value:0deg}
  @property --len{syntax:'<angle>';inherits:false;initial-value:0deg}
  .soft-card::before,.soft-card::after{content:"";position:absolute;inset:-2px;border-radius:inherit;z-index:-1;
    background:conic-gradient(from 0deg at 50% 50%,  /* 0deg = top in CSS conic */
      #F06A6A 0deg,#F7A23B 35deg,#F4D23C 60deg,#34C77B 95deg,#3BC3C3 130deg,#4C8DF6 160deg,#4C8DF6 250deg,#9B72F2 300deg,#E46AA6 330deg,#F06A6A 360deg);
    -webkit-mask:conic-gradient(from calc(var(--head) - var(--len)), transparent 0, #000 calc(var(--len)*.35), #000 var(--len), transparent calc(var(--len) + 2deg));
    mask:same;}
  .soft-card::before{filter:blur(18px);opacity:.85}   /* halo: 50% ≈17–30px */
  .soft-card::after{filter:blur(2px);inset:-1px}      /* crisp 2–3px rim */
  .soft-card.sweep::before,.soft-card.sweep::after{animation:head 720ms cubic-bezier(.1,.6,.2,.8) forwards,len 870ms ease-out forwards}
  @keyframes head{from{--head:120deg}to{--head:530deg}}   /* starts TR-ish, ends on right edge */
  @keyframes len{0%{--len:30deg}40%{--len:200deg}80%{--len:200deg}100%{--len:20deg}}
  ```
  Keep the card fill opaque and above the halo so light only escapes outward; the rim layer is masked to a 3 px ring (`padding:3px; mask-composite:exclude`). For a rectangle, CSS conic angles are not arc-length; for perfect speed along the edge use an SVG `<rect rx>` with `pathLength=100` and an animated `stroke-dasharray`/`dashoffset` on a blurred copy (feGaussianBlur stdDeviation 9) plus a sharp copy (stroke-width 3), stroked with the conic image via `<foreignObject>` or a canvas.

### E17 add-chip (soft card, shots D–E)
- Pill 138×105 (x 442–579, y 553–657 at 29.683) (m), fill **#DBDFE2** (m). "+" glyph 40×40, stroke ≈ 7 px (m), ink #0A0E10 (m).
- In shot E it becomes the **stop chip**: same pill, glyph swaps on frame 1785 (29.750) (m) to a black rounded square ≈ 40×40 at base scale (43×43 at 1.08x (m)), corner r ≈ 4 px (e), fill #070808 (m). Hard swap, no crossfade (m).
- Recipe: `width:138px;height:104px;border-radius:52px;background:#dbdfe2;display:grid;place-items:center`; stop `width:40px;height:40px;border-radius:5px;background:#070808`.

### E18 mic-icon (shots C–E)
- Soft card: 42×57 bbox (1248–1289 × 576–632) (m), body width ≈ 18 px (m), ink #0C0D0F (m). Appears at 29.50 as light grey and darkens by 29.567 (≈ 80 ms opacity ramp) (m-visual). In shot E it fades out 29.750 → 29.833 (m-visual, frames 136–141).
- Neutral: generic mic glyph (Material-style), fine to use.

### E19 send-button (shots D–E)
- Pill 134×102 (x 1346–1479, y 554–655 at 29.700) (m), radius 51 (full). Fill **#307DF7 / #347FF5** (m; intended ≈ #3B82F6 / #1A73E8-ish (e)). White up-arrow 41×43 (1394–1434 × 582–624), shaft ≈ 6 px (m).
- Pop-in: width 86 (29.500) → 109 → 120 → 128 → 130 → 134 (29.667) (m) ⇒ scale 0.64→1.0 in ≈ 170 ms, fit `cubic-bezier(0.20,1.00,0.90,1.00)` (m-fit), no overshoot (m).
- Recipe: `width:134px;height:102px;border-radius:51px;background:#347ff5;color:#fff` + keyframes `scale(.64)→scale(1)` 170 ms cubic-bezier(.2,1,.9,1).

### E20 text-caret (soft card, shot D)
- 4×61 px at x 459–463, y 440–500 (m), colour #5D99E2 (m, intended ≈ #1A73E8 (e)). Appears ≈ 29.55 (m-visual); fades out with the voice switch 29.750–29.80 (m-visual). No blink within its 200 ms life.

### E21 dotted-voice-track (shot E)
- Single row centred at y 534 (m, at 1.08x camera). Cell pitch **29.7 px** at 1.08x (m) ⇒ ≈ 27.5 px at base scale (e); shrinks with the camera to 25.5 px by 30.45 (m).
- Idle cells = dots: diameter ≈ 12 px (core; 15–16 px incl. blur) (m); colour light periwinkle, darker near the voice (#7285BD core near, ~#C9CFE6 far (m)). Both ends fade out over ≈ 2–3 cells (edge dots smaller/fainter (m)) ⇒ `mask:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)`.
- Reveal: dots grow outward from two seeds (≈ x 640 and ≈ x 1170) between 29.733 and 29.833 (m-visual, frames 135–141).
- Scroll: whole track moves left at ≈ 4.5 px/frame ≈ 270 px/s at frame scale ≈ 0.155 pitch/frame ≈ 9 cells/s (m, dot centroids + cross-correlation, ±15 %). Linear, constant speed (m, straight stripes in kymograph `work/s07-search-mode/kymo.png`).

### E22 waveform-bars (shot E)
- Each cell morphs by amplitude: **dot** (12 px circle, pale) → **dash** (≈24×20 px horizontal pill, solid blue #3F76EA–#4176E8 (m)) → **bar** (vertical pill ≈ 28 px wide, up to 120–150 px tall (m)). Bars overlap neighbours by ≈ 2 px (m) and have softly blurred edges (≈ 1.5 px blur (e)).
- Bar gradient (m, 30.0): top **#BA8AF2** (lilac) → middle **#4A7DEE** (blue) → bottom **#7E83E8** (periwinkle). Symmetric about the centre line (m).
- Heights at 30.000 (m): 120, 82, 100, 85, 83 px in the active group; burst peak 149 px at 29.95 (m), later typical max ≈ 100 px (m). ⇒ max ≈ 0.45 × card height.
- Burst: first bars appear at the playhead (≈ x 1150–1230) on 29.833 (m); a bar rises 48→83→101→107 px in 4 frames (≈ 67 ms, ease-out) then decays slowly (m). The voiced region spreads leftward faster than the scroll (dark band edge ≈ 5–6 px/frame vs track 4–4.5 px/frame (m)) — neighbours swell from dot to dash to short bar.
- Recipe (canvas 2D, 60 fps):
  ```js
  // cells at pitch P=27.5, track offset -= 4.5*dt*60 (px/s 270); for each cell i keep amp[i] (0..1)
  // amp target from mic RMS (or noise for demo) injected at playhead cell; amp eases up 67ms, decays tau≈400ms
  // render: if amp<.08 dot r=6 color mix(#C9CFE6,#7285BD,near); else if amp<.2 dash 24x20 #4176E8;
  // else bar w=28 h=20+amp*130, fill linearGradient(top #BA8AF2, .5 #4A7DEE, 1 #7E83E8), roundRect r=14
  // global alpha mask fades 8% at both ends; ctx.filter='blur(0.6px)'
  ```
- Neutral: generic.

### E23 voice-state camera & exit (shot E)
- Push: card scale 1.00 (29.733) → 1.03 (29.767) → 1.06 (29.800) → ≈1.08 (29.85–29.95) (m, send width 134→145).
- Pull-back: 1.06 (30.0) → 0.98 (30.10) → 0.93 (30.30) → 0.91 (30.50) → 0.89 (30.73) → 0.85 (30.80) → 0.78 (30.867) (m) — slow linear-ish drift then accelerating.
- Exit: rotateY with the right side receding (left edge height 267→277, right 264→255 px from 30.65 to 30.867 (m)) ⇒ ≈ 8–10° rotateY, origin left (e); then 30.883–30.95 card blurs (≈ 8–12 px gaussian (e)), scale drops to ≈0.49 (m) and cross-dissolves (≈ 3 frames) into the next segment's aurora photo card, which itself enters tilted in perspective.
- The rainbow glow is gone by ≈30.45 (m) — the exit is clean, monochrome.
- Recipe: `transform:perspective(1600px) rotateY(9deg) scale(.78)`, `filter:blur(10px)`, `opacity:0`, 150 ms `cubic-bezier(.6,0,1,1)`; overlap next card fade-in 50 ms.

---

## 3. Palette (light mode)

| name | hex | role | tag |
|---|---|---|---|
| canvas | #FFFFFF | page background, card in phone | (m) |
| footer-band | #F2F6F7 | footer strip | (m) |
| hairline | #EBEBEB | search bar border | (m) |
| pill-border | #E9E9E9 | mode pill border | (m) |
| ink | #0B0B0B | display text, icons on light cards | (m) |
| ink-ui | #1F1F1F | button label ink (core #1B1B1B) | (m/e) |
| ink-chrome | #333333 | header/footer links (anti-aliased core) | (m) |
| ink-cool | #323637 | footer links (cool tint) | (m) |
| placeholder | #828388 | "Ask anything" | (m) |
| bezel | #EFF3F6 | light device frame | (m) |
| chip-soft | #F6F8F8 | + chip on white card | (m) |
| card-tint | #ECF0F3 | soft input card fill | (m) |
| chip-tint | #DBDFE2 | + / stop chip on tinted card | (m) |
| action-blue | #347FF5 | send button (also #307DF7) | (m) |
| caret-blue | #5D99E2 | text caret (blended; intent ≈#1A73E8) | (m) |
| stop-black | #070808 | stop square | (m) |
| name-blue | #5B89E4 | greeting name gradient start | (m) |
| name-periwinkle | #7184CD | greeting name gradient alt | (m) |
| glow-blue | #95BDF8 | blended blue glow peak (source ≈#4C8DF6) | (m)/(e) |
| glow-violet | #AD88F3 | blended violet (source ≈#9B72F2) | (m)/(e) |
| glow-magenta | #EBA4BE | blended magenta (source ≈#E46AA6) | (m)/(e) |
| glow-red | #ED8C8B | blended red (source ≈#F06A6A) | (m)/(e) |
| glow-orange | #EBA266 | blended orange (source ≈#F7A23B) | (m)/(e) |
| glow-yellow | #F0E171 | blended yellow (source ≈#F4D23C) | (m)/(e) |
| glow-green | #6DD89C | blended green (source ≈#34C77B) | (m)/(e) |
| glow-cyan | #69C4B9 | blended cyan (source ≈#3BC3C3) | (m)/(e) |
| wave-dot | #7285BD | near dots (far ≈#C9CFE6) | (m) |
| wave-dash | #4176E8 | dash cells | (m) |
| wave-top | #BA8AF2 | bar top | (m) |
| wave-mid | #4A7DEE | bar middle | (m) |
| wave-bottom | #7E83E8 | bar bottom | (m) |

## 4. Motion tokens

| token | duration | easing | used for | tag |
|---|---|---|---|---|
| lift-parallax | 400 ms | cubic-bezier(0.10,1.00,1.00,1.00) | logo/bar lift, 2:1 parallax | (m-fit) |
| macro-push | 550 ms | cubic-bezier(0.20,1.00,0.50,0.90) | 1.77x→3x push + roll -1.29°→0 | (m-fit) |
| card-slide-up | 133 ms | cubic-bezier(0.30,1.00,0.80,1.00) | input card rises 198 px | (m-fit) |
| dolly-out | 480 ms | cubic-bezier(0.20,1.00,0.90,0.90) | phone 1030→895 px | (m-fit) |
| pop-in | 170 ms | cubic-bezier(0.20,1.00,0.90,1.00) | send button 0.64→1 | (m-fit) |
| glow-hover-in | 300 ms | ease-out | glow appears on hover | (m) |
| glow-spin | 570 ms | cubic-bezier(0.20,1.00,0.50,0.90) | pill glow arc -90° | (m/e) |
| comet-sweep | 720 ms | cubic-bezier(0.10,0.60,0.20,0.80) | soft-card comet head 1.13 laps | (m-fit) |
| comet-sweep-short | 230 ms | ease-out (expo family) | phone card head over top edge | (m) |
| comet-retract | 150–170 ms | ease-in-out | tail catches head | (m) |
| rim-fade | 450 ms | linear | thin rainbow rim fades | (m) |
| fill-tint | 330 ms | cubic-bezier(0.20,1.00,0.90,1.00) | card white→#ECF0F3 | (m/e) |
| text-reveal | 80 ms + 100 ms | linear | greeting opacity then gradient colour | (m) |
| chrome-dim | ≥120 ms | linear | header/footer fade on hover | (m) |
| cursor-swap | 0 ms (1 frame) | step | arrow→hand | (m) |
| state-swap | 0 ms | step | + → stop | (m) |
| track-reveal | 100 ms | ease-out | dots grow from two seeds | (m) |
| bar-rise | 67 ms | ease-out | bar height attack | (m) |
| bar-decay | ~400 ms | exponential | bar release | (e) |
| wave-scroll | continuous | linear 270 px/s (~9 cells/s) | track scroll | (m) |
| exit-recede | 150 ms | cubic-bezier(0.60,0.00,1.00,1.00) | rotateY+shrink+blur+dissolve | (e) |

## 5. Typography and copy

| copy (exact) | face (e) | weight | size px (e from cap) | colour | where |
|---|---|---|---|---|---|
| About · Store | Google Sans Text | 400 | 23 (cap 16–17 m) | #333333 (m) | header left |
| Gmail · Images | Google Sans Text | 400 | 23 | #333333 (m) | header right |
| AI Mode | Google Sans | 500 (stem/cap .157 m) | 25 (cap 18 m) | #1F1F1F (m) | mode pill |
| Advertising · Business · How Search works | Google Sans Text | 400 | 23 (cap 16 m) | #323637 (m) | footer left |
| Applying AI towards science and the environment | Google Sans Text | 400 | 23 | #333738 (m) | footer centre |
| Privacy · Terms · Settings | Google Sans Text | 400 | 23 | #313536 (m) | footer right |
| Hi Jordan | Google Sans | 500 (stem/cap .162 m) | 63 (cap 45 m) | #0B0B0B + gradient | phone greeting |
| Ask anything | Google Sans Text | 400 | 33 (cap 24 m) | #828388 (m) | phone input placeholder |

No text in shots D–E (icon-only controls). Tracking ≈ 0 everywhere (e). All copy centred or left-aligned with generous padding; no all-caps.

## 6. Trademark notes (faithful description, neutral variants)

| item | trademark | neutral variant |
|---|---|---|
| Google wordmark (E03) | yes | single-word geometric wordmark, gradient or per-letter tints from glow palette |
| "AI Mode" label + magnifier-sparkle icon (E05) | yes (feature name/icon) | "Ask" / "Deep mode" + generic magnifier and separate 4-point star |
| "Gmail", "Images", Labs flask, app launcher grid, avatar photo (E02) | yes / Google UI | generic links, beaker icon, 3×3 grid, initials avatar |
| Footer copy + leaf (E10) | Google copy | neutral sentence + sprout icon |
| Google Lens camera icon (E13) | yes | generic scan/camera icon |
| "Hi Jordan" | name only | any greeting |
| Edge glows, soft card, waveform, chips, send/stop | no — generic techniques | keep as-is but use the neutral source stops (#4C8DF6, #9B72F2, #F06A6A, #F7A23B, #F4D23C, #34C77B), not exact brand hex |

## 7. Design principles observed

1. **Light is the accent.** The UI is near-monochrome (white, cool greys #ECF0F3/#DBDFE2, black ink, one action blue); all colour arrives as blurred coloured light on component edges.
2. **Light escapes outward only.** Glows sit behind opaque fills; inner bleed is ≤3 px at 1x, outer falloff 10 % at 20–85 px.
3. **Fixed conic, moving mask.** Hue is bound to angular position (blue lower-left, red top, yellow top-right, green right); motion comes from revealing/rotating an arc, not from cycling hues.
4. **Comets lead warm, trail cool.** Heads are tight and warm (yellow/green), tails broad and cool (blue), then the tail retracts and a 2–3 px rim lingers before fading.
5. **Everything starts fast and settles long.** Every measured move is expo-out (initial velocity at the cut, 300–700 ms settle); no bounce, no overshoot anywhere.
6. **Cuts land mid-motion.** Hard cuts every ~0.5 s, each shot entering already moving (camera, card, glow), creating a continuous energetic flow across cuts.
7. **Macro on the moment of intent.** Hover → zoom 3x onto the button with a small -1.3° roll correcting to level.
8. **Parallax by role.** Primary control moves 2x the brand mark; chrome dims when intent is focused.
9. **Soft, pill geometry.** Pills for every control (r = h/2); cards r ≈ 0.26–0.27 h; device r ≈ 11.6 % width.
10. **State changes are instant, decoration is animated.** + → stop and arrow → hand are 1-frame swaps; glows, fills, waveforms carry the animation.
11. **Voice is visualised as a living track:** dots → dashes → gradient pills on a constant-speed scrolling grid, lilac-to-blue gradient bars.

## 8. Proposed components

- `energy-search-bar` — white pill input with hairline + soft shadow, leading +, caret, trailing mode pill.
- `energy-mode-pill` — raised pill button whose hover ignites a rotating conic edge glow.
- `edge-glow-conic` — reusable fixed-conic, arc-masked blurred halo + crisp rim layer for any rounded shape.
- `comet-sweep` — animation controller for edge-glow (head/tail angles, laps, retract, rim fade).
- `soft-input-card` — tinted #ECF0F3 prompt card (r 0.27 h) with add/stop chip, mic, blue send.
- `prompt-card-light` — white phone-style prompt card with placeholder, + chip, mic, scan icon.
- `greeting-gradient-text` — "Hi {name}" with animated blue↔periwinkle gradient on the name.
- `device-frame-light` — light-grey bezel phone frame with top fade mask.
- `voice-waveform-track` — canvas scrolling dot/dash/bar waveform with lilac-blue gradient bars.
- `action-send-button` / `stop-chip` — blue pill send with pop-in; grey chip with stop square.
- `pointer-hover-demo` — scripted cursor sprite with arrow→hand swap for demos.
- `macro-push-camera` — stage wrapper doing expo-out scale+roll pushes and parallax lifts.
- `chrome-dim` — fades header/footer when a primary control is hovered.
- `perspective-exit` — rotateY + shrink + blur + crossfade shot handoff.

## 9. Reference images (work/s07-search-mode/ref/)

- `s07_01_home_f019_t27.800.png` — homepage, full frame, arrow cursor.
- `s07_02_aimode_zoom_f077_t28.767.png` — 3x macro on mode pill with conic glow.
- `s07_03_aimode_glow_crop2x_f060.png` — 2x crop of the pill glow (falloff, order).
- `s07_04_phone_hi_f090_t28.983.png` — phone greeting with comet on the input card.
- `s07_05_softcard_blue_sweep_f116_t29.417.png` — soft white card, blue comet tail on left/bottom.
- `s07_06_input_card_f132_t29.683.png` — settled soft input card, + chip, mic, send, caret, top glow.
- `s07_07_voice_wave_crop2x_f150_t30.000.png` — 2x waveform: dots, dashes, gradient bars.
- `s07_08_exit_f201_f206.png` — exit (rotateY) and the dissolve into the aurora card.
- Also: `work/s07-search-mode/kymo.png` (waveform kymograph, frames 136–205 top→bottom).
