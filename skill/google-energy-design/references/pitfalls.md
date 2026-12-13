# Pitfalls and rendering gotchas

Everything here was hit while building the reference site (nine 1:1 scene rebuilds, a component gallery, four starter pages). Each item says what goes wrong and what to do. SKILL.md lists the ones that bite most often; this file has the rest.

## Colour

- **Use the shipped values; do not re-sample.** Every colour in `tokens.json`, `energy.css`, `energy.js` and `energy-fx.js` is BT.709-true (why: `tokens.md`, "Colour space"). Hex values copied from older copies of this skill, from blog posts or from JPEG stills of a video are usually BT.601 decodes: saturated colours come out shifted (green `#1BD560` vs the true `#0DBC5E`, red `#EB2F3E` vs `#FB423C`). Greys and near-whites are unaffected.
- If you sample your own reference video, decode it with its own matrix: `ffmpeg -i in.mp4 -vf "scale=in_color_matrix=bt709:in_range=tv,format=rgb24" -frames:v 1 f.png` for HD material. Sample PNGs, never JPEG frames.
- Material-style UI estimates are kept as is and are not film samples: light caret `#1A73E8`, link `#0B57D0`, danger `#B3261E`, secondary inks `#444746` / `#5F6368`, elevation shadow tints, and the neutral comet ramp `#7CC4FF #9B8CFF #FF8FB1 #FFC66B` (a design choice).

## CSS

- **Comet border off state.** `--ge-comet-len: 0deg` still anti-aliases a hairline on the caps. Add `.ge-comet-border--gated` and drive `--ge-comet-on` (0..1) to fade the ring and its glow out, or add `.ge-comet-border--off` to stop painting it. Never leave a zero-length comet as the "off" state.
- `.ge-comet-border` moves by conic angle, so edge speed is uneven on pills wider than about 3x their height; use `createComet` (constant px/s) for working loops there.
- `.ge-edge-light` needs an opaque `--ge-fill` and a border-radius on the host. Any other element that reads `--ge-glow-r50` needs `.ge-glow-scope` and `--ge-short`.
- `.ge-edge-light--hover` is the hover for **live pages** (a CSS transition on registered properties, instant under reduced motion). In time-driven views drive `--ge-edge-*` from your render function (`applyEdgeLight`); an inline variable written by JS overrides the hover rule.
- `light-dark()`: components that need a light and a dark value (map card, glass tile, monogram, top bar, inbox, search home, tray, cursor) follow the used `color-scheme`. Every `.ge-mode-*` sets it, so the nearest mode wins and nesting works; force a side with `style="color-scheme: dark"` (or `.ge-map-card--dark` / `--light`). Outside any mode the page's own scheme decides. Browser floor: Chrome 123, Safari 17.5, Firefox 120.
- Mode classes are an explicit list (`.ge-mode-night`, `-paper`, `-navy`, `-ember`, `-field`, `-underglow`, `-teal`, `-light`, `-lavender`). `.ge-mode-chip` is a component, not a mode; your own `ge-mode-foo` class gets nothing.
- `.ge-underlight--pill` rim: `--ge-pill-rim-top` defaults to 0.4 of the bottom rim. The film's top rim is weaker (about 0.15); set it lower for close-up hero pills.
- `.ge-icon` size comes from `--ge-icon-size`; `loadIcon`'s `size` option is overridden by CSS.
- Grid components accept wrappers around icons (`.ge-sources-card__row` puts any non-title/meta child in column 1); `.ge-sources-card__icon` is the explicit slot.
- The lite font has no `→`: use the `arrow_forward` icon (or `arrow_upward` rotated).
- `.ge-*` components set their own `display`, so the `hidden` attribute does not hide them (energy.css has no `[hidden]` rule). Toggle `style.display = 'none'` / `''`, or `visibility`.
- Card and bubble classes ship at film widths with fixed padding (task card 412, checklist 188, sources 356, bubbles 18/20 px padding, 16/24 type). They do not adapt by themselves: set `--ge-w: 100%` / `--ge-sources-w: 100%` and add a <= 480-600 px rule (`components.md` F4, G1).
- Aura blobs size by container width (`--s` %), so a desktop aura nearly vanishes on a phone (`components.md` B5).
- Device UI measured in film px needs `zoom: 2` on a wrapper (1 dp is about 2 film px); `zoom` keeps text crisp where `scale` would blur it.

## JavaScript

