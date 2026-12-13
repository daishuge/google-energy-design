# Surface modes

Nine surfaces in three families. All hex values here are BT.709-true, the same as the tokens (`tokens.md`, "Colour space"). Pick by what the UI is doing:

- **Dark-light** (night, navy, ember, underglow, teal): thinking, generating, an agent working.
- **Light-aura** (light, lavender): asking, answering, listening.
- **Paper** (paper, field): brand moments and finished results.

Change family only on a hard cut with motion still running (film cuts at 4.367, 10.717, 16.583, 18.650, 27.800, 49.000).

Each mode is a class (`.ge-mode-*`) that sets `background`, `color`, `color-scheme` and the semantic contract: `--ge-bg --ge-surface --ge-surface-2 --ge-surface-3 --ge-ink --ge-ink-2 --ge-ink-3 --ge-placeholder --ge-accent --ge-accent-2 --ge-glow-color --ge-line --ge-caret --ge-chip --ge-on-accent`. Raw palettes are `--ge-{night|paper|navy|ember|field|underglow|teal|light|lavender}-*` and `color.mode.*` in `assets/tokens.json` (keys: spectralNight, paper, navyField, emberHalftone, colorField, underglowNight, tealAgentic, lightSearch, lavenderVoice).

---

## 1. Spectral Night `.ge-mode-night`

- **Use for:** hero intros, a single prompt that is "listening", splash moments. Film 0.00-4.35.
- **Ground:** `#000000`. **Surfaces:** none (light only). **Ink:** `#FFFFFF`, 400.
- **Light:** additive, `SPECTRUM_LIGHT` tier. Aurora strip along the bottom `#153569 #0A6C64 #11904B #9AB228 #D0A90E #CF870F #C13530 #A84478 #7053B2 #3357B4` with `I = exp(-h / 215 px)`; comet head `#3C86C5`, tail `#464D7F`; violet haze `#160C17` bottom-left. Interior wash under the comet `#172414`-ish (the inner-wash pass of `createComet`).
- **Behaviour:** the shape exists only where the comet runs (principle 1). Comet length 50.7% of perimeter in the hero, 35-45% for working rims.
- **States on a live page:** idle = the pill's 1 px `--ge-line` hairline (`rgba(255,255,255,.14)`; `.ge-prompt-pill--comet` has none built in: `box-shadow: inset 0 0 0 1px var(--ge-line)`, dropped while the comet runs); **listening** (not in the film) = still unlit: the trail mic becomes a white `.ge-wave` (`waveGlyphHeights`), the status line becomes `.ge-listening` (mode ink), voice words may pop into the pill at 150 ms; working = comet; done = retract, rim, then the hairline again.
- **The aurora is an intro, not a state light.** It rises from the bottom edge and slides right -> left in 1.417 s, then leaves a dim violet haze until ~3.25 s; the light streak and comet start while it fades (film overlap 0.9-1.5 s). Do not hold it on as a "listening" light: frozen, its strip reads as a muddy red/blue band. On a web canvas pass `width` / `height`, `xFrom: 4099 * W / 1920`, `xTo: -205 * W / 1920`, and scale `falloff` (215) and `blur` (20) by `H / 1080`.
- **Secondary actions** (replay, "see the result"): text buttons, no fill or border: 14/20 500 in `--ge-ink-2`, `--ge-ink` on hover, a 2 px `--ge-line` focus ring. Night and ember have no filled buttons.
- **Accent / glow-color:** `--ge-spectrum-light-comet-head`.
- **Primitives:** `createAurora`, `createComet` (hero size: `energy-fx` `createStadiumLight` / `createSectionComet`), `.ge-prompt-pill--comet`, `.ge-comet-border--gated`.
- **Starter:** `examples/dark-prompt-hero.html`.

## 2. Paper Spectrum `.ge-mode-paper`

- **Use for:** logo and glyph moments, end cards, icon parades, bubble grids, onboarding brand screens. Film 4.37-10.70 and 42.08-49.0.
- **Ground:** `#FFFFFF`. **Surfaces:** gradient glyphs, tonal bubbles. **Ink:** `#0B0B0B`; cut-outs white.
- **Colour:** opaque `SPECTRUM` tier, 12-stop wheel `#3286FF #06A7BD #0DBC5E #8CDC3E #FECC03 #FF8222 #FB423C #FA4A60 #F667C9 #B975F1 #6681FF` (+ sky `#1B9EDC`); satellites `#39D8F6 #FEEA1E #FE618B #9C9DFE`.
- **Light:** none; energy comes from conic colour motion and centre-out wipes.
- **Accent:** `--ge-spectrum-blue`; caret `#1A73E8`.
- **Primitives:** `.ge-cmark`, `drawCMark`, `drawCMarkMorph`, `drawConicRing` + `orbitParticles`, `.ge-action-bubble`, `.ge-stroke-draw`, gradient icons (`energy-fx` `createGradientIcon`), colour fields (`createColorField`).

