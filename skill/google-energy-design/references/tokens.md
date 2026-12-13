# Tokens guide

The source of truth is `assets/tokens.json` (DTCG-like: `$value`, `$type`, optional `$description`, and `src` = segment, true video time, `(m)` measured / `(e)` estimated / `(r)` reconciled). `assets/energy.css` exposes every token as a `--ge-*` custom property (generated block between `/* @tokens:begin */` and `/* @tokens:end */`; regenerate with `python tools/tokens-to-css.py` in the source repo, never hand-edit it). `assets/energy.js` exposes colour and motion tokens as JS objects.

## Colour space (read this before you sample anything)

Every colour in `tokens.json` (see `$meta.colorSpace`), `energy.css`, `energy.js` and `energy-fx.js` is sRGB as a browser shows the source film: a **BT.709** decode. The film is tagged `bt709/tv`; browsers and `ffmpeg` PNG extraction decode it with the BT.709 matrix. The first analysis pass sampled JPEG stills, and a JPEG decoder turns the video's Y'CbCr into RGB with the **BT.601** matrix, so saturated colours came out wrong by 10-21 levels (green `#1BD560` instead of `#0DBC5E`, red `#EB2F3E` instead of `#FB423C`, teal mint `#10C9A0` instead of `#01B5A1`); greys and near-whites were unaffected. Foundation v2 converted every sampled value (re-encode with BT.601, decode with BT.709) and checked them against BT.709 frames: the converted values land within 0-3 levels of the true decode.

What this means for you: use the shipped tokens as they are; do not "correct" them toward an old screenshot. If you sample a video yourself, decode PNG frames with the video's own matrix (`-vf scale=in_color_matrix=bt709:in_range=tv,format=rgb24` for HD) and never sample JPEG stills. `provenance` strings (`src`) still quote the original BT.601 readings; the values next to them are converted. Kept unconverted on purpose (estimates or design choices, not samples): `lightSearch.caret #1A73E8`, lavender `inkSecondary` / `inkTertiary` / `link` / `danger`, `emberHalftone.glassFill`, the `elevation.*` shadow tints and the neutral comet ramp.

Units: web tokens are CSS px at 1x (1 px = 1 dp). "stage" or "film px" values are 1920 x 1080 frame px; device UI in the film runs at about 2 film px per dp, so divide by ~2 (or wrap stage-scale UI in `zoom: 2`).

---

## color

| Path | CSS | JS | Use |
|---|---|---|---|
| `color.spectrum.*` | `--ge-spectrum-{blue,teal,green,lime,yellow,orange,red,pink,magenta,violet,periwinkle,sky}` | `SPECTRUM` | **Opaque fills**: glyphs, icons, bubbles, wordmark |
| (satellites) | `--ge-spectrum-sat-{cyan,mint,lemon,chartreuse,rose,orchid,lavender,iris}` | `SPECTRUM_SATELLITE` | Lighter bridge hues for small companion shapes |
| `color.spectrumLight.*` | `--ge-spectrum-light-*` | `SPECTRUM_LIGHT` | **Light on black**, additive (values <= 205): aurora `navy #153569 ... blue #3357B4`, comet `cometHead #3C86C5 ... cometTail #464D7F` |
| `color.edgeLightSource.*` | `--ge-edge-source-*` (+ `--ge-edge-blended-*` = how they read on white) | `EDGE_LIGHT_SOURCE` | **Light on white**: `blue #458DFB, violet #9D7DF7, magenta #EE79A7, red #FC7768, orange #FFA435, yellow #F9CD35, green #28B47A, cyan #2FB6C5`, at 45-70% opacity behind opaque fills |
| `color.mode.<mode>.*` | `--ge-{night,paper,navy,ember,field,underglow,teal,light,lavender}-*` | - | Raw mode palettes (see `modes.md`) |
| `color.cmark` | `--ge-cmark-stops` | `CONIC_STOPS.cmark` | The C mark conic at rest |

**Rule:** the three tiers never mix inside one effect. Use opaque for things, light-on-black for additive light, edge sources for halos on white.

Conic stop lists (use inside `conic-gradient(from <angle>, LIST)`): `--ge-spectrum-stops` (settled ring, hue increases clockwise; drives `.ge-cmark--ring`, `.ge-edge-light--wheel`, `.ge-comet-border--wheel`), `--ge-edge-stops` (light-card edge light: red top, yellow, green right, cyan, blue bottom/left, violet, magenta), `--ge-cmark-stops`. In JS: `CONIC_STOPS.{ring, cmark, edge, night}`, `conicGradientCSS({ from, stops, direction })`, `spectrum(angle)` (continuous wheel, plateau centres blue 0, green 90, yellow 180, red 270).

