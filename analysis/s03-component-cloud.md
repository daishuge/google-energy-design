# s03-component-cloud — window 9.50–14.70 s

Source: `source/sizzle.mp4` (1920x1080, 60 fps). All frame numbers below are 60 fps frames extracted with
`ffmpeg -ss 9.3 -to 14.85` into `work/s03-component-cloud/f60_NNNN.jpg`; **frame k ⇒ t = 9.300 + (k−1)/60 s**.
The two hard cuts were cross-checked against ffmpeg's scene filter on an unseeked decode (9.616667 s and 10.716667 s), so the mapping is exact.

Legend: **(m)** = measured with code on the frames, **(e)** = estimated (visual judgement, model fit with large residual, or extrapolation).
Pixel values are at 1920x1080 scale.

Note for other segment owners: the 4 fps contact sheets look shifted about +0.12 s against true PTS. The sheet cell labelled "09.50s" already shows the grid, but the real cut is at 9.6167 s (m).

---

## 1. Shot list

| # | t0 – t1 (s) | frames | description |
|---|---|---|---|
| A | 9.500 – 9.600 | 13–19 | Tail of previous shot: a white field with a soft gradient dome. It belongs to s02 and is listed only to give the hand-off. |
| B | **9.617** – 10.700 | 20–85 | **Hard cut** to the *bubble grid* on white: a staggered grid of 33+ coloured circular "AI action" buttons, each holding an icon with a 4-point sparkle badge. A **ripple wave** moves diagonally from top-left to bottom-right (9.62 → ~10.33). As it passes, each flat circle squashes slightly, pops into a larger squircle with a bright inner glow and is pushed down-right. It then relaxes back to a larger circle carrying a soft two-tone gradient. From 10.58 the **centre sparkle bubble grows** (237 → 267 px, accelerating), which sets up the match cut. |
| C | **10.717** – 13.767 | 86–269 | **Hard cut / match cut on the centre sparkle**. A camera looks at a field of floating Material-3-Expressive-style components. The first frame carries an **additive royal-blue flash** (#324BB9) that decays linearly to a pure-black background in 167 ms. Then three camera "focus hops", each driven by a critically/over-damped spring (no idle float): **C1** dolly-in ×1.42 onto the sparkle FAB, which turns hero (10.72 → ~11.5). **C2** pans up-right; the FAB dims and the **mic stadium becomes hero** (11.63 → ~12.35). **C3** pans up-left; the **Generate button is pressed and morphs into the "Generating" pill**: blue fill sweep, rotating glowing rim, avatar carousel (12.70 → 13.77). A blinking caret appears in an "Ask anything" field at bottom right. |
| D | 13.783 – 14.017 | 270–284 | **Defocus blur-out**: the whole cloud layer goes from gaussian σ ≈ 0 → 16 px while brightness falls linearly to 0 (≈250 ms). |
| E | 13.933 – 14.70 (continues to ~14.83) | 279–333 | A **4-point, 4-colour gradient sparkle** is tossed up from below the frame bottom on pure black. It rises with deceleration to an apex at (950,200) at 14.383 s and spins clockwise while growing. It then falls with acceleration and leaves at the bottom at ~14.83 s, which hands off to s04 ("Hi Jordan…" phone UI). |

---

## 2. Bubble grid (shot B)

### 2.1 Background
- Flat white. Sampled #FDFFFE–#FFFFFF (m). Use `#FFFFFF`. No texture, no vignette (m: corner and centre samples within ±2).

### 2.2 Grid geometry (rest state, frame 80, t=10.617)
- Bubble diameter **238 px** (m, 237–239 across 30 bubbles). Before the wave the bubbles are **206 px** (m, frame 20, cells the wave has not reached). The wave therefore leaves each bubble at **×1.155** (m).
- Staggered (hex-offset) rows. Horizontal pitch **274 px** (m), so the gap between neighbours in a row is 36 px (m). Row pitch **236.5 px** (m). Odd rows are offset by **137 px** (= pitch/2) (m).
- Row centres y = 66, 303, 540, 777, 1013 (m). Even rows (0, 2, 4) x = 138 + 274·i, i = 0..6. Odd rows (1, 3) x = 1 + 274·i, i = 0..7 (the first and last are cut by the frame edge) (m).
- The grid is static: no camera move during shot B (m: unaffected bubbles stay within ±2 px between frames 20 and 80).
- Centre bubble (sparkle) sits exactly at frame centre (960,540) (m).

### 2.3 Bubble anatomy
- **Shape at rest**: perfect circle (bbox fill ratio 0.785–0.79 (m)).
- **Pre-wave state** (frame 20): **flat** solid fill, std < 3/255 inside (m).
- **Post-wave state** (frame 80): soft two-tone gradient. It runs roughly from top-left (base hue) toward the right/bottom-right (a hue-shifted, usually lighter or more saturated tone), with a gentle inner glow. Model it as `linear-gradient(135deg, A 20%, B 85%)` plus a faint radial highlight (e).
- **Icon**: Material-Symbols-style outline glyph with a filled 4-point **sparkle badge** at its top-right (the "AI variant" of each icon). The glyph box is ≈ 80–88 px (m: sparkle 88x88, key 86x74, mic 80x80), about **0.36 × diameter**. Stroke weight ≈ 8 px (e), i.e. Material Symbols weight ~400–500 at 88 px optical size. The badge is a filled 4-point star ≈ 28–32 px (e) at the glyph's top-right.
- **Icon colour** is a tonal "on-container" colour, never neutral black or white. Light bubbles use a very dark tint of their own hue (sparkle bubble ink #363E1F (m) on #F0FFD6). Dark bubbles use a very light tint (phone bubble ink #F7FFCB (m) on olive #64792C).

### 2.4 Per-bubble colour table (m)
"pre" = flat colour before the wave (frame 20). TL/R/B = gradient samples after the wave (frame 80) at top-left (−70,−70), right (+95,0) and bottom (0,+95) of the bubble centre. Rows 0..4 run top to bottom; icon names are descriptive (Material Symbols names in brackets where obvious).

| row | icon | pre (flat) | post TL | post R | post B |
|---|---|---|---|---|---|
| 0 | translate (translate) | – (already popped) | #66795F | #6C8A6B | #606E59 |
| 0 | alarm + sparkle | #6A866A | #6FACB3 | #628B87 | #658E8E |
| 0 | leaf-edit (eco) | #2E944A | #2E984E | #23B168 | #1DC37E |
| 0 | shield (shield) | #15FFD6 | #1EFFD7 | #5EFFE1 | #75FFEB |
| 0 | face-retouch | #0A879B | #1291A0 | #3BBED8 | #3FBCDA |
| 0 | folder | #06499A | #1166A8 | #4B7FE6 | #407BDD |
| 0 | key | #192636 | #1C3844 | #305872 | #284C61 |
| 1 | mic | #294644 | #509884 | #50B5A7 | #51BCB0 |
| 1 | settings | #45C36F | #43C874 | #34E190 | #28F7A9 |
| 1 | send | #11C759 | #15FAA1 | #10CD57 | #10CF5B |
| 1 | lightbulb | #16CDF9 | #23D5F5 | #63D8F9 | #66D6FA |
| 1 | sort/lines | #3A88F7 | #48A7FB | #89B5FB | #7CB2F9 |
| 1 | shopping-bag | #3443F6 | #7A86FC | #4A8DFB | #738FFB |
| 2 | phone/call | – | #9EBD47 | #687F2D | #64792C |
| 2 | alarm (2) | #94AE4B | #98B14B | #B9CD51 | #D2E552 |
| 2 | banana (nutrition) | #C6E56D | #D0EB69 | #CCE668 | #E5F661 |
| 2 | **sparkle (centre)** | #F9F7EA | #F0FFD4 | #F0FFD8 | #F0FFD6 |
| 2 | trending-up | #E698FB | #E095F8 | #EE83EB | #EA86EE |
| 2 | signature | #9F58C0 | #9858CE | #D272EF | #B768DD |
| 2 | moon (bedtime) | #602670 | #9C2AAD | #8926A3 | #5F2382 |
| 3 | calendar-add | #D3D67D | #D3D87E | #D5E686 | #D6F58D |
| 3 | reply-all | #FBFD6E | #FAFA6E | #E7FF67 | #E1FF66 |
| 3 | pen/edit | #FEFC97 | #FAF695 | #EBFC8C | #EAFE8B |
| 3 | play-circle | #F9B995 | #F7AD92 | #F7B47F | #F7B381 |
| 3 | search | #EB2F3E | #EE3367 | #F3556D | #F1496F |
| 3 | image | #93383F | #B5214C | #E90D33 | #CB1544 |
| 4 | news/article | #464646 | #47494A | #505D63 | #4F5A5D |
| 4 | wifi | #FCFF1C | #F8FF1D | #DDFF1C | #E7FF1C |
| 4 | thermometer | #B9B961 | #BFB862 | #D6E376 | #CBD16F |
| 4 | music-note | #F7D009 | #F6B10B | #F9C52A | #F7B61B |
| 4 | chat-lines | #F59908 | #F26411 | #F48433 | #F5681F |
| 4 | edit-calendar | #ED2C03 | #F24B52 | #EB0533 | #EB0030 |
| 4 | phone-device | #451104 | #570005 | #6C1C02 | #540705 |

**Colour progression across the grid** (m): hue runs olive/teal/green (left) → cyan → blue → violet/purple (right) in rows 0–2. It runs pale yellow → peach → red → crimson in row 3 and yellow → orange → red → maroon in row 4. Lightness varies freely, so dark and pastel bubbles alternate. The result is a full-spectrum "rainbow field" with no two neighbours alike. The wave also shifts most hues toward more saturated or neon versions (folder #06499A → #4B7FE6; image #93383F → #E90D33).

### 2.5 Ripple-wave motion (m unless noted)
- The wave front starts at the top-left at the cut (9.617; cells r0c0..r2c0 are already squircles in frame 20) and finishes at the bottom-right (r4c6 peak at frame 49, t=10.100).
- Arrival-time gradient: +4 frames (67 ms) per 274 px horizontally; about +7 frames over the first 474 px vertically and +3 over the next 474 px. That gives a front normal ≈ **36° below horizontal**, front speed ≈ **3.3 px/ms** (e), and total sweep ≈ 500 ms (m: frames 20→49).
- **Per-bubble envelope** (isolated cell r0c6 "key", wave arrival ≈ frame 34):
  1. *Anticipation*: −5 % scale (195 → 186 px) over ~70 ms before the hit (frames 28–32).
  2. *Pop*: grows to ≈ **1.26 × pre size** (≈ 260 px) (m: centre bubble bbox 260x255 at frame 33). At the same time it morphs circle → **squircle** (rounded square, corner radius ≈ 0.20–0.28 × size (e); mask inset at 12 % height = 0.01–0.03 of width (m), versus 0.175 for a circle) and **translates ~60–90 px along the wave direction (down-right)** (m: centre bubble offset (+60,+61) still present at frame 42). Duration ≈ 130 ms (frames 34→42).
  3. *Hold* squircle ≈ 67 ms.
  4. *Relax*: squircle → circle over ≈ 100 ms (frames 46→52); size settles at 238 (×1.155 of pre).
  5. *Return drift*: the offset decays exponentially with τ ≈ 160 ms (m: centre bubble y 601 → 540 over frames 42→74; half-life ≈ 110 ms).
  6. *Colour*: the flat fill flashes brighter during the pop (key: #192636 → #3B4C7A peak at frame 54) with a bright **inner radial glow** in the squircle state (centre lighter, edges deeper). It then settles into the two-tone gradient of §2.4.
- Squircles overlap neighbours during the pop (no collision avoidance). Later cells draw on top of earlier ones (e).
- **End move**: from frame 76 (10.550) the centre sparkle bubble scales 237 → 267 px by frame 84 (+12.7 % in 133 ms, accelerating: 237, 240, 243, 251, 267 (m)), i.e. an ease-in "zoom toward camera". The cut lands at frame 86 while it is still accelerating.

### 2.6 Recipe — bubble grid
```html
<div class="bubble-grid">  <!-- CSS grid with odd-row offset -->
  <button class="ai-bubble" style="--a:#1166A8;--b:#4B7FE6;--flat:#06499A;--ink:#EAF2FF">
    <svg class="glyph">…outline icon…</svg><svg class="badge">…4-pt star…</svg>
  </button>
</div>
```
```css
.bubble-grid{position:absolute;inset:0;background:#fff}
.ai-bubble{position:absolute;width:238px;height:238px;border-radius:50%;
  transform:translate(-50%,-50%);
  background:radial-gradient(60% 60% at 70% 75%, color-mix(in oklab,var(--b) 70%,white 0%) 0%, transparent 70%),
             linear-gradient(135deg,var(--a) 20%,var(--b) 90%);}
.ai-bubble .glyph{width:36%;height:36%;color:var(--ink)}
/* wave: JS sets --delay = (x*cos36 + y*sin36)/3.3 ms */
@keyframes bubble-pop{
  0%   {transform:translate(-50%,-50%) scale(.866);border-radius:50%;background:var(--flat)}
  12%  {transform:translate(-50%,-50%) scale(.83)}                         /* anticipation */
  35%  {transform:translate(calc(-50% + 70px),calc(-50% + 65px)) scale(1.09);border-radius:26%;
        filter:brightness(1.25) saturate(1.2)}                            /* squircle pop */
  50%  {border-radius:26%}
  65%  {border-radius:50%}
  100% {transform:translate(-50%,-50%) scale(1);border-radius:50%;filter:none}
}
.ai-bubble{animation:bubble-pop 620ms var(--delay) both cubic-bezier(.3,0,.2,1)}
```
Notes: run the flat→gradient swap by cross-fading two background layers (CSS cannot interpolate gradients). The squircle should ideally be a superellipse via SVG `path` or `clip-path: shape()`; a large `border-radius:26%` is close enough. For the return drift use a spring (ω ≈ 6.3 rad/s, ζ ≈ 1) or `cubic-bezier(.2,.7,.3,1)` over ~500 ms.

**Trademark**: none. The glyphs are Material-Symbols-style (Apache-2.0 icon set); the sparkle badge is a generic 4-point star. A public rebuild may use Material Symbols directly. **Neutral variant**: the same grid with any open icon set and your own rainbow palette.

---

## 3. Component cloud (shot C)

### 3.1 Camera, scale and depth
- **Reference coordinates**: unless stated, geometry is quoted at **frame 130 (t=11.450)**, the settled state after the dolly-in. Frame 86 (t=10.717, first frame) is ×1/1.42 smaller (m). Treat frame-86 sizes as the "base UI scale" (a 1080p canvas showing ~55 components) and frame-130 as the "hero zoom".
- **C1 dolly-in** (frames 86→~134): uniform zoom **×1.42** (m: Generate 206→292 px, Tune 146→206, mic 178→252, heart 66→94) about the frame centre (≈955,540) (m: the Entrance chip left edge stays at x≈950 while it grows). Motion was already under way at the cut. Visible progress 0 → .26 (+50 ms) → .51 (+150 ms) → .74 (+300 ms) → .91 (+500 ms) → 1 (+800 ms) (m), close to exponential ease-out with τ ≈ 208 ms (m). Fitted `cubic-bezier(0, .2, .3, 1)` over 800 ms (rmse .011) (m).
- **C2 pan** (onset ≈ frame 141, t=11.633): scene translates on average **(+380, −200) px** (m, varies with depth; direction ≈ 28° above +x). Plus a slight extra zoom **×1.073** (m, similarity fit) and −0.4° rotation (m, negligible).
- **C3 pan** (onset ≈ frame 206, t=12.717): scene translates **(−380, −270) px** (m; direction ≈ 35° above −x), zoom ×0.983 (m).
- **Pan easing (both)**: spring with **ω ≈ 11–13 rad/s, ζ ≈ 1.0–1.2** (m, rmse 0.013–0.018), onset delay ≈ 50 ms. Progress: 3 % @50 ms, 11 % @100 ms, 31 % @150 ms, 54 % @200 ms, 77 % @300 ms, 90 % @430–450 ms, 98 % @750–780 ms (m). CSS: `linear(0, .192 6%, .464 12%, .668 19%, .8 25%, .881 31%, .929 38%, .958 44%, .975 50%, .986 56%, .991 62%, .995 69%, .997 75%, .998 81%, .999 88%, 1)` over 1100 ms after a 50 ms delay (e: generated from the fitted spring). Bezier fallback: `cubic-bezier(.35,.6,0,1)` 1080 ms (m, rmse .025).
- **Depth parallax**: elements move by individual factors around the mean pan (m). C2: Entrance chip 1.27, Generate 1.01, Tune 0.99, film pill 1.01, heart 0.96, small cake tile 0.79. C3: Find 1.15, lightning 1.02, heart 0.98, cake 0.92. Implement as 3–4 depth layers with pan multipliers **0.8 / 0.95 / 1.05 / 1.25** (e). Far layers also read slightly darker (Tune #131316 vs Entrance #17161B; small cake #111113 vs big cake #151419) (m), i.e. mild depth darkening.
- **No idle float**: between moves every element is static apart from the spring tail (m: frames 120–138 move ≤ 2 px).

### 3.2 Background and global colour events
- Settled background **#000000** (m, every empty sample from frame 96 on).
- **Blue flash at the cut** (m): the empty background reads #324BB9 at frame 86 and falls linearly (B channel 185, 164, 146, 127, 110, 91, 72, 54, 35, 17, 0) to #000000 at frame 96. That is **167 ms linear**. Components brighten by the same amount on all channels (neutral #17161B → #4960D0, navy #1C2D73 → #496FF8, primary #3866E7 → #61A5FA/#6BBDFA). This matches an **additive (linear-dodge) overlay of #324BB9 fading 1 → 0** (m: per-channel sums within ±10).
- **Warm residual**: right after the flash, neutral surfaces read warm #221D19 (frame 97) and decay to #151419 by frame 104 (≈120 ms ease-out) (m). The Generate button warms the same way on press (§3.5.8).

### 3.3 Palette (cloud)
| token | hex | role |
|---|---|---|
| bg | #000000 (m) | canvas |
| surface-neutral | #151419 (m) | Generate, cake tile, chips (base) |
| surface-neutral-2 | #17161B (m) | Entrance chip, Generating pill |
| surface-list | #181C1D (m) | list group rows (slightly cooler/greener) |
| surface-chip-file | #1D1F23 / #191C1F (m) | New_project file chip |
| surface-deep | #111113 / #101012 (m) | far tiles, Ask field |
| navy-container | #1C2D73 (m; range #16235A–#1E2F7D) | icon buttons at rest, mic/FAB inactive, slider inactive track |
| primary | #3866E7 (m) | heart button, up-arrow, slider active track |
| primary-mid | #2A4BA8 (m) | far primary items (pinwheel tile, loader arc, far heart) |
| primary-chip | #2F55BF (m) → #3667DD (m, later) | Animate chip |
| hero-top | #3C6CEC (m) | hero gradient top / body |
| hero-bottom | #73AEF6 (m) | hero gradient bottom glow |
| hero-flash | #70D0FA / #94E4FB (m) | activation flash peak |
| on-neutral | #A8A8AD (m) | Create new / Templates / Generate label |
| on-neutral-strong | #ECEBF1 (m) | Entrance label |
| on-neutral-mid | #C5C5CA (m) | Tune label |
| on-primary-soft | #B6CAF0 (m) | Animate label |
| on-navy-soft | #8097C1 (m) | "Yes" label |
| on-navy-glyph | #A1BFF5 / #A6CEFE (m) | glyphs on navy containers |
| placeholder | #3A3B3D (m) | Ask anything |
| press-cream | #F1E6BC (m) | Generate label at press |
| rim-glow | #4F78D8 core (e from #5377C0, #4F68AB, #376AE7 (m)) | Generating rim |
| sweep-blue | #3C8BF9 (m) | Generating fill sweep |
| sweep-cyan | #54CFF9 (m) | Generating fill sweep, right end |
| blue-flash | #324BB9 (m) | additive cut flash |
| warm-residual | #221D19 (m) | transient warm surface |

### 3.4 Typography (cloud)
- Family: **Google Sans** (UI labels; geometric single-storey "g", round "e", flat-topped "t") (e from glyph shapes). Google Sans Text is plausible for the small labels (e). Public rebuild: use **Google Sans Flex** if licensed (OFL on Google Fonts), otherwise *Inter Tight* / *Plus Jakarta Sans* as neutral fallbacks (e).
- Font sizes below come from cap height at frame-130 scale divided by 0.71 (Google Sans cap-height ratio, e). Divide by 1.42 for the base (frame-86) scale.

| copy (exact) | cap H (m) | font-size f130 (e) | base f86 (e) | weight (e) | colour (m) |
|---|---|---|---|---|---|
| `Create new` | 27 | 38 | 27 | 400 | #A8A8AD |
| `Templates` | 26 | 37 | 26 | 400 | #A9A9AE |
| `Entrance` | 24 | 34 | 24 | 500 | #ECEBF1 |
| `Tune` | 20 | 28 | 20 | 500 | #C5C5CA |
| `Generate` | 30 | 42 | 30 | 400 | #A3A3A9 → #F1E6BC (press) |
| `Generating` | 40 | 56 | – | 400 | #FFFFFF |
| `Animate` | 22 | 31 | 22 | 500 | #B6CAF0 |
| `New_project_...` | 18 | 25 | 18 | 400 | #BBBCC0 |
| `Yes` | 17 | 24 | 17 | 500 | #8097C1 |
| `Find` (f265) | 26 | 37 | – | 400 | #ADB2C4 |
| `Ask anything` (f265) | 26 | 37 | – | 400 | #3A3B3D |
| `Create image`, `Imagine`, `Queue`, `Express`, `GIF`, `Main image`, `$`, `$$`, `$$$` | – | – | ≈ 20–24 (e) | 500 | white/light (blue phase) |

All labels are single-line, left-aligned inside their container, with default tracking (0) (e).

### 3.5 Element catalogue
Geometry is in frame-130 px unless marked f86 / f200 / f265. "fill" values are solid colours (m) unless a gradient is given.

#### 3.5.1 `list-group` — "Create new" / "Templates" (M3 Expressive segmented list)
- Two stacked rows. At f86: 417x80 each (m), gap **2 px** (m), **outer corners r = 32** (m, fit err .6), **inner corners r ≈ 13** (m). At f130 ×1.42: 592x114, gap 3, outer r 45, inner r 18.
- Fill #181C1D (m). After the cut it carries a warm right-side cast (#2A2420-ish) (e) that decays within 120 ms.
- Row 1: leading `+` icon (stroke ~2 px at f86 (e), 18 px box), label "Create new", trailing `→` arrow (18 px box f86). Row 2: leading "templates" icon (dashed-outline square with solid inner rect) and label "Templates".
- Insets at f86 (m from frame 86): leading icon centre 39 px from the left edge, text starts at 72 px, arrow centre 40 px from the right edge. Text vertically centred.
- Recipe: `display:grid;gap:2px` with `.row:first-child{border-radius:32px 32px 13px 13px}` and `.row:last-child{border-radius:13px 13px 32px 32px}`; each row `height:80px;padding:0 28px 0 28px;background:#181C1D;color:#A8A8AD;font:400 27px/1 "Google Sans"`.

#### 3.5.2 `assist-chip` — "Entrance" (lightbulb), "Tune" (tune/sliders), "Animate" (sparkles), "Imagine" (wand, f86), "Queue" (queue-music, f86), "Express" (emoji, f86)
- Fully rounded pills (radius = h/2) (m: Entrance f86 206x78 r39; Tune f130 205x98 r49; Animate f130 231x79 r40; Imagine f86 170x59 r21, slightly less than full (m)).
- Neutral chips: fill #17161B (Entrance) / #131316 (Tune) (m). Leading filled icon at ~0.36 h (Entrance bulb glyph 29x41 at h 114 (m)), icon colour = label colour.
- Primary chip "Animate": fill #2F55BF (m), later #3667DD (m at f265), with a two-sparkle icon and label #B6CAF0 → #D6E4F5 (m).
- "Imagine" (f86, blue phase): light fill #67B4F9 (m) with white text, magic-wand icon.
- Padding: Entrance f130 left edge → icon centre ≈ 72 px, icon → text gap ≈ 26 px, text → right edge ≈ 50 px (e from crop).
- Recipe: `inline-flex;align-items:center;gap:.6em;height:var(--h);padding:0 1.1em 0 .9em;border-radius:999px`.

#### 3.5.3 `input-chip` (file) — "New_project_..."
- 342x104 (f130) (m), **r ≈ 43** (m, err .6), so not fully round (0.41 h).
- Fill #191C1F → #1D1F23 (m). Leading filled "document with sparkle" glyph 31 px #C8C8D0 (m size, e colour). Label "New_project_..." 25 px #BBBCC0 with an ellipsis. Trailing **close button**: 43 px circle #585C5D (m) holding an × glyph in dark #1D1F23 (e).
- Recipe: `border-radius:43px;padding:0 14px 0 30px;gap:12px;` with the close button `width:43px;height:43px;border-radius:50%;background:#585C5D`.

#### 3.5.4 `icon-button` family (circle / wide stadium / tall stadium / rounded tile)
All carry one centred glyph at ≈ 0.33–0.40 × the short side (m: heart glyph 35 in 93; arrow 29x42 in 92x144; cam-flip 68 in ~207).

| instance | shape | size f130 (m) | radius (m) | fill (m) | glyph colour (m) |
|---|---|---|---|---|---|
| heart (near FAB) | circle | 93 | 46 | #3866E4 | #FDFDFE |
| heart (right, far) | circle | 104 | 51 | #294AA4 | #AFB6C5 |
| heart (f265, big) | circle | 146 | 70 | #3663D3 | #E5EAF2 |
| up-arrow | tall stadium | 92x144 | 44 | #3766E4 | #DFF3FF |
| crop-rotate | circle | 73 | 36 | #1C2D73 | #A1BFF5 |
| camera-flip | circle | ≈207 (clipped) | full | #192866 | #D2D4D9 tile glyph |
| film/clapperboard | wide stadium | 157x89 | 45 | #1E307D | #A6CEFE |
| film (2nd) | wide stadium | 140x79 | 40 | #1A2A6C | #92B7E2 |
| briefcase | circle | 86 | 42 | #2D52B5 | #BBC9E9 |
| briefcase small (f265) | circle | 74 | 36 | #3E79E6 | #FAFBFD |
| lightning (rest) | circle | 134 | 67 | #182663 | #82A6C9 |
| lightning (f265, bright) | circle | 153 | 75 | #2237BF | #ABDAEF |
| flash/bolt (f265) | circle | 192x189 | 94 | #191C2E | #E1E4EB |
| trophy (f265) | circle | 109 | 54 | #131628 | #B6B9C2 |
| small camera (f265) | circle | 90 | 44 | #172562 | #B9BFCA |
| megaphone (f265) | wide stadium | 145x100 | 50 | #1D2E7C | #9EC5EE |
| pinwheel/fan | tall tile | 133x223 | 39 (not full) | #294AA5 | #B1B6C1 |
| cake | rounded tile | 197x137 | 33 | #151419 | #D6D7E2 |
| cake (small, far) | rounded tile | 146x128 | 25 | #111113 | #AFB0B8 |
| image-sparkle (f200) | tall tile | 85x159 | 31 | #111113 | #898990 |
| person-music (f265) | rounded tile | 217x≥115 | ≈40 (e) | #13151C | #CDCED7 |
| paint-bucket (f86) | rounded tile | 209x160 | 48 | #5D9EF8 (blue phase) | white |
| compass (f86) | tall stadium | 85x80+ | full | #465DCD (blue phase) | light |
| map (f86) | tall stadium | 98x150 | 49 | #4B73F7 (blue phase) | light |
| pen-sparkle (f86) | wide stadium | 71x50 | 25 | #61A5FA (blue phase) | white |
| cookie badge (f86) | circle | 59 | 29 | #5E9FF9 (blue phase) | white 8-lobe "cookie" glyph |
| megaphone (f86) | wide stadium | 95x66 | 31 | #496FF8 (blue phase) | light |

Shape vocabulary: **circle**, **wide stadium** (aspect 1.5–1.8), **tall stadium** (aspect 0.6–0.65), **rounded tile** (r ≈ 0.17–0.30 of the short side). Mixing these at different scales gives the "expressive shape" feel.

#### 3.5.5 `fab-hero` — sparkle FAB (hero of C1)
- Circle, **146 px at f86 → 308 px at f130** (m). It scales ×2.11 on screen; after removing the ×1.42 camera zoom that is an own scale of **×1.49** (m). Its own-scale progress lags the camera slightly (t50 = 183 ms, t90 = 483 ms) (m).
- Glyph: white 4-point star (concave sides) **102x103 px** = 0.33 × diameter (m), #FFFFFF.
- **Colour timeline** (m, centre/bottom samples): f86 flat #618FF9 (tiny star) → f92 #8DD6EE/#A0EEF0 → f95 peak flash #94E4FB (cyan-white) → f101 #69BBFA → f110 #5290F7 → settled f130: top #4678F3, centre #4373EA, right #5E8DF7, **bottom #7BB3FA**. That is a vertical gradient that brightens toward the bottom, plus a slight brightening toward the right edge.
- **Deactivation at C2** (frames 141→170): scale 308 → 196 (×0.64) (m), with colour #3C6CEC → #2D4CB6 (f148) → #2A3D78 (f158) → navy #1C2D73 (f170). Spring ω ≈ 20 rad/s, ζ ≈ 1.4 (m): 90 % in 350 ms. The star glyph tints to #94C0E8 (m at f200).
- Recipe:
```css
.fab-hero{width:308px;aspect-ratio:1;border-radius:50%;
  background:radial-gradient(120% 70% at 55% 105%, #7BB3FA 0%, #5E8DF7 35%, transparent 65%),
             linear-gradient(180deg,#4678F3 0%,#4373EA 55%,#4F84F0 100%);}
.fab-hero.activating{animation:hero-on 700ms both}
@keyframes hero-on{0%{background-color:#1C2D73;transform:scale(.67)}
  25%{filter:brightness(1.6) hue-rotate(-12deg)}  /* cyan flash ≈ #94E4FB at 170–200 ms */
  100%{filter:none;transform:scale(1)}}
```
  Better: animate two stacked layers (navy and hero gradient) plus a cyan `#94E4FB` overlay whose opacity runs 0 → 1 (at 28 %) → 0. Drive scale with the hero-grow spring (ω 8.6, ζ .95).

#### 3.5.6 `mic-stadium` (hero of C2)
- Wide stadium (radius = h/2) (m: rest f130 252x205 r101; hero f200 370x300 r149; dim f265 287x234 r117).
- Grow at C2: ×1.47 (m, 252 → 370), spring **ω ≈ 8.6 rad/s, ζ ≈ 0.95** (m): t50 = 233 ms, t90 = 500 ms. Shrink at C3: 370 → 286 (×0.77), ω ≈ 10.8, ζ ≈ .93 (m).
- Colour (m): rest #1D2F79 → f148 #4E7DCB → f152 #5A8DEF → **f158 flash #70D0FA** → f166 #5797F9 → settled f180–200: body **#396AEA**, bottom #6B9EF5 (lower ~20 % glows). Deactivation f210 #3363E3 → f214 #4068BE → f220 #293974 → f230 #1B2C71.
- Glyph: mic outline; rest 31x44 px #6787C0-ish (m size; e colour), hero 46x66 px, light cyan-white #CCE8FD (m).
- Recipe: as `.fab-hero` with `border-radius:999px`, `width:370px;height:300px`; glyph `height:22%`.

#### 3.5.7 `slider-expressive` (M3 Expressive slider with inset icon)
- Three parts (m, f130): **active track** 170x86, fill #3666E4. **Handle** a 14x96 vertical bar, r7, #3764DE, extending ±5 px beyond the track. **Inactive track** 152x84, fill #1D2E76, with an end icon (brightness-auto style glyph, 32 px, #D5E1F9) centred 36 px from its right end.
- Gaps track↔handle ≈ 4–6 px (e; 2–3 px in the thresholded mask (m)).
- Corners: the outer ends are rounded r ≈ 24–30 (m fit 24; e 30 from the crop); the ends facing the handle are tight, r ≈ 6 (e).
- Static in this segment (no value animation observed (m)).
- Recipe: flex row `gap:5px;align-items:center`; `.active{flex:0 0 170px;height:86px;border-radius:28px 6px 6px 28px}`, `.handle{width:14px;height:96px;border-radius:7px}`, `.inactive{flex:0 0 152px;border-radius:6px 28px 28px 6px}`.

#### 3.5.8 `button-tonal-pill` — "Generate" (→ morphs into Generating pill)
- 291x127 (f130) (m), full radius 64 (m); fill #151419 (m); label 42 px #A3A3A9 (m).
- **Press** at 12.683–12.717 (frames 204–206) (m): the label flips to warm cream #ECE2B9 → #F1E6BC (peak #FFF5CD) and the fill warms on the right (#221C16, #221D15) (m), i.e. a warm press highlight. It holds ~100 ms, then the label cools to white (#DCE1E0 at 12.85, #F0F4F7 at 12.88) as the text swaps.

#### 3.5.9 `generating-pill` (hero of C3) — **core component**
Anatomy (settled, frame 262, t=13.650; this is a camera close-up, so its size is unrelated to the other frame-130 values):
- Body: stadium **≈ 556x160 px** (m ±4), radius 80 (full), fill **#17161B** (m), at (688–1245, 476–636).
- Label "Generating": 56 px (cap 40 (m)), weight 400, #FFFFFF (m). Text box x 753–1022 (270 px wide) (m), so **left padding ≈ 65 px** (m).
- **Avatar stack** right of the label: 3 overlapping circles, each **≈ 43–44 px** (m), step 38 px (overlap ≈ 6 px) (m), white fill holding a colour app glyph, total 120 px wide (1067–1186) (m). Label → avatars gap 45 px (m); avatars → right edge ≈ 59 px (m).
- **Glowing rim**: a thin bright stroke on the body edge with an outer glow and a softer inner glow. Profile across the bottom edge (m, blue channel, 4 px steps): inner 27, 30, 34, 38, 56, 83, 118, 164, **213 (edge)**, 185, 116, 69, 36, 19, 6, 0. Outer falloff: **50 % at ≈ 8 px**, **10 % at ≈ 19 px**, ~0 at 28 px. Inner glow reaches ~25 % at 16 px inside. Peak colour ≈ #4F78D8 core, head up to #376AE7 / #5377C0 (m samples). Additive-looking: brightens without hiding the dark body.
- The glow is a **comet**: it covers ~35–45 % of the perimeter (m: ring-sampler occupancy) with a bright head and a fading tail, and **travels clockwise**. Its weighted centre moves 0.47 → 0.73 of the perimeter in 0.30 s (m) ⇒ **period ≈ 1.1 s** (e, ±0.15). At 13.28 it hugs the right cap, at 13.45 the bottom-right, at 13.65 the bottom and left cap (m: crops).
- **Avatar carousel** (m): one step every **300 ms** (entries at frames 219, 237, 255; exits at 234, 252, 270). A new avatar fades in at the **left slot** (grey 40 % ghost → full in ≈ 3–4 frames, ~60 ms); the stack shifts right one slot (38 px); the rightmost fades out (≈ 60 ms). Sequence seen: [Photos-pinwheel, Calendar-31] → +Gmail-M → +orange app glyph → +Messages bubble.

Morph timeline Generate → Generating (m, frames 204–245):
| t (s) | frame | event |
|---|---|---|
| 12.683 | 204 | press: label turns cream, fill warms |
| 12.817 | 212 | width starts to grow (296 → 318 px) |
| 12.850 | 214 | label swaps to "Generating" with 2 avatars; **blue fill sweep** enters from the left edge (#35589D at left, still dark right) |
| 12.883 | 216 | sweep front at ~45 % (#4280EB left → #20315D mid → dark right); width 459 |
| 12.917–12.983 | 218–222 | sweep covers 100 % (#3975EF … #3B7FF4); width 500 → 549; the left cap is **taller and bulged**, the bottom edge slopes up to the right ("speed-squash" shape), and a blue glow trail hangs under the left/bottom edge |
| 13.033 | 225 | peak: horizontal gradient **#3C8BF9 (left) → #54CFF9 (right cyan)**; width ≈ 572 |
| 13.083 | 228 | width 574 (full); fill starts to **drain left → right** (left #213364 at f231) |
| 13.183 | 234 | left 60 % dark again; bright band at right; rim glow appears |
| 13.283 | 240 | body fully #17161C; only the **rim comet** remains (on the right cap) |
| 13.28–13.77 | 240–269 | steady state: comet circulates, avatars cycle |

Width growth easing: holds ~150 ms, then 90 % within ~80 ms, overshoot ≈ +3–5 % at ~13.28, settle by 13.45 (m with ±10 px bbox noise from the glow). Fit `cubic-bezier(.7,0,.15,1.05)` over 450 ms from 12.683 (m, rmse .045).

Recipe:
```html
<div class="gen-pill">
  <span class="label">Generating</span>
  <span class="avatars"><i></i><i></i><i></i></span>
</div>
```
```css
@property --rim{syntax:'<angle>';initial-value:0deg;inherits:false}
.gen-pill{position:relative;height:160px;padding:0 59px 0 65px;border-radius:999px;background:#17161B;
  display:inline-flex;align-items:center;gap:45px;font:400 56px/1 "Google Sans";color:#fff;isolation:isolate}
/* rim: conic comet masked to a ring, plus blurred copy for glow */
.gen-pill::before,.gen-pill::after{content:"";position:absolute;inset:-2px;border-radius:inherit;padding:3px;
  background:conic-gradient(from var(--rim), transparent 0 55%, #2a4fb8 70%, #4F78D8 88%, #9fc0ff 96%, transparent 100%);
  -webkit-mask:linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  animation:rim 1.1s linear infinite}
.gen-pill::after{filter:blur(9px);opacity:.9;mix-blend-mode:screen;inset:-6px;padding:8px}
@keyframes rim{to{--rim:360deg}}
/* inner glow */
.gen-pill .label{text-shadow:none}
.gen-pill{box-shadow:inset 0 0 22px -6px color-mix(in srgb,#4F78D8 60%,transparent)}
/* fill sweep on enter */
.gen-pill.enter{background:linear-gradient(90deg,#3C8BF9,#54CFF9) no-repeat,#17161B;
  background-size:0% 100%;animation:sweep 470ms cubic-bezier(.3,0,.2,1) forwards}
@keyframes sweep{0%{background-size:0% 100%;background-position:left}
  35%{background-size:100% 100%;background-position:left}
  55%{background-size:100% 100%;background-position:right}
  100%{background-size:0% 100%;background-position:right}}
.avatars{display:flex}.avatars i{width:44px;height:44px;border-radius:50%;background:#fff;margin-left:-6px;
  box-shadow:0 0 0 2px #17161B}
```
The conic comet on a stadium does not move at constant speed along the edge; that is acceptable. For a constant-speed comet use an SVG `<rect rx>` stroke with `stroke-dasharray: 40% 60%` and animate `stroke-dashoffset` (pathLength=100, 1.1 s linear), duplicated with `filter:blur(8px)` for the glow. The left-cap bulge during the sweep can be imitated with `transform: skewY(-2deg) scaleY(1.06)` plus `transform-origin:left` for ~150 ms (e), or an SVG path morph.

**Trademark**: the avatar glyphs are Google product icons (Gmail "M", Google Photos pinwheel, Google Calendar "31", Google Messages bubble, plus an orange gear-shaped Google app icon). Do **not** reproduce them. **Neutral variant**: white circles with generic monochrome or duotone glyphs (envelope, picture, calendar-grid, chat bubble, folder) in open-set colours, or plain coloured dots (#5B8DEF, #F2B33D, #E8566C, #3CC48F). Keep the 3-slot, 300 ms left-insert carousel.

#### 3.5.10 `loading-indicator-expressive` (circular progress, M3 Expressive)
- Ring with outer diameter **172 px** (f130) (m), stroke ≈ 34 px (e, 0.2 × diameter), round caps.
- **Active arc** fill #294BA6 (m) (#2D56A7 at f265). **Track segment** a short detached capsule (46x48 px bbox (m)) in darker navy #17255B (m), sitting in the gap at ≈ 45° (1:30 o'clock). Gaps of ≈ 10–15° separate it from both arc ends (e).
- The active arc slowly **shrinks from ~300° to ~240°** over the segment (m: the gap grows from 60° to ~85° by 12.6 s, ~120° by 13.7 s ⇒ ≈ 20°/s). Its tail end stays near 12 o'clock (+10°). The track capsule rotates slightly (44° → 62°) (m).
- Recipe: SVG `circle r=69 stroke-width=34 stroke-linecap=round pathLength=360 stroke-dasharray="300 60"` rotated so the dash ends at 10°; animate the dasharray to `240 120` over 3 s linear. Add a second circle for the track capsule: `stroke-dasharray="18 342"`, colour #17255B.

#### 3.5.11 `toggle-yes` (switch with check thumb + label)
- Track 164x58 (f130), r 29 (full) (m), fill #142559 (m). Thumb: 39 px circle #9FA1AE (m) with a dark check glyph #142559 (e), inset 4 px from the left. Label "Yes" 24 px #8097C1 (m), centred in the remaining space.
- At f86 (blue phase) the thumb was white (#FEFEFF) with a #4977F7 track (m).

#### 3.5.12 `segmented-button-group` — `$` / `✓ $$` / `$$$`
- f86 (m): three connected pills 159x80, 158x79, 105+ (clipped), gaps ≈ 3 px; the middle (selected) one is lighter #5C9DF9 with a leading ✓ (others #4C74F7 in the blue phase). Outer radius full (40), inner radius ≈ 30 (m) (rounded, M3 Expressive connected button group).
- Dark state f130: unselected `$` fill #16235A (m), glyph #7790B4 (m).

#### 3.5.13 `text-button` — "Create image" (f86)
- No container; leading image-plus-sparkle icon (≈ 22 px) and label ≈ 22 px (e), white/light. Visible only during the blue phase (cropped away by the dolly).

#### 3.5.14 `glass-tile` and `media-stack` (f86 only, ghost elements)
- Glass tile: 156x156, r ≈ 40 (m, err 10), translucent fill (#445BCB in the blue phase = flash colour plus ~+10, i.e. a nearly transparent body) with a **bright specular rim on the bottom-right edge** (#69A0FD) (m) that fades toward the top-left. In the dark state (f97) it reads near-black with a cyan edge highlight (e).
- Media stack: two overlapping cards ~172x167 (m), r ≈ 30 (e), the back card rotated ≈ +4° (e). Labels "GIF" (top-left, dim) and "Main image" (bottom-left, ~22 px) (e).
- Recipe: `backdrop-filter:blur(20px);background:rgba(255,255,255,.04);border-radius:40px;box-shadow:inset -2px -3px 0 rgba(140,190,255,.7), inset -10px -14px 24px -12px rgba(90,150,255,.6)`.

#### 3.5.15 `prompt-field` — "Ask anything"
- Large rounded field from (1384,925), extending past the frame (≥ 535x155 visible) (m), corner r ≈ **79** (m, err 3.5). Fill #101012 (m).
- Placeholder "Ask anything" 37 px #3A3B3D (m) at 65 px left inset (e).
- **Caret**: 3x38 px (m), ≈ #E6E6E6 (e), immediately left of the placeholder. Blinks **on ≈ 90 ms / off ≈ 500 ms** (m: on frames 230–235 and 266–270, off 236–265).
- Recipe: `textarea::placeholder{color:#3A3B3D}` with a fake caret `animation: caret 600ms steps(1) infinite` (`0%{opacity:1} 15%{opacity:0}`).

### 3.6 Blur-out (shot D)
- Starts at frame 270 (13.783) (m). Edge-spread σ (m, slider edge): 1.6, 2.7, 3.5, 4.7, 7.0, 7.4, 8.2, 9.8, 10.1, 12.5, 13.7, 13.3, 16.4, 15.6 px over frames 270→283. That is roughly **linear 0 → 16 px over 233 ms** (m).
- Brightness falls linearly (peak B channel 234 → 9: ≈ −17/frame (m)) to 0 at 14.017.
- The sparkle layer (shot E) sits **above** the blur and is not blurred.
- Recipe: `.cloud{animation:defocus 240ms linear forwards}` with `@keyframes defocus{to{filter:blur(16px) brightness(0)}}`.

---

## 4. Spark toss (shot E)

### 4.1 Shape
- 4-point star with **concave sides**; tip radius R, side (valley) radius ≈ **0.53 R** (m: R=74, valley ≈ 39 at apex). Tips are fairly sharp, the valleys are smooth arcs. Edges soft: luminance falls to ~10 % within ≈ 20–30 px outside the edge (m), so there is an additive glow (bloom) of ~12 px σ (e).
- **Colours** (m, frame 306), fixed to the star and listed clockwise from the upper-right tip: **blue #4B9FDD → green #3AD4A2 → yellow #DCD144 → red/pink #D56386**, centre light blue **#64C1FB**. The colours blend smoothly between tips (a 4-corner mesh / conic blend), with a lighter centre.
- Background pure black #000000 (m).

### 4.2 Motion (m)
| t (s) | frame | centre (x,y) | tip R | rotation (unwrapped, clockwise) |
|---|---|---|---|---|
| 13.950 | 280 | (880, 904) | 49 | (entering from below the frame bottom, motion-blurred) |
| 13.983 | 282 | (888, 744) | 53 | 2.8° |
| 14.050 | 286 | (908, 521) | 56 | 38.8° |
| 14.117 | 290 | (928, 341) | 60 | 76.3° |
| 14.183 | 294 | (939, 252) | 65 | 104.8° |
| 14.283 | 300 | (946, 206) | 71 | 130.1° |
| **14.383** | **306** | **(950, 200) apex** | 76 | 149.3° |
| 14.483 | 312 | (958, 217) | 83 | 167.9° |
| 14.583 | 318 | (966, 260) | 88 | 183.8° |
| 14.683 | 324 | (977, 406) | 95 | 209.2° |
| 14.750 | 328 | (977, 577) | 100 | 229.3° |
| 14.817 | 332 | (957, 957) | 125 (stretched by motion blur) | – |

- Rise ≈ 450 ms with strong ease-out (≈ `cubic-bezier(.15,.75,.3,1)` (e)); fall ≈ 450 ms with strong ease-in (≈ `cubic-bezier(.6,0,.9,.4)` (e)). The path drifts slightly right (x 880 → 977).
- Scale grows continuously, ×2.0 over the toss (R 49 → 100) (m).
- Spin is clockwise: 550°/s at entry, slowing to ~190°/s at the apex and recovering to ~245°/s on the fall (m), ≈ 230° total.
- A vertical motion blur is visible in the fastest frames (bbox 117x224 at frame 332) (m). Use a 1-D blur along the velocity, ≈ 10–20 px (e).

### 4.3 Recipe
SVG path for the star (unit, R=1, valley 0.53, drawn with quadratic curves between tips):
`M0,-1 Q0.22,-0.22 1,0 Q0.22,0.22 0,1 Q-0.22,0.22 -1,0 Q-0.22,-0.22 0,-1Z` (control point at 0.22 gives a valley radius of ≈ 0.53 when evaluated at t=.5 on each side; tune it to match the reference).
Fill: a `foreignObject` or canvas with a 4-stop **conic gradient** (`conic-gradient(from -45deg, #4B9FDD, #3AD4A2 25%, #DCD144 50%, #D56386 75%, #4B9FDD)`) under a `radial-gradient(circle, #64C1FB 0 25%, transparent 60%)`. Clip with the star path, add `filter: drop-shadow(0 0 10px rgba(120,190,255,.6)) blur(.6px)`.
Motion with WAAPI: translateY keyframes from the table (offsets as fractions of 880 ms), rotate 0 → 230deg on a linear-ish curve, scale .65 → 1.33.

**Trademark**: the multicolour 4-point spark strongly resembles Google's Gemini spark mark, so treat it as **brand-adjacent and do not reproduce**. **Neutral variant**: a 4-point star with a different silhouette (e.g. 0.42 valley ratio and rounded tips) filled with a **two- or three-colour** gradient from your own palette (#7AA2FF → #B48CFF → #FF9FD1). Or an 8-point "twinkle". Keep the toss + spin + bloom technique.

---

## 5. Transitions / hand-offs
1. **s02 → B (9.617)**: hard cut, white to white. The grid's first frame already shows the wave in progress at the top-left (the "cut on action" makes it feel continuous).
2. **B → C (10.717)**: hard cut. **Match on position and icon**: the centre sparkle bubble (960,540), mid ease-in zoom, becomes the sparkle FAB at (958,540). Not size-matched (267 px → 146 px). It is sold by the **additive blue flash** (#324BB9, 167 ms linear decay) and the continuing dolly-in.
3. **C internal**: three spring camera hops. In each, the hero gains scale and colour while the previous hero shrinks and dims, overlapping in time (the deactivating hero reaches 90 % sooner: 350 ms versus 500 ms).
4. **C → D/E (13.783 → 14.017)**: defocus plus fade to black. The spark enters from below at 13.93, before the cloud is fully dark (a cross-over of ~85 ms).
5. **E → s04 (~14.83)**: the spark falls out of the bottom of the frame while accelerating; the next shot's UI ("Hi Jordan, what's on your mind?") fades up on black.

---

## 6. Trademark summary
| item | trademark? | neutral variant |
|---|---|---|
| Bubble icons (Material-Symbols style with sparkle badge) | no (open icon set) | use Material Symbols or Lucide plus your own badge |
| Sparkle FAB glyph (white 4-point star) | no (generic sparkle) | keep it, or round the tips |
| Generating avatars (Gmail M, Photos pinwheel, Calendar 31, Messages, orange Google app icon) | **yes** | generic glyph circles or coloured dots |
| Multicolour spark (shot E) | **yes / brand-adjacent (Gemini)** | 2–3-colour custom star, different silhouette |
| Pinwheel *fan* icon tile (3.5.4) | no (Material "mode_fan" style, monochrome) | – |
| Copy ("Create new", "Templates", "Entrance", "Generate", "Generating", "Find", "Tune", "Animate", "Ask anything", "New_project_...", "Yes", "Imagine", "Create image", "Queue", "Express", "GIF", "Main image") | generic UI copy | can be kept |
| Google Sans | proprietary font (Flex variant is OFL) | Google Sans Flex (OFL) or Inter Tight |

---

## 7. Motion tokens
| token | duration | easing | used for |
|---|---|---|---|
| `cut` | 0 ms | – | shot changes at 9.617 and 10.717 (m) |
| `flash-additive-decay` | 167 ms (m) | linear (m) | #324BB9 additive overlay at the cut |
| `warm-residual-decay` | ≈120 ms (m) | ease-out (e) | neutral surfaces #221D19 → #151419 |
| `bubble-wave-sweep` | ≈500 ms total, 67 ms per 274 px column (m) | linear front (e) | diagonal ripple across the grid |
| `bubble-pop` | ≈300 ms pop+hold+relax (m) | anticipation −5 % then fast-out (e) | circle → squircle → circle, ×1.26 peak |
| `bubble-settle-drift` | ≈500 ms, τ 160 ms (m) | exponential (m) | offset return after the pop |
| `bubble-end-zoom` | 133 ms+ (m) | ease-in (m) | centre bubble 237 → 267 before the cut |
| `camera-dolly-in` | ≈800 ms (m) | cubic-bezier(0,.2,.3,1) / expo-out τ 208 ms (m) | C1 zoom ×1.42 |
| `camera-pan-spring` | ≈1100 ms incl. tail (m) | spring ω 12 rad/s, ζ 1.1, delay 50 ms (m) | C2, C3 |
| `hero-grow` | ≈600–1000 ms (m) | spring ω 8.6, ζ 0.95 (m) | mic/FAB activation scale ×1.47–1.49 |
| `hero-flash` | peak at +170–200 ms, back by +350 ms (m) | ease-in-out (e) | cyan #94E4FB flash during activation |
| `hero-shrink` | ≈350 ms to 90 % (m) | spring ω 20, ζ 1.4 (m) | previous hero deactivation ×0.64–0.77 |
| `press-warm` | 50 ms in, ~100 ms hold (m) | step-ish (e) | Generate label → #F1E6BC |
| `pill-widen` | ≈270 ms + overshoot (m) | cubic-bezier(.7,0,.15,1.05) over 450 ms (m) | Generate → Generating width ×1.8 |
| `fill-sweep` | 470 ms total: 167 in, ~120 hold, 180 out (m) | ease-out in, ease-in out (e) | blue/cyan wipe L→R, drain L→R |
| `rim-comet` | 1100 ms / rev (e) | linear (e) | Generating glow ring, clockwise |
| `avatar-step` | 300 ms period, 60 ms fades (m) | ease-out (e) | 3-slot carousel |
| `caret-blink` | 600 ms period, ~90 ms on (m) | steps(1) (m) | Ask anything caret |
| `loader-arc-shrink` | ~20°/s (m) | linear (e) | expressive loader |
| `defocus-out` | 233 ms (m) | linear (m) | blur 0 → 16 px + brightness 1 → 0 |
| `spark-toss` | 450 ms up + 450 ms down (m) | out-expo up / in-cubic down (e) | spark rise/fall, ×2 scale, 230° CW spin |

---

## 8. Design principles observed
1. **Hero-by-light, not by layout**: the camera hops to a component, which then "lights up" (scale ×1.5, flash, bottom-lit gradient) while the rest stays at rest. Emphasis comes from light and scale, not from repositioning the UI.
2. **One accent hue on black**: the whole dark cloud uses one blue ramp (navy #1C2D73 → primary #3866E7 → hero #73AEF6/cyan) plus neutral greys. Colour variety is saved for the bubble grid and the spark.
3. **Shape vocabulary over icon vocabulary**: circles, wide/tall stadiums, rounded tiles and a squircle morph carry the M3 Expressive feel. The same glyph appears in several shapes.
4. **Tonal "on" colours**: icon and text ink are always tinted toward their container's hue (dark olive on lime, pale blue on navy). Never pure black; pure white only on hero or primary surfaces.
5. **Spring-driven, damped motion**: the camera and heroes use critically/over-damped springs (no bounce). Overshoot appears only in small morph details (pill widen +3–5 %).
6. **Additive light events**: the flash, rim comet, hero flash and spark bloom are all additive or screen light, never opaque overlays.
7. **Ripple / wave choreography**: big grids animate as a travelling wave (anticipation, pop, settle) instead of all at once.
8. **Cut on action + match position**: cuts land mid-motion and keep the focal object at frame centre.
9. **Depth without 3D chrome**: 3–4 parallax layers and slight depth darkening; no shadows, no bevels. Surfaces are flat fills.
10. **Generous radii, tight internal radii**: grouped items (list, slider, segmented) use large outer and small inner corners with 2–5 px gaps.
11. **Defocus as punctuation**: a scene ends by blurring and darkening while a single bright element carries the eye into the next shot.

## 9. Proposed components
| name | purpose |
|---|---|
| `bubble-grid` | Staggered rainbow grid of circular AI-action buttons with a diagonal pop/ripple wave. |
| `ai-action-bubble` | Circular icon button with a sparkle badge, flat → gradient "energised" state and a squircle pop. |
| `component-cloud` | Black stage of floating components on parallax depth layers with a spring camera that hops between heroes. |
| `hero-focus` | Behaviour: scale ×1.5, cyan flash, bottom-lit blue gradient; the inverse for deactivation. |
| `fab-sparkle` | Large circular FAB with a 4-point star glyph and hero gradient. |
| `mic-stadium` | Wide stadium voice button with hero state. |
| `list-group-expressive` | Stacked rows with large outer, small inner radii and a 2 px gap; leading icon, label, trailing arrow. |
| `assist-chip` | Pill chip with leading filled icon, neutral or primary tone. |
| `input-chip-file` | File chip with doc icon, truncated name and circular close button. |
| `icon-button-shapes` | Circle / wide stadium / tall stadium / rounded tile icon buttons in navy, primary and neutral tones. |
| `button-tonal-pill` | Large neutral pill button with warm press state. |
| `generating-pill` | Loading pill: fill sweep on enter, rotating glow-rim comet, avatar carousel. |
| `glow-rim` | Reusable masked conic/dash comet border with blur bloom. |
| `avatar-carousel` | 3-slot overlapping avatar stack, left-insert every 300 ms. |
| `slider-expressive` | Split-track slider with bar handle and inset end icon. |
| `segmented-button-group` | Connected rounded buttons with check on the selected item. |
| `toggle-labeled` | Switch with check thumb and inline label. |
| `loader-expressive` | Thick-stroke circular progress with detached track capsule. |
| `prompt-field` | Large rounded dark input with dim placeholder and blinking caret. |
| `glass-tile` | Translucent tile with specular edge highlight. |
| `additive-flash` | Full-frame additive colour flash that decays linearly (cut sweetener). |
| `defocus-transition` | Blur 0 → 16 px + fade to black over ~240 ms. |
| `spark-toss` | 4-point gradient star thrown through the frame with spin, scale and bloom (neutral palette). |

## 10. Reference images (work/s03-component-cloud/ref/)
- `01_grid_wave_f030_t9.783.png`: bubble grid mid-wave (squircle pops at top-left, flat circles at right).
- `02_grid_rest_f080_t10.617.png`: grid at rest after the wave (geometry and gradient reference).
- `03_cloud_blue_flash_f086_t10.717.png`: first cloud frame with the additive blue flash and the widest framing (most components visible).
- `04_cloud_settled_fab_hero_f130_t11.450.png`: settled after the dolly-in; FAB hero; reference coordinates for §3.
- `06_generate_to_generating_morph_sheet.png`: 14 crops, frames 204–262, of the Generate → Generating morph.
- `07_generating_pill_f262_2x.png`: steady-state Generating pill, 2× upscale.
- `08_blurout_and_sparkle_entry_sheet.png`: frames 270–284, brightness ×2.5, defocus and spark entry.
- `09_sparkle_apex_f306_3x.png`: spark at apex, 3× upscale (tip colours, valley shape, bloom).

Scratch scripts used for the measurements live in `work/s03-component-cloud/scripts/` (diff.py, track.py, fit.py, inv.py, rim.py, wave.py).
