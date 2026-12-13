# s05-device-continuum — 18.70–21.50 s (actual shot span 18.650–21.383 s)

Segment analysed from `source/sizzle.mp4` (1920x1080, 60 fps). All coordinates are in 1920x1080 pixels.
Tags: **[m]** = measured with code on 60 fps frames (`work/s05-device-continuum/f60_NNNN.jpg`, frame i is at t = 18.500 + (i-1)/60 s, source frame = round(t*60)); **[e]** = estimated (by eye on upscaled crops, or derived from a fit).

Font-size estimates use Google Sans cap-height ≈ 0.714 em [e].

---

## 1. Shot list

| # | t0 (s) | t1 (s) | dur | Content | Hand-off in / out |
|---|---|---|---|---|---|
| — | ≤18.633 | | | (previous segment) lavender flower photo card on #dcb6f0 field | hard cut [m] at 18.650 (luma 184 → 0.8 in one frame) |
| S1 | 18.650 | 19.217 | 567 ms [m] | **"Create" glow pill** hero, centred, on black with 4 keylines framing its bounding box | in: hard cut. out: accelerating zoom (+21 % in last 333 ms) then hard cut [m] at 19.233 |
| S2 | 19.233 | 19.767 | 550 ms [m] | **Round watch face** hero (analog 10:10, listening waveform, blue light from bottom) | in: size-matched cut (watch d 400 ≈ pill w 454) [m]. out: accelerating zoom then hard cut at 19.783 [m] |
| S3 | 19.783 | 20.250 | 483 ms [m] | **"Packing list" checklist card** hero, rows reveal top→bottom | in: size-matched cut (card w 509 ≈ watch d 549) [m]. out: card accelerates right +80 px and fades to ~50 % (20.117–20.250), 1–2 frame dissolve [m] |
| S4 | 20.267 | 21.383 | 1117 ms [m] | **Device continuum lineup**: 7 surfaces bottom-aligned on one baseline, ascending size left→right; whole row decelerates rightwards (pan settle) while glows ignite right→left | in: dissolve + motion continuity (content keeps moving right). Last 2 frames (21.367–21.383) are identical (hold) [m]. out: hard cut at 21.400 to a teal pill on #031414-ish field (next segment; shape rhymes with "Create" pill) |

Rhythm: three ~0.5 s hero close-ups (pill → watch → card), then a ~1.1 s reveal of the whole family. Each hero is the same object that later appears in the lineup, shown 3.3x (pill), 2.4x (watch), 1.5x (card) larger [m] (pill w 415→128, watch d 491→202, card w 571→376).

All heroes are centred on frame centre (959–961, 540–541) [m].

---

## 2. Global elements

### 2.1 Background
- Pure black **#000000** [m] (patches at 3 locations, all frames). No noise, no vignette, no texture [m] (static frames diff ≈ 0.01).

### 2.2 Keyline grid ("construction lines")  — id `keyline-grid`
- **Anatomy**: full-bleed hairlines that are NOT a regular grid: every line is a tangent of an on-screen element's bounding box, extended edge to edge of the frame. Solo shots: exactly 4 lines (left, right, top, bottom of the hero) [m]. Lineup: a vertical line on the left and right edge of every element (14 lines), a horizontal line through every element's top (7 lines) plus the shared baseline [m].
- **Lineup line positions [m]** (f172): V = 60, 122 | 144, 272 | 296, 460 | 486, 689 | 713, 974 | 998, 1374 | 1402, 1856. H = 90, 493, 681, 816, 866, 938, 960, 1017 (baseline).
- **Width / colour [m]**: 2 px of anti-aliased line; vertical peak #2d2d2d with neighbour #1d1d1d; horizontal peak #313034 with neighbour #151418 (very slightly violet). Integrated energy ≈ one 1 px line at ~29 % white. **Recipe**: 1 px, `rgba(255,255,255,0.22)` on #000 (≈ #383838) or 1.5 px at 0.17 [e]. Lines lie *under* the surfaces (hidden behind cards) [m].
- **Motion**: lines are bound to the element geometry and move/scale with it every frame (they track the hero during its scale and the lineup during its pan) [m]. They are present from the first frame of each shot (peak 40 at first frame vs 45–48 settled → no visible fade) [m].
- **Recipe**: render in the same coordinate space as the surfaces: for each element `getBoundingClientRect()` → draw `<line>`s in a full-viewport SVG (`stroke:#fff; stroke-opacity:.22; stroke-width:1; shape-rendering:crispEdges; vector-effect:non-scaling-stroke`) updated in the same rAF as the animation; or CSS: absolutely positioned 1 px `div`s (`width:100vw`/`height:100vh`) as children of each element with `left:0`/`right:0` offsets and the element's `overflow:visible`, z-index below the surface.
- **Neutral variant**: technique is generic; keep as is.

