#!/usr/bin/env python3
"""Regenerate the token block of energy.css from tokens.json.

Usage: python tools/tokens-to-css.py [--check]

Rewrites the text between `/* @tokens:begin */` and `/* @tokens:end */` in
skill/google-energy-design/assets/energy.css. Everything outside the markers is
hand-written and left untouched. --check exits 1 if the file is out of date.
"""
import json
import math
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "skill", "google-energy-design", "assets")
TOKENS = os.path.join(ASSETS, "tokens.json")
CSS = os.path.join(ASSETS, "energy.css")

MODE_PREFIX = {
    "spectralNight": "night", "paper": "paper", "navyField": "navy", "emberHalftone": "ember",
    "colorField": "field", "underglowNight": "underglow", "tealAgentic": "teal",
    "lightSearch": "light", "lavenderVoice": "lavender",
}


def kebab(s):
    s = re.sub(r"([a-z0-9])([A-Z])", r"\1-\2", str(s))
    return re.sub(r"[^a-zA-Z0-9]+", "-", s).strip("-").lower()


def split_top(s, sep=","):
    """Split on `sep` at parenthesis depth 0 (so var(--x, 0deg) stays one piece)."""
    parts, depth, cur = [], 0, []
    for ch in s:
        if ch == "(":
            depth += 1
        elif ch == ")":
            depth -= 1
        if ch == sep and depth == 0:
            parts.append("".join(cur).strip())
            cur = []
        else:
            cur.append(ch)
    parts.append("".join(cur).strip())
    return parts


def conic_stops(value):
    """'conic-gradient(from X, stop, stop, ...)' -> 'stop, stop, ...' (paren-aware)."""
    v = value.strip()
    m = re.fullmatch(r"conic-gradient\((.*)\)", v, re.S)
    if not m:
        raise ValueError(f"not a conic-gradient: {value[:60]}")
    args = split_top(m.group(1))
    if args and re.match(r"(from|at)\b", args[0]):
        args = args[1:]
    return ", ".join(args)


def spring_step(t, w, z, delay=0.0):
    t -= delay
    if t <= 0:
        return 0.0
    if abs(z - 1) < 1e-6:
        return 1 + (-1 - w * t) * math.exp(-w * t)
    if z < 1:
        wd = w * math.sqrt(1 - z * z)
        return 1 + math.exp(-z * w * t) * (-math.cos(wd * t) - (z * w / wd) * math.sin(wd * t))
    r = math.sqrt(z * z - 1)
    r1, r2 = -w * (z - r), -w * (z + r)
    c1 = r2 / (r1 - r2)
    c2 = -1 - c1
    return 1 + c1 * math.exp(r1 * t) + c2 * math.exp(r2 * t)


def spring_linear(w, z, delay=0.0, n=24):
    # duration = time to settle within 0.1% (capped 2 s)
    dur = 0.1
    while dur < 2.0:
        tail = [abs(1 - spring_step(dur + k * 0.01, w, z, delay)) for k in range(10)]
        if max(tail) < 0.001:
            break
        dur += 0.05
    pts = []
    for i in range(n + 1):
        p = i / n
        pts.append(f"{spring_step(p * dur, w, z, delay):.4f} {p * 100:.2f}%".replace(".0000 ", " ").replace("0.0000", "0"))
    return f"linear({', '.join(pts)})", round(dur * 1000)


