#!/usr/bin/env python3
"""Fetch a Material Symbols Rounded icon (Apache-2.0) into the skill's icons folder.

Usage: python tools/fetch-icon.py NAME [--fill] [--weight N] [--force]

Writes skill/google-energy-design/assets/icons/NAME.svg (or NAME_fill.svg) as a clean
SVG (viewBox "0 -960 960 960", fill="currentColor") and prints the path data.
--weight N (100..700, steps of 100; 400 is the default weight) fetches the upstream static
weight instance <name>_wght<N>[fill1]_24px.svg and saves NAME_w<N>.svg / NAME_w<N>_fill.svg.
Weight 400 keeps the default file names (NAME.svg / NAME_fill.svg).
Safe to run concurrently: files are written to a temp file and atomically renamed.
Run tools/sync-assets.sh afterwards to publish it under /assets/energy/icons/.
"""
import argparse
import os
import re
import sys
import tempfile
import time
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ICONS = os.path.join(ROOT, "skill", "google-energy-design", "assets", "icons")
BASE = "https://raw.githubusercontent.com/google/material-design-icons/master/symbols/web"
UA = "energy-design-icon-fetch/1.0 (+stdlib urllib)"


def fetch(url, tries=3):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=20) as r:
                return r.read().decode("utf-8")
        except urllib.error.HTTPError as e:
            if e.code == 404:
                raise
            last = e
        except Exception as e:  # network hiccup
            last = e
        time.sleep(0.6 * (i + 1))
    raise last


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("name", help="icon name, e.g. mic, add, arrow_upward")
    ap.add_argument("--fill", action="store_true", help="filled variant (fill1)")
    ap.add_argument("--weight", type=int, default=400, help="stroke weight 100..700 (default 400)")
    ap.add_argument("--force", action="store_true", help="re-download even if the file exists")
    a = ap.parse_args()
    name = a.name.strip().lower()
    if not re.fullmatch(r"[a-z0-9_]+", name):
        sys.exit(f"invalid icon name: {a.name!r}")
    if a.weight not in range(100, 800, 100):
        sys.exit(f"--weight must be one of 100, 200, ..., 700 (got {a.weight})")
    wtag = "" if a.weight == 400 else f"_w{a.weight}"
    fname = f"{name}{wtag}_fill.svg" if a.fill else f"{name}{wtag}.svg"
    out = os.path.join(ICONS, fname)
    os.makedirs(ICONS, exist_ok=True)
    if os.path.exists(out) and not a.force:
        svg = open(out, encoding="utf-8").read()
    else:
        if a.weight == 400:
            leaf = f"{name}_fill1_24px.svg" if a.fill else f"{name}_24px.svg"
        else:
            leaf = f"{name}_wght{a.weight}fill1_24px.svg" if a.fill else f"{name}_wght{a.weight}_24px.svg"
        url = f"{BASE}/{name}/materialsymbolsrounded/{leaf}"
        try:
            raw = fetch(url)
        except urllib.error.HTTPError as e:
            sys.exit(f"not found ({e.code}): {url}")
        paths = re.findall(r"<path[^>]*\sd=\"([^\"]+)\"", raw)
        if not paths:
            sys.exit(f"no <path> in {url}")
        body = "".join(f'<path d="{d}"/>' for d in paths)
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960" width="24" height="24" '
               f'fill="currentColor"><!-- Material Symbols Rounded "{name}"{" fill" if a.fill else ""}'
               f'{f" weight {a.weight}" if a.weight != 400 else ""}, Apache-2.0 -->{body}</svg>\n')
        fd, tmp = tempfile.mkstemp(prefix=f".{fname}.", suffix=".tmp", dir=ICONS)
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as f:
            f.write(svg)
        os.replace(tmp, out)
    d = " ".join(re.findall(r"<path[^>]*\sd=\"([^\"]+)\"", svg))
    print(out.replace("\\", "/"))
    print(d)


if __name__ == "__main__":
    main()
