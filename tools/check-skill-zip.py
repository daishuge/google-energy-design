#!/usr/bin/env python3
"""Release check: the published skill zip must equal skill/google-energy-design exactly.

Compares site/downloads/google-energy-design-skill.zip with the skill folder: same file list
(the zip adds only google-energy-design/LICENSE, the repository's MIT licence), same bytes for
every file (SHA-256), one top-level folder, and a zip that passes testzip(). Files that
pack-skill.sh skips on purpose (dotfiles, *.tmp, *.pyc, __pycache__, Thumbs.db) are ignored.
Exit 0 when they match, 1 with a list of differences otherwise. pack-skill.sh runs it after
packing; run it again before any deploy:

    python tools/check-skill-zip.py
"""
import hashlib
import os
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKILL = os.path.join(ROOT, "skill", "google-energy-design")
ZIP = os.path.join(ROOT, "site", "downloads", "google-energy-design-skill.zip")
TOP = "google-energy-design/"


def skipped(name):
    return name.startswith(".") or name.endswith((".tmp", ".pyc")) or name == "Thumbs.db"


def main():
    if not os.path.exists(ZIP):
        print(f"check-skill-zip: {ZIP} is missing; run sh tools/pack-skill.sh")
        return 1
    local = {}
    for d, dirs, files in os.walk(SKILL):
        dirs[:] = [x for x in dirs if x != "__pycache__" and not x.startswith(".")]
        for f in files:
            if skipped(f):
                continue
            p = os.path.join(d, f)
            local[os.path.relpath(p, SKILL).replace(os.sep, "/")] = hashlib.sha256(open(p, "rb").read()).hexdigest()
    local["LICENSE"] = hashlib.sha256(open(os.path.join(ROOT, "LICENSE"), "rb").read()).hexdigest()
    problems = []
    with zipfile.ZipFile(ZIP) as z:
        bad = z.testzip()
        if bad:
            problems.append(f"corrupt entry: {bad}")
        zipped = {}
        for n in z.namelist():
            if n.endswith("/"):
                continue
            if not n.startswith(TOP):
                problems.append(f"entry outside {TOP}: {n}")
                continue
            zipped[n[len(TOP):]] = hashlib.sha256(z.read(n)).hexdigest()
    only_local = sorted(set(local) - set(zipped))
    only_zip = sorted(set(zipped) - set(local))
    differ = sorted(k for k in set(local) & set(zipped) if local[k] != zipped[k])
    for label, items in (("missing from the zip", only_local), ("only in the zip", only_zip), ("content differs", differ)):
        if items:
            problems.append(f"{len(items)} {label}: " + ", ".join(items[:12]) + (" ..." if len(items) > 12 else ""))
    if problems:
        print("check-skill-zip: FAIL\n  " + "\n  ".join(problems) + "\n  fix: sh tools/pack-skill.sh")
        return 1
    print(f"check-skill-zip: OK ({len(zipped)} files, identical to skill/google-energy-design + LICENSE)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
