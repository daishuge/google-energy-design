# Gaps: completeness critique and fixes

Scope: the eight segment reports (s01–s08, md + json) were compared against all ten contact sheets and against a fresh full-length 60 fps pass over `source/sizzle.mp4`. Part 1 lists what is missing, thin, or looks wrong, with timecodes. Part 2 records what was measured and fixed for this review. Part 3 lists what stays open and why.

Times are true video seconds (frame/60). Scratch scripts for the fixes ran from the session scratchpad (temporary). The method for each fix is described below so it can be re-run.

---

## Part 1 · Critique

### 1.1 Coverage: things on screen that no report covers well

| # | Time (s) | What is on screen | Current coverage | Priority |
|---|---|---|---|---|
| C1 | 25.62–26.68 | Top-left mosaic phone: the **running state of the teal prompt pill** (status text "...ting task...", lighter fill, glowing rounded-square stop button). This is the only "agent running" input state in the video | s06 §2.13 has one line, no geometry or colour | **High → fixed (G6)** |
| C2 | 13.28–13.77 | Generating pill rim comet period and arc share | s03 gives "~1.1 s ±0.15, noisy" | **High → fixed (G5)** |
| C3 | all text | One type scale across segments; cap-to-size ratio and weights | each report assumes its own cap ratio (0.70–0.716) and judges 400/500 by eye | **High → fixed (G2, G3)** |
| C4 | all | Global cut list and the true time base of the contact sheets | four different statements of the sheet offset; no single verified cut list | **High → fixed (G1)** |
| C5 | 26.7–27.78 | Phone 2 in the 5-phone row: status bar with a small dark "agent running" pill holding a white star; mini task card at ~0.44 scale | s06 §2.16 names it only | Medium (open, O9) |
| C6 | 26.7–27.78 | Phone 5 (right edge): assistant reply text ("I'm on it. I'll ...") + "Work..." row + "+ As..." prompt bar | named only, cropped | Low (cropped in source) |
| C7 | 25.62–26.68 | Top-right mosaic phone: home screen with full-colour icons and a dark search pill with a G | flagged TM, no geometry | Low (TM, will be replaced) |
| C8 | 31.40–31.90 | Social post layout under the scrim (header, author row, action row, caption) | content transcribed, geometry (e) | Low (TM-adjacent layout; rebuild generic) |
| C9 | 31.92–32.93 | Result sheet tabs, summary header, link chip | sizes and colours all (e) | Medium (open, O10) |
| C10 | 10.717 only | Components visible only in the blue-flash frame (text button "Create image", glass tile, media stack, "Imagine" chip) | partly measured, flagged as ghosts | Low |
| C11 | 19.23–19.77 | Watch dial furniture (tick size, numeral size, hand widths) | mostly (e) | Low |
| C12 | 29.75–30.90 | Voice-state card: height appears to shrink to ~0.85 while width shrinks to ~0.91 | s07 open question | Low (open, O7) |
| C13 | 42.37–46.32 | Icon parade: every icon is TM; neutral shapes are listed but there are no neutral geometry specs | by design | Low: the neutral set is a build task, not a measurement |

### 1.2 Measurements that looked wrong or inconsistent

