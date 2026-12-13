#!/usr/bin/env python3
"""Fidelity tool: screenshot a rebuilt scene at exact video times and compare it with the
source frame at the same time.

Usage:
  python tools/compare.py --scene site/scenes/<id>.html --times 1.833,2.5,3.0
         [--out work/compare] [--source source/sizzle.mp4] [--no-source] [--settle 0]

For each time T (true video seconds, frame = round(T * 60)) it:
  1. serves site/ on a free local port (same CSP as production),
  2. opens <scene>?t=T&paused=1&chrome=0 in headless Chromium at 1920x1080, DPR 1,
     awaits window.__stage.ready, seeks to T and screenshots the page,
  3. extracts source frame round(T*60) with ffmpeg (accurate input seek),
  4. writes work/compare/<id>/<T>_side.jpg (source | rebuild), <T>_diff.jpg (abs-diff heatmap),
     <T>_rebuild.png and <T>_source.png, and prints mean abs error and an SSIM-like score.
Console errors from the page are printed and make the exit code 1. Chromium capture noise
('GL Driver Message', 'GPU stall due to ReadPixels', from reading back WebGL canvases for the
screenshot) is listed separately as non-fatal and does not change the exit code.

Colour: the source is tagged BT.709 / tv range. Frames are decoded explicitly with
scale=in_color_matrix=bt709:in_range=tv (byte-identical to ffmpeg 8.1's default for this file),
which is what browsers show. Analysis JPEGs (work/s0*/*.jpg) are BT.601 decodes; do not compare
against them, and convert BT.601-sampled colours with tools/fix709.py.
"""
import argparse
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)

import numpy as np  # noqa: E402
from PIL import Image, ImageDraw, ImageFont  # noqa: E402

from _browser import launch_chromium  # noqa: E402
from serve import serve_in_thread  # noqa: E402

FPS = 60
W, H = 1920, 1080
# Explicit BT.709 decode (the file's tagged matrix and range); see the module docstring.
DECODE_VF = "scale=in_color_matrix=bt709:in_range=tv,format=rgb24"
# Console messages that come from screenshot readback of GPU canvases, not from the page.
NON_FATAL = ("GL Driver Message", "GPU stall due to ReadPixels")


def fmt_t(t):
    return f"{t:.3f}"


def extract_frame(src, t, out_png):
    """Exact source frame round(t*60) via accurate input seek (a quarter frame early)."""
    n = round(t * FPS)
    ss = max(0.0, n / FPS - 0.25 / FPS)
    ff = shutil.which("ffmpeg")
    if not ff:
        raise RuntimeError("ffmpeg not on PATH")
    cmd = [ff, "-v", "error", "-y", "-ss", f"{ss:.6f}", "-i", src, "-frames:v", "1", "-an", "-vf", DECODE_VF, out_png]
    subprocess.run(cmd, check=True)
    return n


