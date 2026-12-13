# s08 - Visual search and voice (window 31.00-42.00 s)

Source: `source/sizzle.mp4` (1920x1080, 60 fps). All pixel values are at 1920x1080 frame scale unless marked `dp`.
60 fps frames for this window: `work/s08-visual-and-voice/f60/g_NNNN.jpg`, where frame NNNN is t = NNNN/60 s (g_1860 = 31.000 s).
Tags: **(m)** = measured with code on the frames, **(e)** = estimated or eyeballed.

Device scale: every phone in this window is the same light-shell handset model shown at a different zoom. To convert to device units, the report gives a `px/dp` factor per shot, derived from screen width / 412 dp (e).

General observation **(m)**: many moves were rendered at 30 fps inside the 60 fps master. Frame-diff values alternate high/low, for example at 34.13-35.0, 35.0-35.6 and 36.4-36.8 s. Rebuilds can run at 60 fps. The 30 fps steps are an artefact, not a design intent.

---

## 1. Shot list

| # | t0-t1 (s) | frames | description |
|---|---|---|---|
| S1 | 30.917-31.383 | 1855-1883 | **Aurora photo card** on white. Enters with a 3-frame blur crossfade from the previous segment's voice pill. A 3D rotateY tilt settles to flat while the card shrinks; its corner radius morphs 96 px -> 0. It becomes the post image of the next shot (match cut on motion). |
| S2 | 31.400-31.900 | 1884-1914 | **Phone, social post + circle-to-search overlay**. A white comet head with a lavender->blue trail draws a ~300 deg CCW ellipse around the aurora. The phone keeps pulling back (ease-out). |
| S3 | 31.917-32.933 | 1915-1976 | **Visual-search result**: content scrolls up, a bottom sheet rises, and the selection becomes four white corner brackets with a soft spectrum glow. The sheet holds the "Add to search" field, tabs, an AI-overview header and body, a link chip and an image strip. Slow camera drift. |
| S4 | 32.950-34.100 | 1977-2046 | **Call controls**: close-up of the phone's lower half, rotateX tilt settling. The bottom aura shifts purple -> pink (32.95-33.33). At 33.38-33.60 the screen crossfades to a dark aurora-forest photo with a red under-glow. Three white pill buttons (Mute / Video / Transcript). |
| S5 | 34.117-34.983 | 2047-2099 | **Mail app**: push-in zoom. The "Ask ..." search field container-transforms into the full-screen Live surface (34.20-34.48). A mint/sky gradient fills the screen, then the shot dips to white (34.75-34.98). |
| S6 | 35.000-36.150 | 2100-2169 | **Fade-in from white** of a full phone in a 3D tilt (rotateY) that settles flat. The Live screen's lavender aura retreats to the bottom. The greeting starts its word-by-word blur reveal inside the phone. |
| S7 | 36.167-37.183 | 2170-2231 | **Full-frame greeting**, a zoom-through continuation: "Hi Jordan, / start talking to Gmail", the quoted suggestion and "... Listening". Word-stagger blur reveal; ink shifts blue -> black. Lavender blobs drift and fade. |
| S8 | 37.200-38.850 | 2232-2331 | **Phone bottom close-up**: a right-aligned transcript bubble breaks out past the device edge and types "What date is my flight to Fairbanks?" word by word. Mic + close circular buttons sit on a periwinkle aura with a white centre glow. Slow push-in. |
| S9 | 38.867-39.967 | 2332-2398 | **Blur dissolve**: the phone blurs away into a #EAF3FC field and the bubble resolves into a status pill. "Reviewing your request." becomes "Scanning your inbox." with a gradient sweep and a dot counter. The pill blurs out. |
| S10 | 39.983-42.067 | 2399-2524 | **Answer**: the phone resolves from blur. A left-aligned answer bubble with a sparkle chip types "Your trip is set for March 15 to 22.". At 40.95 a sources card enters and pushes the bubble up 130 px. Lavender aura. Hard cut at 42.083 to the next segment (green speech-bubble icon). |

---

## 2. Elements

