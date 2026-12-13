#!/usr/bin/env python3
"""Render poster stills of our own scene rebuilds (never film frames).

For every scene page site/scenes/<id>.html it reads the module's `poster` time, opens
  /scenes/<id>.html?t=<poster>&paused=1&chrome=0
at 1920x1080, DPR 1, waits for window.__stage.ready, and saves
  site/assets/posters/<id>.webp          960x540, WebP quality 82
  site/assets/posters/01-spectral-night-hero.webp  1920x1080, quality 80 (home hero placeholder)
  site/assets/og.png                     1200x630 (home hero scene, centre crop)
The hero poster and og.png are rendered with &copy=c (placeholder "Ask C"), the same neutral copy
the live home hero uses; the scene 01 chapter poster keeps the film's placeholder (the study).

It starts tools/serve.py on a free port unless --base is given. Idempotent: files are rewritten
only when the pixels change (mean abs difference >= 0.15/255), so browser noise does not
churn the files and re-running after scene fixes is cheap to review in git.

Before rendering it runs tools/sync-assets.sh (or, without a POSIX sh, refuses to run while
site/assets/energy differs from the skill assets), so posters never come from stale assets.
Every capture must pass a content check before anything is written: the frame must not be flat
(luma standard deviation >= 4), and scene 01's pill region must contain the coloured comet
(a lost WebGL context once produced a lightless poster that was written silently). A failing
capture is retried on a fresh page up to 3 times; if it still fails, nothing is written for that
scene and the script exits 1.

Usage: python tools/make-posters.py [--base http://127.0.0.1:8000] [--only 03-component-cloud,...]
"""
import argparse
import hashlib
import io
import os
import shutil
import socket
import subprocess
import sys
import time
import urllib.request

import numpy as np
from PIL import Image, ImageChops, ImageStat

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SITE = os.path.join(ROOT, "site")
OUT = os.path.join(SITE, "assets", "posters")
sys.path.insert(0, HERE)
from _browser import launch_chromium  # noqa: E402

SCENES = [
    "01-spectral-night", "02-brand-c", "03-component-cloud", "04-ember-colour-field",
    "05-underglow-lineup", "06-teal-agentic", "07-light-search", "08-lavender-voice", "09-parade-end",
]
HERO_ID = "01-spectral-night"
OG_T = 3.6  # comet on the top edge, text fully revealed


# Content checks: (box in 1920x1080 px, minimum count of chromatic pixels in the box). Scene 01's
# light is the only colour in its frame (text and plus are white), so a missing comet shows up as
# ~0 chromatic pixels in the pill region; a good render has tens of thousands.
CHROMA_CHECKS = {HERO_ID: ((300, 380, 1300, 720), 3000)}
MIN_LUMA_STD = 4.0


def check_capture(sid, img):
    """Return None when the capture has content, else a reason string."""
    a = np.asarray(img, dtype=np.float32)
    luma = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    if luma.std() < MIN_LUMA_STD:
        return f"flat frame (luma std {luma.std():.2f} < {MIN_LUMA_STD})"
    if sid in CHROMA_CHECKS:
        (x0, y0, x1, y1), need = CHROMA_CHECKS[sid]
        sx, sy = img.size[0] / 1920, img.size[1] / 1080
        box = a[int(y0 * sy):int(y1 * sy), int(x0 * sx):int(x1 * sx)]
        chroma = box.max(axis=2) - box.min(axis=2)
        n = int((chroma > 40).sum() / (sx * sy))
        if n < need:
            return f"no light in the pill region ({n} chromatic px < {need})"
    return None


def tree_hashes(d):
    out = {}
    for dp, dn, fn in os.walk(d):
        dn[:] = [x for x in dn if not x.startswith(".")]
        for f in fn:
            if f.startswith("."):
                continue
            p = os.path.join(dp, f)
            out[os.path.relpath(p, d).replace(os.sep, "/")] = hashlib.sha256(open(p, "rb").read()).hexdigest()
    return out


def ensure_synced():
    """Run sync-assets.sh, or fail if the site copy of the skill assets is stale."""
    sh = shutil.which("sh")
    if sh:
        r = subprocess.run([sh, os.path.join(HERE, "sync-assets.sh")], cwd=ROOT, capture_output=True, text=True)
        if r.returncode != 0:
            raise SystemExit(f"sync-assets.sh failed: {r.stderr.strip()}")
        print(r.stdout.strip().splitlines()[-1] if r.stdout.strip() else "sync-assets: done")
        return
    src = tree_hashes(os.path.join(ROOT, "skill", "google-energy-design", "assets"))
    dst = tree_hashes(os.path.join(SITE, "assets", "energy"))
    stale = sorted(k for k in src if dst.get(k) != src[k])
    if stale:
        raise SystemExit(f"site/assets/energy is out of date ({len(stale)} files, e.g. {stale[0]}); run sh tools/sync-assets.sh first")


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


