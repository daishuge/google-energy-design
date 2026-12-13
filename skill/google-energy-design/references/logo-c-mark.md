# The C mark and the conic-glyph technique

The C mark (C for Cameron) is the only brand glyph this skill ships. It is an original monogram built with the film's **conic-glyph** technique: one continuous hue wheel, a crisp silhouette, and the bridge hues hidden in the glyph's opening. Use it wherever a brand glyph would appear (macro sweeps, hero glyph, glyph -> ring morph, end card, favicon, header logo), or replace it with the user's own monogram using the same method below. Never use or imitate Google's G.

## Geometry (`CMARK`)

| Property | Value |
|---|---|
| Outer diameter | `size` (rest 232 px, the film's hero glyph is 232-233 px) |
| Inner radius | 0.6 R (stroke = 0.4 R) |
| Opening | centred at 90 deg (east, CSS angles: 0 = 12 o'clock, clockwise), half-angle 38 deg: terminals at 52 deg and 128 deg |
| Terminals | radial cuts with small fillets (0.06 R) |
| Edges | crisp; all softness only from blur you pass explicitly |

No crossbar, ever (a C with a bar reads as a G).

## Colour: the hidden-gap trick

The fill is a full conic wheel (`--ge-cmark-stops`, `CONIC_STOPS.cmark`), placed so the **violet/magenta/pink bridge falls inside the opening** at rest:

| CSS angle | Colour |
|---|---|
| 0 deg | blue `#3286FF` (top) |
| 40 deg | periwinkle `#6681FF` (upper terminal side) |
| 64, 90, 116 deg | violet `#B975F1`, magenta `#F667C9`, pink `#FA4A60` - inside the 52-128 deg opening, invisible at rest |
| 150 deg | orange `#FF8222` (after coral at the lower terminal) |
| 195 deg | yellow `#FECC03` (bottom) |
| 240 deg | lime `#8CDC3E` (bottom-left) |
| 270 deg | green `#0DBC5E` (left) |
| 310 deg | teal `#06A7BD` (upper left) |
| 340 deg | sky `#1B9EDC` |

At rest the mark reads as **one continuous ramp**: coral at the lower terminal, then orange, yellow, lime, green, teal and sky round the back to blue at the top and periwinkle at the upper terminal. Hue rises clockwise and there are **no flat plateaus**. When the gradient spins (`angle` != 0), the hidden violet/magenta band sweeps across the stroke and the full wheel shows. The settled ring (`CONIC_STOPS.ring`) runs the opposite direction, which is why the glyph -> ring morph flips hue order under blur.

**Why not plateaus.** The film's glyph rests on four flat arcs (red top, blue lower right, green bottom, yellow left). Until 2026-12-14 the C copied that, and a round C with no crossbar in those four colours reads as Google's G, above all at favicon size. Never return to that table, and never place flat red / yellow / green / blue arcs in that order on any round mark.

## Rendering options

1. **Canvas, true conic (animation):** `drawCMark(ctx, { cx, cy, size, angle, spin, gapHalf, inner, alpha, blur })`. `angle` = conic rotation from rest in degrees, clockwise positive (0 = rest). `spin` rotates the whole mark.
2. **CSS:** `<span class="ge-cmark" style="--ge-cmark-size:96px; --ge-cmark-angle:0deg"></span>` (conic masked by `assets/c-mark-mask.svg`). Animate `--ge-cmark-angle` (registered `@property`) from JS; `.ge-cmark--mono` for single colour.
3. **Static SVG:** `assets/c-mark.svg` (favicon, header, `<img>`), or `cMarkSVG({ size, angle, spin, title })` (2 deg wedges clipped by the silhouette, renders anywhere).
4. **Offscreen canvas:** `cMark({ format: 'canvas', size })` -> `{ canvas, render(angle, spin) }`.

## Motion (every film G beat, with the C)

| Beat | Recipe |
|---|---|
| Macro sweep [4.367-5.367] | 12x close-up of the C arc (`cMarkPath({ size: ~2800 })` clipped to the frame, or `drawCMark` with a large size) drawing counter-clockwise at 255 deg/s with a hue front; then a centre-out wipe on the stroke, one hue per 67 ms, stepping around the C mark's own continuous wheel (`CONIC_STOPS.cmark`), never four flat colours. No crossbar. |
| Hero arrive [5.383-6.383] | size 150 -> 233 on `arrive` (870 ms) while `angle` goes +75 -> 0 (conic turns ~75 deg counter-clockwise into rest). |
| Glyph -> ring [6.400-6.483] | `cMarkMorph(p, { fromSize, toSize: 356, blur: 2, ring: 0.4 })` follows the measured 6-frame table (`CMARK_MORPH_FRAMES`, s02 frames 383-389): size grows back-loaded (fractions .016/.106/.268/.504/.756/1 at p = k/6) to 356; gapHalf 38/38/36/33/26/15/3 (still a hairline open on the last frame); blur 0/.3/.7/1/1/1.2/2 px; ring weight 0 until p = 5/6, then 0.4 at p = 1. Draw with `drawCMarkMorph(ctx, p, { cx, cy, angle, ringAngle })` over 6 frames. Then `drawConicRing` spins 342 deg clockwise and scales R 201 -> 354 on `settle` (930 ms). The midpoint looks muddy if frozen; it is meant to be seen only for 6 blurred frames. |
| End card [46.333-48.983] | cuts in at 266 px; size -> 232 by 47.42 on `settle` (~1.08 s); `angle` +225 -> 0 decelerating (~0.55 s); hold; hard cut to black at 49.000. |
| UI loader / brand idle | do not spin the logo idly; spin only as part of an arrival or a "working" moment, then come to rest. |

```js
import { drawCMark, progress } from './assets/energy.js';
function endCard(t) {               // t = seconds since the cut
  ctx.clearRect(0, 0, W, H);
  drawCMark(ctx, { cx: W / 2, cy: H / 2,
    size: 266 + (232 - 266) * progress(t, 0, 1.08, 'settle'),
    angle: 225 * (1 - progress(t, 0, 0.55, 'settle')) });
}
```

## Swapping in the user's own monogram

The technique, not the letter, is the point. To build a mark for another brand:

1. **Draw a crisp silhouette** (SVG path, single colour, no strokes). Thick strokes (>= 0.3 of the radius) carry the gradient best. Avoid letters and arrangements that read as famous marks (a G, an M envelope, a teardrop pin, a pinwheel, a triangle of three segments, a 4-point star).
2. **Find the parking spot:** the largest opening or the thinnest part of the shape, as a CSS angle around the conic centre (0 = top, clockwise). For the C it is 90 deg. Letters with no opening (O, D) can park the band where the counter faces, or accept that the full wheel shows (then use `--ge-spectrum-stops`, the ring order).
3. **Rotate the conic** so the bridge band (centred at 90 deg in `cmark` stops) lands on your parking angle: `offset = parkingAngle - 90deg`.
   - CSS: `.my-mark { background: conic-gradient(from calc(var(--ge-cmark-angle) + OFFSET), var(--ge-cmark-stops)); -webkit-mask: url(my-mark.svg) center / contain no-repeat; mask: url(my-mark.svg) center / contain no-repeat; }`
   - Canvas: `ctx.fillStyle = conicCanvasGradient(ctx, cx, cy, OFFSET + angle, 'cmark'); ctx.fill(new Path2D(myPathD));` (wrap in `save/translate/restore` to position).
   - Custom wheel: pass your own `[[deg, colour], ...]` table to `conicGradientCSS({ stops })` or `conicCanvasGradient`, keeping one continuous wheel (no grey, OKLab bridges via `spectrumStops()`).
4. **Check rest state:** at `angle = 0` the visible arc should read as one continuous ramp with the bridge band invisible; no flat red / yellow / green / blue arcs in a G-like order. Spin it (+225 deg) and confirm the full wheel shows only during motion.
5. **Reuse the motion table above** with your mark: arrive on `arrive`, end card on `settle`, glyph -> ring by crossfading your silhouette into `drawConicRing` under a light blur (at most 2 px on the last frame, as measured).
6. **Ship assets the same way:** a mask SVG for CSS, a static wedge SVG for favicons (`cMarkSVG` shows how), and note the mark's ownership in your licence file.
