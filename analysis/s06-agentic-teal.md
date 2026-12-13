# s06-agentic-teal: analysis for rebuilding the segment (21.50-27.70 s)

Source: `source/sizzle.mp4`, 1920x1080, 60 fps. All coordinates are at 1920x1080 scale. Global frame index is `n = round(t*60)`. The local frame `f60_k` in `work/s06-agentic-teal/` is global `n = 1277 + k`.
Tags: **(m)** means measured with code (pixel sampling, profiles, fits). **(e)** means estimated, by eye or inferred.

Measured boundaries: the segment starts with a hard cut at **21.400 s (n=1284)**. The previous frame (21.383 s) still shows the blue packing-list mosaic. The segment ends at **27.783 s (n=1667)**. At 27.800 s (n=1668) a hard cut goes to a white search homepage (next segment). (m)

## Reference frames (saved)

| file | t | used for |
|---|---|---|
| `work/s06-agentic-teal/ref/a_blob_ghost_f072.png` | 22.483 | pill blob, cyan sheen, ghost smear |
| `work/s06-agentic-teal/ref/b_dot_stack_f104.png` | 23.017 | dot column, activation lens |
| `work/s06-agentic-teal/ref/c_phone_dock_f175.png` | 24.200 | device frame, dock, prompt pill, halftone |
| `work/s06-agentic-teal/ref/d_task_notification_f222.png` | 24.983 | agent task card anatomy |
| `work/s06-agentic-teal/ref/e_watch_reply_f228.png` | 25.083 | watch, bubble, typography |
| `work/s06-agentic-teal/ref/e_watch_chip_f256.png` | 25.550 | watch action chip, reply buttons |
| `work/s06-agentic-teal/ref/f_crafting_cookie_f262.png` | 25.650 | mosaic close-up, cookie shape, counter |
| `work/s06-agentic-teal/ref/g_phone_row_f360.png` | 27.283 | 5-phone row, clover, chat + keyboard |

Working montages (jpg, same folder): `m_a.jpg`, `m_b.jpg`, `m_c.jpg`, `m_bar.jpg`, `m_d.jpg`, `m_e.jpg`, `m_morph.jpg`, `m_pct.jpg`, `m_pct2.jpg`.

---

## 1. Shot list

| # | t0-t1 (s) | frames n | content | in / out |
|---|---|---|---|---|
| S1 | 21.400-22.483 | 1284-1349 | Pill-blob genesis on a flat teal-black field | hard cut in; hard cut out |
| S2 | 22.500-23.567 | 1350-1414 | Vertical dot column, camera dive, activation lens turns dots into cyan pills | hard cut; out is a match cut on motion (pill to prompt bar) |
| S3 | 23.583-24.500 | 1415-1470 | Phone bottom: glowing wallpaper, 4 dock discs, "Ask Gemini" prompt pill grows in, frame slides down | hard cut out |
| S4 | 24.517-25.050 | 1471-1503 | Floating agent task card, slow push-in, split progress advancing | hard cut out |
| S5 | 25.067-25.600 | 1504-1536 | Round watch zooms out while content scrolls; action chip settles at centre | hard cut out |
| S6 | 25.617-26.683 | 1537-1601 | Phone mosaic close-up pulling back; "Crafting your itinerary... 14->31%"; cookie -> rounded square -> pebble morph | hard cut |
| S7 | 26.700-27.783 | 1602-1667 | Row of 5 phones settling; "44->57%"; pebble -> clover, slow spin; chat + keyboard, home + task card | hard cut to white |

Every shot boundary is a hard cut, and the cut lands mid-motion. The incoming shot already moves at speed and decays (exponential ease-out). Velocity direction carries across: S2 dives downward, then S3 slides down. (m)

---

## 2. Elements

### 2.1 S1 field (background)
- Flat `#000E0F` (m). It drifts slightly: `#010D0D` at 21.45 s, `#021212` at 21.95 s, `#000E0F` at 22.45 s (m). An 8x contrast stretch shows no halftone, grid or vignette, only codec banding (m).
- Recipe: `background:#000E0F`.

### 2.2 S1 liquid pill blob
**Anatomy.** One stadium shape, always centred at (960,540) (m: centroid stays within 2 px over 66 frames). It has:
- a mint body,
- a cyan inner sheen that hugs one end cap,
- from 22.05 s, a blurred cyan "ghost" copy that smears to the right.