def start_server():
    port = free_port()
    env = dict(os.environ, ENERGY_SERVE_QUIET="1")
    proc = subprocess.Popen([sys.executable, os.path.join(HERE, "serve.py"), str(port), "--bind", "127.0.0.1"],
                            cwd=ROOT, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    base = f"http://127.0.0.1:{port}"
    for _ in range(100):
        try:
            urllib.request.urlopen(base + "/", timeout=1).read()
            return proc, base
        except OSError:
            time.sleep(0.1)
    proc.kill()
    raise SystemExit("serve.py did not start")


def write_if_changed(path, data):
    old = open(path, "rb").read() if os.path.exists(path) else None
    if old == data:
        return "unchanged"
    with open(path, "wb") as f:
        f.write(data)
    return "written" if old is None else "updated"


def write_image(path, img, fmt, **kw):
    """Encode and write, but keep the old file when it decodes to (almost) the same pixels.
    Separate browser launches can differ by a few text-edge pixels (foundation-v2 note); that
    noise should not churn the committed posters."""
    if os.path.exists(path):
        try:
            old = Image.open(path).convert("RGB")
            if old.size == img.size:
                diff = ImageChops.difference(old, img)
                mean = sum(ImageStat.Stat(diff).mean) / 3
                if mean < 0.15:
                    return "unchanged"
        except OSError:
            pass
    return write_if_changed(path, encode(img, fmt, **kw))


def encode(img, fmt, **kw):
    buf = io.BytesIO()
    img.save(buf, fmt, **kw)
    return buf.getvalue()


def capture_checked(ctx, page, base, sid, t=None, tries=3, extra=""):
    """capture() plus check_capture(); retries on a fresh page. Returns (image, t, page) or raises."""
    last = None
    for k in range(tries):
        img, tt = capture(page, base, sid, t, extra)
        last = check_capture(sid, img)
        if last is None:
            return img, tt, page
        print(f"  {sid} t={tt}: capture rejected ({last}); retry {k + 1}/{tries - 1}" if k < tries - 1 else f"  {sid}: capture rejected ({last})")
        page.close()
        page = ctx.new_page()
    raise RuntimeError(f"{sid}: capture failed the content check {tries} times ({last}); nothing written")


def capture(page, base, sid, t=None, extra=""):
    """Screenshot a scene at time t (default: its module poster time). Returns (PIL image, t)."""
    url = f"{base}/scenes/{sid}.html?paused=1&chrome=0" + (f"&t={t}" if t is not None else "") + extra
    page.goto(url, wait_until="load")
    # poll from Python: wait_for_function evaluates strings with eval(), which the site CSP blocks
    end = time.time() + 30
    while not page.evaluate("!!(window.__stage && window.__stage.scene)"):
        if time.time() > end:
            raise RuntimeError(f"{sid}: stage did not start")
        time.sleep(0.05)
    page.evaluate("window.__stage.ready")
    if t is None:
        t = page.evaluate("window.__stage.scene.poster ?? window.__stage.scene.t0")
    # seek explicitly (snaps to the frame grid and awaits pending mounts), then let the compositor settle
    page.evaluate("(t) => window.__stage.seek(t)", t)
    page.wait_for_timeout(250)
    err = page.evaluate("window.__stage.error")
    if err:
        raise RuntimeError(f"{sid}: {err}")
    png = page.screenshot(type="png")
    return Image.open(io.BytesIO(png)).convert("RGB"), t


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base")
    ap.add_argument("--only")
    a = ap.parse_args()
    only = set(a.only.split(",")) if a.only else None
    os.makedirs(OUT, exist_ok=True)
    ensure_synced()
    proc = None
    base = a.base
    if not base:
        proc, base = start_server()
    from playwright.sync_api import sync_playwright
    errors = []
    try:
        with sync_playwright() as p:
            browser = launch_chromium(p)
            ctx = browser.new_context(viewport={"width": 1920, "height": 1080}, device_scale_factor=1,
                                      reduced_motion="no-preference")
            ctx.on("page", lambda pg: (pg.on("pageerror", lambda e: errors.append(str(e))),
                                       pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)))
            page = ctx.new_page()
            failed = []
            for sid in SCENES:
                if only and sid not in only:
                    continue
                t0 = time.time()
                try:
                    img, t, page = capture_checked(ctx, page, base, sid)
                except RuntimeError as e:
                    failed.append(str(e))
                    print(e)
                    continue
                small = img.resize((960, 540), Image.LANCZOS)
                st = write_image(os.path.join(OUT, f"{sid}.webp"), small, "WEBP", quality=82, method=6)
                line = f"{sid}: t={t:.3f} {st}"
                if sid == HERO_ID:
                    hero, _, page = capture_checked(ctx, page, base, sid, t, extra="&copy=c")
                    st2 = write_image(os.path.join(OUT, f"{sid}-hero.webp"), hero, "WEBP", quality=80, method=6)
                    og, _, page = capture_checked(ctx, page, base, sid, OG_T, extra="&copy=c")
                    # 1200x675 keeps 16:9; crop 22/23 px top and bottom (black) to 1200x630
                    og = og.resize((1200, 675), Image.LANCZOS).crop((0, 22, 1200, 652))
                    st3 = write_image(os.path.join(SITE, "assets", "og.png"), og, "PNG", optimize=True)
                    line += f"; hero {st2}; og.png (t={OG_T}) {st3}"
                print(f"{line} ({time.time() - t0:.1f} s)")
            browser.close()
    finally:
        if proc:
            proc.kill()
    if errors:
        print("console errors:", *errors, sep="\n  ")
        return 1
    if failed:
        print("failed:", *failed, sep="\n  ")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