## gradient

`--ge-gradient-*`: `aurora-strip` (+`-mask`), `comet-trail` (lasso `#2C6FCD -> #2A85E1 -> #9FA5FC -> #F8F8FA`), `hero-lit` (navy hero `#366FF2 -> #6DADFA`, bottom brighter), `generating-sweep` (`#348AFF -> #49C6FC`), `macro-sky-green`, `live-surface` (mint/sky/periwinkle blobs over `#F7FBFE`), `screen-aura` (white spotlight over `var(--ge-aura)`), `call-aura`, `voice-bar` (`#BD95F6 / #447FF3 / #7C88EC`), `status-shimmer` (`#3C4043 0-20%, #4571D5 40%, #A7AAE9 60-100%`), `name-shimmer` (`#4986ED -> #788ADC`), `teal-gloss`, `teal-wallpaper`, `ember-keyboard`, `underlight` (fixed px stops).

## glow (`glow.*`)

All glow radii are component-local (decision 5): `out50 ~ 0.05-0.1 x short side`, clamped 4-30 px at 1x. In CSS set `--ge-short`; `.ge-edge-light` / `.ge-glow-scope` derive `--ge-glow-r50 = clamp(4px, short x 0.075, 30px)` and `--ge-glow-r10 = 3 x r50 + 10px` (verified: 300 px card -> 29.8 px blur, 36 px chip -> 8.5 px).

| Token | Values |
|---|---|
| `cometNight` | core 4 px; halo 50% at +-7, 10% at +-35; outward flare 0.7 at 30 px, 0.35 at 60 px; inside 0.25 at 30 px; head 3 px FWHM at tip, 20 px at 300 px behind; ends fade 50% -> 3% within 60 px; length 0.507 of perimeter; blend `lighter` |
| `edgeLightPill` | core 5 px; 50% at +4; 10% at +22; inner bleed <= 3; opacity 0.45-0.7; behind opaque fill |
| `edgeLightCard` | head 50% +17 / 10% +60; tail 50% +30 / 10% +85; inner bleed 10-15; rim 2-3 px crisp, fades 450 ms |
| `rimComet` | `#4A7ADD`; 50% at 8 px out, 10% at 19; 25% at 16 px in; occupancy 0.45; **1050 ms per lap**, clockwise, constant arc speed |
| `underlight` | `gradient.underlight`; 50% at 13-18 px, 10% at 50-60 px; side rims x1.4; screen; hero x2 (camera zoom) |
| `insetRimPill` | bottom `inset 0 -12px 30px -6px rgba(92,144,234,.95)`, sides `inset +-12px 0 26px -8px`, top `inset 0 10px 24px -8px rgba(68,108,193,.75)` |
| `heroFocus` | scale 1.48; `#8DDEFD` flash peak +170-200 ms, gone +350 ms; rest `gradient.heroLit` |
| `tealEdge` | 2 px `#6AD0D6` bottom line; 4 px halftone spill 40 px below; side rim `inset 0 0 22px 6px rgba(32,60,59,.9)` |
| `tealStopDisc` | core `#149090`, 50% at 30 film px; glyph 27 film px rounded-square outline `#ACF3F7` |
| `spectrumHalo` | 50% at +12, 10% at +32, screen (selection brackets) |
| `tipGlow` | `#79F1DA` +10, `#52E7B1` +40, `#3DD09E` +80, gone by 120 film px, screen |
| `aura` | blobs 60-80% of screen width, blur 40-80 px, anchored bottom |
| `additiveFlash` | `#2E4FBE`, 167 ms linear 1 -> 0, `plus-lighter` |
| `glassRim` | top speculars at 33% width, bottom at 70% |

## radius / spacing / layout