### 2.3 "Light from below" under-glow (shared surface treatment) — id `underglow`
Every surface in this segment is a near-black slab whose lower edge glows electric blue, as if lit by a strip light just below the baseline.

- **Surface fill [m]**: #16151a (cards, phone, pill), watch face #151419, bubble #202427.
- **Hairline rim [m]**: 1 px top/side highlight #1f1e23–#26252a on solo card (≈ `inset 0 0 0 1px rgba(255,255,255,.04)`, top `inset 0 1px 0 rgba(255,255,255,.06)`) [e for alpha].
- **Bottom-centre profile, lineup scale [m]** (distance above the bottom edge → colour; packing card and phone are almost identical, so the glow is a fixed-pixel effect, not proportional to element height):

| d (px) | packing (h 524) | phone (h 927) |
|---|---|---|
| 0–1 | #324e77 (AA edge) | — |
| 3 | #6aa1f1 | #649def |
| 6 | #6096ee | |
| 10 | #5381da | #4c79d4 |
| 15 | #4469c0 | |
| 20 | #3955a3 | #32519d |
| 30 | #293c71 | |
| 40 | #1f2e53 | #1c2e53 |
| 60 | #182236 | |
| 80 | #151b29 | #131b2a |
| 120 | #14181e → body | #14171e |

  50 % luminance point ≈ 13–18 px above edge, 10 % ≈ 50–60 px, invisible by ~120 px [m].
- **Horizontal profile [m]** (packing, 17 px above bottom): edges #5d8be1 → centre #3c5cab (edges ~1.4x brighter): the glow wraps the bottom corners and climbs the side rims (side rim still tinted ~300 px up on solo card: #2c395d at 157 px, #1e2428 at 307 px above bottom).
- **Hero (close-up) scale [m]**: glow is ~2x wider: solo packing 50 % at ~33 px, 10 % at ~120 px; peak #6a9ff3 at 10 px. Solo watch/pill use their own variants (below).
- **Colour family**: core #6aa1f1 / #649def (azure), mid #3955a3, deep #1f2e53 → the gradient desaturates and darkens into the slab; no white core on cards (white-ish core only on the watch, #abccfa).
- **Is it additive?** Yes, screen-like: colour is added on top of the slab (text over the glow is not darkened; the glow lightens list text from below) [e].
- **Recipe (lineup scale)**:
```css
.surface{position:relative;background:#16151a;border-radius:var(--r);overflow:hidden;isolation:isolate;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.06), inset 0 0 0 1px rgba(255,255,255,.035);}
.surface::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;mix-blend-mode:screen;
  background:linear-gradient(to top,
     rgba(106,161,241,.95) 0, rgba(96,150,238,.85) 6px, rgba(83,129,218,.72) 10px, rgba(68,105,192,.55) 15px,
     rgba(57,85,163,.42) 20px, rgba(41,60,113,.25) 30px, rgba(31,46,83,.16) 40px, rgba(24,34,54,.07) 60px, transparent 120px);}
/* side-rim climb: inner ring glow masked to the lower part */
.surface::before{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;mix-blend-mode:screen;
  box-shadow:inset 0 0 18px 2px rgba(98,140,230,.55), inset 0 -4px 10px rgba(122,170,245,.6);
  -webkit-mask:linear-gradient(to top,#000 0,#000 12%,transparent 55%);mask:linear-gradient(to top,#000 0,#000 12%,transparent 55%);}
```
  Hero variant: multiply every px stop by 2 (`--glow-scale:2`). Parameterise as `--glow-scale` and `--glow-intensity` (0→1 drives the ignition animation).
- **Neutral variant**: generic technique; any hue can be used, but blue #6aa1f1 is the observed colour.

---

## 3. Elements