**Geometry (bbox at 50 % luminance, m).**

| t (s) | w x h |
|---|---|
| 21.400 | 220 x 220 (circle) |
| 21.450 | 392 x 274 |
| 21.517 | 576 x 316 |
| 21.583 | 646 x 320 |
| 21.700 | 688 x 322 |
| 21.800 | 716 x 334 |
| 21.950 | 962 x 450 (peak) |
| 22.083 | 871 x 409 (trough) |
| 22.483 | 940 x 441 |

Corner radius = h/2 throughout, so the shape is always a true stadium (m). Size animates as width and height, not as a uniform scale, because the aspect ratio changes 1.0 -> 2.0 -> 2.13.

**Colour (m).**
- Body `#10C9A0`.
- Sheen `#12DDE2`, falling off over ~120 px inward from the cap.
- Ghost `#11DCE3` core. Its outer falloff passes `#085C62` at mid-ramp.

**Effects.**
- The sheen moves around the shape:
  - left cap: 21.50-21.80 s
  - upper-left: 21.92 s
  - right cap: from 22.15 s
  This reads like a light source sweeping around the blob (m, visual + samples).
- Ghost smear: the right-edge luminance ramp past the sharp edge is 0 px at 22.05 s, ~60 px at 22.22 s, ~80 px at 22.35 s and ~95 px at 22.48 s (m). The ghost also bulges ~20 px past the top and bottom edges on the right half (m, f72 column at x=1380). It is a horizontally blurred copy, Gaussian ~14 px (e). The ghost is the anticipation for the next shot.

**Motion.**

| move | duration | easing | value |
|---|---|---|---|
| Width stretch 220->692 | 333 ms | `cubic-bezier(0.20,0.10,0.05,1.00)` | fit rms 0.009 (m) |
| Height 220->320 | 167 ms | `cubic-bezier(0.35,0.05,0.10,1.00)` | (m) |
| Creep 692->716 w | 100 ms | linear | (m) |
| Pulse 716->962 w | 150 ms | ease-in, then spring | overshoot 10 %, peak->trough 133 ms (m) |
| Spring parameters | - | k≈550, c≈13, m=1 | (e, from overshoot and half-period) |
| Final creep 871->940 w | 400 ms | linear | (m) |

**Recipe.**
```css
@property --sx { syntax:'<percentage>'; inherits:false; initial-value:0%; }
.blob{position:absolute;left:50%;top:50%;translate:-50% -50%;border-radius:9999px;
  background:radial-gradient(120px 100% at var(--sx) 50%,#12DDE2,rgba(18,221,226,0) 100%),#10C9A0;
  animation:blob 1083ms linear both, sheen 400ms 400ms ease-in-out both;}
.blob::after{content:"";position:absolute;inset:-2% -1%;border-radius:inherit;background:#12E3EA;
  filter:blur(14px);z-index:-1;opacity:0;animation:ghost 430ms 650ms linear both;}
@keyframes blob{0%{width:220px;height:220px}
  30.7%{width:692px;height:322px;animation-timing-function:linear}
  36.9%{width:716px;height:334px;animation-timing-function:cubic-bezier(.4,0,1,1)}
  50.8%{width:962px;height:450px;animation-timing-function:cubic-bezier(.3,0,.3,1)}
  63%{width:871px;height:409px;animation-timing-function:linear}
  100%{width:940px;height:441px}}
@keyframes sheen{to{--sx:100%}}
@keyframes ghost{to{opacity:.9;transform:translateX(60px) scaleY(1.05)}}
```
**Neutral variant.** None needed. The shape is generic.

### 2.3 S2 activation-lens dot column
**Anatomy.** One column of discs at x=960. Disc size grows geometrically upward, with a per-step size ratio of ~1.15 going up (m) and a spacing ratio of ~1.07 (m). Gap/height grows from 1.6 at the top to 3.2 at the bottom (m).

A fixed band in screen space, the "activation lens", reshapes every disc that passes through it:
- it stretches the disc horizontally to aspect up to **2.12** (m),
- it tints the disc mint -> cyan.

Above and below the band, discs go back to mint circles. Element tracking confirms this: element 10 goes from aspect 2.11 / blue channel 248 to aspect 1.55 / blue 193 as it leaves the band downward (m).

**At 22.500 s (m):** 15 elements from the top:
- circles 66, 56, 48, 40, 38, 30, 27, 23 px,
- pills 35x21, 40x19, 30x15, 23x16,
- circles 14, 11.

