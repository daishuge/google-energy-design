# Icons

Material Symbols Rounded by Google, licensed under the Apache License 2.0
(https://www.apache.org/licenses/LICENSE-2.0); the full licence text is in
`LICENSE-APACHE-2.0.txt` in this folder, keep it next to any icons you ship. Each file names the symbol and the licence in a
comment. Vendor what you use; never hotlink at runtime, never hand-draw product logos.

## Files

- `NAME.svg`: outline, weight 400. `NAME_fill.svg`: filled, weight 400.
- `NAME_w<N>.svg` / `NAME_w<N>_fill.svg`: other weights (100-700 in steps of 100). The film's UI
  is mostly weight 400; thin glyphs next to light text can use 300, heavy dock glyphs 500.
- All files are normalised to `viewBox="0 -960 960 960"`, `width="24" height="24"`,
  `fill="currentColor"`.

Use them as `<img src="assets/icons/mic.svg" alt="">` or inline with energy.js
`await loadIcon('mic')` (inline SVG follows `color` and is sized by `--ge-icon-size`; the default
base is this folder, resolved next to energy.js). Other weights: `loadIcon('mic_w300')`.

## Getting a missing icon

Common gaps in this set: `videocam_off`, `call_end_fill`, `volume_off`, `pause_circle`. `mic_off`,
`call_end`, `stop_fill`, `check`, `check_circle` and `arrow_forward` are vendored.

An installed skill has no fetch tool. Either add the SVG by hand (below; a one-time download, so ask
the user first if network use needs approval), or keep to the vendored set and carry the state in the
control's shape and `aria-pressed` (a toggled button squares its corners, `components.md` D1), e.g.
camera off = `videocam` on a toggled button with the label "Video off" (never `videocam_fill` for "on":
it reads reversed).

In the source repository:

    python tools/fetch-icon.py mic                  # -> icons/mic.svg
    python tools/fetch-icon.py star --fill          # -> icons/star_fill.svg
    python tools/fetch-icon.py mic --weight 300     # -> icons/mic_w300.svg
    sh tools/sync-assets.sh                         # copy to the site's /assets/energy/icons/

Without the tool, download the SVG once from the upstream repository and normalise it by hand:

    https://raw.githubusercontent.com/google/material-design-icons/master/symbols/web/NAME/materialsymbolsrounded/LEAF

where LEAF is `NAME_24px.svg` (weight 400), `NAME_fill1_24px.svg` (filled),
`NAME_wght300_24px.svg` (weight 300) or `NAME_wght300fill1_24px.svg` (weight 300, filled). Keep
only the `<path d="...">` elements, put them in
`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960" width="24" height="24" fill="currentColor">`,
add a comment naming the symbol and Apache-2.0, and save it in this folder as `NAME.svg`,
`NAME_fill.svg` or `NAME_w300.svg`. Browse names at https://fonts.google.com/icons (style
Rounded). Generic symbols only: no brand or product marks.