def ssim_like(a, b):
    """Mean SSIM over 8x8 windows of the luma at half resolution (0..1, 1 = identical)."""
    def luma(x):
        return (0.299 * x[..., 0] + 0.587 * x[..., 1] + 0.114 * x[..., 2])
    ya, yb = luma(a), luma(b)
    # half resolution
    ya = ya[: ya.shape[0] // 2 * 2, : ya.shape[1] // 2 * 2].reshape(ya.shape[0] // 2, 2, ya.shape[1] // 2, 2).mean((1, 3))
    yb = yb[: yb.shape[0] // 2 * 2, : yb.shape[1] // 2 * 2].reshape(yb.shape[0] // 2, 2, yb.shape[1] // 2, 2).mean((1, 3))
    k = 8
    h, w = (ya.shape[0] // k) * k, (ya.shape[1] // k) * k
    A = ya[:h, :w].reshape(h // k, k, w // k, k)
    B = yb[:h, :w].reshape(h // k, k, w // k, k)
    ma, mb = A.mean((1, 3)), B.mean((1, 3))
    va, vb = A.var((1, 3)), B.var((1, 3))
    cov = (A * B).mean((1, 3)) - ma * mb
    c1, c2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2
    s = ((2 * ma * mb + c1) * (2 * cov + c2)) / ((ma ** 2 + mb ** 2 + c1) * (va + vb + c2))
    return float(s.mean())


def heatmap(d):
    """abs diff (H,W) 0..255 -> RGB heat (black -> red -> yellow -> white)."""
    x = np.clip(d / 128.0, 0, 1)
    r = np.clip(x * 3, 0, 1)
    g = np.clip(x * 3 - 1, 0, 1)
    b = np.clip(x * 3 - 2, 0, 1)
    return (np.stack([r, g, b], -1) * 255).astype(np.uint8)


def label(img, text):
    d = ImageDraw.Draw(img)
    try:
        f = ImageFont.truetype("arial.ttf", 22)
    except Exception:
        f = ImageFont.load_default()
    d.rectangle([0, 0, 12 + 12 * len(text), 34], fill=(0, 0, 0))
    d.text((8, 5), text, fill=(255, 255, 255), font=f)
    return img


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--scene", required=True, help="site/scenes/<id>.html (path or URL path)")
    ap.add_argument("--times", required=True, help="comma-separated true video seconds")
    ap.add_argument("--out", default=os.path.join(ROOT, "work", "compare"))
    ap.add_argument("--source", default=os.path.join(ROOT, "source", "sizzle.mp4"))
    ap.add_argument("--no-source", action="store_true", help="only screenshot the rebuild")
    ap.add_argument("--settle", type=int, default=0, help="extra ms to wait after seek (default 0)")
    ap.add_argument("--timeout", type=int, default=30000, help="ms to wait for window.__stage.ready")
    a = ap.parse_args()

    scene = a.scene.replace("\\", "/")
    if "site/" in scene:
        scene = scene.split("site/", 1)[1]
    scene = "/" + scene.lstrip("/")
    sid = os.path.splitext(os.path.basename(scene))[0] or "scene"
    times = [float(x) for x in a.times.split(",") if x.strip()]
    outdir = os.path.join(a.out, sid)
    os.makedirs(outdir, exist_ok=True)
    have_src = (not a.no_source) and os.path.isfile(a.source)
    if not a.no_source and not have_src:
        print(f"warning: source not found at {a.source}; screenshots only", file=sys.stderr)

    os.environ["ENERGY_SERVE_QUIET"] = "1"
    srv = serve_in_thread(0)
    port = srv.server_address[1]
    base = f"http://127.0.0.1:{port}"
    errors = []
    notices = []
    rows = []

    def on_console(m):
        if m.type not in ("error", "warning"):
            return
        line = f"console.{m.type}: {m.text}"
        (notices if any(k in m.text for k in NON_FATAL) else errors).append(line)

    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        browser = launch_chromium(p, args=["--force-color-profile=srgb", "--font-render-hinting=none"])
        page = browser.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
        page.on("console", on_console)
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        page.on("requestfailed", lambda r: errors.append(f"requestfailed: {r.url} {r.failure}"))
        for t in times:
            url = f"{base}{scene}?t={t}&paused=1&chrome=0"
            page.goto(url, wait_until="load")
            page.wait_for_function("window.__stage && window.__stage.ready", timeout=a.timeout)
            page.evaluate("() => window.__stage.ready.then(() => true)")
            page.evaluate(f"() => window.__stage.seek({t})")
            if a.settle:
                page.wait_for_timeout(a.settle)
            err = page.evaluate("() => window.__stage.error")
            if err:
                errors.append(f"stage error at t={t}: {err}")
            reb_png = os.path.join(outdir, f"{fmt_t(t)}_rebuild.png")
            page.screenshot(path=reb_png, clip={"x": 0, "y": 0, "width": W, "height": H})
            row = {"t": t, "frame": round(t * FPS), "mae": None, "ssim": None}
            if have_src:
                src_png = os.path.join(outdir, f"{fmt_t(t)}_source.png")
                extract_frame(a.source, t, src_png)
                A = np.asarray(Image.open(src_png).convert("RGB").resize((W, H)), dtype=np.float32)
                B = np.asarray(Image.open(reb_png).convert("RGB"), dtype=np.float32)
                d = np.abs(A - B)
                row["mae"] = float(d.mean())
                row["ssim"] = ssim_like(A, B)
                side = Image.new("RGB", (W, H // 2))
                side.paste(label(Image.fromarray(A.astype(np.uint8)).resize((W // 2, H // 2), Image.LANCZOS), f"source f{row['frame']}  t={fmt_t(t)}"), (0, 0))
                side.paste(label(Image.fromarray(B.astype(np.uint8)).resize((W // 2, H // 2), Image.LANCZOS), f"rebuild  t={fmt_t(t)}"), (W // 2, 0))
                side.save(os.path.join(outdir, f"{fmt_t(t)}_side.jpg"), quality=90)
                Image.fromarray(heatmap(d.mean(-1))).resize((W // 2, H // 2), Image.BILINEAR).save(os.path.join(outdir, f"{fmt_t(t)}_diff.jpg"), quality=90)
            rows.append(row)
        browser.close()
    srv.shutdown()

    print(f"scene {scene}  ->  {outdir.replace(os.sep, '/')}")
    print(f"{'t (s)':>8} {'frame':>6} {'MAE/255':>9} {'SSIM~':>7}")
    for r in rows:
        mae = "-" if r["mae"] is None else f"{r['mae']:.2f}"
        ss = "-" if r["ssim"] is None else f"{r['ssim']:.3f}"
        print(f"{r['t']:>8.3f} {r['frame']:>6d} {mae:>9} {ss:>7}")
    if notices:
        print("\nnon-fatal capture notices (GPU readback during screenshots, ignored for the exit code):")
        for e in dict.fromkeys(notices):
            print("  " + e[:300])
    if errors:
        print("\npage problems:")
        for e in dict.fromkeys(errors):
            print("  " + e)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