**Lens band profile (m, aspect vs screen y).**
- 22.50-22.78 s: rises 660->840, peak 2.08 at y 840-900, falls back to 1.2 by y 1050.
- 22.78-23.10 s: plateau at y 660-960.
- 23.10-23.33 s: ramp starts at y≈120 and saturates at y≥650.
- Final frames: saturated from y≈650 to the bottom edge.

**Camera (m: least-squares fit of scale about (960,540) plus translateY, per frame, residual ~0.5 px).**

| t | scale/frame | translateY/frame |
|---|---|---|
| 22.517 | 1.020 | -1 |
| 22.55 | 1.0575 (max) | -5 |
| 22.70 | 1.030 | +1 |
| 22.85 | 1.0175 | +6 |
| 23.00 | 1.0125 | +12 |
| 23.20 | 1.010 | +24 |
| 23.30 | 1.005 | +33 |
| 23.45 | 1.0075 | +56 |
| 23.567 | 1.005 | +101 |

Cumulative zoom is ~2.9x. The pattern is an exponential-decay zoom with a downward pan that accelerates like an ease-in whip. The pan carries straight into S3's downward slide.

**Colour (m).**
- Inactive `#10C9A0`.
- Mid `#10D2B8` / `#10DBD8`.
- Active `#12E8FA` (peak `#13E9FB`).
- Background `#000E0F`.
- No glow, no blur.

**Recipe.** Use Canvas 2D:
- Discs `h_i = h0*1.15^i`, positions by cumulative gaps.
- Apply the per-frame camera table (or `scale(t)=exp(∫rate)` and `ty(t)` as an ease-in curve).
- For each disc, compute `w = smoothstep(c-hw, c-hw*0.4, y) * (1 - smoothstep(c+hw*0.4, c+hw, y))`. Animate the band centre c 860 -> 760 and the half-width hw 110 -> 600 over the shot.
- Draw `roundRect(x-W/2, y-h/2, W=h*(1+1.12*w), h, h/2)` with fill `mix(#10C9A0,#12E8FA,w)`.

**Neutral variant.** Generic.

### 2.4 S3 device frame (phone bottom) with glowing wallpaper
**Geometry at 24.20 s (m).**
- Outer frame left edge x=413, bottom y=848.
- Screen x 444-1476 (1032 wide), bottom y=815.
- Bezel 30-32 px.
- Screen corner circle fit **R=144**. The tangent point is ~131 px above the bottom, which suggests a continuous squircle corner (e).
- Outer corner **R=171**.
- Home indicator: y 772-781 (10 px tall, m), ~270 px wide and centred (e), radius 5.

**Colour (m).**
- Bezel `#000503`.
- Outer rim, 1-2 px: `#1D473D`.
- Screen inner edge highlight: `#6DBAB2` (sides), `#98E7E4` (bottom).
- Wallpaper columns:
  - x=960: `#000204` (y10) -> `#021214` (y210) -> `#032B34` (y460) -> `#123F36` (under bar) -> `#7BCCC6` (y790)
  - x=1400: `#041411` -> `#145E51` (y250) -> `#27887D` (y490) -> `#43948F` (y670) -> `#77CFC8` (y790)
  - x=500: `#000A09` -> `#33726A` (y430) -> `#63ACA8` (y670) -> `#74BFBB` (y730)

The glow is asymmetric: the right side is greener and brighter higher up.

**Effects.**
- Fine halftone dots inside the screen at both bottom corners (pitch ~4-5 px, e).
- Faint teal haze on the outer frame sides near the top of frame (e).

**Motion.** Screen bottom over time (m):

| t | 23.583 | 23.65 | 23.733 | 23.817 | 23.95 | 24.15 | 24.45 |
|---|---|---|---|---|---|---|---|
| y | 690 | 737 | 763 | 780 | 798 | 813 | 821 |

That is 131 px of exponential decay with tau ≈ 200 ms and an initial speed of 18 px/frame. CSS approximation: `cubic-bezier(0.15,0.75,0.25,1)` over 900 ms (e).