## 3. Navy Field `.ge-mode-navy`

- **Use for:** component galleries, tool palettes, "the system is generating" with a single blue ramp. Film 10.72-14.0.
- **Ground:** `#000000`. **Surfaces:** `#151419 #17161B #181C1D #101012`; containers `#1A2F76 #14255C`.
- **Ink:** `#ECEBF1 #C5C5CA #A8A8AD`; on-container `#9EBFF8`; placeholder `#3A3B3D`.
- **Light / accent:** primary `#3269ED`; hero gradient `#366FF2 -> #6DADFA` (bottom-lit); hero flash `#8DDEFD`; sweep `#348AFF -> #49C6FC`; rim comet `#4A7ADD` (1.05 s per lap); cut flash `#2E4FBE` (additive, 167 ms); pressed label warm cream `#F3E5BA`.
- **Behaviour:** hero focus (scale x1.47-1.49 on `SPRING.heroGrow`, cyan flash peaks +170-200 ms); previous hero shrinks faster (`heroShrink`) and dims to navy. No idle float.

## 4. Ember Halftone `.ge-mode-ember`

- **Use for:** "thinking" moments around a typed prompt; private, warm, nocturnal. Film 14.85-16.57.
- **Ground:** `#000000`. **Surfaces:** glass `rgba(6,3,8,.9)` with backdrop blur 0.25 H, keys `#252526`, buttons `#1F1F1F`.
- **Ink:** text `#989698`, caret `#939091`, icons `#FFFFFF`.
- **Light:** **halftone, never bloom.** Sparkle lattice (45 deg, pitch 22.5 film px) hue-drifting `#3D1816 -> #612630 -> #6C3862 -> #4D3C70` once per shot (~1 s), gain 0.45 -> 1 in 500 ms, bottom ~20 deg bluer. Typed accent trail `#A34856 -> #944B9D` decaying to grey in ~420 ms. Rim speculars `rgba(255,255,255,.47)` top at 33% width, bottom at 70%.
- **Primitives:** `createHalftoneSparkle`, `createTypewriter`, `.ge-prompt-pill--glass`, `.ge-keyboard`; send / stop in the pill: `.ge-icon-button--ember` (40 px `#1F1F1F` circle, white `arrow_upward` / `stop`), the only control fill this mode has.
- **Halftone on a web page:** `pitch` = 22.5 x max(0.7, viewport height / 1080) css px on a dpr-scaled context (about 19 at 900 px, 16-18 on phones); `hole` = the pill's centre, `r` = 0.6 x pill width, `sx` = pill width / pill height capped at 2.5, so the field is dark behind the prompt. Gain: idle 0.55-0.6 (the film's 0.45 sat behind a lit phone; on a bare black page it nearly vanishes), working 1.0, ramped over 500 ms on `settle`. Hue stays warm: the film drifts wine `#3D1816` -> `#612630` -> plum `#6C3862` -> violet `#4D3C70` once per shot; for a page that lives in ember keep the render param `drift` (0..1 progress; the creation option `drift` is seconds per full drift) within 0..0.67, and go to violet only as the generating state deepens. Watch the bottom tint too (`bottomTint '#493C74'`): pass `bottomTint: null` if the whole field turns lilac.
- **Status while generating** (not in the film): one line under the pill, 14/20 400 `--ge-ink-2`, messages swap hard and hold >= 1.2 s each, dots from `statusDots` (200 ms); no shimmer (that is the light/lavender status pill).
- **Image generator recipe (ember -> field, SP9):** (1) idle: glass pill 3.6 H wide, centred, halftone at idle gain; (2) typing: accent-trail glyphs (`motion.md` 7 for a real `<input>`), the pill widens symmetrically toward 4.6 H, caret solid then blinking; (3) submit: send becomes stop (one frame), halftone gain -> 1 and hue toward plum, status line; (4) result: 3-frame colour-wash cut (50% / 75% of the field colour over the ember screen, then the field), the image card develops from its fog (F5), caption develops (word reveal, 50 ms), action chips pop 33 ms apart; (5) "New image" cuts back to ember with the pill focused.

## 5. Colour Field `.ge-mode-field`