| # | Where | Problem | Resolution |
|---|---|---|---|
| W1 | s03 §1, s04 header, s01 §window, s02 caveat | Sheet offset stated as "fps-filter artefact", "+0.12 s" and "+0.117 s" | Verified **+0.117 s constant** (G1) |
| W2 | s01 §6 | Font size 46 px used a 0.70 cap ratio | With the measured 0.716: **45 px** (G2) |
| W3 | s06 §2.2 | Blob spring "k≈550, c≈13" gives ζ = 13/(2√550) = 0.28, i.e. ≈40% overshoot. The same section measures 10% | Use **ζ ≈ 0.57–0.6**, ω ≈ 22 rad/s (k ≈ 484, c ≈ 25), the same as s05's width spring (G7) |
| W4 | s05 §1 | Calls the next segment's first field "#031414-ish" | s06 (m) and this pass agree on **`#000E0F`**: mid-shot corner median `#000E11` |
| W5 | s03 §3.5.9 | Rim comet period "≈1.1 s (e, ±0.15)" | **1.05 s**, linear in arc length (G5) |
| W6 | s05 §9, s03 §3.4 | Google Sans Flex licence "verify" | Verified OFL from the font's name table (G4) |
| W7 | s04 §1 vs others | "glow is never bloom" read as a global rule | Mode-specific (Ember Halftone only); see `00-overview` d14 |
| W8 | s07 principle 5 | "no overshoot anywhere" read as a global rule | True for s07's window only. Global rule: cameras never overshoot, shapes may (`00-overview` d12) |

---

## Part 2 · Fixes measured for this review

### G1 Time base and global cut list (fixes C4, W1)
- **Method:** decoded all 3001 frames at 160×90 (area filter) and took the mean absolute RGB difference between consecutive frames. A cut is a spike that exceeds 2.5× the local median of ±6 frames. Each 4 fps frame was matched against every 60 fps frame within ±0.5 s by minimum mean absolute error.
- **Result, offset:** f_0018 → frame 262, f_0040 → 592, f_0067 → 997, f_0100 → 1492, f_0130 → 1942, f_0160 → 2392 (errors 2.0–7.2/255). The 4 fps image labelled `L` shows **t = L + 0.117 s** in every case (f_0197 at 49.00 is black on both sides). The offset is constant, so the fps filter selects 7 frames late.
- **Result, cuts confirmed** (frame, diff): 262 (215), 292 (76), 323 (41), 455 (22), 488 (23), 517 (13), 548 (18), 577 (77), 643 (101), 930 (7.9), 995 (204), 1026–1028 wash (64/32/41), 1059–1061 wash (58/29/33), 1119 (199), 1154 (2.6 vs ~0.5 local), 1187 (5.4), 1216 (6.7, dissolve), 1284 (19), 1350 (21), 1415 (21), 1471 (19), 1504 (7.8), 1537 (20), 1602 (26), 1668 (220), 1693 (3.1), 1727 (2.8), 1757 (2.5), 1855–1857 (blur cross-dissolve 14/16/17), 1883–1884 (9/11), 1915 (14), 1977 (29), 2003 (9.1, photo crossfade start), 2047 (77), 2100 (6.6), 2170 (1.7 vs 0.1 local), 2232 (6.0), 2332 (blur dissolve onset), 2399 (7.8), 2525 (90), 2542 (109), parade 2573, 2588, 2621, 2647, 2666, 2679, 2690, 2700, 2708, 2715, 2720, then 12 fps steps every 5 frames 2725–2775, 2780 (2.5), 2940 (251).
- **Not confirmable from differencing:** 14.850 (frame 891). The falling spark dominates the diff (2.6 vs 2.5–3.2 neighbours) because both sides are near-black. s04's frame-level reading stands. 29.750 shows no spike, which confirms it is a state change and not a cut.
- **Per-shot background** (mid-shot corner median): matches every mode ground in `00-overview` (c). Examples: S1 teal `#000E11`, colour fields `#B0E2FC` / `#FC4B3F` / `#DFBBF5`, status scene `#E7F0FC`, macro stroke `#42C2A6`.
- The consolidated 55-row timeline is in `00-overview.md` (a).

