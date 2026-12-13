#!/usr/bin/env python3
"""Convert colours sampled from a BT.601 decode of the source to the true BT.709 decode.

Background: source/sizzle.mp4 is tagged bt709/tv. Browsers, and the PNG frames written by
tools/compare.py (ffmpeg 8.1), decode it with the BT.709 matrix. Most analysis colours were
sampled from JPEG frames: ffmpeg stores the video's Y'CbCr unchanged in the JPEG and the JPEG
decoder (JFIF) turns it into RGB with the BT.601 matrix. Saturated colours therefore come out
wrong in the analysis (green #1AD560 is really about #0DBA5F); greys are unaffected.

rgb601_to_709(hex) treats the sampled RGB as a full-range BT.601 decode, re-encodes it to Y'CbCr
with the BT.601 forward matrix and decodes that with the BT.709 inverse matrix, then clips and
rounds. Both steps are affine on gamma-encoded RGB (range scaling cancels), so the map is exact
except for channels that clipped in the original decode. Alpha is kept. Neutral greys (R=G=B)
map to themselves.

Usage:
  python tools/fix709.py '#1AD560' '#EB2F3E80' 'rgba(237,60,66,.5)'   # convert values
  python tools/fix709.py --json IN.json [-o OUT.json] [--map MAP.json] # convert every colour in
                                                                       # every string of a JSON file
  python tools/fix709.py --text IN.txt [-o OUT.txt]                    # same for any text file
  python tools/fix709.py --inverse '#0DBA5F'                           # 709 -> 601 (diagnostic)

Do NOT run it on values that were already measured on a BT.709 decode (compare.py PNGs,
browser screenshots, scenes 02/04/09 and the values written after foundation v2): it is not
idempotent and would double-correct. tokens.json carries $meta.colorSpace once converted.
"""
import argparse
import json
import re
import sys

K601 = (0.299, 0.114)
K709 = (0.2126, 0.0722)

HEX_RE = re.compile(r"#(?:[0-9A-Fa-f]{8}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{3,4})(?![0-9A-Fa-f])")
RGB_RE = re.compile(r"rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*((?:,\s*[\d.]+%?\s*)?)\)")


def _convert_rgb(r, g, b, src=K601, dst=K709):
    """Float RGB 0..255 decoded with matrix `src` -> RGB decoded with matrix `dst` (unclipped)."""
    kr, kb = src
    kg = 1 - kr - kb
    y = kr * r + kg * g + kb * b
    pb = (b - y) / (2 * (1 - kb))
    pr = (r - y) / (2 * (1 - kr))
    qr, qb = dst
    qg = 1 - qr - qb
    R = y + 2 * (1 - qr) * pr
    B = y + 2 * (1 - qb) * pb
    G = (y - qr * R - qb * B) / qg
    return R, G, B


def _clip8(v):
    return max(0, min(255, int(round(v))))


def rgb601_to_709_tuple(r, g, b, inverse=False):
    if inverse:
        R, G, B = _convert_rgb(r, g, b, K709, K601)
    else:
        R, G, B = _convert_rgb(r, g, b)
    return _clip8(R), _clip8(G), _clip8(B)


def rgb601_to_709(value, inverse=False):
    """Convert one '#RGB', '#RGBA', '#RRGGBB', '#RRGGBBAA' (case of the input kept) or rgb()/rgba() string."""
    s = value.strip()
    m = RGB_RE.fullmatch(s)
    if m:
        r, g, b = (float(m.group(i)) for i in (1, 2, 3))
        R, G, B = rgb601_to_709_tuple(r, g, b, inverse)
        if (R, G, B) == (r, g, b):
            return value  # unchanged (neutral): keep the original text
        # replace the three numbers in place so spacing and the alpha part are kept
        out, last = [], 0
        for i, v in zip((1, 2, 3), (R, G, B)):
            out.append(s[last:m.start(i)])
            out.append(str(v))
            last = m.end(i)
        out.append(s[last:])
        return "".join(out)
    if not HEX_RE.fullmatch(s):
        raise ValueError(f"not a colour: {value!r}")
    h = s[1:]
    if len(h) in (3, 4):
        h = "".join(c * 2 for c in h)
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    alpha = h[6:8]
    R, G, B = rgb601_to_709_tuple(r, g, b, inverse)
    if (R, G, B) == (r, g, b):
        return value  # unchanged (neutral): keep '#000', '#fff' etc. verbatim
    out = f"{R:02X}{G:02X}{B:02X}" + alpha.upper()
    if s[1:] == s[1:].lower() and any(c.isalpha() for c in s[1:]):
        out = out.lower()
    return "#" + out


def convert_text(text, mapping=None, inverse=False):
    """Convert every hex and rgb()/rgba() colour inside a string. Records old->new in `mapping`."""
    def sub(m):
        old = m.group(0)
        new = rgb601_to_709(old, inverse)
        if mapping is not None and new.upper() != old.upper():
            mapping[old] = new
        return new
    text = HEX_RE.sub(sub, text)
    return RGB_RE.sub(sub, text)


def convert_json(obj, mapping=None, skip=lambda path: False, path=(), inverse=False):
    """Walk a JSON value and convert colours in every string. `skip(path)` excludes subtrees."""
    if skip(path):
        return obj
    if isinstance(obj, dict):
        return {k: convert_json(v, mapping, skip, path + (k,), inverse) for k, v in obj.items()}
    if isinstance(obj, list):
        return [convert_json(v, mapping, skip, path + (i,), inverse) for i, v in enumerate(obj)]
    if isinstance(obj, str):
        return convert_text(obj, mapping, inverse)
    return obj


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("values", nargs="*", help="colours to convert")
    ap.add_argument("--json", help="convert every colour in a JSON file")
    ap.add_argument("--text", help="convert every colour in a text file")
    ap.add_argument("-o", "--out", help="output file (default: stdout)")
    ap.add_argument("--map", help="also write the old->new map as JSON")
    ap.add_argument("--inverse", action="store_true", help="709 -> 601 instead (diagnostic)")
    a = ap.parse_args()
    mapping = {}
    if a.json or a.text:
        src = a.json or a.text
        raw = open(src, encoding="utf-8").read()
        if a.json:
            out = json.dumps(convert_json(json.loads(raw), mapping, inverse=a.inverse), indent=2, ensure_ascii=False) + "\n"
        else:
            out = convert_text(raw, mapping, a.inverse)
        if a.out:
            with open(a.out, "w", encoding="utf-8", newline="\n") as f:
                f.write(out)
        else:
            sys.stdout.write(out)
        if a.map:
            with open(a.map, "w", encoding="utf-8", newline="\n") as f:
                json.dump(mapping, f, indent=1)
        print(f"{len(mapping)} distinct colours changed", file=sys.stderr)
    for v in a.values:
        print(v, rgb601_to_709(v, a.inverse))
    if not (a.values or a.json or a.text):
        ap.print_help()


if __name__ == "__main__":
    main()