### E01 Aurora photo card (S1) - 3D tilt settle + radius morph
- **Anatomy**: a single photo card on a pure white canvas (#FFFFFF (m)), no border and no visible shadow (m: the background next to the card stays #FFFFFF).
- **Geometry (m)**: bbox at 30.933: x 711-1266, y 35-1045 (555x1010, perspective-skewed). At 31.250: 639-1283 x 129-950 (644x821). At 31.383: 719-1200 x 235-845 (481x610). Aspect when flat ~0.79 (about 4:5).
- **Perspective (m)**: height of the left column vs the right column goes 871/1009 (0.863) at 30.933, 0.917 at 31.000, 0.952 at 31.067, 0.973 at 31.133, 0.994 at 31.267, and 1.0 at 31.333. The right edge is nearer the camera. This corresponds to rotateY of about -19 deg -> 0 with perspective of about 1500 px (e). The un-tilt completes in about 420 ms (m).
- **Corner radius (m, circle fit)**: 96 px at w 640 (15% of width) through 31.267. Then 67 px at 31.333, 37 px at 31.367, 0 at 31.383. The radius collapses during the last 120 ms so the card matches the square post image in S2.
- **Scale (m)**: height 1010 -> 821 (31.25, decelerating), then accelerating 813 -> 610 over 31.267-31.383. The shrink is one continuous ease-in-out that crosses the cut. S2 then decelerates: phone height 1079 -> 958 over 31.40-31.90.
- **Entry (m)**: frames 1855-1857 show the previous voice-input pill blurring (sigma about 8-10 px (e)) while the card fades in at about 40-60% opacity. A 50 ms blur crossfade.
- **Recipe**: a `<figure class="tilt-card">` with `border-radius:96px` (relative: `15cqw`) and `transform: perspective(1500px) rotateY(-19deg) scale(1.22)` -> `rotateY(0) scale(1)` over 420 ms, `cubic-bezier(0.2,0,0,1)` (e). Then animate `scale` 1 -> 0.75 and `border-radius` 96 -> 0 over 140 ms, `cubic-bezier(0.4,0,1,1)` (accelerate), and cut on the last frame to the next shot with the image at the same rect (shared-element match cut).
- **Neutral variant**: any landscape or night-sky photo. The technique is generic (no trademark).

### E02 Device frame (all phone shots)
- **Shell (m)**: light cool-grey bezel, about #E6EAEE-#EDF2F6 (samples #EBEAF0 at 31.9, #E3EAED at 33.9, #EDF2F6 at 38.3). Bezel thickness about 3% of outer width: 13 px at w 440, 21-24 px at w 855-880. Outer aspect 440x958 = 0.459 (m).
- **Radii (m, circle fit at 41.83, outer w 855)**: screen corner 71 px, outer corner 90 px. As fractions of outer width: screen r = 8.3%, outer r = 10.5%, bezel 2.5%. In dp (1.97 px/dp): screen 36 dp, outer 45 dp, bezel 11 dp.
- **Status bar (m, at 34.82, 2.81 px/dp)**: "9:30" text height 29 px (about 14 sp, weight 500 (e)), colour #000. Punch-hole camera: black circle 79 px (28 dp), centred. Signal + wifi + battery cluster 212x36 px, black.
- **Home indicator (m)**: 212x6 px at 1.97 px/dp (108x3 dp), #1E1F20, fully rounded, 26 px above the screen bottom.
- **Edge fade masks (m)**: in S8/S10 the frame top fades the device to white over y 0 -> about 280 px (the bezel goes #FFFFFF at y0 to #EFF4F7 at y280). In S5 the bottom fades to white over the last about 25% of the frame. These are linear alpha masks, not blur.
- **Camera drift (m)**: after each entrance the device keeps a slow linear zoom. Examples: -2.9%/s scale in S2/S3 (h 954 -> 928 over 0.9 s), +2.1%/s in S8 (w 866 -> 890 over 0.8 s).
- **Recipe**: `.device{aspect-ratio:0.459; border-radius:10.5cqw; padding:2.6cqw; background:#ECF1F5}` and `.screen{border-radius:8.3cqw; overflow:hidden}`. Add a status bar row (time left, pill cluster right, 6.8%-wide black dot centred) and a home bar (25% width, 0.7% height, #1E1F20). Use `mask-image:linear-gradient(to bottom, transparent 0, #000 26%)` for the frame-edge fade.
- **Neutral variant**: already generic. Do not copy any OEM camera or button details.

### E03 Social post screen (S2, under the overlay)
- **Content (m, transcribed)**: header "<- Posts" (back arrow + label). Author row: round avatar, "selenzeynep_" with a blue verified badge, "Oct 20, 2026", and a kebab menu. A full-bleed square photo. An action row: heart, comment "2", repost, send, and a bookmark on the right. "Liked by **holograham123** and others", then "**selenzeynep_** Chasing the light ✨".
- **Geometry (m, at 31.90, 1.0 px/dp)**: photo y about 250-810 (560 px tall) inside a 414 px screen. Text about 13-14 px (e). Icons about 22-24 px stroke outline (e).
- **Treatment (m)**: the whole UI is under a grey-teal scrim. The white areas read #D3DCD8 instead of #FFF, about 15-20% black plus a slight cyan tint (e).
- **Neutral variant**: a generic photo-post card. Handle, avatar and copy are already fictional, but rename them in the rebuild and avoid any real social app's icon set.

### E04 Circle-to-search style overlay (S2-S3) - TRADEMARK ELEMENTS
- **Top bar (m)**: a translucent grey band over the app bar, a white "Google" wordmark centred (about 26 px cap (e)), a left close "x" in a dark translucent circle (about 37-40 px, black at 35% (e)), and a right "⋮" in the same circle.
- **Bottom tray (m, at 31.90, 1.0 px/dp)**: frosted outer tray, about 368x68 px, fully rounded, white at about 70% (e). Inside it, a white pill about 252x48 holding the **4-colour G logo** (TM) at left and a mic glyph at right, plus two separate 48 px white circles holding a music note and a translate glyph.
- **Trademark**: the "Google" wordmark and the G logo are trademarks. **Neutral variant**: replace the wordmark with a generic product name in the UI sans (white, 600 weight). Replace the G with a neutral monochrome lens or sparkle glyph. Keep the tray-with-nested-pills pattern (`.tray{padding:10px;border-radius:999px;background:rgb(255 255 255/.7);backdrop-filter:blur(16px)}`).

### E05 Comet circling stroke (S2) - signature effect
- **Anatomy**: an opaque near-white head disc plus a stroked path trailing behind it, drawn counter-clockwise around the subject.
- **Path (m)**: an ellipse fitted to the final stroke at 31.90: centre (932, 422), semi-axes 153 x 110 px, major axis rotated about 33 deg. The stroke starts at the lower-right (about (985,565)) and runs up, over the top, down the left and along the bottom. It ends near the bottom centre (936,534): about 300 deg, 833 px of arc length.
- **Head (m)**: disc diameter about 52x48 px at rest (screen 414 px wide, so about 12.5% of screen width), colour #F8F8FA, a 1-3 px pale-cyan rim (#DEF5FF), no wide glow. At speed it stretches along the motion direction (80x57 px at 31.50): directional motion blur.
- **Trail colour (m)**: the last about 90 deg behind the head is lavender #A0A0F8 (samples #9F9FF9-#A8A5F8). It transitions to blue #3388DC (samples #2F86DC-#3591DC); the oldest segment is #3370C8. Gradient length along the path is about 120 deg (e).
- **Trail width (m)**: the core is about 8 px at the tail. Near the head it is about 10-12 px with a soft edge: total visible about 14 px, gaussian about 2 px. At the moment of drawing, the first 100 px near the head is a wider blurred smear (about 25 px, sigma about 6 (e)). It reads as a glow that collapses into a crisp line.
- **Progress curve (m, arc-length fraction vs time from the cut)**: 0.19 @17 ms, 0.44 @117, 0.65 @200, 0.82 @300, 0.93 @400, 1.0 @517. Least-squares fit: duration **550 ms**, starting about 50 ms before the cut, easing **cubic-bezier(0.30, 0.40, 0.40, 0.80)** (m-fit; reads as a soft ease-out).
- **Recipe (SVG)**: `<path id=loop d="(ellipse arc, 300deg)">` stroked twice. (1) A blurred underlay: `stroke-width:14; filter:blur(3px); opacity:.6`. (2) A crisp line: `stroke-width:8; stroke-linecap:round`. Colour comes from a `<linearGradient gradientUnits=userSpaceOnUse>` aligned with the path tangent, or (better) segment the path into about 24 sub-paths, each with a colour interpolated from #3370C8 -> #3388DC -> #A0A0F8 by arc position. Animate `stroke-dashoffset` from L to 0 with the easing above. Place the head on the path with `offset-path: path(...)`, `offset-distance` 0 -> 100% on the same easing, a 52 px circle, `background:#F8F8FA`. While speed > 0.6 px/ms, add a scale stretch along the tangent (`scaleX:1.5`) and a 2 px blur. The circle stays on screen after completion; it is replaced by E06 on the next cut.
- **Neutral variant**: generic (no trademark). The same comet can circle any subject.

### E06 Selection brackets with spectrum glow (S3)
- **Geometry (m, at 32.83)**: selection rect x 836-1082, y 279-491 (246x212 px). Corner radius about 28 px (m from 3x crop). White bracket strokes about 5 px wide with round caps. Each bracket is the corner arc plus about 10-15 px of straight run on each side, so the total arm is about 35 px (e).
- **Inside vs outside**: the inside shows the photo un-dimmed. Outside is darkened, about 30% black (e).
- **Spectrum glow (m)**: a soft halo just outside the rect, colour varying by angle: red/orange at top-right (#62523F, blended over dark), yellow on the right (#676A22), green at bottom-right (#198756), blue on the left and bottom-left (#1F5F95). Falloff (m, right side): peak at the edge, about 50% by +12 px, about 10% by +32 px. Additive or screen-like over the dark photo.
- **Motion (m)**: brackets appear at 32.08 (frame 1925), already at full size, about 150 ms after the cut, and settle by about 32.13. The glow intensifies over 31.92-32.33.
- **Recipe**: a `div.sel` with 4 SVG corner paths (`stroke:#fff; stroke-width:5; stroke-linecap:round`). Glow layer: `.sel::before{inset:-24px; border-radius:52px; background:conic-gradient(from 200deg, <blue> 0 25%, <green> , <yellow>, <red>, <blue>); filter:blur(14px); opacity:.55; mix-blend-mode:screen; mask: rect hole}`. Darken the outside with `box-shadow:0 0 0 100vmax rgb(0 0 0/.3)` on the selection rect.
- **Trademark**: the four-hue blue/green/yellow/red ring is strongly brand-associated. **Neutral variant**: use a non-brand spectrum (for example violet #8B7CF6 -> cyan #3CC7E8 -> lime #9BE15D -> amber #F6B44B) or a single-hue glow.

### E07 Result bottom sheet (S3)
- **Geometry (m, at 32.83, 1.0 px/dp)**: the sheet top rises 687 -> 598 px. The top corners are about 28 px radius (e). Drag handle about 32x4 px, #C4C7C5 (e), 10 px below the top. Contents, top to bottom:
  1. Field "Add to search" (placeholder, grey #5F6368 (e)): a fully rounded pill about 320x48 px, fill #F0F2F5 (e), with a mic glyph at its right end. Next to it, a separate 48 px circle with a translate glyph.
  2. Tabs: "AI Mode", "**All**" (active, with a 2 px underline in ink), "Exact matches", "Visual matches", "Abou(t)" (clipped). About 13 px text, #444746 (e).
  3. Header row: a blue 4-point sparkle (TM-adjacent) + "AI Overview" (14 px, 500 (e)), favicon stack and kebab on the right.
  4. Body (m, transcribed): "This image shows **a person** standing on a lakeshore under a vibrant green **aurora borealis**, captured at Birch Lake in Harding-Birch Lakes, Alaska". About 15 px, line-height about 22 px, colour #1F1F1F, bold runs at 600 (e).
  5. Link chip: a small 24x18 px pill with a link glyph, fill #E8EEF8 (e).
  6. Image strip: full-width image with 16 px radius (e), clipped by the screen bottom.
- **Motion (m)**: sheet rise over **450 ms**, fitted **cubic-bezier(0.10, 0.10, 0.00, 1.00)**, starting about 33 ms before the cut (it enters mid-motion). The underlying photo scrolls up in sync. Body text fades in over 31.933-32.067 (darkest-pixel luminance 231 -> 97, about 130 ms), linear.
- **Recipe**: `.sheet{border-radius:28px 28px 0 0; background:#fff; transform:translateY(90px)}` -> `translateY(0)` over 450 ms with `cubic-bezier(.1,.1,0,1)`. Children fade `opacity 0 -> 1` over 130 ms with a 17 ms delay.
- **Trademark**: "AI Overview", "AI Mode" and the blue Gemini-style sparkle are product names or marks. **Neutral variant**: "Smart summary" with a generic 4-point star in a neutral accent.

### E08 Call control pill buttons (S4)
- **Geometry (m, at 33.25, 2.46 px/dp)**: three stadium buttons, each 191-192 x 138 px (78x56 dp), radius 69 px (full), x = 657-847, 864-1055 and 1071-1262 (gap 17 px = 7 dp). Top edge y 633.
- **Fill (m)**: top #F6FAFD, middle #F6F5FB, bottom about 15% tinted #EDC2E6. This reads as a white surface whose alpha falls from about 100% to about 80% at the bottom (or a translucent bottom inner shade), letting the pink aura through.
- **Icons (m)**: outlined icons, colour #1F1F1F (e; sampled AA core about #0C0C0C). Glyph bounds: mic 32x44, videocam 47x37, transcript (lined doc) 42x42 px. That is a 24 dp icon drawn at about 28 dp (e).
- **Labels (m)**: "Mute", "Video", "Transcript", white, cap height 19 px -> about 26 px font (about 11 sp), weight 400 (e). Cap top sits 37 px (15 dp) below the button bottom. Centred under each button.
- **Recipe**: `.callbtn{width:78dp;height:56dp;border-radius:999px;background:linear-gradient(#F6FAFD 0 70%, rgb(246 245 251/.78) 100%);display:grid;place-items:center} .callbtn+label{margin-top:15dp;font:400 11sp/1 var(--sans);color:#fff}`.
- **Neutral variant**: generic.

### E09 Call aura gradient (S4) - animated hue shift + photo crossfade
- **Layout (m)**: the screen top is near-white (#F6F9FE). A blurred blob field occupies the lower about 40% of the screen and is densest at the very bottom.
- **Colour over time (m)**, samples low-left / low-centre / low-right / bottom-left:
  - 32.950: #BC80E2 / #C98EE3 / #DBBDF2 / #B573DF (purple-lilac)
  - 33.083: #E46DB5 / #D671B1 / #D596CF / #D26FCA
  - 33.167: #EB68A7 / #D76EA1 / #D491C7 / #DD73BF (magenta-pink)
  - 33.333: #EC6996 / #DC6591 / #E096C5 / #DA83B2 (coral pink)
  - The hue shift purple -> coral takes about 380 ms, linear-ish.
- **Crossfade (m)**: 33.383 -> 33.600 (13 frames, 217 ms). A dark photo of a forest under a green/blue aurora fades in over the gradient. The bottom glow persists as deep red (#C8333B centre, #AB2F2F left, #82252A right): the aura is kept under the photo, multiply-like.
- **Device tilt (m)**: width at y60 vs y540 goes 1119/1198 (0.934) at 32.95, 0.989 at 33.32 and 1.0 at 33.58. Bottom edge nearer. About +10 deg -> 0 rotateX over about 650 ms, with scale 1198 -> 1061 (ease-out, main move done by 33.3), then a drift of about -2%/s.
- **Recipe**: 4-5 absolutely positioned radial-gradient blobs (`radial-gradient(closest-side, var(--c) 0, transparent 100%)`, 60-80% of screen width, `filter:blur(40px)`), anchored at the bottom with a white top. Animate `--c` via `@property` colour interpolation over 380 ms. For the photo state, stack `<img>` above with `opacity 0 -> 1` over 220 ms and the gradient layer below set to `mix-blend-mode:multiply` (the red persists).
- **Neutral variant**: generic.

### E10 Mail inbox (S5) - TRADEMARK: Gmail M icon (S10), "Gmail" name
- **Geometry (m, at 34.117, 2.2 px/dp)**: app background #E1EAF3. Surfaces (search pill, message card) #F6FAFD.
  - Top bar: hamburger (3 lines, #444746), **Ask field** pill x 628-1172 (about 544x120 px; 247x55 dp, radius full) with placeholder "Ask Gmail" (cap height 22 px -> about 14-15 sp, #484B4D) and a trailing "voice-wave + sparkle" glyph. Then a separate dark 4-point sparkle button (#444746) and a 48 dp round avatar.
  - Section label "Inbox" (23 px tall, #444D52, about 14 sp, 500 (e)).
  - Message card: top-rounded about 28 dp radius (e), fill #F6FAFD. Avatar 48 dp round photo. "**Annie Bee**" (cap 27 px -> about 16 sp, 600, #232427) with count "2" in regular grey. "Now" (500, #25292C) with an unread dot (#185BB9 measured; probably #0B57D0 (e)). Subject "**Trip to Alaska** ⛺" (600, #2D3132). Snippet "Woohoo! Helen sent a helpful pdf in case a..." (400, #5F6368-like, measured #696C6E with AA). A star outline at right.
  - Attachment chip: outlined pill x 658-1041, y 823-888 (383x65 px, about 174x30 dp), 1 dp outline #8E9293, with a red PDF badge and "Trip to Alaska.pdf" (grey #8A8D8E, slightly blurred because depth of field already softens the lower rows).
  - Below: a second message row heavily blurred (gaussian about 6-10 px (e)) and fading to white.
- **Motion (m)**: push-in zoom, phone width 986 -> 1188 by 34.45, then drift to 1228 at 34.98. Fitted **cubic-bezier(0.30,0.30,0.00,0.90), 700 ms**, starting about 100 ms before the cut. A slight rotateX keeps the bottom nearer (width 950@y350 -> 999@y700).
- **Trademark**: the "Gmail" product name and the M logo. **Neutral variant**: "Ask Mail" / "Ask your inbox" with a generic envelope icon. Senders and subjects are fictional and can stay.

### E11 Search-field container transform -> Live surface (S5)
- **Measured bounds (m, column x=1000 and row y=470)**: the pill bottom stays at 508 until 34.20, then grows 513 (34.217), 527 (34.25), 555 (34.283), 603 (34.317), 679 (34.35), 896 (34.367). Width grows from 632-1100 to 552-1235 (34.367), 536-1259 (34.40), then to full screen by about 34.483. Height leads width (vertical-first stagger). Corner radius stays about 60 px (full pill radius of the field) until the surface meets the screen corners.
- **Content (m)**: the placeholder fades out by 34.40. The surface colour turns from #F6FAFD into the mint/sky gradient at 34.417. A centred "Live" label fades in 34.43-34.58, reaching full ink by about 34.73.
- **Timing**: about **283 ms** total (34.200-34.483), accelerating then decelerating. Use the M3 emphasized curve (e): `cubic-bezier(0.3,0,0.8,0.15)` for the first 40%, then `cubic-bezier(0.05,0.7,0.1,1)`.
- **Recipe**: FLIP the pill element into the screen rect. Animate `height` first (0-60% of the time), `width`/`left` from 20% to 100%. Crossfade the surface background from `#F6FAFD` to the E12 gradient between 50% and 70%. Fade the placeholder out in the first 30%; fade the "Live" label in over 50-100%.
- **Neutral variant**: generic.

### E12 Live surface gradient + "Live" header (S5-S6)
- **Colours (m, at 34.733)**: upper-left mint #D8FCFA / #D3F1FB, upper-right light sky #CCE4FA, mid #CFE6F8, then fading to white over the bottom 25% (#F9FDFE at the bottom). At 34.98 the whole surface is washing to white (#E5F1FA top, #FEFEFE bottom): the dip-to-white.
- **In S6 (m)**: lavender occupies the lower 70% at 35.17 (#B2BEF5-#CBCEF9, with a white bloom top-left #FDFCFF). It retreats to the bottom 30% by 35.67 (#A3AFF4 at the bottom right). By 36.08 it is sky blue at the bottom-left (#C0E2FD) and lavender at the bottom-right (#CED2FB) with a white centre.
- **Header (m, at 34.82, 2.81 px/dp)**: "Live", cap height 32 px -> about 45 px (16 sp), weight 500 (e), colour #1F1F1F (darkest #162228). Glyph to its left: a voice-wave (3 bars) with a small 4-point sparkle at the top-right, 41x47 px. Gap about 19 px. Centred, 120 px below the status bar.
- **Recipe**: `background: radial-gradient(60% 45% at 15% 20%, #DDFBF9, transparent 70%), radial-gradient(70% 55% at 85% 35%, #CBE3FA, transparent 75%), radial-gradient(90% 60% at 60% 100%, #BFC6F7, transparent 70%), #F7FBFE;`. Animate the blob centres slowly (8-12 s loops (e)). For the retreat in S6, translate the lavender blob down by 40% of the screen height over 900 ms (ease-out).
- **Trademark**: "Live" next to the wave-sparkle glyph is a product mode label. **Neutral variant**: "Voice" with a 3-bar wave glyph without the sparkle.

### E13 Dip-to-white + tilted device entrance (S5->S6)
- **Out (m)**: 34.733-34.983 the surface brightens (frame mean 242.6 -> 247.6), then a hard cut to an almost-white frame (mean 254.5).
- **In (m)**: 35.000-35.167 a ghost of the new phone fades in (mean 254.5 -> 249.6, about 170 ms). The phone starts at rotateY with the right edge nearer: left/right edge heights 978/1056 (0.926) at 35.17, 0.957 at 35.33, 0.98 at 35.53, 0.996 at 35.73, 1.0 at 35.93. It settles over about **900 ms** with scale 1079+ -> 937 px tall. It ends at w 431 x h 937, centred at (960, 543).
- **Recipe**: `@keyframes settle{from{transform:perspective(1600px) rotateY(-16deg) scale(1.15);opacity:0} 18%{opacity:1} to{transform:none}}` over 900 ms with `cubic-bezier(0.2,0,0,1)` (e).
- **Neutral variant**: generic.

### E14 Greeting headline with word-stagger blur reveal (S6-S7)
- **Copy (m)**: "Hi Jordan," / "start talking to Gmail" (2 lines, centred). Below it: "“What can Gemini do in Gmail?”" (curly quotes). Below that: a 3-dot glyph + "Listening".
- **Type (m, full-frame state at 37.183)**:
  - Headline: cap height (H) 48 px, x-height 36 px -> about **67 px** Google Sans (e: cap ratio 0.716), weight 400. Line pitch (baseline to baseline) 90 px = 1.34. Line 1 x 813-1112, line 2 x 641-1280. Centre x about 961.
  - Word gaps (m): about 18-23 px.
  - Quote: cap 26 px -> about 36 px, weight 400, colour **#404444** at rest (from #A5A6A9 while fading). Baseline 103 px below the headline baseline.
  - "Listening": cap 23 px -> about 32 px, colour #3F4344, preceded by 3 dots (about 6 px each, 9 px pitch) and a 21 px gap. Baseline 121 px below the quote baseline.
  - In device units (2.44 px/dp, zoom of the phone screen): headline about 28 sp, quote about 15 sp, listening about 13 sp.
- **Word reveal (m)**: per-word sharpness reaches half-max at Hi 36.47, Jordan 36.50, start 36.60, talking 36.63, to 36.70, Gmail 36.75, quote line 36.80, Listening 36.87. Stagger about **50 ms per word**, about 70-100 ms between lines. Each word goes from blur (about 10 px gaussian (e)) at opacity about 0.3 to sharp over about **350 ms** (ease-out). The reveal began inside the phone at about 35.9 (S6) and continues across the cut into the full-frame version (a zoom-through match cut at 36.167; the text scales about 2.48x).
- **Ink colour shift (m, darkest core of the headline)**: #A8BAF0 (36.22) -> #778FE0 (36.32) -> **#4767CC** (36.47, peak saturation) -> #324C8C (36.62) -> #1E3354 (36.82) -> #0A1827 (36.97) -> **#000000** (37.07). A blue-to-ink shift over about 600 ms, after the words resolve.
- **Drift (m)**: text block top y 403 -> 375 over 36.22-37.18 (slow ease-out rise of 28 px).
- **Recipe**: split into `<span class=w>` per word. `@keyframes wordIn{from{filter:blur(10px);opacity:.25}to{filter:blur(0);opacity:1}}` over 350 ms with `cubic-bezier(.2,0,0,1)`, `animation-delay: calc(var(--i)*50ms)`. Headline colour: `@property --ink` animates `#4767CC -> #1F1F1F` (or #000) over 600 ms, starting 300 ms after the first word. The quote and Listening reuse the word animation as whole lines. Listening dots: three 6 px circles with opacity pulsing 0.3 -> 1 in a 600 ms loop, staggered 150 ms (e).
- **Trademark**: "Gmail" and "Gemini" are product names. **Neutral variant**: "Hi Jordan, / start talking to your inbox" and "“What can I ask about my mail?”".

### E15 Full-frame aura backdrop (S7)
- **Colour (m)**: at 36.43 the bottom-right corner is #BEC6F7, the bottom edge #CAD2F7-#DDE1FA, the left #F2F5FE, the top #FEFEFE. At 36.92 a sky-blue patch appears bottom-left (#D1E6FB) while the right weakens (#DDE2FB). At 37.17 it has almost faded to white (#EEF7FE / #F2F5FE corners).
- **Recipe**: 2 large blurred radial blobs (lavender #BEC6F7 at the bottom-right, sky #D1E6FB at the bottom-left), `filter:blur(80px)`, animated position and opacity (lavender 1 -> 0 over 36.4-37.2; sky 0 -> 0.8 -> 0). Base #FFFFFF.
- **Neutral variant**: generic.

### E16 Transcript bubble, right-aligned, breaks out of the device (S8)
- **Geometry (m, at 38.333, 2.01 px/dp)**: bubble x 883-1479, y 393-494 (596x101 px, about 297x50 dp). It extends about 104 px past the device's right outer edge (1400): it is deliberately not clipped by the phone. Corner radius about 28 px (14 dp; measured 16-34 px depending on corner, so treat as 28). Fill #FFFFFF.
- **Shadow (m)**: very soft and wide. Below the bubble is #F2F7FD (about 6% blue-grey) out to about 80 px. To the right, #F6FAFD fading to #FFF by about +80 px. Recipe `box-shadow:0 10px 48px rgb(70 100 170/.10)` (e).
- **Text (m)**: "What date is my flight to Fairbanks?". Cap (W) 24 px -> about 34 px (16 sp), weight 400, colour **#0B0B0B** (near black). Left padding 36 px, right padding about 41 px, vertically centred.
- **Alignment**: right-anchored. New words appear at the end and the bubble grows leftward (the right edge stays at about 1472-1479 px while the left edge jumps).
- **Typing cadence (m, first frame each word is visible)**: "What date" (37.200, shot start), "is" 37.350, "my" 37.467, "flight" 37.617, "to" 37.800, "Fairbanks" 37.933, "?" 38.100. Intervals 150 / 117 / 150 / 183 / 133 / 167 ms (mean **150 ms**). Words pop in with **no fade or blur** and the bubble width **snaps** in one frame.
- **Recipe**: `.bubble{position:absolute;right:calc(device-right - 104px);padding:0 20dp 0 18dp;height:50dp;border-radius:14dp;background:#fff;font:400 16sp/50dp var(--sans-text);box-shadow:...}`. Append words with `setTimeout` at intervals from the list above (or 150 ms ± 30 ms jitter).
- **Neutral variant**: generic (fictional travel question).

### E17 Voice controls: mic + close circular buttons (S8, S10)
- **Geometry (m, at 41.833, 1.97 px/dp)**: two circles of 124-126 px (63-64 dp), centres about 880 and 1039, y centre about 775 (S10) / 782 (S8). Gap 33-34 px (17 dp). Fill #F5F8FD. A very faint shadow is suggested by the light ring around the circles (e).
- **Icons (m)**: mic glyph 26x37 px, colour #44474A (grey). Close X about 32x32 px, colour red **#9F232B** (measured AA core; likely #B3261E M3 error (e)), stroke about 4 px.
- **Recipe**: `.vbtn{width:64dp;aspect-ratio:1;border-radius:50%;background:#F5F8FD;box-shadow:0 2px 12px rgb(80 100 160/.08)}`.
- **Neutral variant**: generic.

### E18 Screen aura with centre spotlight (S8, S10)
- **S8 colours (m, at 38.333)**: bottom and sides periwinkle **#A8BDFC / #AAC0FA / #A5BFFA**. A white spotlight in the centre forms a soft V or funnel from the bubble down to the buttons (#EAF3FD at 700 px, #F3F8FD at 550 px). The top 40% is white. Earlier, at 37.23, the hue is more sky (#AAC9FC / #B6CDFC).
- **S10 colours (m, at 41.833)**: lavender **#B9BAFB / #BDBFFB / #B6B9FC** at the bottom and sides, with a white centre glow (#EDEDFE at 700 px) behind the buttons and the card.
- **Hue drift**: sky (37.2) -> periwinkle (38.3) -> lavender (41.8). This continuous slow hue rotation is part of the "AI energy" language (e).
- **Recipe**: `background: radial-gradient(38% 30% at 50% 62%, #fff 0, rgb(255 255 255/0) 100%), linear-gradient(to bottom, #fff 0 35%, var(--aura) 85%)`, with side blobs `radial-gradient(50% 60% at 0% 80%, var(--aura), transparent)` and the same on the right. `--aura` animates `#AAC9FC -> #A8BDFC -> #B9BAFB` over several seconds.
- **Neutral variant**: generic.

### E19 Blur-dissolve transition (S8 -> S9)
- **Measured (m)**: at 38.867 the phone starts blurring (edge sigma about 11 px at 38.88, about 19 px at 38.92, more than 25 px at 39.07) while fading to the field colour #EAF3FC. The bubble transforms into the status pill in place, moving to the centre. The pill's own edge sigma is about 15 px at 38.933, 5.9 at 38.950, 3.9 at 38.967, 1.6 at 39.033 and 0 by 39.17. The pill resolves in about **100 ms**. The blurred phone ghost is gone by about 39.25.
- **Recipe**: the outgoing layer animates `filter:blur(0 -> 30px); opacity 1 -> 0` over 380 ms, `cubic-bezier(.3,0,.8,.15)`. The incoming pill animates `filter:blur(16px -> 0); opacity 0 -> 1; scale(1.04 -> 1)` over 120 ms, starting 60 ms in.
- **Neutral variant**: generic.

### E20 Status pill with gradient-sweep text + dot counter (S9)
- **Geometry (m, at 39.433)**: white pill x 599-1324, y 436-643 (725x207 px), radius 103.5 (full), **no shadow** (flat on #EAF3FC). Icon (magnifier with a 4-point sparkle) is 47 px, starting 79 px from the left edge. The icon-to-text gap is 39 px. Text cap (S) 33-35 px -> about **47 px** font, weight 500 (e). The pill scales slowly down (h 213 -> 204 over 0.5 s, -8%/s drift).
- **Copy (m)**: "Reviewing your request." -> ".." (39.17) -> "..." (39.37); a hard switch to "Scanning your inbox." (39.417) -> ".." (39.63) -> "..." (39.87). Dot interval about **200 ms**; each message holds about **450-520 ms**.
- **Text gradient (m)**: when a message appears the text is graded left-to-right gray -> blue (#424C63 -> #446DCD at 39.433). A gradient band then sweeps right so the colour runs blue (#4364C4 -> #4C7ED0 at 39.467) -> blue -> lavender (#5688DD -> #909CE3 at 39.567) -> all lavender (#959CE0 -> #A5A3E0 at 39.80). The icon takes the same colour. The 3-stop palette is gray #3C4043, blue #4A6FD0 and lavender #A8A6E6. Sweep duration about **400 ms**, ease-out.
- **Exit (m)**: 39.83-39.97, blur sigma 0.8 -> 6.2 px and opacity down to about 40%, then a hard cut.
- **Recipe**: `.status{height:207px;padding:0 120px 0 79px;border-radius:999px;background:#fff;display:flex;gap:39px;align-items:center} .status .t{background:linear-gradient(90deg,#3C4043 0 20%,#4A6FD0 40%,#A8A6E6 60% 100%);background-size:300% 100%;background-clip:text;color:transparent;animation:sweep 400ms cubic-bezier(.2,0,0,1) forwards} @keyframes sweep{from{background-position:0 0}to{background-position:100% 0}}`. Restart the animation on each message swap. Use the icon as an SVG mask with the same gradient. Dots come from a JS counter (1 -> 3 dots, 200 ms).
- **Trademark**: none (the copy is generic). The magnifier-sparkle glyph is a generic "AI search" metaphor; draw your own.

### E21 Answer bubble with sparkle chip (S10)
- **Geometry (m, at 41.833, 1.97 px/dp)**: bubble x 444-999, y 267-366 (555x99 px, about 282x50 dp), left-aligned. It overhangs the device's left edge (533) by 89 px. Radius about 28 px, fill #FFFFFF, the same soft shadow as E16. Text "Your trip is set for March 15 to 22." with cap (Y) 23 px -> about 32 px (16 sp), weight 400, colour #0B0B0B, left padding 38 px.
- **Sparkle chip (m)**: a white circle about 67 px (34 dp) at x 443-510, y 188-253, left-aligned with the bubble, 14 px above it. It holds a 4-point star of 28 px. The star is blue at 40.0 (about #4C8DF6 (e)) and lavender **#949EF6** by 41.8 (m): a colour drift.
- **Typing cadence (m)**: "Your trip is" (39.983) -> "set" 40.000 -> "for" 40.100 -> "March" 40.217 -> "15" 40.333 -> "to" 40.433 -> "22." 40.550. Mean about **110 ms** per word (faster than the user's question). Instant pop, no fade.
- **Entry (m)**: the shot starts blurred (phone edges soft at 39.983) and resolves by 40.10. The phone pulls back from about 1250 to 870 px wide (ease-out, about 300 ms).
- **Trademark**: the 4-point sparkle is closely tied to the Gemini mark. **Neutral variant**: a 6- or 8-point asterisk or a soft dot-cluster glyph in the accent lavender.

### E22 Sources card (S10) - TRADEMARK: Gmail M icon
- **Geometry (m, at 41.833)**: an outer frosted container x about 602-1318, y about 409-660 (716x251 px), fill **#EBEFF8 / #ECF1F7** (translucent white over the lavender), radius about 48 px (e). The header row sits 46 px tall: a link glyph (27 px, #3E4348), "3 sources" (cap 20 px -> about 28 px / 14 sp, weight 500, #181D22), and right-aligned "View All" (cap 21 px, weight 500, blue #3963AA measured with AA; likely #0B57D0 (e)). An inner white card at x 616-1303, y 496-644 (687x148 px) with radius about 40 px (e), inset 14 px from the container. The card holds a red/multicolour **M logo** (TM) about 42 px at left. Title "Booking Confirmation: Your upcom..." (cap 22 px -> about 31 px / 16 sp, weight 500, #181818, single-line ellipsis). Meta "Denali Airways reservations • 11:35 AM" (cap 17 px -> about 24 px / 12 sp, 400, #444746-like).
- **Entry motion (m)**: the container appears at about 40.95 (faint fade-in from blur). The inner card's top edge rises 539 -> 496 px (43 px) over 41.10-41.53 (about 430 ms, ease-out). Content contrast ramps (min luminance 226 -> 23) over 41.10-41.63, so text fades and sharpens over about 500 ms.
- **Layout push (m)**: as the card enters, the answer bubble and chip slide **up 130 px**. The bubble's text top goes 433 -> 303 over 40.917-41.467. Progress is 0.28 at 50 ms, 0.55 at 100, 0.70 at 150, 0.81 at 200, 0.93 at 300 and 0.98 at 400. Fitted **cubic-bezier(0.10,0.20,0.10,1.00), 500 ms**. Practically, use the M3 emphasized-decelerate curve `cubic-bezier(0.05,0.7,0.1,1)`.
- **Recipe**: `.sources{border-radius:24dp;padding:7dp;background:rgb(255 255 255/.62);backdrop-filter:blur(20px) saturate(1.1)} .sources header{display:flex;justify-content:space-between;padding:12dp 14dp} .source-row{border-radius:20dp;background:#fff;padding:14dp 16dp;display:grid;grid-template-columns:24dp 1fr;column-gap:16dp}`. Entry: the container goes `opacity 0 -> 1, blur 8 -> 0` over 150 ms, then the row goes `translateY(22dp) -> 0, opacity 0 -> 1` over 430 ms, `cubic-bezier(.05,.7,.1,1)`.
- **Neutral variant**: replace the M logo with a generic envelope glyph tinted with the accent. "Denali Airways" should not be treated as fictional (it is too close to real air operators' names); the rebuild uses the neutral "Northstar Air" from the copy map (note: a real Canadian carrier is called North Star Air, so an owner may prefer a clearly invented name). "View All" stays.

### E23 Frame-edge fade, depth-of-field blur and scrims (global)
- **Frame-edge fade (m)**: see E02.
- **Depth of field (m)**: S5 shows lower inbox rows blurred (about 6-10 px). S8 and S10 have crisp foregrounds with no DOF.
- **Scrims (m)**: S2 has a grey-teal scrim on the whole app (white becomes #D3DCD8). S3 darkens outside the selection.

### E24 Hand-offs at the window edges
- **In (30.917)**: the voice-input waveform pill blurs out while the aurora card blurs in (3 frames, 50 ms).
- **Out (42.083)**: hard cut from the sources frame to a full-bleed sky-to-green gradient with a white blurred stroke (next segment, s09).

---

## 3. Palette (all measured unless marked)
| name | hex | role |
|---|---|---|
| canvas | #FFFFFF | background of all device shots |
| bezel | #ECF1F5 | device shell (range #E3EAED-#EDF2F6) |
| ink | #0B0B0B | bubble text (rendered near-black) |
| ink-ui | #1F1F1F (e) | UI primary text (measured #181818-#232427) |
| ink-secondary | #444746 (e) | secondary (measured #404444 quote, #3F4344 listening) |
| ink-tertiary | #5F6368 (e) | snippet/placeholder (measured #696C6E with AA) |
| comet-head | #F8F8FA | comet disc |
| comet-lavender | #A0A0F8 | trail near the head |
| comet-blue | #3388DC | trail body |
| comet-tail | #3370C8 | oldest trail |
| call-purple | #B573DF | call aura start |
| call-magenta | #DD73BF | call aura mid |
| call-pink | #EC6996 | call aura end |
| call-lilac-edge | #DBBDF2 | aura edge |
| call-red-glow | #C8333B | under-glow over the photo |
| mail-bg | #E1EAF3 | mail app background |
| surface | #F6FAFD | fields, cards |
| live-mint | #D8FCFA | Live gradient upper-left |
| live-sky | #CCE4FA | Live gradient upper-right |
| aura-sky | #C0E2FD | bottom-left aura |
| aura-periwinkle | #A8BDFC | S8 screen aura |
| aura-lavender | #B9BAFB | S10 screen aura |
| aura-lavender-deep | #BEC6F7 | greeting backdrop corner |
| greeting-blue | #4767CC | headline ink at peak |
| status-field | #EAF3FC | S9 background |
| shimmer-gray | #3C4043 (e) | status text gradient stop 1 (measured #3F4544) |
| shimmer-blue | #4A6FD0 (e) | stop 2 (measured #4364C4-#456ECE) |
| shimmer-lavender | #A8A6E6 (e) | stop 3 (measured #A5A3E3-#A6A4E4) |
| sparkle-lavender | #949EF6 | answer sparkle at rest |
| sources-frost | #EBEFF8 | sources container |
| link-blue | #0B57D0 (e) | "View All" (measured #3963AA with AA) |
| unread-blue | #185BB9 | unread dot |
| danger-red | #B3261E (e) | close X (measured #9F232B) |
| icon-grey | #44474A | mic glyph |
| home-bar | #1E1F20 | gesture bar |

## 4. Motion tokens
| token | duration | easing | used for |
|---|---|---|---|
| settle-tilt | 420-900 ms (m) | cubic-bezier(0.2,0,0,1) (e) | card/phone entrance from rotateY/X (E01, E09, E13) |
| radius-collapse | 120 ms (m) | cubic-bezier(0.4,0,1,1) (e) | card -> post image morph (E01) |
| comet-draw | 550 ms (m) | cubic-bezier(0.30,0.40,0.40,0.80) (m-fit) | circling stroke + head (E05) |
| sheet-rise | 450 ms (m) | cubic-bezier(0.10,0.10,0.00,1.00) (m-fit) | result sheet (E07) |
| content-fade | 130 ms (m) | linear | sheet text fade-in |
| hue-shift | 380 ms (m) | linear (e) | call aura purple->pink (E09) |
| photo-crossfade | 217 ms (m) | ease-in-out (e) | aura -> photo (E09) |
| push-zoom | 700 ms (m) | cubic-bezier(0.30,0.30,0.00,0.90) (m-fit) | camera push-in at the mail cut (E10) |
| container-transform | 283 ms (m) | emphasized (e) | field -> full surface (E11) |
| dip-to-white | 250 + 170 ms (m) | ease-in / ease-out (e) | S5 -> S6 |
| word-blur-reveal | 350 ms, 50 ms stagger (m) | cubic-bezier(0.2,0,0,1) (e) | greeting (E14) |
| ink-shift | 600 ms (m) | ease-in-out (e) | headline blue -> ink (E14) |
| type-word | 150 ms mean user / 110 ms mean AI (m) | step (no tween) | transcript/answer typing (E16, E21) |
| blur-dissolve | 380 ms out, 100-120 ms in (m) | cubic-bezier(0.3,0,0.8,0.15) out (e) | S8 -> S9 (E19) |
| shimmer-sweep | 400 ms (m) | cubic-bezier(0.2,0,0,1) (e) | status text gradient (E20) |
| dot-tick | 200 ms (m) | step | status dots |
| status-hold | 450-520 ms (m) | - | per status message |
| layout-push | 500 ms (m) | cubic-bezier(0.10,0.20,0.10,1.00) (m-fit), close to (0.05,0.7,0.1,1) | bubble pushed up (E22) |
| card-rise | 430 ms, 43 px (m) | cubic-bezier(0.05,0.7,0.1,1) (e) | sources row entrance (E22) |
| camera-drift | continuous (m) | linear, 2-3% scale per s | every device shot after its settle |

## 5. Design principles observed
1. **Every shot is in motion.** Each shot enters mid-move (settle or push) and then keeps a slow linear camera drift. Nothing is ever static.
2. **Hand-offs carry continuity.** The card becomes the post image (shape + radius morph), the field becomes the surface (container transform), the phone screen becomes the frame (zoom-through), and the bubble becomes the status pill (blur dissolve). Hard cuts are rare and land on motion.
3. **Light, airy white canvas with soft aura colour pooled at the bottom of screens.** The palette rotates mint -> sky -> periwinkle -> lavender (cool spectrum). Warm colour (pink/red) appears only for the call moment.
4. **Conversational UI breaks the device frame.** Transcript and answer bubbles overhang the phone edges to bring the dialogue to the viewer.
5. **User speech types in plain; AI output resolves through blur and colour.** User words pop in. AI-voiced states use blur-to-sharp, ink shifts and gradient sweeps.
6. **Two stroke vocabularies**: a crisp 1 dp outline for UI chips, and soft glows (comet trail, spectrum ring) for AI "attention".
7. **Pill geometry everywhere**: fields, buttons, status, chips are all fully rounded. Cards use about 14-24 dp radii; the device uses about 36 dp.
8. **Generous scale for legibility on video.** UI is shown at 2-2.8x device scale. Type stays regular weight (400-500), with near-black ink and grey secondaries.
9. **Timing rhythm**: about 110-150 ms word cadence, 50 ms reveal stagger, about 200 ms ticks, 400-500 ms decelerating layout moves.

## 6. Proposed components
- `tilt-settle-card`: photo or device card that enters from a 3D rotateY/X tilt and settles flat with ease-out.
- `shape-match-cut`: utility that shrinks an element and collapses its radius into a target rect for a match cut.
- `device-frame`: light-shell phone with screen radius, status bar, punch-hole, home bar and edge-fade masks.
- `comet-circle-select`: SVG path draw with a white head and lavender->blue trail that circles a subject.
- `selection-brackets-glow`: four rounded corner brackets with an outer spectrum glow and an outside scrim.
- `result-sheet`: bottom sheet with handle, query field, tabs, summary header, body and media strip; decelerating rise.
- `call-pill-controls`: row of translucent white stadium buttons with labels underneath.
- `aura-gradient-field`: animated blurred radial-blob backdrop (mint/sky/periwinkle/lavender, or warm variant) with hue drift.
- `inbox-row`: mail list item with avatar, sender, count, time, unread dot, subject, snippet, star and attachment chip.
- `field-to-surface-transform`: container transform from a pill search field to a full-screen surface (height-first).
- `mode-header-label`: centred wave-glyph + mode label (for example "Voice").
- `word-blur-reveal`: per-word blur/opacity stagger with an optional ink colour shift.
- `listening-indicator`: three pulsing dots + label.
- `transcript-bubble`: right-anchored user bubble that grows leftward with word-step typing and breaks out of the device.
- `answer-bubble`: left-anchored AI bubble with a sparkle chip above it and faster word-step typing.
- `voice-control-buttons`: pair of 64 dp circular buttons (mic grey, close red).
- `blur-dissolve`: outgoing blur+fade with an incoming blur-to-sharp element.
- `status-shimmer-pill`: white pill with an icon and gradient-sweep text, cycling messages with an animated dot counter.
- `sources-card`: frosted container with a "N sources / View all" header and inner white source rows; rises in and pushes content up.
- `camera-drift`: wrapper that applies a continuous slow scale drift after an entrance.

## 7. Reference crops (`work/s08-visual-and-voice/ref/`)
- `s08_01_aurora_card_tilt_f1858_t30.967.png`: card mid-tilt (E01).
- `s08_02_circle_stroke_comet_f1893_t31.550.png`: comet head, lavender head trail, overlay UI (E04, E05).
- `s08_03_lens_selection_result_f1970_t32.833.png`: brackets, spectrum glow, result sheet (E06, E07).
- `s08_04_call_controls_gradient_f1995_t33.250.png`: pill buttons on the pink aura (E08, E09).
- `s08_05_mail_inbox_ask_field_f2047_t34.117.png`: mail top bar, Ask field, message row, chip (E10).
- `s08_06_greeting_headline_f2231_t37.183.png`: full-frame greeting at rest (E14).
- `s08_07_transcript_bubble_f2300_t38.333.png`: breakout bubble, voice buttons, periwinkle aura (E16-E18).
- `s08_08_answer_sources_card_f2510_t41.833.png`: answer bubble, sparkle chip, sources card, lavender aura (E21, E22).
- Extra working crops: `c_2366_status_pill.png` (E20), `dots.png` (dot counter montage), `typing.png` (typing montage), `c_lens_trans.png` (sheet rise), `s_a.jpg`...`s_h.jpg` (custom 60 fps contact sheets).