### G2 Font metrics: cap ratio (fixes C3, W2)
- **Method:** fontTools on `work/GoogleSansFlex-latin.woff2` (decompressed to TTF).
- **Result:** unitsPerEm 2000, **sCapHeight 1432 → 0.716**, sxHeight 1020 → 0.51, typo ascender 1932 (0.966), descender −572 (−0.286), lineGap 0, so normal line height is 1.252. Axes: wght 1–1000 (default 400), opsz 1–144 (18), wdth 25–151 (100), ROND 0–100, slnt −10–0.
- **Corrected sizes:** every report's cap-height measurement converts with `size = cap / 0.716`. s01 hero placeholder: 32.3 / 0.716 = **45.1 px** (was 46). s03 values move about +1% (they used 0.71). s04/s05/s07/s08 already used 0.714–0.716.
- **Optical size check:** rendered x/cap ratios are 0.746 at opsz 6–8, 0.735 at 12, 0.712 at 18–24 and 0.721 at 72. The measured video ratios (s01 n/cap 0.735 including overshoot, s04 0.705, s08 0.75) all fall within Flex's opsz range, so `font-optical-sizing: auto` is acceptable. For the hero placeholder, opsz 18–24 matches best.

### G3 Font weights (fixes C3)
- **Method:** rendered "H" in Flex at 400 px across weights and measured left stem width / cap height at opsz 18 and 48.
- **Result:** wght 300 → 0.09–0.094, 350 → 0.10, **400 → 0.115–0.118**, 450 → 0.132, **500 → 0.153**, 550 → 0.167–0.171, 600 → 0.184–0.191.
- **Applied to video measurements:**
  - s01 "Ask anything": stem 3.7 / cap 32.3 = 0.115 → **400**
  - s07 "AI Mode": 0.157 → **500**
  - s07 "Hi Jordan": 0.162 → **500** (~520)
  - s07 placeholder: 0.125 → **400** (anti-aliasing adds width)
  - Conclusion: only 400 and 500 are used, which confirms the role table in `tokens.json`.

### G4 Font licence (fixes W6)
- **Method:** read the `name` table.
- **Result:** ID 1 "Google Sans Flex", ID 5 "Version 5.000;[cedf1e9]", ID 0 "Copyright 2015 Google LLC. All Rights Reserved.", **ID 14 licence URL `https://openfontlicense.org`**. ID 13 (licence text) is absent.
- **Consequence:** self-hosting is fine under SIL OFL 1.1. Ship `OFL.txt` with the font and keep the reserved name (do not rename the font as "Google Sans"). Google Sans (non-Flex) and Product Sans remain proprietary and must not be bundled.

### G5 Generating rim comet period (fixes C2, W5)
- **Method:** s03 frames 238–269 (13.25–13.77 s). Sampled the blue channel on 180 points around the settled stadium (body 688–1245 × 476–636 stage). At each point took the maximum over offsets −6…+12 px from the edge, which tolerates the last px of camera drift. Arc position 0 = top-left tangent; clockwise. Tracked the brightness-weighted circular centroid.
- **Result:**

  | t (s) | 13.283 | 13.350 | 13.450 | 13.550 | 13.650 | 13.767 |
  |---|---|---|---|---|---|---|
  | centroid (fraction of perimeter) | 0.328 | 0.443 | 0.582 | 0.681 | 0.778 | 0.882 |

  From 13.45 to 13.767 the centroid advances 0.300 of the perimeter in 0.317 s: **0.95 rev/s, a period of ≈1.05 s**. It is linear in arc length (constant speed along the edge, not constant angle). During the 100 ms right after the sweep drains (13.35–13.45) it runs faster, ≈1.4 rev/s, settling into the steady speed. The half-max occupancy is ≈0.47–0.50 of the perimeter, including glow; the bright core is ~35–45% (s03).
- **Applied:** `glow.rimComet.periodMs = 1050`, `motion.cadence.rimCometPeriod = 1050`. Use an SVG `pathLength` dash animation (constant arc speed), not a conic angle.