- **Use for:** presenting a generated or selected image as the result. Film 16.58-18.63.
- **Ground:** the image's key hue, flat, no noise or vignette: sky `#B1E5FE` (default), `.ge-field--red` `#FC4D40`, `.ge-field--lilac` `#E0BDF6`. For your own image set both inline on the mode element: `<section class="ge-mode-field" style="--ge-field:#FFB48C; --ge-fog:#24121A">`.
- **Picking the key hue:** the film uses either a light tint of the image's dominant hue (sky `#B1E5FE`, lilac `#E0BDF6`) or, for a subject that is one bold colour, that colour itself (red `#FC4D40` behind the red parka). For a mixed scene (a sunset) take the light tint (OKLCH L about 0.85, C 0.08-0.14) so the photo stays the darkest, richest thing on screen. Fog = the image's darkest large region for a dark-first reveal (`#23110D`-like), or white for a light, detailed subject (the lilac flower).
- **Foreground:** ink `#0B0B0B` / `#1F1F1F` from the mode (wordmark `.ge-wordmark--mono` or the spectrum wordmark, links in `--ge-ink-2`); chips: `.ge-assist-chip` with `style="--ge-fill: var(--ge-chip); color: var(--ge-ink)"` (white 40%); no shadows, no borders.
- **Fog (reveal start):** `#82D1ED` / `#23110D` / `#FFFFFF`.
- **Behaviour:** image card with no border or shadow develops from fog (dark/near first), blur 24 -> 0, radius tightens 23-29%, scale 0.82 -> 1 on `settleCamera`. Between results use a 3-frame colour-wash cut (~50 ms).

## 6. Underglow Night `.ge-mode-underglow`

- **Use for:** device families, product lineups, cards that "arrive", watch faces, spec-sheet moments. Film 18.65-21.38.
- **Ground:** `#000000`. **Surfaces:** slab `#16151A`, icon slab `#151B28`, bubble `#202427`, rim `#26252A`. **Ink:** `#EBECF5`.
- **Light:** under-light with fixed px stops 3/10/20/40/80/120 -> `#64A0F5 / #4E82DE / #3557A7 / #1D2F55 / #141B2A` (screen blend, ~1.4x brighter at the side rims); watch ice `#A8CCFC`; keylines `rgba(255,255,255,.22)`.
- **Behaviour:** glows ignite 150-200 ms ease-out, 70 ms stagger from the item nearest the light (right -> left in the film); keylines track every bbox; consecutive heroes size-matched.
- **Primitives:** `.ge-underlight` (pill rim per side: `--ge-pill-rim-*`), `.ge-slab--underglow`, `.ge-pill-button--glow`, `keylineSVG`, `.ge-map-card`, `.ge-checklist-card`, `.ge-device--dp`; film-grade slabs: `energy-fx` `underlightTexture`.

## 7. Teal Agentic `.ge-mode-teal`

- **Use for:** agents doing multi-step tasks: task cards, progress, running prompts, agent chats. Film 21.40-27.78.
- **Ground:** `#000D0F` (field) / `#04090C`. **Surfaces:** prompt `#012521` (running `#0A3232`), card `#111D1A`, bubbles `#082F2A` / `#03B19E`.
- **Ink:** `#DCEFEC`, secondary `#9AAFAC`, action `#52B8AD`, placeholder `#9BB6B3`.
- **Light:** one hue family. Mint `#01B5A1` = idle, at rest and done (done checks, the one filled primary action); cyan `#00D4FE` = active right now (the current step); gloss `#13DCD1 -> #0DAEA0`; edge light `#6AD0D6` (2 px bottom line + side rims); halftone dots `#265656` (staggered 19 x 8 film px, ribbons along frame edges). Running prompt: lighter fill + bottom light up to `#4CA8AA` + glowing stop disc `#149090` with a `#ACF3F7` rounded-square glyph.
- **Behaviour:** split progress advances linearly; counter +1 every 62-77 ms; morph loader on milestones; task card pushes in 0.80 -> 1 (~450 ms). Done (not in the film; built from principle 2): pill bottom light retracts 160 ms, stop-disc glow fades 450 ms, mint check pops 170 ms, then the card's progress becomes the result in place (`components.md` F4).
- **Lit element:** while running, the running prompt pill. The halftone field, the loader halo and the card's 2 px bottom edge are atmosphere and resting light.
- **Primitives:** `.ge-agent-task-card` (+ F2b task checklist), `.ge-split-progress`, `.ge-morph-loader` in `.ge-halftone-halo`, `.ge-prompt-pill--teal.is-running` + `.ge-stop-disc`, `createHalftoneDots`.
- **Starter:** `examples/teal-agent-status.html`.

## 8. Light Search `.ge-mode-light`