- `loadIcon(name)` resolves icons relative to `energy.js` (`ICON_BASE = new URL('./icons/', import.meta.url)`), so keep `icons/` next to `energy.js`, or pass `{ base }`.
- Canvas primitives (`createComet`, `createAurora`, `createHalftone*`, `drawCMark`, `drawConicRing`, `energy-fx` renderers) never clear: `clearRect` first. Size the canvas to CSS px x `devicePixelRatio`, cap the ratio at about 1.5-2 (big blurred fields cost a lot and gain nothing above that), and `setTransform(dpr, 0, 0, dpr, 0, 0)`.
- Canvases you read back (`getImageData`) or whose `filter: blur()` must be bit-identical across runs: `canvas.getContext('2d', { willReadFrequently: true })` (software-backed; GPU blur differs slightly between runs and seek histories).
- `createComet` skips its core line when `core <= 0.3`, which gives a pure-glow comet. Its strokes are round-capped segments: very wide flares stack alpha and over-brighten. Keep the defaults, or use `energy-fx` `createSectionComet` for a large hero comet.
- `createComet` with an inside/outside split (`shape`) can show faint hard ends at the head and tail on open paths; pass `shape: null` if they show.
- `createVoiceTrack` draws in film px with fixed dot / dash / bar sizes; draw it on a context scaled by 0.5. Its default `fronts` / `preLight` model one burst at `voiceStart`; for continuous speech pass `null` for both, or old cells stay lit at the left edge as a ghost of the burst (`components.md` C6).
- `sparkSVG` default preset below about 24 px reads as a 4-point cross: use `preset: 'bold'`.
- Settling the morph loader with `rotation - k * (rotation % 90)` jumps unless the end shape is the circle.
- `createHalftoneDots` / `createHalftoneSparkle` bake `width`, `height` and `hole` at creation: recreate them on `resize`, with the hole centred on the hero's bounding box.
- Stage defaults: `createAurora`, `createHalftone*`, `keylineSVG` default to `width` 1920 / `height` 1080 and px options in film px; on a web canvas pass your size and scale those options (`modes.md` 1 and 4). `rectsInStage(els, root)` measures relative to `root` (any container; it undoes a CSS scale on it).
- `.ge-prompt-pill__text` is `flex: 1` with `overflow: hidden; text-overflow: ellipsis`: an inline-block child of your own is clipped, and its width is the slot's, not the text's. Measure a `width: max-content` mirror.
- `createBlurReveal` units are inline spans (kerning kept) that rise with `position: relative; top`; per-unit `transform` does nothing on them. Pass `display: 'inline-block'` for the old behaviour.
- `createTypewriter` and `createWordPop` add a 1 ms epsilon so a glyph never lands a frame late on a 60 fps grid.
- `cMarkMorph` / `drawCMarkMorph` follow the measured table (size to 356, a 3-degree gap still open on the last frame, blur at most 2 px). Freeze-frames mid-morph look muddy on purpose; it lasts 6 frames.

## Time, determinism and screenshots

- Render from one time value only (`render(t)`): no `Date.now`, `performance.now` or `Math.random` inside it, no accumulated state, no CSS transitions or animations on things the time drives. Use `hash`, `rng(seed)`, `noise1/2`, `fbm2`.
- Snap frozen times to the frame grid when you compare against video: `t = Math.round(t * 60) / 60`. `?t=16.033` and `?t=16.0333` should render the same frame.
- Hide culled elements with `visibility: hidden` and show them with `''` (inherit), never `'visible'`: `visible` overrides a hidden ancestor. `''` removes the inline value, so the stylesheet rule wins again: if your CSS hides the element by default, `''` keeps it hidden. Keep stylesheet defaults visible and hide from JS (or toggle a class).
- Never put `will-change: transform` on elements that move by sub-pixel amounts each frame: the compositor rasterises them once and their pixels then depend on the history.
- Avoid `mix-blend-mode: screen` inside rounded, overflow-clipped containers (Chromium renders the clip edge wrongly); use `plus-lighter` there. Isolate blended or transformed content inside a device screen with `isolation: isolate; clip-path: inset(0 round R)`.
- Headless screenshots: wait for the page's ready flag (`html[data-ready]`, set after the first frame) and then two animation frames or 150-200 ms before capturing; opacity and blend changes can lag one compositor frame.
- If Playwright's bundled Chromium build is missing, launch an installed browser (`p.chromium.launch(channel='chrome')` or `'msedge'`) or pass `executable_path` of the newest `chrome-headless-shell` in the ms-playwright cache.
- Headless Chromium can lose WebGL contexts shortly after creation (console `CONTEXT_LOST_WEBGL`, restored about 1 s later). Handle `webglcontextlost` / `webglcontextrestored` (`createStadiumLight` does) and wait before capturing.
- Blur-heavy canvases differ by a few levels between browser launches; compare renders inside one browser launch, not across runs.
- Wait for `document.fonts.ready` before measuring layout (pill paths, keylines); fallback-font metrics give wrong geometry.

## Page setup

- Serve over HTTP; `file://` breaks ES modules and icon fetches. `python -m http.server 0 --bind 127.0.0.1` takes a free port and prints it; a busy fixed port can silently hit another local server.
- Add `<link rel="icon" href="assets/c-mark.svg" type="image/svg+xml">` (or your own mark): a missing favicon is a console 404 that fails a zero-error check.
- No inline scripts if the page runs under a strict CSP (`script-src 'self'`): put code in an external module; inline `style` attributes are fine.
- Reduced motion: scripted flows render end states; interactive ones keep the control usable and swap states instantly. Keep state changes (text, rim) but drop travel, orbit, drift and parallax; the CSS `.ge-anim-*` and hover transitions already switch off.
- Starters sit in `examples/` and link `../assets/`; a page next to `assets/` links `assets/` (HTML and the JS import).
