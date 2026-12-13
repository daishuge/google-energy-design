---
name: google-energy-design
description: Unofficial study, not affiliated with Google. Use when designing, building or restyling UI, motion or brand moments in the light, colour and motion "energy" language of Google's AI era - glowing spectral edges, comet borders that run while an agent works, light from below, gradient-blended conic glyphs, halftone atmospheres, expressive shape morphs, blur-reveal and typewriter text - for AI prompts, agent status, voice, search-answer surfaces or brand intros; not for generic flat or corporate UI, dense data dashboards, print, or anything that must reproduce Google's real logos, wordmarks or product screens.
---

# Google Energy Design

*Unofficial study, not affiliated with Google.*

Energy is a design language where **light, colour and motion are signals of AI activity**. Surfaces are calm and near-monochrome (black on dark, white on light) until the system works: then light moves (a comet orbits an edge, a spectral sweep runs, an under-light ignites), and when it is done the light retracts to a crisp rim and fades. Colour is one continuous hue wheel, never grey. AI display text develops (blur, accent trail, ink shift); conversation words pop on a fixed cadence. Every number here was measured frame by frame from a 50 s, 60 fps brand film (t = frame / 60); every colour is the true BT.709 value of that film.

**Violating the letter of the hard rules is violating the spirit.** They are not style preferences.

**Fastest path: start from the matching starter in `examples/`** and adapt it; each one already handles the states, the `?t=` freeze, reduced motion, 390 px phones and a CSP-safe module. Starters link `../assets/` because they sit beside `assets/` in this folder: copy the `.html` and `.js` next to your copy of `assets/` and change every `../assets/` to `assets/` (HTML links and the JS import).

| You are building | Copy |
|---|---|
| a dark hero prompt (comet, aurora, idle/working/done) | `examples/dark-prompt-hero.html` + `.js` |
| search, answer bubble, sources card (edge-light sweep, answer pushed up 65 px) | `examples/light-search-answer.html` + `.js` |
| an agent task with a checklist, live counter, morph loader, done state, result card and primary action | `examples/teal-agent-status.html` + `.js` |
| voice: greeting, transcript, status shimmer, answer + sources, mic and close buttons | `examples/lavender-voice.html` + `.js` (`LIVE_CALL = true` keeps the controls on screen) |

No starter yet for: an image generator (ember prompt -> field result: `modes.md` 4-5 recipe), a device lineup (`components.md` H1 "Lineups"), a call dock with labelled pills (D1), a page with several sections or live user input (`motion.md` section 7).

## Hard rules (never break)

1. **Marks.** Never draw Google's G, the Google wordmark or any product logo (mail M, map pin geometry, drive triangle, browser, photos pinwheel, calendar "31", the Gemini sparkle). Never a 4-point star that is multicoloured or conic-filled. Brand glyph = the **C mark** (`assets/c-mark.svg`, `.ge-cmark`, `drawCMark`) or the user's own monogram built with the same conic technique (`references/logo-c-mark.md`). AI glyph = the **spark** from `sparkSVG()` (6 rounded tips) or the C mark. **At 24 px and below use `sparkSVG({ size, preset: 'bold' })`**: the default preset's short diagonals vanish at small sizes and it reads as a 4-point cross.
2. **Copy.** Neutral names only: "Ask C", "C Mode", "C Overview", wordmark "Cameron" (`.ge-wordmark`), "Mail", "Trailhead", "Northstar Air", people like "Maya Chen". Never "Gemini", "AI Mode", "Gmail" or another company's real product name inside the UI. On a centred comet hero pill, do not use "Ask anything" (use e.g. "Describe your idea"). "Cameron" and the C mark are this skill's demo brand: for the user's own product put its name in `.ge-wordmark` and build its monogram with the same conic technique (`logo-c-mark.md`, "Swapping in"); never present the C mark as another company's logo.
3. **No network at runtime.** Copy `assets/` into the project and link it relatively. No CDNs, no Google Fonts URLs, no icon fonts. Fonts are the shipped Google Sans Flex woff2 (OFL); icons are vendored Material Symbols Rounded SVGs (Apache-2.0).
4. **No film frames.** Never ship stills or frames from the source film; draw with CSS/SVG/canvas and use your own or public-domain photos.

## When to use / when not