- **Use for:** search, prompt cards, answer pages, anything "asking". Film 27.80-30.90.
- **Ground:** `#FFFFFF`. **Surfaces:** card `#ECF0F3`, chip `#DBDFE2`, hairline `#EBEBEB`, footer `#F2F6F7`.
- **Ink:** `#0B0B0B`, UI `#1F1F1F`, placeholder `#828388`; caret `#1A73E8`; action `#2C7FFB`.
- **Light:** blurred conic halo **behind opaque fills** using `EDGE_LIGHT_SOURCE` `#458DFB #9D7DF7 #EE79A7 #FC7768 #FFA435 #F9CD35 #28B47A #2FB6C5` at 45-70% (`.ge-edge-light`, `--ge-edge-stops`). Waveform bars `#BD95F6 / #447FF3 / #7C88EC`.
- **Behaviour:** hover = glow fades in 300 ms + arc rotates 90 deg CCW (`push`, 570 ms) + chrome dims; working = 1.13 laps in 720 ms (`cometSweep`); done = retract 150-170 ms (blue goes first), rim 2-3 px fades over 450 ms. Faint cool shadows only (`--ge-elevation-*`).
- **Primitives:** `.ge-edge-light` (+ `--hover` on live pages; wide cards: `energy-fx` `createEdgeLight`), `.ge-prompt-pill--light`, `.ge-prompt-card`, `.ge-mode-chip`, `.ge-search-home`, `.ge-cursor`, `createVoiceTrack`.
- **Starter:** `examples/light-search-answer.html`.

## 9. Lavender Voice `.ge-mode-lavender`

- **Use for:** voice capture, live conversation, transcripts, status while the assistant reads your data, answers with sources. Film 30.92-42.08.
- **Ground:** `#FFFFFF` (status scene `#E9F3FD`). **Surfaces:** `#F6FAFD`, frost `#EBEFF8`, bezel `#ECF1F5`.
- **Ink:** `#0B0B0B`, `#1F1F1F`, `#444746`; peak ink `#436AD1`; link `#0B57D0`; danger `#B3261E`.
- **Light:** aura blobs pooled at the bottom, hue drifting mint `#D5F8FA` -> sky `#BDE0FF` -> periwinkle `#A5BFFF` -> lavender `#B8BEFE`, plus a white centre spotlight; warm call variant `#B980E3 -> #F77896` with under-red `#D54239`. Status shimmer `#3C4043 -> #4571D5 -> #A7AAE9`; set the aura colour with `--ge-aura`.
- **Behaviour:** greeting word reveal + ink shift `#A6BBF3 -> #436AD1 -> black` over 600 ms; transcript pops 150 ms/word, right-anchored; status pill blurs in 100 ms, dots 200 ms, sweep 400 ms per message; answer pops 110 ms/word (no tween); sources card rises 430 ms and pushes the answer up 65 dp.
- **States:** listening (dots + "Listening"), transcript, thinking (blur dissolve to the `#E9F3FD` status field + shimmer pill), answering, answered with sources. There is no comet or edge light in this mode: the aura and the cadence carry the energy, so "idle shows no glow" means no glow on controls and bubbles.
- **Voice indicator:** `.ge-listening` and the aura. The scrolling waveform track (`createVoiceTrack`) is the light prompt card's voice state (s07); use it here only by choice (`components.md` C6, "On a lavender screen").
- **Controls:** two 64 dp `.ge-icon-button--light` circles 17 dp apart (mic, close); a live call uses three `.ge-pill-button--translucent` 78 x 56 with labels below (`components.md` D1: label ink by ground, toggled and ended states). The film dissolves the controls with the phone for the thinking screen; a real call keeps them (`examples/lavender-voice.js`, `LIVE_CALL = true`).
- **Primitives:** `.ge-aura` (`--screen` base; responsive sizes in `components.md` B5), `.ge-greeting` + `createBlurReveal`, `.ge-chat-bubble--transcript` / `--answer` + `createWordPop`, `.ge-status-pill--shimmer`, `.ge-sources-card`, `.ge-top-bar`, `.ge-inbox`, `.ge-overlay` / `.ge-tray`, `.ge-device--dp`.
- **Starter:** `examples/lavender-voice.html`.

---

## Mode chooser at a glance

| Question | Answer -> mode |
|---|---|
| Is an agent or model working right now? | yes -> a dark mode (teal for tasks, ember for thinking around a prompt, navy for a tool surface, night for a one-off hero) |
| Is the user asking or listening to an answer? | yes -> light (typed) or lavender (voice) |
| Is it a brand or logo moment? | paper |
| Is it showing a finished image? | field |
| Is it a family of devices/cards arriving? | underglow |