### G6 Running prompt-pill state (fixes C1)
- **Method:** s06 frame f60_0295 (t = 26.20 s), top-left mosaic phone; colour samples and a threshold bbox.
- **Result:**
  - Pill body `#0D3632`, with light from below ramping to `#20524F` (y 390), `#367E7A` (410), `#54B1A9` (430) at the bottom edge, then dropping sharply to the screen colour. This is the A3 under-light in teal.
  - Status text peak `#E8FFFF` (close-up), copy "...ting task..." (Estimating task...).
  - Stop button: a **rounded-square outline glyph 27×27 stage px** (bbox x 304–330, y 347–373), peak `#B2FAF6`, centred on a soft radial disc `#1F9D8F` (core), `#1C8E84` at 20 px, `#187269` at 30 px, `#14534A` at 40 px, background by ~60 px. The 50% point is ≈30 px.
  - Contrast with idle (s06 S3 at 24.2): fill `#042921` → `#0D3632`, mic disc `#2B826F` → stop disc `#1F9D8F`, plus an added bottom light. Running = brighter and lit.
- **Applied:** `color.mode.tealAgentic.promptRunning / stopGlow / stopGlyph`, `glow.tealStopDisc`, component `status-pill` variant `running` and `prompt-pill` state `running`.

### G7 Shape-stretch spring reconciliation (fixes W3)
- **Computation:** for a damped spring, overshoot = exp(−ζπ/√(1−ζ²)). Overshoot 10–11% gives ζ = 0.57–0.59. s05's measured width spring (11.3% overshoot, peak at 142 ms) gives ζ 0.57 and ωn ≈ 22 rad/s → k ≈ 484, c ≈ 25 (m = 1). s06's stated c ≈ 13 would overshoot ≈40%, which contradicts its own 10% measurement.
- **Applied:** one token `motion.spring.shapeStretch` (ω 22, ζ 0.57) for both the glow pill (18.65) and the blob pulse (21.8–22.08).

---

## Part 3 · Still open

| # | Item | Why it stays open | Recommended handling |
|---|---|---|---|
| O1 | s01 comet colour field (0.90–4.35) | No rigid rule fits: not a conic, not comet-attached, not path-attached | Default to the fixed-conic + mask model; use `work/s01-dark-intro/ref/perimeter_lut.json` only for a pixel-faithful hero |
| O2 | s01 group slide before 1.48 s | Inferred from the streak tail, fit RMS 3.2 px | Accept the fit (+443 px, `expoOutLong`) |
| O3 | s03 squircle exponent during bubble pop | Mask inset suggests r ≈ 0.2, crops suggest 0.28 | `border-radius: 26%` or a superellipse n ≈ 4 |
| O4 | s04 caret blink period | Only one off-transition before the cut | 530/530 after 500 ms idle (`00-overview` d20) |
| O5 | s04 reveal map (depth vs luminance) | No depth maps in the source | Luminance (dark first) or a bottom-to-top ramp; hand-made maps for hero images |
| O6 | s07 source glow stops | Only colours blended over white were measured | `edgeLightSource` back-solved at 45–70% opacity; compare rendered peaks against the `blended` values |
| O7 | s07 voice-state card height change and waveform history vs travelling front | Camera scale changes during the shot; glow confuses the edge | Treat as camera; amplitude history scrolls with the track |
| O8 | s07/s08 exit angles and blur radii (rotateY 8–10°, blur 8–12 px; phone dissolve ≤30 px) | ≤3 usable frames | Use the token estimates |
| O9 | s06 status-bar agent chip (C5) and S7 edge phones | Small and cropped | Build as a dark pill (h ≈ 0.6 status bar) holding a monochrome star; not used in the skill's core |
| O10 | s08 sheet internals (C9), bubble radius (16–34 px measured) | Low contrast | 14 dp bubble; M3-like sheet values marked (e) in tokens |
| O11 | Light-mode shadow alphas (s07, s08) | Only spread is measurable on white | Keep the (e) alphas; they are deliberately faint |
| O12 | s05 hero glow width (2× lineup) | Camera zoom vs a separate token | Treated as camera zoom; radii are component-local (`00-overview` d5) |
| O13 | s02 dome satellite bounce, macro arc easing, slides card rotation | Too few frames before the cuts | Exponential settle; arc `cubic-bezier(.3,0,.2,1)` 330 ms (e) |
| O14 | Identity of two parade icons and one avatar glyph | Irrelevant: all are TM and must be replaced | None |
| O15 | Spark toss rise/fall curves (s03) | Positions measured per frame, curve family estimated | Use the s03 table directly, or the J5 curves |