**Recipe.** See JSON `s3-device-frame`. In short:
- Frame: `border-radius:171px; background:#000503; box-shadow:0 0 0 1.5px #1D473D`.
- Screen: inset 31 px, radius 144. Stack three radial gradients (bottom-centre `#7BCCC6`, right-mid `#27887D`, left-low `#63ACA8`) over `linear-gradient(#000204,#032B34 60%,#123F36)`.
- Screen box-shadow: `inset 0 0 0 2px #6DBAB2, inset 0 -40px 60px -20px #98E7E4`.

**Neutral variant.** Generic device. Do not reproduce a specific phone's camera bar or logos.

### 2.5 S3 dock icon discs (TRADEMARK: Phone, Messages, Chrome, Camera glyphs)
- 4 discs, **d=151** (m: x 523-673, 764-914, 1006-1155, 1247-1397).
- Centres x = 598 / 839 / 1081 / 1322, **pitch 241** (m), y=398 at 24.20 s.
- Disc colour: vertical gradient `#329C85` -> `#3BAE93` (m). Glyph `#0F3E36` (m), ~70 px (e).
- Themed monochrome icon style: flat, no shadow.
- Neutral variant: generic Material Symbols (call, chat_bubble, public, photo_camera). The Chrome ring glyph must become a plain globe.

### 2.6 S3 prompt pill (TRADEMARK copy "Ask Gemini")
**Geometry at 24.20 s.**
- Bounds x 545-1375 (**w 830**, m at 50 % edge), bottom 715 (m), height ~190 (e), centre y 620.
- Edges are feathered by a Gaussian of ~20-25 px rather than stroked (m: 40-50 px soft ramps).
- Contents (m):
  - plus: 47x47 at (640,618), ~3 px stroke
  - placeholder: x 715-964, cap height 36 px, so **~50 px Google Sans Regular**
  - mic glyph: 38x49 at (1157,618) on a soft radial disc ~120 px wide centred (1158,628), with a crisp lower edge
  - waveform: 3 round-capped bars at x 1263/1278/1294 (pitch 15.5), heights 26/44/14, width ~3

**Colour (m).**
- Fill `#042921` (translucent dark).
- Placeholder `#9DB9B3` (cores `#99B4AF`-`#A3C2BC`).
- Plus `#BEE2DA`, mic glyph `#B6F0E3`, mic disc core `#2B826F`.

**Motion (m: glyph span between plus and waveform).**

| t | 23.583 | 23.600 | 23.617 | 23.633 | 23.65 | 23.733 | 23.817 | 23.95 | 24.20 |
|---|---|---|---|---|---|---|---|---|---|
| span (px) | 291 | 423 | 530 | 590* | 532 | 612 | 640 | 669 | 679 |

(*detector noise.) This is a scale of **0.43 -> 1.0**: a fast pop to ~0.78 within ~67 ms, then a long ease-out to ~24.2 s. Content contrast rises from 33 % to 100 % by 23.70 s (m). During the pop the pill shows a lighter glassy top rim and blurred contents (m, `m_bar.jpg`).

**Neutral variant.** Placeholder "Ask anything". Keep the generic plus / mic / waveform glyphs.

### 2.7 Halftone flow field (S3-S5 background; finer variant on card and screen edges)
- Lattice from autocorrelation (m): vertical period **16 px**; rows offset 8 px with a horizontal period of **~19 px** (vectors (±9.5, 8)).
- Dots up to ~6 px (e). Peak colour `#2A5B56` (m, top-2 % average `#224946`) on `#02090C`.
- The lattice is bent in long waves of ~300-500 px (e).
- Dot size is modulated into diagonal ribbons that hug the frame edges and fade behind the hero object.
- A finer pitch (~4 px) appears on the task-card bottom rim, the watch chip rim and the phone screen corners (e).
- Recipe: shader with `q = p + 12*vec2(sin(p.y/180+.3t), cos(p.x/220+.25t))`; intensity `I = smoothstep(.35,.9, fbm(q/420+.03t)) * edgeMask`; dot radius `3.2*I`, alpha `I`.

### 2.8 S4 agent task card (TRADEMARK: Gemini spark badge, Expedia badge and name)
**Geometry at 24.983 s, scale 1.0 (m).**
- Card ≈ x 548-1372 (w ~824), y ~320-745 (h ~425), measured from the rim glow. Corner radius ~64 (e).
- App badge: white circle d=85 at (629,421).
- Brand badge: yellow circle d=68 at (1282,421).
- Text column starts at x=709. Title baseline 410; body baselines 458 and 501 (line height 43).
- **Split progress:** thin elapsed line x 590-988, 3-4 px tall (y 579-582); gap 27 px; thick remaining bar x 1015-1334, 13 px tall (y 574-587), full radius.
- Buttons: "Stop task" x 587-941 and "View progress" x 977-1333, y 624-709 (h 85, radius 42.5), gap 36, outline ~1.5 px.