### E1. "Create" glow pill (hero, S1)  — id `create-pill-hero`
- **Geometry [m]**: capsule (radius = h/2). First frame 281.5 x 205 (aspect 1.37) → width spring peak 385 at 18.783–18.800 → settles 374.5 x 243 (aspect 1.54) at 18.883 → slow push to 414.5 x 266 at 19.150 → 454 x 292 at 19.217 (last frame). Centre (959, 540.5) constant [m].
- **Colour [m]**: fill #16151a centre; inset glow on all four sides, light coming from lower-left: 3 px inside the edge — top #486bbd, bottom #618fda (strongest, 5889e0 at 6 px), left #4c79d3, right #384b86 (weakest). Falloff: top 50 % at ~18 px (#2e4383 at 18 px, #1f2e54 at 30 px, body by 80 px); left 50 % at ~15 px (#304a8c at 21 px, #1e263f at 42 px, body by ~110 px); bottom #3f5eab at 18 px, #283869 at 33 px, #1b2336 at 53 px.
- **Typography [m]**: "Create", Google Sans Regular [e], colour peak #e4e3eb, cap height 46 px at f40 → **~62–64 px** [e]; word width 186 px [m]; optically centred. In the lineup the same pill is 128 x 80 with 20 px text [m/e] → pill height ≈ 4.0–4.2 x font size, width ≈ 1.55–1.6 x height.
- **Effects / motion [m]**:
  - Width: spring, overshoot 11.3 % → damping ratio ζ≈0.57, ωn≈22 rad/s → `spring(mass 1, stiffness ≈480, damping ≈25)` [e from fit]; height: plain ease-out, no overshoot (205→243 over 233 ms). I.e. the capsule **stretches sideways** into a wider pill.
  - Glow ignition: bottom-centre blue (B channel 64→211) in 0–230 ms, ease-out; the rim light then **creeps around the sides** (left rim 25→190 over 0–430 ms; right side first, then left/top) [m]. Recipe: animate a conic mask `conic-gradient(from 180deg at 50% 50%, #000 0deg, #000 var(--a), transparent calc(var(--a)+40deg))` mirrored, `--a` 0→180deg over 450 ms ease-out, or animate inset-shadow blur 4→28 px + opacity.
  - Text: opacity 0.12→1 over ~400 ms ease-out (99.7th-percentile luma 34→240) [m].
  - Push-in + zoom into cut: scale 1.00 (18.883) → 1.105 (19.150) → 1.21 (19.217): power-in, ≈ `cubic-bezier(0.55,0,0.9,0.45)` over 333 ms [e].
- **Recipe**:
```css
.pill{height:266px;padding:0 76px;border-radius:999px;background:#16151a;color:#e8e8f0;
  font:400 63px/1 "Google Sans",var(--fallback);display:grid;place-items:center;
  box-shadow: inset 0 -12px 30px -6px rgba(97,143,230,.95), inset 12px 0 26px -8px rgba(76,121,211,.8),
              inset -12px 0 26px -8px rgba(56,75,134,.6), inset 0 10px 24px -8px rgba(72,107,189,.75);}
@keyframes pill-in{0%{width:281px;height:205px}35%{width:385px}55%{width:374px;height:243px}100%{width:375px;height:243px}}
```
- **Trademark**: no (generic word "Create"). **Neutral variant**: same; any verb label.