---

## Colour matrix (foundation v2, 2026-12-14)

**What happened.** `source/sizzle.mp4` is tagged `bt709 / tv`. Browsers decode it with the BT.709 matrix, and so do the PNG frames that `tools/compare.py` writes (ffmpeg 8.1's default PNG decode is byte-identical to an explicit `scale=in_color_matrix=bt709:in_range=tv`, checked on frames 360, 1000, 2900 and in compare.py on 7.367, 17.3, 22.9). The s01-s08 measurements were taken on JPEG frames (`work/frames/f_*.jpg`, `work/s0*/*.jpg`). ffmpeg stores the video's Y'CbCr in the JPEG unchanged and the JPEG decoder converts it with the BT.601 matrix, so every analysis colour is a BT.601 decode (the s02 JPEG `a_0442.jpg` differs from the BT.601 PNG decode by 0.30/255 on average and from the BT.709 decode by 1.46/255). Greys are unaffected. Saturated colours are not: green `#1BD560` is really `#0DBC5E` (measured `#0DBA5F`), red `#EB2F3E` is `#FB423C`, teal mint `#10C9A0` is `#01B5A1`, cyan `#12E8FA` is `#00D4FE`.

**Evidence** (median 7x7 patches; full table in `work/build-notes/foundation-v2.md`): for 11 saturated tokens located on flat regions (the settled ring at 7.367, the three colour fields, teal mint and cyan, the send button) the BT.601 decode reproduces the token within 0-3 levels while the best BT.709 patch anywhere in the same frame is 10-21 levels away. Low-chroma tokens (navy, auras, underglow, halftone dots) match both decodes within noise; they follow the same JPEG pipeline and shift by at most 5 levels.

**How to convert.** `python tools/fix709.py '#1BD560'` (or `--json` / `--text` for whole files). The function treats the RGB as a full-range BT.601 decode, re-encodes it to Y'CbCr with the BT.601 matrix and decodes with the BT.709 matrix (clip, round, alpha kept). It is exact except where a channel clipped in the original decode. It agrees exactly with `work/scenes/04/fix709.py` and with `to709()` in `site/scenes/js/09-parade-end-icons.js` (5000 random colours, max difference 0). It is not idempotent: never apply it to values measured on compare.py PNGs, browser screenshots or the converted skill tokens.

**Which files are truth.**
- BT.709 (use these): `skill/google-energy-design/assets/tokens.json` (`$meta.colorSpace`), `energy.css`, the colour constants in `energy.js`, `c-mark.svg`, and the frames written by `tools/compare.py`.
- BT.601 (raw measurement record, convert before use): this folder (`tokens.json`, `s01-s08 *.md/*.json`, `components.md`, `00-overview.md`) and every JPEG under `work/`. Exception: the G1 per-shot background samples above (`#B0E2FC`, `#FC4B3F`, `#DFBBF5`, `#000E11`, ...) came from a raw-RGB ffmpeg pass and already match the BT.709 decode (field red: token `#ED3C42`, G1 `#FC4B3F`, BT.709 frame `#FD4C41`); do not convert them.
- Not converted on purpose: (e) Material estimates (`#1A73E8`, `#0B57D0`, `#B3261E`, `#444746`, `#5F6368`), elevation shadow tints (estimated), the neutral comet ramp (a design choice), and `src` provenance strings.
- The old -> new map is `work/build-notes/color709-map.json`.