**Colour (m).**
- Fill `#121E1A` / `#13211F`, lifting to `#366A67` in a radial bloom under the buttons.
- Side rim glow peaks at `#223F3B` ~8 px inside the edge.
- Bottom light line `#73DAD5` (y≈742), with halftone dots spilling ~40 px below.
- Title `#DEF1EC`, body `#D9EAE6`.
- Button label `#5BC3AC`; outline ≈ `#3E5A57`.
- Progress thin `#435D5B` -> `#5E7C79`; thick `#849290`.
- Expedia navy `#1B1F3B`. Yellow is only sampled at AA edges (true colour ~`#FEDB00`, e).

**Typography.**

| text | style | measured | estimated size |
|---|---|---|---|
| "Preparing your trip in Expedia" | Google Sans Medium 500 | cap 21 | 29 px |
| "Searching for snowshoe guides" / "in Fairbanks..." | Google Sans Text Regular | cap ~22 | 30 px / 43 |
| "Stop task" / "View progress" | Google Sans Medium-SemiBold | cap 21-22 | 30 px |

**Motion.**
- Push-in about ≈(960,560): scale 0.80 at 24.55 s, 0.86 at 24.62, 0.93 at 24.75, 0.976 at 24.88, 1.00 at 24.98 (m). Ease-out ≈ `cubic-bezier(0.25,0.6,0.4,1)` (e).
- The progress split moves **linearly**, card-relative x 67 -> 441 in 0.5 s (≈750 px/s, m). The thin elapsed part grows; the thick remaining bar shrinks from its left end, and its right end stays fixed.

**Recipe.**
```css
.task-card{width:824px;padding:58px 38px 36px;border-radius:64px;position:relative;
 background:radial-gradient(70% 55% at 55% 100%,#366A67,rgba(54,106,103,0) 70%),#121E1A;
 box-shadow:inset 0 0 0 1px rgba(80,140,130,.25),inset 0 0 22px 6px rgba(34,63,59,.9),
   0 2px 0 #73DAD5,0 10px 40px -10px rgba(115,218,213,.45);}
.task-card::after{content:"";position:absolute;inset:auto 0 -40px 0;height:130px;border-radius:inherit;
 background:radial-gradient(circle,#5FCFC4 .8px,transparent 1.4px) 0 0/4px 4px;
 -webkit-mask:linear-gradient(to top,#000 20%,transparent 75%);}
.progress{display:flex;align-items:center;gap:27px;margin:62px 0 38px}
.progress .done{height:3px;border-radius:2px;background:linear-gradient(90deg,#435D5B,#5E7C79);flex:var(--p)}
.progress .rest{height:13px;border-radius:7px;background:#849290;flex:calc(1 - var(--p))}
.actions{display:grid;grid-template-columns:1fr 1fr;gap:36px}
.actions button{height:85px;border-radius:43px;border:1.5px solid rgba(110,150,145,.35);background:none;
 font:500 30px 'Google Sans';color:#5BC3AC}
```
**Neutral variant.**
- Badge: a generic monochrome sparkle or asterisk on white.
- Brand badge: a neutral monogram circle.
- Copy: "Preparing your trip" / "Searching for local guides...".

### 2.9 S5 round watch display
- Centre (961,537). Diameter **638 -> 621 -> 597 -> 579 -> 564 -> 548 -> 534 -> 523** at 25.067 / .10 / .167 / .233 / .30 / .40 / .50 / .60 s (m). Exponential ease-out, tau ≈ 200 ms; the shot cuts in mid-flight.
- No bezel. Rim is 1-2 px `#245349` (m).
- Surface `#000C0A` at the centre, lightening to `#0B201D`-`#112825` near the edge (m).
- Dim curved time "11:23AM" at the top: `#164138`, ~18 px (m bbox).
- Scroll indicator on the right edge: thumb ~10x30 px at x≈1210-1220, plus faint track arcs (m approx).
- Content scroll: the sparkle centroid relative to the watch centre goes 0.339·d -> 0.0025·d (m). It is exponential, tau ≈ 150 ms; easing fit `cubic-bezier(0.05,0.05,0.25,1)` over 533 ms, starting mid-flight.

