#!/usr/bin/env python3
"""Write small copies of the site photos for gallery tiles: site/assets/img/sm/<name>.webp.

The full-size photos in site/assets/img/ stay as they are (scenes crop and scale them with
measured coordinates). Gallery specimens show photos at roughly 100-360 CSS px, so they load
these variants instead: each fits inside 720 x 720 px (2x for a 360 px tile), WebP quality 78.
Idempotent: a variant is rewritten only when its bytes change.

Usage: python tools/make-img-variants.py
"""
import io
import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "site", "assets", "img")
OUT = os.path.join(IMG, "sm")
BOX = 720
QUALITY = 78


def main():
    os.makedirs(OUT, exist_ok=True)
    for f in sorted(os.listdir(IMG)):
        if not f.endswith(".webp"):
            continue
        im = Image.open(os.path.join(IMG, f)).convert("RGB")
        im.thumbnail((BOX, BOX), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=QUALITY, method=6)
        data = buf.getvalue()
        out = os.path.join(OUT, f)
        old = open(out, "rb").read() if os.path.exists(out) else None
        if old != data:
            with open(out, "wb") as fh:
                fh.write(data)
        print(f"{f}: {im.size[0]}x{im.size[1]}, {len(data) // 1024} KB{'' if old != data else ' (unchanged)'}")


if __name__ == "__main__":
    main()