def gen(t):
    out = []
    add = out.append
    c = t["color"]
    add("  /* colour: spectrum (opaque fills) */")
    for k, v in c["spectrum"].items():
        if k.startswith("$"):
            continue
        if k == "satellite":
            for sk, sv in v.items():
                if not sk.startswith("$"):
                    add(f"  --ge-spectrum-sat-{kebab(sk)}: {sv['$value']};")
            continue
        add(f"  --ge-spectrum-{kebab(k)}: {v['$value']};")
    add("  /* colour: spectrumLight (rendered light on black) */")
    for k, v in c["spectrumLight"].items():
        if not k.startswith("$"):
            add(f"  --ge-spectrum-light-{kebab(k)}: {v['$value']};")
    add("  /* colour: edgeLightSource (light on white, 45-70% behind opaque fills) */")
    for k, v in c["edgeLightSource"].items():
        if not k.startswith("$"):
            add(f"  --ge-edge-source-{kebab(k)}: {v['$value']};")
            add(f"  --ge-edge-blended-{kebab(k)}: {v['blended']};")
    for mode, pal in c["mode"].items():
        pre = MODE_PREFIX[mode]
        add(f"  /* colour: mode {mode} -> --ge-{pre}-* */")
        for k, v in pal.items():
            if k.startswith("$"):
                continue
            add(f"  --ge-{pre}-{kebab(k)}: {v['$value']};")
            if "fog" in v:
                add(f"  --ge-{pre}-{kebab(k)}-fog: {v['fog']};")
    add("  /* colour: C mark conic stops at rest (use: conic-gradient(from var(--ge-cmark-angle), var(--ge-cmark-stops))) */")
    add(f"  --ge-cmark-stops: {c['cmark']['stops']};")

    g = t["gradient"]
    add("  /* gradients. Conic stop lists are separate so the angle can vary per element. */")
    add(f"  --ge-spectrum-stops: {conic_stops(g['spectrumConic']['$value'])};")
    add(f"  --ge-edge-stops: {conic_stops(g['edgeLightConic']['$value'])};")
    for k, v in g.items():
        if k in ("spectrumConic", "edgeLightConic") or k.startswith("$"):
            continue
        val = v["$value"]
        if isinstance(val, list):
            continue
        val = val.replace("var(--aura)", "var(--ge-aura, #A5BFFF)")
        add(f"  --ge-gradient-{kebab(k)}: {val};")
        if "mask" in v:
            add(f"  --ge-gradient-{kebab(k)}-mask: {v['mask']};")
        if "background-size" in v:
            add(f"  --ge-gradient-{kebab(k)}-size: {v['background-size']};")

    add("  /* glow recipes (CSS-valid scalars only; see tokens.json glow.* for prose notes) */")
    def css_ok(v):
        v = str(v).strip()
        if re.fullmatch(r"-?[\d.]+(px|ms|%)?", v) or re.fullmatch(r"#[0-9A-Fa-f]{3,8}", v):
            return True
        if v in ("screen", "lighter", "plus-lighter", "normal", "bottom"):
            return True
        if re.match(r"^(inset |0 )", v) and "rgba(" in v and "+-" not in v:
            return True
        return v.startswith(("radial-gradient(", "linear-gradient("))
    for name, rec in t["glow"].items():
        if name.startswith("$"):
            continue
        for k, v in rec.items():
            if k in ("src", "ref", "colors", "direction") or k.startswith("$"):
                continue
            if isinstance(v, dict):
                for k2, v2 in v.items():
                    if isinstance(v2, (str, int, float)) and css_ok(v2):
                        add(f"  --ge-glow-{kebab(name)}-{kebab(k)}-{kebab(k2)}: {v2};")
                continue
            if isinstance(v, (int, float)):
                unit = "ms" if k.lower().endswith("ms") else ""
                add(f"  --ge-glow-{kebab(name)}-{kebab(k).replace('-ms', '')}: {v}{unit};")
            elif isinstance(v, str) and css_ok(v):
                add(f"  --ge-glow-{kebab(name)}-{kebab(k)}: {v};")

    add("  /* radius */")
    for k, v in t["radius"].items():
        if k.startswith("$") or k == "rule":
            continue
        add(f"  --ge-radius-{kebab(k)}: {v['$value']};")
    add("  /* spacing (4 px base) */")
    for k, v in t["spacing"].items():
        if k.startswith("$") or k == "rules":
            continue
        add(f"  --ge-space-{kebab(k)}: {v['$value']};")

    ty = t["typography"]
    add("  /* typography */")
    add("  --ge-font-sans: 'Google Sans Flex', 'Inter Tight', Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;")
    # code and keys: system monospace faces first (bare `monospace` falls back to a serif Courier on Windows)
    add("  --ge-font-mono: ui-monospace, 'Cascadia Code', 'Cascadia Mono', 'SF Mono', SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace;")
    add(f"  --ge-cap-ratio: {ty['family']['metrics']['capHeight']};")
    for role, r in ty["role"].items():
        lh = r["lineHeight"]
        lhv = f"{lh}px" if lh > 4 else f"{lh}"
        add(f"  --ge-type-{kebab(role)}-size: {r['size']}px;")
        add(f"  --ge-type-{kebab(role)}-line: {lhv};")
        add(f"  --ge-type-{kebab(role)}-weight: {r['weight']};")

    mo = t["motion"]
    add("  /* motion: easings (canonical first) and their measured durations */")
    for k, v in mo["easing"].items():
        if k.startswith("$"):
            continue
        add(f"  --ge-ease-{kebab(k)}: {v['$value']};")
        if "duration" in v:
            add(f"  --ge-dur-{kebab(k)}: {v['duration']}ms;")
    add("  /* motion: springs as CSS linear() (live pages only; scenes use energy.js springStep) */")
    for k, v in mo["spring"].items():
        if k.startswith("$"):
            continue
        lin, dur = spring_linear(v["omega"], v["zeta"], (v.get("delayMs") or 0) / 1000)
        add(f"  --ge-spring-{kebab(k)}: {lin};")
        add(f"  --ge-spring-{kebab(k)}-duration: {dur}ms;")
    add("  /* motion: durations, staggers, cadences (ms) */")
    for k, v in mo["duration"].items():
        if k == "src":
            continue
        add(f"  --ge-duration-{kebab(k)}: {v}ms;")
    for k, v in mo["stagger"].items():
        val = v["$value"]
        if isinstance(val, (int, float)):
            add(f"  --ge-stagger-{kebab(k)}: {val}ms;")
    for k, v in mo["cadence"].items():
        if "$value" in v and isinstance(v["$value"], (int, float)):
            add(f"  --ge-cadence-{kebab(k)}: {v['$value']}ms;")
    add(f"  --ge-cadence-caret-on: 530ms;")
    add(f"  --ge-cadence-caret-off: 530ms;")
    add(f"  --ge-cadence-caret-hold: 500ms;")

    add("  /* elevation (light modes only; dark modes use none) */")
    for k, v in t["elevation"].items():
        if k.startswith("$"):
            continue
        val = v["$value"]
        if isinstance(val, str) and ("rgba" in val or val == "none"):
            add(f"  --ge-elevation-{kebab(k)}: {val};")
    add("  /* blur */")
    for k, v in t["blur"].items():
        val = v["$value"].replace("var(--H)", "var(--ge-h, 56px)")
        if " " in val and not val.startswith("calc"):
            val = val.split(" ")[0]
        add(f"  --ge-blur-{kebab(k)}: {val};")
        if "duration" in v:
            add(f"  --ge-blur-{kebab(k)}-duration: {v['duration']}ms;")
    return "\n".join(out)


def main():
    t = json.load(open(TOKENS, encoding="utf-8"))
    block = ":root {\n" + gen(t) + "\n}"
    css = open(CSS, encoding="utf-8").read()
    pat = re.compile(r"(/\* @tokens:begin \*/\n)(.*?)(/\* @tokens:end \*/)", re.S)
    if not pat.search(css):
        sys.exit("energy.css has no @tokens markers")
    new = pat.sub(lambda m: m.group(1) + block + "\n" + m.group(3), css)
    if "--check" in sys.argv:
        sys.exit(0 if new == css else 1)
    with open(CSS, "w", encoding="utf-8", newline="\n") as f:
        f.write(new)
    print(f"energy.css tokens: {block.count('--ge-')} custom properties")


if __name__ == "__main__":
    main()