### 2.10 S5 incoming bubble
- At 25.083 s (d=629), measured: x 677-1211 (534 wide), y 347-609 (262 tall). Fill `#0F2A25`. Radius ~50 (e).
- Text "Awesome. I called / and made us a / reservation. I'll see / you then!": Google Sans Text Regular, cap 33 px, so **~46 px**; line pitch 52; colour `#DEFDF7` (m).
- Sender "Kim": cap 28, so ~38 px, `#D4EDE7` (m).

### 2.11 S5 watch action chip (TRADEMARK-adjacent: Gemini-style 4-point sparkle)
- At 25.55 s (d=528), measured: x 719-1198 (479 wide), y ≈455-631 (~176 tall). Radius ~80 (e).
- Interior `#010C0D` (m).
- Rim light: top `#122626`, bottom `#649793`, with a halftone glint band along the bottom; lit from below (m).
- Sparkle: 4-point star with concave sides, 45 px tall at d=629, colour `#9DD0C5` (m).
- Title "Add flight to / Fairbanks (FAI)": Medium, cap 32, ~44 px, pitch 51, `#E0FAF6`. Subtitle "Sun 11:30AM": `#B3E2D9` (m).
- Recipe: `border-radius:80px; background:#010C0D; box-shadow:inset 0 -3px 0 #649793, inset 0 -18px 28px -12px rgba(100,151,147,.55), inset 0 2px 0 #122626;` plus a halftone strip masked to the bottom 25 %.
- Neutral variant: replace the sparkle with a generic glyph (6-point asterisk or rounded plus); generic destination copy.

### 2.12 S5 reply buttons
- 3 discs ~115 px at x 835 / 960 / 1085, y≈729, clipped by the display circle (m approx).
- Fill `#1D4E46`. Glyphs (emoji, mic, keyboard) `#3FA08C`-`#397269`.
- They rise in with the scroll.

### 2.13 S6 phone mosaic (close-up)
- Layout: centre column phone plus side columns of two stacked phones.
- Centre screen width at y=540 (m): 824 (25.617) -> 782 (25.683) -> 746 (25.817) -> 719 (26.017) -> 702 (26.217) -> 682 (26.483) -> 666 (26.683). That is a 0.81x pull-back, ease-out into a constant drift of ~1.2 px/frame.
- Screen bg `#0E251F` (top) / `#122D26`; gutters `#04090C` (m).
- Side phones:
  - **TL:** dock discs plus a "running" prompt pill with status "...mating task..." (Estimating task...) and a glowing square stop button.
  - **TR:** home screen with full-colour white-disc brand icons and a dark search pill with a "G" (TRADEMARK).
  - **BL:** status bar (signal / wifi / battery), punch-hole camera.
  - **BR:** "9:30", back arrow, photo avatar, "[contact name]" (real-looking person; neutralise).

### 2.14 "Crafting your itinerary..." + percent counter
- **S6** (m):
  - Title cap 43-45, so **~60 px** Medium, line pitch 76, colour `#BFD8D2` (dimmer in the close-up).
  - Percent digit cap 29, so ~40 px Regular, `#9CB1AC`, at y 390-429.
- **S7** (m):
  - Title cap 26, so ~36 px, `#D6F1EA`.
  - Percent cap 17, so ~24 px.
- **Counter cadence (m, read every 3 frames):**
  - S6: 14 % at 25.617 -> 31 % at 26.683, i.e. **+1 every ~62 ms** (≈16 %/s).
  - S7: 44 % at 26.75 -> 57 % at 27.75, i.e. **+1 every ~77 ms** (≈13 %/s).
  - Digits swap instantly (no roll). Digits are proportional, with slight positive tracking ("14 %" shows a visible gap before "%").

### 2.15 Morphing glossy loader shape
Measured with a polar boundary profile plus FFT harmonics (m).

| time (s) | form | harmonics | mean r (px) |
|---|---|---|---|
| 25.617-25.717 | **10-lobe cookie** (scalloped) | a10 = 7 px (≈4.6 %) | 151-162 |
| 25.717-25.817 | morph (6 frames) with ~+40° spin and slight motion blur | a10 7 -> 0, a4 0 -> 15.5 | 151 -> 166 |
| 25.82-26.58 | **rounded square** idling | a4 15 (≈9.5 %), a8 1.5 | 166 -> 149 (camera) |
| 26.583-26.683 | morph to **pebble / oval** | a4 15 -> 4, a2 0 -> 10 | 149 -> 126 |
| 26.70-26.80 (S7) | oval -> **4-leaf clover** | a4 -> 13.3-14 (≈15 %), a8 ≈2 | 94-97 |
| 26.95-27.75 | clover idle | - | 95 -> 89 |