### E2. Watch face (hero, S2)  — id `watch-face-listening`
- **Geometry [m]** (f68, d = 491, r = 245.5, centre 961, 541.5): circle with no case/bezel graphic, just the round face. Entry d 399.5 (19.233) → ~489 (19.617, ease-out) → accelerating to 549 (19.767).
- **Face colour [m]**: #151419 (upper 60 %); outer tick ring band very slightly lighter than black surround (#1f1e23 rim).
- **Bottom glow [m]** (vertical through x = cx+60, distance from bottom edge as % of diameter): 1.4 % #abccfa · 7.5 % #7eadeb · 10.6 % #4e7fcb · 13.7 % #3355a0 · 16.7 % #263b7a · 19.8 % #222d5d · 22.8 % #1f2548 · 29 % #1e2334 · 41 % #15181f · ≥48 % #151419. Horizontally almost uniform across the chord at 0.89r (#a0c5f7–#adcff8, darker only near the rim: #7298d4) [m] → a vertical linear gradient clipped by the circle plus a soft rim. Brightest core is pale ice-blue (#b6d4fb [e]) — the watch is the only element with a near-white core.
- **Dial furniture [m/e]**:
  - 60 minute ticks: short radial dashes, ~2 px x 10 px at r≈0.92, colour ~#2e2d32 [e].
  - Numerals "00 05 10 … 55" every 5 min at r≈0.90, rotated tangentially (radial reading), white #d8d8dc [e], cap ≈ 14 px → ~19 px font [e]. Numerals in the glow zone (35, 30, 25) are lit blue-white.
  - Hour markers: rounded bars ~8 x 18 px [e], grey #4a4a4f [e], at 1, 2, 4, 5, 7, 8, 10, 11; inverted rounded triangle ~30 px wide at 12, grey #6b6b70 [e]; filled grey dots d≈32 px (#5f5f63) [e] at 3 and 9 (and a faint one at 6 under the glow).
  - Hands (skeleton style): hour 0.59r (145 px) [m] at 10:00 position, minute 0.76r (186 px) [m] at :10 → classic **10:10**; outline hands ~17 px wide with ~5.5 px white stroke (#ebebef) and dark 6 px slot [e], round ends; hub white ring r≈24 px with grey centre r≈10 px (#6b6b70) [e]; thin grey seconds hand ~2 px (#6b6b70 [e]) pointing to ~24.3 s.
  - Listening waveform at (960, 688) [m]: 5 vertical rounded bars, width 5 px, pitch 11.75 px, heights 12/40/50/26/10 px [m] (asymmetric), white.
- **Motion [m]**:
  - Scale entry: d 399.5→489 over 383 ms, `cubic-bezier(0.10,0.75,0.95,1)` fit (rmse 0.005) — i.e. expo-out; then zoom-into-cut 489→549 (+12 %) in the last ~150 ms, accelerating.
  - Glow intensity 166→247 (B) in ~100 ms; hands/numerals opacity 0.29→1 over ~300 ms ease-out [m].
  - Seconds hand sweeps continuously 145.75°→151.75° in 467 ms ≈ 12.9 °/s (≈2x real time) [m].
  - Waveform bars jitter: centre bar 0.092–0.127 d, side bars ±20 %, changing every ~3 frames (≈6–8 Hz noise) [m].
- **Recipe**: SVG `<svg viewBox="0 0 491 491">` → `<clipPath><circle r="245.5"/></clipPath>`; face `<circle fill="#151419">`; glow `<rect>` with `<linearGradient x1=0 y1=1 x2=0 y2=0>` stops above (offsets = % of diameter), plus a `radialGradient` ellipse (rx 60 %, ry 35 % at 50 % 100 %) at 0.5 opacity for rim falloff; ticks/numerals generated with `transform="rotate(i*6 245.5 245.5)"`; hands as `<path>` stroked white with `stroke-linecap:round`, inner slot as a dark round-capped line; waveform bars as `<rect rx="2.5">` with JS-driven `height` noise (smoothstep between random targets every 50 ms).
- **Trademark**: the face echoes a smartwatch watch-face style but carries no logo/wordmark → `false`. **Neutral variant**: as is; optionally replace numerals ring with plain ticks.

### E3. "Packing list" checklist card (hero S3 + lineup)  — id `checklist-card`
- **Geometry [m]**: lineup 376 x 524 at (998, 493); corner radius **63 px** (circle fit, TL 63.2, BL 64.8) → r ≈ 0.168 x width. Hero: 509 x 709 (19.783) → 578 x 805 (20.100), then 584 x 814 while sliding right.
- **Layout (lineup scale) [m]**: padding-left 33 px (radio x 1031); right padding 33 px (star right edge 1341). Moon icon 27 px at (1036, 541) = 48 px from top. Kebab (vertical ⋮) 21 px tall, dots ~3 px, at x 1329. Title cap top y 605 (112 px from card top). First row centre y 684.5; **row pitch 40.6 px**; 8 rows; last row text bottom 976 → bottom padding 41 px. Radio ring Ø20 px, stroke ~2 px, 17 px gap to text. Star (filled, 5-point, rounded) 22 px on rows 1 and 3, right-aligned.
- **Copy [m]** (exact): title "Packing list"; rows "Base Layers" ★, "Hiking Boots", "Camera" ★, "Water Bottle", "Snacks", "Eye Protection", "Sleeping Bag", "Batteries".
- **Typography [m/e]**: title cap 25 px → **35 px** Google Sans Regular; rows cap 17 px → **24 px** Google Sans (Text) Regular, line-height 40.6 px (1.69); colour #ebebf5 peak (≈ #e8e8f0) [m]; icons same white.
- **Glow**: `underglow` (§2.3) – this card is the reference for the token. Hero version 2x wider; light biased to lower-right on the hero (right rim #608ee6 vs left #3e508e at 67 px above bottom) [m].
- **Motion [m]**:
  - Entry scale 0.88→1.0: `cubic-bezier(0.15,0.8,1,1)` over 317 ms (exp-out τ≈120 ms).
  - **Row reveal**: title then each row; stagger **33 ms** (2 frames) [m]; each item opacity 0.1→1 over ~250 ms with ease-in-out (luma per 33 ms: 34, 51, 69, 99, 135, 175, 214, 242, 249) [m] → `cubic-bezier(0.45,0,0.55,1)`; plus upward drift ≈8–10 px over the same time [e from centroid drift 0.011 h].
  - Glow ignition: bottom brightness rises with the rows (p99 138→243, 19.783→20.133).
  - Exit (20.117–20.250): translateX +80 px with ease-in (centre 959.5→1039.5; per-frame step 1.5, 2, 2.75, 4.5, 6, 8, 10.5, 15.75, 29 px) [m]; opacity 1→0.93→0.79→0.52 over the last 3 frames [m]; then dissolve into S4.
- **Recipe**: `<article class="surface checklist" style="--r:63px;width:376px;height:524px;padding:48px 33px 41px">` header row (icon 27 px + kebab), `<h3>` 35/1.2, `<ul>` rows `display:grid;grid-auto-rows:40.6px;align-items:center;grid-template-columns:20px 1fr 22px;column-gap:17px`. Radio = `border:2px solid currentColor;border-radius:50%`. Reveal: `li{animation:row-in 250ms cubic-bezier(.45,0,.55,1) both;animation-delay:calc(var(--i)*33ms)}` `@keyframes row-in{from{opacity:.1;transform:translateY(9px)}}`.
- **Trademark**: no. The moon-with-sparkle icon is a Material "bedtime"-style glyph (Material Symbols are Apache-2.0) [e]. **Neutral variant**: same; any list.

### E4. Device continuum lineup (S4)  — id `device-continuum-lineup`
- **Composition [m]** (settled, f172): seven surfaces, **bottom-aligned on baseline y = 1017** (63 px above frame bottom), ascending size left→right, gaps **24–28 px** (avg 25.5):

| # | element | x0–x1 | top | w x h | radius |
|---|---|---|---|---|---|
| 1 | circular icon button | 60–122 | 959 | ~61 x 60 | full |
| 2 | "Create" pill | 144–272 | 938 | 128 x 80 | full |
| 3 | suggestion card | 296–460 | 866 | 164 x 151 | 36 [m] |
| 4 | watch | 486–689 | 816 | Ø 202 | circle |
| 5 | image suggestion card | 713–974 | 681 | 261 x 336 | 46 [m] |
| 6 | packing list card | 998–1374 | 493 | 376 x 524 | 63 [m] |
| 7 | phone slab | 1402–1856 | 90 | 454 x 927 | 100–103 [m] |

  Heights grow by ~1.3–1.9x per step (geometric ≈1.55x) [e]. Row spans 60→1856 (left margin 60, right 64) → horizontally centred [m]. Top of phone 90 px from frame top.
- **Motion [m]**:
  - **Pan settle**: every element translates right with an exponential deceleration, **τ = 250 ms** (phone offset −152 px at the cut; −118 @50 ms, −32 @383 ms, −9 @717 ms, 0 @1083 ms; fit `152·e^(−t/250ms)` within ±2 px). CSS fit: `cubic-bezier(0.05,0.2,0.1,1)` over 1100 ms (rmse 0.010) — the move enters already at speed (continuity with S3's rightward exit).
  - **Gap compression**: offsets grow leftwards — ratio to phone offset ≈ 1 + 0.11·n (n = number of items to its right: packing 1.10, image 1.21, watch 1.33, suggestion 1.46, create 1.60, icon ~1.66–1.8) [m, noisy]. ⇒ model as container `translateX(−152px·k)` + `gap: 25px + 16.7px·k`, k: 1→0 with the same easing. Element sizes and vertical positions do not change (all H lines constant) [m] — it is not a zoom.
  - Left items start off-screen and slide in (icon visible from ~180 ms).
  - **Opacity**: whole lineup dissolves in over ~50–100 ms from ~50 % (phone body luma 12→22) [m].
  - **Glow ignition, staggered right→left [m]** (bottom B-channel, 0→plateau): phone 100–200 ms, packing 170–300 ms, image 230–400 ms, watch 280–450 ms, suggestion & create 400–550 ms, icon 450–650 ms (dim). ≈ 70 ms stagger, ~150–180 ms ramp, ease-out.
  - Hold: last two frames identical (21.367, 21.383) [m]; hard cut at 21.400.
- **Recipe**:
```css
@property --k{syntax:"<number>";inherits:true;initial-value:0}
.lineup{display:flex;align-items:flex-end;gap:calc(25px + 16.7px*var(--k));
  transform:translateX(calc(-152px*var(--k)));animation:settle 1100ms cubic-bezier(.05,.2,.1,1) both}
@keyframes settle{from{--k:1}to{--k:0}}
.lineup>*{--glow:0;animation:ignite 170ms ease-out both;animation-delay:calc(100ms + var(--from-right)*70ms)}
@keyframes ignite{to{--glow:1}}  /* --glow drives ::after opacity */
```
- **Neutral variant**: generic; replace product-like content (see E7, E8).

### E5. Circular icon button (lineup)  — id `glow-icon-button`
- **Geometry [m]**: Ø≈60 px (bbox 60–122 x 959–1018). Fill #161b27 [m] (slightly bluer than cards). Rim glow all around but strongest at bottom (#324675 near top rim, #262e42 near bottom edge sampled 1 px in; glow ring).
- **Icon [m]**: white 4-point sparkle, 18 x 18 px, centred (82–99 x 981–998).
- **Trademark**: **yes — the 4-point concave sparkle reads as an AI-assistant brand spark**. **Neutral variant**: a plain 4-point star with straight edges (`polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)`) or a "+" / dot glyph.

### E6. Suggestion card (lineup)  — id `suggestion-card`
- **Geometry [m]**: 164 x 151, radius 36 px. Padding-left 15 px; sparkle icon 17 px at top 21 px; label row; 2-line body.
- **Copy [m]**: label "Suggestion"; body "Create a packing / list for tonight".
- **Type [m/e]**: label cap 8 px → **11 px**, colour #eef1fa (white, maybe weight 500); body cap 13 px → **18 px**, line pitch 22 px (1.22), Regular, white.
- **Glow**: underglow, small (peak #4863a9 at 10 px; 50 % at ~16 px).
- **Trademark**: sparkle icon (as E5) — flag. **Neutral variant**: generic star/dot icon, same layout.

### E7. Image suggestion card (lineup)  — id `media-suggestion-card`
- **Geometry [m/e]**: 261 x 336, radius 46 px [m]. Photo inset: x 731–957 (226 wide), y 697–860 (163 tall) → 17–18 px side inset, 16 px top inset [e from 2x crop]; photo radius ≈ 24 px [e] (fit 22.3 px [m] with threshold noise).
- **Photo [m]**: night sky with aurora-like glow: sky top #538ade, mid #90baf5, tree-line silhouette #010308; cool blue grade matching the UI glow.
- **Copy [m]**: "Northern lights / viewing map"; label "Suggestion".
- **Type [m/e]**: title cap 17 px → **24 px**, line pitch 29 px (1.2), Regular, white, left 19 px; label 11 px at cap-top y 971, bottom padding ~37 px.
- **Glow**: underglow (#689fec at 3 px, #456bc5 at 10 px, #2f478b at 20 px).
- **Trademark**: photo is third-party imagery → replace. **Neutral variant**: generated gradient "sky" (`radial-gradient(120% 90% at 55% 20%, #9cc3f7, #4f86db 45%, #0c1a3a 85%)`) + SVG tree-line silhouette path.

### E8. Phone slab with chat bubble + map (lineup)  — id `phone-slab`
- **Geometry [m]**: 454 x 927 (aspect 1:2.04), radius 100–103 px; no bezel, no status bar, no camera — a pure screen slab #16151a with hairline edge [m from brightened crop].
- **Query bubble [m]**: 300 x 73 at (1531, 263), right inset 25 px, top 173 px; pill radius 36.5; fill #202427; text left padding 23 px; 2 lines, cap 13 px → **18 px**, line pitch 23 px; colour white. Copy (exact): "Where’s the best place to view / the northern lights in Alaska?" (curly apostrophe).
- **Map card [m]**: 297 x 393 at (1425, 358), left inset 23 px, 22 px below bubble, radius ≈ 25 px [m fit]. Shaded-relief terrain in dark-mode blue/violet: mean #2b364d, dark basin #232743, light terrain #27354b, pinkish ridges #393653; thin white river/road line (~2 px) running N–S; pink map pin (core #df6685 [m], white inner dot, teardrop, 21 x 29 px) at (1595, 543); labels "Wiseman" (1580, 472) and "Coldfoot" (1556, 618): cap 9 px → ~12–13 px, medium weight, white with dark halo [e].
- **Glow**: underglow; peak #759ddf at 1 px, #649def at 3 px, rim climbs ~250 px up the sides [e from brightened crop].
- **Trademark**: **yes** — map styling and teardrop pin evoke a specific maps product. **Neutral variant**: SVG terrain made from `feTurbulence`(baseFrequency .012, 4 octaves) → `feDiffuseLighting` (azimuth 315, elevation 35) tinted via `feColorMatrix` into #232743…#3a3a5a, a white `<path>` stroke 2 px for the route, and a circular dot marker (Ø14 px, #df6685 with 3 px white ring) instead of a teardrop pin; generic place labels.

---

## 4. Palette (measured unless noted)

| name | hex | role |
|---|---|---|
| void | #000000 | stage background |
| keyline | #2d2d2d (peak of 2 px; ≈ rgba(255,255,255,.22) at 1 px) | construction lines |
| keyline-h | #313034 | horizontal keylines (slight violet) |
| slab | #16151a | card / pill / phone surface |
| watch-face | #151419 | watch dial |
| icon-slab | #161b27 | circular button fill |
| bubble | #202427 | chat bubble fill |
| rim | #1f1e23 → #26252a | 1 px surface edge highlight |
| glow-core | #6aa1f1 | under-glow at 3 px |
| glow-edge | #5d8be1 | side-rim glow near bottom corners |
| glow-mid | #5381da | under-glow at 10 px |
| glow-low | #3955a3 | under-glow at 20 px |
| glow-deep | #1f2e53 | under-glow at 40 px |
| glow-tail | #151b29 | under-glow at 80 px |
| watch-glow-core | #abccfa (≈#b6d4fb at edge [e]) | watch bottom light |
| watch-glow-mid | #7eadeb | watch glow 7.5 % |
| text | #ebebf5 (peak) ≈ #e8e8f0 | primary text and icons |
| dial-grey | #6b6b70 [e] | 12 o'clock triangle, hub centre, seconds hand |
| pin | #df6685 | map marker |
| sky-mid | #90baf5 | photo grade |

---

## 5. Motion tokens

| token | value | used for |
|---|---|---|
| `cut-spring-stretch` | spring m1 k≈480 c≈25 (ζ≈0.57, 11 % overshoot, peak 142 ms, settle ~233 ms) on width; height ease-out 233 ms | pill entering at a cut |
| `hero-enter` | 317–383 ms, `cubic-bezier(0.12,0.78,0.95,1)` (exp-out τ≈120–140 ms), from scale 0.81–0.88 | watch / card entering at a cut |
| `hero-drift` | ~0.3–0.6 % scale per frame push between entry and exit | living close-ups |
| `zoom-into-cut` | last 100–150 ms: +10–12 % scale, power-in `cubic-bezier(0.55,0,0.9,0.45)` | exit of each hero |
| `exit-slide-right` | 133 ms, +80 px, ease-in (expo-in), opacity →0.5 | S3 → S4 hand-off |
| `dissolve-micro` | 50–100 ms crossfade | S3/S4 seam |
| `lineup-settle` | 1100 ms, `cubic-bezier(0.05,0.2,0.1,1)` (≈ 152·e^(−t/250 ms)) + gap 41.7→25 px | lineup pan |
| `glow-ignite` | 150–200 ms ease-out, stagger 70 ms right→left | lineup glows |
| `rim-creep` | 430–450 ms ease-out, glow travels from bottom up the sides | hero pill glow |
| `row-reveal` | 250 ms `cubic-bezier(0.45,0,0.55,1)`, stagger 33 ms, translateY 9→0 px | checklist rows |
| `text-fade` | 300–400 ms ease-out, opacity 0.1→1 | labels/hands at shot start |
| `wave-jitter` | bar height ±20 % random targets every ~50 ms | listening waveform |
| `seconds-sweep` | 12.9 °/s continuous linear | watch seconds hand |

---

## 6. Design principles observed
1. **One language across a size continuum** — the same slab + glow treatment scales from a 60 px button to a 927 px phone; the lineup is ordered by size on one baseline to say "everywhere, every screen".
2. **Light comes from below** — every surface is lit by a blue strip-light under the baseline; the glow is the only colour on stage and is what separates near-black surfaces from black.
3. **Construction made visible** — bounding-box keylines extended to the frame edges turn the frame into a spec sheet; the lines follow motion, so layout itself is animated.
4. **Near-black on true black** — surfaces #16151a on #000 with 1 px rims; contrast lives in the type (#ebebf5) and the glow.
5. **Close-ups first, then the family** — three ~0.5 s hero shots, each a member of the lineup at 1.5–3.3x, then a 1.1 s reveal.
6. **Speed-ramped camera** — fast ease-out arrival, slow drift, accelerate into the cut; consecutive heroes are size-matched at the cut.
7. **Directional continuity** — S3 exits right, S4 enters already moving right and decelerates (exp τ 250 ms).
8. **Staggered life** — 33 ms row stagger, 70 ms glow stagger, light "creeps" around the rim; nothing switches on all at once.
9. **Calm type** — single family, regular weight, generous list leading (1.7), sentence case, short labels.
10. **Ambient micro-motion** — waveform jitter and a sweeping seconds hand keep held frames alive.

## 7. Proposed components
- `keyline-grid` — full-bleed hairlines generated from element bounding boxes, animated with them.
- `underglow-surface` — near-black slab with blue light-from-below inner glow (`--glow-scale`, `--glow-intensity`).
- `glow-pill-button` — capsule button with all-round inset rim glow and stretch-spring entrance.
- `glow-icon-button` — circular icon button with rim glow.
- `suggestion-card` — small card: icon, micro label, two-line prompt.
- `media-suggestion-card` — card with inset rounded image, title, micro label.
- `checklist-card` — titled list with radio rings and star toggles, staggered row reveal.
- `watch-face-listening` — analog skeleton-hand face with bottom light and live waveform.
- `waveform-indicator` — 5 rounded bars with noise-driven heights.
- `phone-slab` — bezel-less rounded screen container.
- `query-bubble` — pill chat bubble for a user question.
- `map-result-card` — stylised terrain map with route line and marker (neutral SVG).
- `device-continuum-lineup` — baseline-aligned ascending-size row with pan-settle and right→left glow ignition.
- `staggered-reveal` — utility for 33 ms list stagger (opacity + 9 px rise).
- `glow-ignite` — utility animating `--glow-intensity` 0→1 with stagger.
- `speed-ramp-shot` — hero camera wrapper: enter (exp-out) → drift → zoom-into-cut.

## 8. Reference crops (work/s05-device-continuum/ref/)
- `ref_create_solo_f040.png` — hero pill, rim glow anatomy (19.150 s).
- `ref_create_entrance_seq.png` — pill stretch + rim creep at f10/16/22/30/44.
- `ref_watch_solo_f068.png` — watch face full detail (19.617 s).
- `ref_packing_solo_f095.png` — card during row reveal (20.067 s).
- `ref_handoff_and_pan_strip.png` — f100/104/106/107/110/116/130/172: exit slide, dissolve, pan settle, glow ignition.
- `ref_lineup_final_f172.png` — settled lineup, keylines (21.350 s).
- `ref_lineup_small_items_2x.png` — icon button, Create pill, suggestion card, watch at 2x.
- `ref_phone_lineup_f172.png` — phone slab, bubble, map.

## 9. Trademark notes
- Flagged: 4-point concave sparkle (E5, E6) — AI-assistant brand spark; map look + teardrop pin (E8); third-party aurora photo (E7). Typeface Google Sans is proprietary — use an openly licensed substitute (e.g. Google Sans Flex if its licence permits [verify], otherwise Figtree / Outfit / Inter at the same sizes).
- Not flagged: grid, glow, pill, cards, checklist, watch face layout, copy strings (generic). No product names or logos appear in this window [m].
