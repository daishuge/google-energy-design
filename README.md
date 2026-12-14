# Energy: a design skill rebuilt from one film

Live site: **https://energy.daishuge.win**

Energy is an unofficial, from-scratch study of the design language in a 50-second AI product film, packaged as an agent skill. The film was measured at 60 fps, all 3,001 frames of it, and every shot was rebuilt in plain HTML, CSS and canvas. The rules that came out of that work (when a surface goes dark, how light shows that the system is working, how fast text should appear) are written down so that Claude Code, Codex or any other coding agent can follow them.

What makes it different from a style guide:

- **Measured, not eyeballed.** Every colour, radius, duration and easing curve in `tokens.json` carries the frame it was measured on. Colours are BT.709-correct, the way browsers decode the source.
- **Checked against the source.** Each scene's `update(t)` is a pure function of video time, so any frame can be rendered on its own and diffed against the original frame (`tools/compare.py`).
- **Safe to ship.** No Google logos or film frames in the rebuild; product names appear only descriptively in `analysis/`. The mark is an original C monogram, product icons are generic Material Symbols, and the photos are public domain.
- **No build step, no network.** Vanilla ES modules, one CSS file, self-hosted fonts. The site sends no requests to other servers and runs under a strict CSP.

## Install the skill

The skill is the folder `skill/google-energy-design/`. Your agent reads `SKILL.md` first and opens a reference file only when the task needs it.

```sh
git clone https://github.com/daishuge/google-energy-design
```

**Claude Code** (personal skill, available in every project):

```sh
mkdir -p ~/.claude/skills
cp -r google-energy-design/skill/google-energy-design ~/.claude/skills/
```

For a single project, copy it to `.claude/skills/` inside that project instead. Claude loads it when a task matches, or you can ask for it by name: "Use the google-energy-design skill to build ...".

**Codex:**

```sh
mkdir -p ~/.codex/skills
cp -r google-energy-design/skill/google-energy-design ~/.codex/skills/
```

**Other agents:** put the folder somewhere the agent can read and point it at the entry file, for example in `AGENTS.md` or your prompt:

```text
Read google-energy-design/SKILL.md and follow it. Copy its assets/ folder into this project.
```

A zip of the same folder is on the site: https://energy.daishuge.win/downloads/google-energy-design-skill.zip

## Repository layout

```text
skill/google-energy-design/   the agent skill
  SKILL.md                    decision procedure, rules, tokens, motion, checklist
  references/                 principles, modes, tokens, components, motion, fx, set pieces, C mark, film atlas,
                              pitfalls, licensing (11 files)
  examples/                   starter pages (dark prompt, light search, teal agent, lavender voice)
  assets/                     energy.css, energy.js, energy-fx.js, tokens.json, fonts/, icons/, c-mark.svg
site/                         the showcase site (static, no build step)
  index.html, film.html       home page and the full 0-50 s rebuild on one timeline
  scenes/                     nine scene pages; js/ holds the scene modules, css/ and data/ their styles and tables
  assets/stage.js             scene harness: frame-accurate clock, scrubber, playlist
  assets/energy/              copy of the skill assets (tools/sync-assets.sh keeps it in sync)
analysis/                     shot-by-shot notes, components, gaps, and tokens.json with provenance
tools/                        serve.py, compare.py, make-posters.py, make-icons.py, make-img-variants.py,
                              tokens-to-css.py, fix709.py, fetch-icon.py, sync-assets.sh, pack-skill.sh,
                              check-skill-zip.py, _browser.py
```

## Run it locally

Python 3 is enough:

```sh
python tools/serve.py 8000
```

Then open http://127.0.0.1:8000. The local server sends the same Content-Security-Policy as production and maps `/film` to `film.html`.

Scene pages take URL parameters: `?t=12.5` opens at that video time, `&paused=1` starts paused, `&chrome=0` hides the controls, `&rate=0.25` slows playback. Keyboard: Space plays or pauses, the arrow keys step one frame.

After editing anything in `skill/google-energy-design/assets/`, run `sh tools/sync-assets.sh` to copy it into `site/assets/energy/`. `python tools/make-posters.py` re-renders the scene posters and `site/assets/og.png` from the rebuild.

## How the scenes are verified

`tools/compare.py` renders a scene at exact video times in headless Chromium (1920 by 1080, DPR 1) and puts each render next to the source frame at the same time. It writes a side-by-side image and a difference heatmap, and prints mean absolute error and an SSIM-style score:

```sh
python tools/compare.py --scene site/scenes/03-component-cloud.html --times 11.45,13.033
```

**The source film is not included in this repository.** To run comparisons, bring your own copy of the film and save it as `source/sizzle.mp4` (1920x1080, 60 fps). The tools need Python with Playwright, Pillow and NumPy, and ffmpeg on the PATH. Build notes for each scene, with their comparison scores, are kept out of the published tree. Source comments that mention `work/...` point at internal measurement scripts that are not published; the numbers they produced are in the code and data files.

## Licences

- Code, documentation, tokens and the skill: MIT, see [LICENSE](LICENSE).
- Google Sans Flex: SIL Open Font License 1.1 (`skill/google-energy-design/assets/fonts/OFL.txt`). The OFL, not MIT, governs the font files.
- Material Symbols Rounded icons: Apache License 2.0, from [google/material-design-icons](https://github.com/google/material-design-icons). The full licence text ships next to the icons (`skill/google-energy-design/assets/icons/LICENSE-APACHE-2.0.txt`).
- Photographs in `site/assets/img/`: public domain, via Wikimedia Commons. Credits are in [NOTICE.md](NOTICE.md) and `site/assets/img/ATTRIBUTION.json`.

## Disclaimer

This is an independent study. It is not affiliated with, sponsored by or endorsed by Google. No Google logos are included, and no frames, footage or audio from the film. The word "Google" appears only in the project's name, to say what was studied, and in the name of the Google Sans Flex font (SIL OFL). The C mark is original. Product names that appear in the analysis notes belong to their owners and are mentioned only to describe what was studied.

---

## 中文简介

Energy 是对一支 50 秒 AI 产品宣传片设计语言的非官方研究：按 60 fps 逐帧测量，用 HTML、CSS 和 canvas 从零重建每个镜头，并把规则整理成一个可以直接给编码 agent 使用的 skill。与 Google 无关联，不含 Google 标志、商标或影片画面。

安装：把 `skill/google-energy-design` 复制到 `~/.claude/skills/`（Claude Code）或 `~/.codex/skills/`（Codex）；其他 agent 让它先读 `SKILL.md`。本地预览：`python tools/serve.py 8000`。


## 推广
linux.do