- Use for: AI prompt inputs, "thinking/working" states, agent task and progress UI, voice capture, answers with sources, generated-image reveals, brand intros and end cards, motion specs.
- Don't use for: dense tables and dashboards, long-form reading pages, print, or when the user's brand has its own motion language they want kept. Do not sprinkle energy effects onto unrelated UI: **one lit element per screen**, meaning one element whose light carries state at a time (a comet, a sweep, a running pill's bottom light and stop disc, an igniting under-light). Atmosphere (halftone fields and halos, auras) and resting light that is part of a surface (a card's 2 px bottom edge line, the loader's gloss) do not count. A device family igniting in one 70 ms stagger (a lineup) is one lit event; once lit, its under-lights are resting light.

## Decision flow

Work through the five steps in order: **surface mode -> layout -> components and light -> motion -> verify.**

### 1. Pick the surface mode by what the UI is doing

Full palettes and behaviour: `references/modes.md`.

| The UI is... | Family | Mode class | Ground |
|---|---|---|---|
| thinking, generating, an agent working | dark | `.ge-mode-night` (light only, hero intros), `.ge-mode-navy` (component cloud, one blue ramp), `.ge-mode-ember` (halftone thinking, glass bar), `.ge-mode-underglow` (slabs lit from below, keylines), `.ge-mode-teal` (agentic tasks, mint idle / cyan active) | `#000`, teal `#04090C` |
| asking, answering, listening | light | `.ge-mode-light` (search, prompt card, spectral edge light), `.ge-mode-lavender` (voice, aura at the bottom) | `#FFFFFF` |
| showing a result image | field | `.ge-mode-field` (+ `.ge-field--red` / `--lilac`) flat key-hue field | key hue |
| brand moment (logo, glyphs, icon parade, end card) | paper | `.ge-mode-paper` | `#FFFFFF` |

Mode classes go on any container (`body` or a section) and set the semantic variables every component reads, plus `color-scheme`; components with a light and a dark look follow the nearest mode through `light-dark()`. Change family only on a hard cut, with motion still running (on a scrolling page: a hard edge between sections, no gradient band).

**Image generators span two modes:** prompt and generating are ember (glass pill, accent-trail typing, sparkle halftone); the result is a colour-wash cut (~50 ms) to `.ge-mode-field` in the image's own key hue, set inline on the mode element (`style="--ge-field:#FFB48C; --ge-fog:#24121A"`). Recipe: `modes.md` 4-5.

### 2. Lay it out

- **Centre the hero** to +-1 px; one focal object, atmosphere (halftone, aura) only in the empty space around it, darker behind the hero.
- **Shapes:** circle, stadium (prompt pill: full radius, aspect 3.6 empty -> 4.6 typed, widening symmetrically), portrait card r = 0.168 w, wide card r = 0.267 h, squircle for pops.
- **Scale ladder:** show one component family across watch, phone and desktop; size-match consecutive heroes at cuts; lineups bottom-aligned, heights x1.55 per step.
- **Conversation breaks the frame:** transcript and answer bubbles overhang their container by about 50 dp; the user's bubble is right-anchored, the AI's left. Cards do not: the sources card under an overhanging answer stays inside the column (film: bubble 45 dp outside the screen edge, card about 35 dp inside it).
- **Construction (optional):** full-bleed 1 px keylines tangent to each element's box (`keylineSVG`).
- Web px = dp. Device UI measured in film px needs `zoom: 2` on a wrapper; a phone in exact film dp is `.ge-device.ge-device--dp`. `createVoiceTrack` draws at film size: give it a context scaled by 0.5 (`components.md` C6).
- **Responsive:** card classes ship at their film widths (task card 412, checklist 188, sources 356, bubbles 300 max). Set `--ge-w: 100%` (sources: `--ge-sources-w: 100%`) inside a column of `width: min(440px, 100% - 32px)`. At <= 480 px: card padding 18-20 px, body 14/20, rows 32 px pitch, conversation overhang `min(50px, side padding - 8px)` (about 10 px), loader 72 px. Rebuild canvases (and the halftone `hole`, centred on the hero's box, not the viewport) on `resize`. Auras: `components.md` B5. Bottom docks: the content layer's bottom padding = dock offset + dock height + 32 px (two 64 px circles: 40 + 64 + 32 = 136; labelled call pills, about 84 px tall: 160).

### 3. Pick components and light

**Light follows state** (principle 2):

| State | Light | Recipe |
|---|---|---|
| idle | none: unlit, calm, no glow, no shimmer (an input may keep a 1 px `--ge-line` hairline) | static markup |
| listening (user speaks) | none on the input: the voice glyph carries it (`.ge-wave` in the trail, or the C6 track in a light card) with `.ge-listening` below; lavender adds its aura. No sustained aurora on dark (`createAurora` is a 1.4 s intro, `modes.md` 1) | `waveGlyphHeights`, `listeningDots` |
| hover / intent | edge light fades in 300 ms; secondary chrome dims | `.ge-edge-light--hover` (live pages) or `edgeLightAt` |
| working | moving light: comet orbits (linear, **1.05 s per lap**, clockwise, 35-50% of perimeter) or a sweep (1.13 laps in 720 ms) | `createComet`, `.ge-comet-border`, `edgeLightAt` |
| done | light retracts in 150-170 ms, a crisp 2-3 px rim lingers and fades over 450 ms, then idle | `edgeLightAt`; CSS comet: `--gated` fade, then `--off`; teal: bottom light off in 160 ms, stop-disc glow fades 450 ms, mint check pops 170 ms (`examples/teal-agent-status.js`) |
| arriving / focus | under-light ignites (`--ge-glow` 0 -> 1, 150-200 ms ease-out, 70 ms stagger nearest the light first) | `.ge-underlight` |

**Glow technique by ground** (one per element, never both): dark = additive light (`lighter` / `plus-lighter`, `SPECTRUM_LIGHT`); light = blurred conic halo **behind an opaque fill** (`.ge-edge-light`, `EDGE_LIGHT_SOURCE` at 45-70%); ember = halftone dots, never bloom. A coloured glow a lit element emits on dark (the loader's faint teal `drop-shadow`, the stop disc, the teal pill's 20 px feather) is light; "no shadows on dark" bans dark offset shadows that fake elevation.

**Light primitives and glyphs**

| Need | Markup / call |
|---|---|
| Spectral edge light (light grounds) | `<div class="ge-edge-light" style="--ge-fill:#fff; --ge-short:60px; border-radius:30px">`, each frame `applyEdgeLight(el, edgeLightAt(t))` |
| Comet border (dark, CSS) | `<div class="ge-comet-border ge-comet-border--neutral ge-comet-border--gated" style="border-radius:9999px; --ge-comet-head:120deg; --ge-comet-len:160deg; --ge-comet-on:1"><span class="ge-comet-border__glow"></span>...</div>` |
| Comet (dark, canvas, constant edge speed) | `createComet(g, {path: pillPath(cx,cy,w,h), trail: COMET_NEUTRAL_TRAIL}).render({head, length})` |
| Under-light | `<div class="ge-slab ge-slab--underglow ge-underlight" style="--ge-glow:1">` (`--pill` with `--ge-pill-rim-*`, `--hero`, `--teal`); also works on `.ge-device--slab` and `.ge-watch`. The band is a fixed 120 px: `--ge-underlight-scale` (default 1) keeps it under ~35% of the smallest item's height |
| Aura (light voice) | `<div class="ge-aura"><i class="ge-aura__blob" style="--x:50%; --y:110%; --s:80%; --c:#A5BFFF"></i></div>` |
| Stroke draw with tip glow | `.ge-stroke-draw` (`--ge-draw` 0..1, `--ge-tip-x/-y`) |
| Additive flash | `<div class="ge-flash">` + `el.style.opacity = flashAlpha(t)` |
| C mark | `<span class="ge-cmark" style="--ge-cmark-size:96px; --ge-cmark-angle:0deg"></span>`, `<img src="assets/c-mark.svg">` or `drawCMark(g, {cx, cy, size, angle})` |
| Spark (AI glyph) | `el.innerHTML = sparkSVG({ size: 18 })` (`.ge-spark`, `currentColor`; `preset: 'bold'`) |
| Wordmark | `<span class="ge-wordmark">Cameron</span>` |

**Film-grade light** (`assets/energy-fx.js`, optional, imports `./energy.js`): `underlightTexture` (under-light that wraps corners), `createEdgeLight` (wide-card edge light with the film's hue placement), `createColorField`, `createGradientIcon`, `createDeviceDP` / `placeDevice`, `createStadiumLight` (WebGL hero comet), `createSectionComet` (measured comet cross-section). Use them only for large hero surfaces where the CSS versions fall short; guide: `references/fx.md`.

**Components** (anatomy, sizes, states and full markup: `references/components.md`)

| Class | Minimal markup / note |
|---|---|
| `.ge-prompt-pill` | `<div class="ge-prompt-pill ge-prompt-pill--light" style="--ge-h:60px"><span class="ge-prompt-pill__lead">[icon]</span><span class="ge-prompt-pill__text">Ask anything</span><span class="ge-prompt-pill__trail">[mic]</span></div>`; `--comet --glass --field --teal (.is-running) --light`; text `.is-typed` |
| `.ge-prompt-card` | `__text`, `__row > __add (.is-stop) .ge-spacer __send`; `.is-focus` |
| `.ge-mode-chip` | `<span class="ge-mode-chip">[spark]C Mode</span>` inside a light pill's trail |
| `.ge-caret` | opacity = `caretOn(t, lastKeyTime)` (solid while typing + 500 ms, then 530/530) |
| `.ge-icon-button` | `--ge-size`; `--wide --tall --tile --squircle`; tones `--navy --primary --neutral --ember --underglow --dock --light --close --ghost`. Pressed / toggled: shape changes, fill does not (D1) |
| call controls | voice: two 64 px `.ge-icon-button--light` circles (mic, `--close`), 17 px gap; call: three `.ge-pill-button--translucent` (78 x 56) 7 px apart, 11 px labels (cap top 15 px below the pill), white on a dark or saturated aura, `--ge-ink-2` on the pale lavender aura; markup, toggled and ended states in D1 |
| `.ge-hero-button` | navy at rest; `--ge-hero` 0..1 bottom-lit gradient, `--ge-flash` 0..1 cyan flash |
| `.ge-pill-button` | `--tonal (.is-pressed) --glow --outlined --primary --translucent`. One filled primary per screen: light/lavender `--primary` (blue `#2C7FFB`); teal `style="--ge-fill: var(--ge-accent); color: var(--ge-on-accent)"` (mint); navy `.ge-icon-button--primary` (D3) |
| `.ge-assist-chip` / `.ge-input-chip` | `--primary --light`; input chip `__label __close`; default fill is navy: on a field result use `style="--ge-fill: var(--ge-chip); color: var(--ge-ink)"` |
| `.ge-status-pill` | `--generating` (+ `.ge-sweep`), `--shimmer` (`__text`, drive `--ge-sweep` 0-100%), `--running` |
| `.ge-stop-disc` | glowing teal stop button, `--ge-stop-size` |
| `.ge-avatar-carousel` | `> .ge-avatar` x3, positions from `avatarCarousel(t)` |
| `.ge-morph-loader` | `<svg class="ge-morph-loader" viewBox="-60 -60 120 120">` + `<radialGradient id="ge-teal-gloss">` + `<path d=morphShapePath(...)>`; halo: wrap in `.ge-halftone-halo` |
| `.ge-split-progress` | `__spent __gap __rest`, `--ge-progress` 0..1 |
| `.ge-progress-title` + `.ge-progress-counter` | "Crafting your itinerary..." + `counterValue(t, {from, to, tick: .07})` |
| `.ge-listening` | `__dots > i x3` + "Listening", opacities from `listeningDots(t)`; ink `#3F4344` on light, `--ge-ink-2` on dark (`--ge-listening-ink`) |
| `.ge-wave` | 4-5 `<i>` bars, heights from `waveGlyphHeights(t)` |
| voice track | `createVoiceTrack` on a canvas (dot -> dash -> gradient bar), film px: draw on a context scaled by 0.5 (C6 snippet). Film: a light prompt card's voice state. On a lavender screen it is optional (film shows `.ge-listening` + aura): 48 px tall, `min(480px, 100% - 48px)` wide, centred 24 px above the dock; before speech `amplitude` 0 = dots only |
| `.ge-slab` | `--underglow --teal-glass --frost --soft --wide`; `--ge-slab-w/-h` |
| `.ge-checklist-card` | `__head __title __row (.is-done)`, favourite `__star`; underglow lineup card, 188 wide. A task checklist on teal goes inside `.ge-agent-task-card` (F2b: 36 px rows, 20 px ring, cyan active, mint done) |
| `.ge-agent-task-card` | `__badges > __badge (--brand)`, `__title`, `__body`, `.ge-split-progress`, `__actions` |
| `.ge-image-card` | `--ge-reveal` 0..1, `--ge-fog`, `--ge-aspect`, `--ge-hgt` (fixed 648 px; in a column set `--ge-hgt: auto` and a definite width, e.g. `width: min(720px, 100%)`); on `.ge-mode-field`. Its CSS reveal is blur + fade only; the film's dark-first fog reveal is the canvas recipe in F5 |
| `.ge-sources-card` | `__head`, `__row > .ge-sources-card__icon + __title + __meta`; keep its space in the layout, reveal it, and slide the answer above it up 65 px (F6) |
| `.ge-result-sheet` | `__handle __field __tabs __summary __body __chip __strip` |
| `.ge-chat-bubble` + `.ge-sparkle-chip` | `--query --transcript --answer --teal-in --teal-out --watch` |
| `.ge-greeting` | `<h1 class="ge-greeting">Hi <span class="ge-greeting__name">Jordan</span></h1>` |
| `.ge-device` | `> .ge-device__screen > (.ge-device__status, content, .ge-device__home)`; `--dp` exact film phone; `--slab` clips the status time in its corner (give `.ge-device__status` `style="padding: 3cqw 12cqw 0"` or omit it). Watch: `.ge-watch--analog` / `--display` (plain `.ge-watch` has no fill); no laptop class: H1 "Lineups" |
| `.ge-top-bar` / `.ge-monogram` | app bar with "Ask" field; letter avatar |
| `.ge-inbox` | mail rows, `.is-read`, `__row--far`, `--fade` |
| `.ge-search-home` | head, wordmark, bar, foot; `--ge-lift`, `--ge-chrome` |
| `.ge-overlay` + `.ge-tray` | photo overlay with frosted action tray |
| `.ge-map-card`, `.ge-glass-tile`, `.ge-media-stack` | relief map card; glass icon tile; tilted media cards |
| `.ge-action-bubble` | J3 pop bubbles, `--ge-lit`, `--ge-inner`, tones `--green ... --yellow` |
| `.ge-selection-brackets`, `.ge-cursor` | selection corners (`--halo`); scripted demo cursor (`.is-hand`) |

Worked starters: the table at the top. Each is a page plus an external module, opens from any static server, plays live and accepts `?t=SECONDS` to freeze time (support both: one `render(t)`, fed by the clock or by `?t=`).

### 4. Add motion

Full guide: `references/motion.md`; set pieces with timings: `references/set-pieces.md`.

- **Five canonical curves** (`EASE.*`, `--ge-ease-*`): `settle` (.12,.5,.35,1 · 930 ms) objects; `settleCamera` (.21,.84,.48,.96 · 1200 ms) pull-backs; `emphasizedDecel` (.05,.7,.1,1 · 500 ms) UI arrivals; `push` (.2,1,.5,.9 · 550 ms) macro pushes; `accelerateIntoCut` (.55,0,.9,.45) exits. Aliases for set pieces (`arrive` 870, `cometSweep` 720, `blurReveal` 450, `pop` 170, `rowReveal` 250, `emphasizedAccel` 380, `sheet` 450, `lift` 400 ...), all usable by name in `progress(t, a, b, 'name')`. Component curves measured in `components.md` (task card push-in `[.25,.6,.4,1]`, checklist entrance `[.15,.8,1,1]`, keyboard `[.1,.9,.2,1]`) are passed as arrays and are just as canonical; what is banned is inventing a curve. Measured data: `monotoneCurve(samples)` (never keyframes + bezier), `EASE.cameraPanMeasured`.
- **Springs** (`SPRING`, `springStep`, `--ge-spring-*`): `cameraPan` (omega 12, zeta 1.1), `heroGrow` (8.6, 0.95), `heroShrink` (20, 1.4), `shapeStretch` (22, 0.57), `bubbleDrift` (6.3, 1). Cameras and layout never overshoot; only shapes do.
- **Cadences:** type 50 ms/char; conversation words pop with no tween, 150 ms (user transcript) / 110 ms (AI answer bubble) (`createWordPop` cadence `.15` / `.11`); status dots 200; status hold 450-520; avatar step 300; counter tick 70; rim comet 1050 per lap; caret solid while typing + 500, then 530/530.
- **Stagger ladder** (display text that develops, `createBlurReveal`): letters 68 ms (450 ms each, <= 3-word lines), words 50 ms (350 ms each, +85 ms per line); rows 33 ms (250 ms each, `rowReveal`, rise 9 px), glow ignite 70 ms, grid columns 67 ms. So "AI words" has two numbers by role: 110 ms pops in a bubble, 50 ms blur-reveal stagger for a headline or greeting.
- **Progress:** the counter ticks +1 every 70 ms (62-77), never slower; 14 -> 100 % takes 6.0 s (the film starts at 14), 0 -> 100 % 7.0 s. Tie steps to it: step i of N is done at `from + (to - from) * (i + 1) / N` %, reached at `t0 + (pct - from) * 0.07`; morph the loader only at those milestones; a check pops 0.64 -> 1 in 170 ms (`pop`). A longer real task holds at the last milestone and then ticks on at 70 ms; it never slows the tick.
- **Done, in place** (progress becomes result, `examples/teal-agent-status.js`): retract the light (above); 250 ms later the progress content blur-dissolves out (0 -> 30 px, 380 ms `emphasizedAccel`) while the result blurs in inside the same card (16 -> 0 px, scale 1.04 -> 1, 120 ms, from 60 ms in), its rows rise 33 ms apart; the new headline develops (word reveal); actions pop (170 ms). Keep the card's size; a new object would be a cut on motion instead.
- **Transitions:** cut on motion (incoming already moving, tau 150-330 ms); colour-wash cut (~50 ms); additive flash 167 ms; defocus-out (blur 0 -> 16 px + brightness 1 -> 0, 233 ms); blur dissolve (out 0 -> 30 px 380 ms, in 16 -> 0 px 100-120 ms); one-axis smear (`axisBlur`); perspective exit (rotateY 9 deg, scale .78, blur 10, 150 ms).
- **Time-driven and deterministic:** compute every frame from one `t` (`progress(t, t0, t1, ease)`, `keyframes`, `springStep`); no `Math.random` / `Date.now` / `performance.now` inside render (use `hash`, `noise2`); support a `?t=` freeze for screenshots. CSS `.ge-anim-*` classes and `.ge-edge-light--hover` are for live pages only. User input (keys, Enter, Stop), several sections with their own clocks and the typed accent trail on a real `<input>`: `motion.md` section 7 (events become start times in a log that `render` reads; a demo is a scripted log).
- **Reduced motion:** a scripted flow renders its **final state** (done, answered), not a mid-task frame. An interactive surface keeps its control usable (the prompt in its idle state) and swaps states instantly when the user acts; results appear without the reveal. Swap states without travel; no drift, orbit or parallax. Working = a static 2 px rim instead of an orbiting comet; idle and done stay unlit; a voice indicator shows one static frame.

### 5. Verify (run before claiming done)

1. Serve over HTTP from the project folder: `python -m http.server 0 --bind 127.0.0.1` picks a free port and prints it (a fixed port may already belong to another local server: a 501 on HEAD or requests you did not make mean the wrong server). `file://` breaks ES modules and icon fetches. If Playwright's own Chromium build is missing, launch an installed one: `channel='chrome'` / `'msedge'`, or `executable_path=` the newest `chrome-headless-shell` under the ms-playwright cache.
2. **Zero console errors or failed requests**, and no request leaves the origin (DevTools network, or Playwright `console` / `requestfailed` / `response` listeners).
3. `document.fonts.check('500 16px "Google Sans Flex"')` is true; text is not in a fallback face.
4. Screenshot every state of the flow (freeze with `?t=`; the starters set `html[data-ready]` after the first frame: wait for it, then two `requestAnimationFrame`s), at desktop (1440) and phone (390) widths, plus a `prefers-reduced-motion: reduce` run. States by mode: dark/light prompt = idle, working, done; teal = running (mid-checklist), done, result; lavender = listening, transcript, status (thinking), answering, answered with sources. **Look at them.**
5. Idle shows no glow and no hairline from a zero-length comet; working shows moving light; done leaves no state light after ~0.6 s (teal: no pill bottom light, no stop-disc glow). Lavender: top ~35% of the screen white, bottom corners near the aura colour (`#A5BFFF`-`#B8BEFE`) at both widths.
6. No dark offset shadows on dark modes; no feathered resting edges (except the teal pill); no grey blends; one glow technique per element; one lit element per screen.
7. No Google G, wordmark, product logo, 4-point multicolour star, "Gemini" / "AI Mode" / "Gmail" copy; brand glyph is the C mark or the user's own mark; sparks at <= 24 px use `preset: 'bold'` and show six tips.
8. Timings match the tables: 1.05 s rim laps, 50 ms/char, 110/150 ms word pops, 68/50/33 ms staggers, 70 ms counter ticks, camera without overshoot.
9. Render is a pure function of `t`: two loads of the same `?t=` in one browser launch are pixel-identical (any difference is a state bug). Across launches only GPU-composited blur, glow and scaled edges may differ, on well under 0.1% of pixels.

## The 19 principles as rules

1. **Light is the only ink on dark.** No outline, fill or chrome on dark controls until moving light touches them (a 1 px `--ge-line` hairline is the most an idle input may show).
2. **Glow is state.** Idle unlit; working = moving light; done = retract 150-170 ms, rim 2-3 px, fade 450 ms.
3. **Spectral edges are a fixed hue map revealed by a moving mask.** Hue is bound to angle (light cards: red top, yellow top-right, green right, blue bottom/left, violet top-left). Animate the mask head/tail, never cycle hues. Heads tight and warm, tails broad and cool. Border comets run clockwise; only lasso/select runs counter-clockwise.
4. **Light comes from below.** Strip light under the baseline (fixed px stops 3/10/20/40/80/120 px: `#64A0F5 #4E82DE #3557A7 #1D2F55 #141B2A`); auras pool at the bottom of screens.
5. **One continuous hue wheel, never grey.** Blend around the wheel in OKLab at high chroma (`mixOklab`, `spectrum()`); four plateaus (blue, green, yellow, red) joined by bright bridges.
6. **Crisp silhouette, soft interior.** Resting edges 2-4 px anti-aliased. Softness only from internal blends, motion smear or defocus. Never feather a resting edge (one exception: the teal prompt pill, ~20 px feather).
7. **Colour grows from the centre.** New state floods outward from the medial axis or press point; the old colour survives as a rim.
8. **Shape is a status channel.** Circle, stadium, rounded tile, squircle; loader shapes cookie -> rounded square -> pebble -> clover. Morphs 100 ms (+40 deg spin), idle spin 20-26 deg/s, morph only on milestones, change topology at peak velocity.
9. **Halftone atmospheres fill empty space,** dark behind the hero and never behind the focal object (sparkle lattice 22.5 px for ember; staggered dots 19 x 8 px for teal; 4 px fine dots on lit edges).
10. **Results arrive as colour fields.** Flat full-bleed key-hue field; the image develops from a fog colour, dark/near first, blur 24 -> 0 px over 450 ms (750-800 ms for detailed images), radius tightens 23-29%, scale 0.82 -> 1.
11. **Cut on motion, settle exponentially, accelerate into exits.** Enter already moving, decay with tau 150-330 ms; exits speed up into a hard cut.
12. **The camera breathes and never bounces.** Pull-backs, 2-3%/s drifts, critically damped spring hops. Overshoot only for shapes (~11%).
13. **AI output develops; user input pops.** AI display text (headlines, greetings, typed prompts, status) develops: blur reveal, accent trail, ink shift or gradient sweep. In conversation bubbles both sides pop word by word with no tween (film-measured): the user at 150 ms per word, the AI at 110 ms, its bubble marked by the sparkle chip.
14. **Metronomic rhythm.** One cadence table for the whole product (step 4).
15. **Construction made visible.** Optional keylines `rgba(255,255,255,.22)` tangent to each element's box, moving with the layout.
16. **Near-black on black, near-white on white; no shadows in the dark.** Dark modes: zero elevation shadows (`#16151A` slab on `#000`); emitted glow is light, not shadow. Light modes: only faint cool shadows (`--ge-elevation-*`).
17. **Centre and scale ladder** (step 2).
18. **Hide the seams** in motion and light: hidden hue gap, morph at peak velocity, 50 ms colour wash, additive flash (`#2E4FBE`, 167 ms), blur dissolve, dip to white.
19. **Conversation breaks the frame** (step 2).

Evidence timecodes and do/don't pairs: `references/principles.md`.

## Tokens quick reference

Full set: `assets/tokens.json` (DTCG-like, every value has `src` provenance); as CSS: `--ge-*` in `assets/energy.css`; guide: `references/tokens.md`.

- **Colour is BT.709-true.** The analysis first sampled JPEG stills (a BT.601 decode), which shifted saturated colours by 10-21 levels; every shipped value has been converted and checked against true frames. Use the tokens as they are; never "correct" them toward an old screenshot, and sample your own video only from PNG frames decoded with its own matrix (`references/tokens.md`, "Colour space").
- **Three colour tiers, never mixed in one effect:** `--ge-spectrum-*` opaque fills (`blue #3286FF, teal #06A7BD, green #0DBC5E, lime #8CDC3E, yellow #FECC03, orange #FF8222, red #FB423C, pink #FA4A60, magenta #F667C9, violet #B975F1, periwinkle #6681FF, sky #1B9EDC`); `--ge-spectrum-light-*` light on black (additive, value 120-205); `--ge-edge-source-*` light on white (`#458DFB #9D7DF7 #EE79A7 #FC7768 #FFA435 #F9CD35 #28B47A #2FB6C5` at 45-70% behind fills). Conic lists: `--ge-spectrum-stops` (ring), `--ge-edge-stops`, `--ge-cmark-stops`.
- **Semantic vars every mode sets:** `--ge-bg --ge-surface --ge-surface-2 --ge-surface-3 --ge-ink --ge-ink-2 --ge-ink-3 --ge-placeholder --ge-accent --ge-accent-2 --ge-glow-color --ge-line --ge-caret --ge-chip --ge-on-accent`. Build custom components on these, not raw hex.
- **Type:** `--ge-font-sans` = `'Google Sans Flex', 'Inter Tight', Inter, system-ui, sans-serif`. Only weights **400** (body, placeholders, greetings) and **500** (labels, titles, chips, names). Cap height 0.716 (`.ge-type-cap` with `--ge-cap`). Roles `.ge-type-{display-l 57/64, headline 28/36, title-l 22/28, title 16/24, body-l 16/24, body 14/20, label-l 14/20, label 12/16, label-s 11/16, stage-hero 45}`.
- **Radii:** `--ge-radius-{xs 4, sm 8, md 12, lg 16, xl 20, 2xl 24, 3xl 28, 4xl 36, 5xl 48, full}`, bubble 14. **Space:** `--ge-space-{1 4, 2 8, 3 12, 4 16, 5 20, 6 24, 8 32, 10 40, 12 48, 16 64}`.
- **Glow radii are component-local:** set `--ge-short` (px) to the control's short side; `--ge-glow-r50 = clamp(4px, 0.075 x short, 30px)`, `r10 = 3 x r50 + 10px` (on `.ge-edge-light`, `.ge-glow-scope`).
- **Elevation:** light modes only, e.g. `--ge-elevation-search-bar: 0 3px 14px rgba(32,33,36,.10)`. Dark: `none`.

## Using the assets

```html
<!-- assets/ copied next to the page; all paths relative, no network -->
<link rel="icon" href="assets/c-mark.svg" type="image/svg+xml">   <!-- or your mark; a missing favicon is a console 404 -->
<link rel="stylesheet" href="assets/energy-fonts.css">
<link rel="stylesheet" href="assets/energy.css">
<body class="ge-mode-light"> ... </body>
<script type="module" src="app.js"></script>   <!-- external module: works under CSP script-src 'self' -->
```

```js
import { edgeLightAt, applyEdgeLight, loadIcon, sparkSVG } from './assets/energy.js';
slot.innerHTML = await loadIcon('mic');    // reads assets/icons/mic.svg (resolved next to energy.js); size via --ge-icon-size
```

Variants are BEM modifiers (`.ge-pill-button--glow`), states are `.is-*`. Components are web px (1 px = 1 dp). **Icons:** `assets/icons/` holds about 140 Material Symbols Rounded (`NAME.svg`, `NAME_fill.svg`, `NAME_w300.svg`; list the folder, it is the source of truth). The installed skill has no fetch tool (`tools/fetch-icon.py` lives only in the source repository). Missing one: vendor it once from the upstream URL in `assets/icons/README.md` if the user allows a download, otherwise use the nearest vendored glyph and carry the state in shape and `aria-pressed` (e.g. camera off = `videocam` on a toggled button; `mic_off` is vendored). Never hotlink. Never use `→` (missing from the lite font); use the `arrow_forward` icon.

## Anti-patterns (they look "AI-ish" but are wrong here)

| Wrong | Right |
|---|---|
| Purple-pink gradient blobs everywhere, mesh-gradient backgrounds | Calm monochrome ground; colour only as light on one active element, or a bottom aura in lavender mode |
| Glow or shimmer on idle elements, "breathing" buttons | Idle is unlit; light means working |
| Soft feathered edges, glassmorphism blur on every card | Crisp 2-4 px edges; softness only inside or in motion |
| Grey gradients, desaturated blends, RGB mixing through mud | Continuous hue wheel, OKLab mixing (`mixOklab`) |
| Drop shadows on dark UI | Zero shadows on dark; contrast from light and type |
| Rainbow that cycles hue over time | Fixed hue map by angle, moving mask |
| 4-point multicolour sparkle, conic-filled star; a default spark at 18 px that reads as a cross | Monochrome 6-point `sparkSVG()` (`preset: 'bold'` at <= 24 px) or the C mark |
| Google G, wordmark, product icons, "Gemini", "AI Mode" | C mark, "Cameron" wordmark, "C Mode", generic Material Symbols |
| Bouncy camera or layout, elastic overshoot on panels | Critically damped camera; overshoot only on shape stretch |
| AI headline that pops in, user text that fades in | AI display text develops (blur/ink/accent); bubbles pop (user 150, AI 110 ms/word) |
| Random easing per element, 300 ms default everything | The five curves and the cadence table |
| Comet speed by conic angle on a long pill | Arc-length comet (`createComet`, constant px/s) |
| Mixing additive light and behind-fill halo on one element | One glow technique per element, by ground |
| Hex values copied from screenshots or old notes | The shipped BT.709 tokens |
| Hotlinked fonts/icons, Google Fonts URL | Shipped woff2 + vendored SVG icons |

## Pitfalls that bite most often

Full list with causes: `references/pitfalls.md`.

- **Comet off state:** `--ge-comet-len: 0deg` still leaves a hairline. Use `.ge-comet-border--gated` + `--ge-comet-on` 1 -> 0 to fade it, then `.ge-comet-border--off`.
- `.ge-comet-border` moves by conic angle (uneven on pills wider than ~3x their height): use `createComet` for working loops there.
- `.ge-edge-light` needs an opaque `--ge-fill` and a border-radius; other elements reading `--ge-glow-r50` need `.ge-glow-scope`. `.ge-edge-light--hover` is a CSS transition: never inside a time-driven view.
- Canvas primitives never clear (`clearRect` first). Size canvases to CSS px x `devicePixelRatio` (cap 1.5-2), `setTransform(dpr, 0, 0, dpr, 0, 0)`; `getContext('2d', { willReadFrequently: true })` when you read pixels back or need blur identical across runs.
- Frame-exact rendering: hide culled elements with `visibility: hidden` / `''` (never `'visible'`; `''` falls back to your stylesheet, so keep the stylesheet default visible); no `will-change: transform` on sub-pixel movers; `plus-lighter` instead of `screen` inside rounded clipped containers; snap frozen times with `Math.round(t * 60) / 60`.
- Stage-sized defaults: `createAurora`, `createHalftone*`, `keylineSVG` default to 1920 x 1080 and take film px (aurora `falloff` 215, halftone `pitch` 22.5): pass `width` / `height` of your canvas or viewport and scale px options by `height / 1080`. `rectsInStage(els, root)` returns px of `root` (pass your page container).
- `light-dark()` needs Chrome 123 / Safari 17.5 / Firefox 120; it follows the nearest mode's `color-scheme`.
- Wait for `document.fonts.ready` before measuring layout for paths and keylines.
- `createVoiceTrack` is sized in film px (dot r 6, dash 24 wide, bar 25, pitch 27.5, 270 px/s): scale the context by 0.5 and pass film-px geometry; for continuous speech pass `fronts: null, preLight: null` and drive `amplitude` from the time each cell crossed the playhead (C6).
- `.ge-*` components set `display`, so the `hidden` attribute does not hide them: toggle `style.display` or `visibility`.

## Trademark and licensing

Unofficial study, not affiliated with Google. Skill code and tokens MIT; Google Sans Flex SIL OFL 1.1 (ship `assets/fonts/OFL.txt`, keep the font name, never bundle proprietary Google Sans or Product Sans); Material Symbols Apache-2.0. The C mark is original. Techniques (conic glyphs, edge light, comets) are free to use; marks, product names and trade dress are not. Details and the neutral-copy map: `references/trademark-and-licensing.md`.

## Reference files

`references/principles.md` · `references/modes.md` · `references/tokens.md` · `references/components.md` · `references/motion.md` · `references/fx.md` · `references/pitfalls.md` · `references/set-pieces.md` · `references/logo-c-mark.md` · `references/film-atlas.md` · `references/trademark-and-licensing.md` · `assets/README.md` (full energy.js / energy-fx.js API) · `assets/icons/README.md`