Idle rotation: square ~26°/s (28° -> 44°); clover ~20°/s (-18° -> -1.7°) (m).

**Fill (m, radial samples at 0 / .4 / .6 / .85 / .95 r):**
- `#24F2D0` -> `#22E8C8` -> `#21DDBA` -> `#1BBE9F` on the lower side (`#20D4B1` on the upper side).
- Bright rim `#20DEB9`-`#26E6CA` in the last ~5 %.

This reads as a glossy gum-drop: a lit centre, a darker lower body and a rim light. A faint dotted halo sits just outside the lit edge (S6).

**Recipe.**
- Build an SVG path from the polar function `r(θ)=R(1+a2·cos2(θ-φ)+a4·cos4(θ-φ)+a8·cos8(θ-φ)+a10·cos10(θ-φ))`.
- Keyframes:
  - cookie {a10:.046}
  - square {a4:.095, a8:.01}
  - pebble {a2:.08, a4:.03}
  - clover {a4:.15, a8:.02}
- Interpolate the coefficients over 100 ms ease-in-out while φ += 40°; when idle, φ += 20-26°/s.
- Fill: `radialGradient` (cx 50 %, cy 45 %) with stops 0 `#24F2D0`, .45 `#22E8C8`, .7 `#21D9B6`, .92 `#1BC09F`, 1 `#26E6CA`. Add `drop-shadow(0 0 18px rgba(36,242,208,.25))`.
- The shapes match the Material 3 Expressive shape set (Cookie, Square, Pill/Oval, 4-leaf Clover); the geometry is generic.

### 2.16 S7 five-phone row
- Centre phone (m): outer 466x1002 (x 726-1192, y 38-1040); screen 434x974 (x 743-1177, y 51-1025); bezel ~16. Outer radius ~70, screen radius ~56 (e).
- Pitch 520, gap ~58 (m). 1 px teal rim on every frame.
- Camera: centre screen width 514 (26.70) -> 467 (26.80) -> 451 (26.90) -> 444 (27.00) -> 436 (27.30) -> 433 (27.50) (m). A decelerating pull-back, then near-static.
- Phones, left to right:
  1. partial chat + keyboard
  2. home: status bar "9:30" + dark pill with white sparkle (agent-running chip), mini task card (≈0.44 scale), 4 mint dock discs, search pill with G / mic / lens
  3. centre: back arrow, title, percent, clover, outlined "Add now" pill (x≈898-1020, y≈835-892, label cap 13, ~18 px, `#D0EAE4`)
  4. chat thread
  5. partial: assistant text "I'm on it. I'll ... ready for yo... can close th...", a "Work..." row and a "+ As..." prompt bar

### 2.17 S7 chat thread + keyboard (TRADEMARK-adjacent: real-person avatar, "RCS Message")
- Header: back arrow, 40 px photo avatar, "[contact name]" (cap 19, ~26 px, `#CBE9E2`), call / video / more icons.
- Incoming bubbles `#0B332A` with text `#A1BFB7` (~24 px):
  - "Packing! How cold will it be?"
  - "Brrr want to shop for gear together?"
- Outgoing bubble `#12C49D`-`#0ECEA5`, x 1282-1683, y≈397-483, radius ~28, dark teal text: "Pack base layers and your heavy coat for sure. / Seems like the lights peak at 2AM".
- Compose pill `#032119` with (+) and "RCS Message" (`#8CA7A0`). Send disc d≈60, `#12D3A8`, at (1658,597).
- Keyboard: bg `#04221A`-`#0E382E`, key caps ~`#2B6D5C`, glyphs `#B1F0E1` (cap ~21 px). Rows at y 724 / 792 / 860 / 927. Glowing teal line on the panel's top edge.
- Neutral variant: initials avatar, generic name, "Message" placeholder.

---