- `--ge-radius-{xs 4, sm 8, md 12, lg 16, xl 20, 2xl 24, 3xl 28, 4xl 36, 5xl 48, full 9999}`, `--ge-radius-bubble 14`.
- Rules (`radius.rule`): pill h/2; portrait card 0.168 w; wide card 0.267 h; image card starts 0.124 w and tightens 23-29%; group inner/outer 0.4; device outer 0.105 w, screen 0.083 w, bezel 0.025 w; squircle pop 0.20-0.28 x size.
- `--ge-space-{0, px 2, 1 4, 2 8, 3 12, 4 16, 5 20, 6 24, 8 32, 10 40, 12 48, 16 64}`.
- Spacing rules: leading icon centred on the end-cap arc centre; icon centre -> text 0.29-0.40 H; text cap-height centre on the pill axis; pill padding-start 0.37 H; bubbles may overhang ~50 dp.
- Layout: heroes centred to +-1 px; successive result cards share height ~0.6 x viewport, aspect changes only at cuts; lineups bottom-aligned, heights x1.55 per step, gaps 24-28 film px; prompt pill aspect 3.58 empty -> 4.6 typed, widening symmetrically; hero pill 1068 x 185 film px (aspect 5.77).

## typography

- Family `--ge-font-sans`: `'Google Sans Flex', 'Inter Tight', Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`. Shipped instance: wght 300-800, opsz 6-144, ROND 0-100; wdth fixed 100; no italic. Metrics: cap 0.716, x 0.51, ascender 0.966, descender -0.286.
- Only **400** and **500** (600 only for inbox sender/subject). Tracking 0, never all-caps.
- `font-size = measured cap height / 0.716` (`.ge-type-cap` + `--ge-cap`). Prompt text = 0.21-0.24 x pill height.
- Roles (`--ge-type-<role>-{size,line,weight}`, classes `.ge-type-<role>`): stage-hero 45/1.0/400; display-l 57/64/400; headline 28/36/400 (greeting); headline-name 28/36/500; title-l 22/28/500 (progress title); title 16/24/500; body-l 16/24/400 (bubbles, prompts); body 14/20/400; list 14/24/400; label-l 14/20/500 (chips, buttons); label 12/16/500; label-s 11/16/500; placeholder 16/24/400.

## motion (`motion.*`)

See `motion.md`. CSS: `--ge-ease-<name>` + `--ge-dur-<name>`, `--ge-spring-<name>` (CSS `linear()`) + `-duration`, `--ge-duration-*` (instant 0, washFrame 17, colorWash 50, morphAtPeak 100, blurIn 100, pop 170, flash 167, keyboard 250, rowReveal 250, rackFocus 370, wordReveal 350, letterReveal 450, sheet 450, domeBeat 500, comet 720, settle 930, arrive 870, lineup 1100, camera 1200, heroSlide 2500), `--ge-stagger-{letter 68, word 50, row 33, glow-ignite 70, grid-column 67, hue-step 67}`, `--ge-cadence-{type-char 50, type-word-user 150, type-word-ai 110, status-dot 200, status-hold 480, avatar-step 300, counter-tick 70, rim-comet-period 1050, caret-on 530, caret-off 530, caret-hold 500}`. JS: `EASE`, `EASING_TOKENS`, `EASE_DURATION`, `SPRING`.

## elevation / blur / texture

- Elevation (light modes only; dark = none): search bar `0 3px 14px rgba(32,33,36,.10)`, raised chip `0 2px 10px rgba(0,0,0,.06)`, card `0 8px 24px rgba(40,60,90,.06)`, bubble `0 10px 48px rgba(70,100,170,.10)`, voice button `0 2px 12px rgba(80,100,160,.08)`, pillow inset. Depth: far layers 6-10% darker; parallax layers x0.8 / 0.95 / 1.05 / 1.25.
- Blur (`--ge-blur-*`): glass backdrop 0.25 H, frost 20, tray 16, reveal start 10, icon de-blur 10 (330 ms), defocus out 16 (233 ms), blur dissolve out 30 (380 ms) / in 16 (100 ms), rack focus 80 (370 ms), image reveal 24 (450 ms), ghost smear 14, exit recede 10.
- Texture: halftone sparkle (pitch 22.5 film px, star span 0-0.75 x pitch, superellipse n 0.6, warp 400-700 px / +-8-12, gain 0.45 -> 1 over 500 ms, hue `#3D1816 #612630 #6C3862 #4D3C70`); halftone dot (lattice +-9.5, 8 film px, dot max 6, `#265656` on `#01080C`, fine 4 px on lit edges); keyline grid (1 px `rgba(255,255,255,.22)`, under surfaces); voice track (pitch 27.5 film px, dot 12, dash 24 wide growing 12 -> 19 high, bar 25 wide up to 0.45 x card height; `energy.js` holds the measured playhead 0.81, seeds and fronts: `VOICE_TRACK_FRONTS`, `VOICE_BAR_STOPS`; tokens.json still lists the older 28 / 24x20 numbers); bubble grid (238 film px, pitch 274 x 236.5, odd rows +137).