## 3. Design principles observed
1. **One hue family.** Everything lives on a dark teal-black ground (`#000E0F` / `#04090C`). Light comes from mint `#10C9A0`, its glossy brighter cousin `#24F2D0`, and an electric cyan `#12E8FA` that marks "active". The only colour exceptions are deliberate brand badges in S4 and S6 TR.
2. **Activation = stretch + cyan.** A circle means idle; a horizontally stretched cyan pill means working. The dot column states this rule abstractly, and the prompt pill, chip and progress bars repeat it in UI.
3. **UI is lit, not drawn.** Edges are rendered with inner rim light, bottom-edge light lines and feathered glows, not strokes. Glass cards are lit from below, often with a halftone sparkle on the lit edge.
4. **Halftone as atmosphere.** A warped, staggered dot lattice carries energy into the empty background and the lit edges. It never sits behind the focal object.
5. **Cut on motion, decay on arrival.** Every shot starts mid-movement at high velocity and settles with exponential ease-out (tau 150-200 ms). Motion direction carries across cuts: the S2 dive becomes the S3 slide.
6. **Slow camera breathing.** Within a shot the camera keeps a slow push-in or pull-back (0.8-1.25x per second at first, then ~0.1 %/frame), so nothing is fully static.
7. **Continuous progress signals.** Linear progress split, a stepped % counter (62-77 ms per tick) and an idling morph shape show an agent working without a spinner.
8. **Shape morph as status.** Organic Material-3-Expressive-like shapes (cookie, rounded square, pebble, clover) morph quickly (100 ms) and idle slowly (20-26°/s).
9. **Large, calm type.** Google Sans Medium titles, Regular body, generous line height (1.45). Secondary text is teal-grey `#9CB1AC`; actions are teal `#5BC3AC`.
10. **Scale ladder across devices.** The same components (prompt pill, task card, chip) appear on phone, watch and mosaic. Device frames are minimal black bodies with a 1 px teal rim.

## 4. Proposed components

| name | purpose |
|---|---|
| `liquid-pill-blob` | Hero mint stadium born from a dot: stretches, spring-pulses, sheen sweep, cyan ghost smear |
| `activation-lens-column` | Geometric dot column with a screen-space lens band that turns dots into cyan pills (thinking state) |
| `halftone-flow-field` | Warped staggered dot lattice background (16 px / ~19 px pitch) with edge ribbons |
| `device-frame-glow` | Black device frame, 1 px teal rim, teal inner-glow wallpaper, home indicator |
| `dock-icon-disc` | 151 px mint disc with dark glyph, 241 px pitch row |
| `prompt-pill` | Feather-edged dark pill: plus, placeholder, mic glow disc, 3-bar waveform; idle and running states |
| `mic-glow-button` | Soft radial teal disc behind a line mic glyph |
| `agent-task-card` | Dark glass task notification: badge, title, status, split progress, two outlined pill actions, lit bottom edge |
| `split-progress` | Thin elapsed line + 27 px gap + thick rounded remaining bar; linear advance |
| `outlined-pill-button` | Full-radius low-contrast outline button with teal medium label |
| `round-watch-display` | Bezel-less circular display with teal rim, masked scrolling content, edge scroll indicator |
| `watch-action-chip` | Rounded chip with sparkle glyph, 2-line title, teal subtitle, bottom rim light + halftone |
| `morph-shape-loader` | Glossy radial-gradient shape morphing cookie / square / pebble / clover, idle spin |
| `progress-counter-label` | "NN% complete" stepping +1 every 62-77 ms, hard swaps |
| `phone-mosaic` | Grid/row of devices with gutters and slow pull-back camera |
| `chat-thread-teal` | Incoming dark and outgoing mint bubbles, compose pill, round send button |
| `keyboard-teal` | Dark teal soft keyboard with lighter caps and a glowing top edge |
| `status-bar-agent-chip` | Status bar with a small dark pill holding an "agent running" glyph |

## 5. Trademark summary
Flagged and described faithfully, but they must not be reproduced in the public rebuild:
- the Gemini 4-colour spark (S4 badge, S7 status chip; the mono 4-point sparkle on the watch chip is closely associated),
- "Gemini" in the "Ask Gemini" placeholder,
- the Expedia name and yellow arrow badge,
- the Chrome glyph and full-colour Phone / Messages / Chrome icons,
- the Google "G" in the search pill,
- the "RCS Message" placeholder,
- a real-person photo avatar with the named contact.

Neutral replacements are listed per element above and in the JSON (`neutral_variant`).
