#!/bin/sh
# pack-skill.sh — zip skill/google-energy-design into site/downloads/google-energy-design-skill.zip.
# The archive holds one top-level folder, google-energy-design/, ready to unzip into a skills directory.
# The repository's MIT LICENSE is added as google-energy-design/LICENSE (the fonts keep their own
# OFL.txt inside assets/fonts/). Dev files are skipped: dotfiles, *.tmp, *.pyc, __pycache__,
# .DS_Store, Thumbs.db. Entries are sorted with fixed timestamps, so the zip is reproducible.
# Uses Python's zipfile (python3, python or py; skips the Windows Store stub); falls back to `zip`.
# Afterwards it runs tools/check-skill-zip.py, which fails if the zip and the folder differ.
# Usage: sh tools/pack-skill.sh   (any cwd)
set -eu
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/skill/google-energy-design"
OUT_DIR="$ROOT/site/downloads"
OUT="$OUT_DIR/google-energy-design-skill.zip"
[ -f "$SRC/SKILL.md" ] || { echo "pack-skill: $SRC/SKILL.md not found" >&2; exit 1; }
[ -f "$ROOT/LICENSE" ] || { echo "pack-skill: $ROOT/LICENSE not found" >&2; exit 1; }
mkdir -p "$OUT_DIR"
TMP="$OUT.tmp"
rm -f "$TMP"

PY=""
for c in python3 python py; do  # skip stubs that exist but do not run (Windows Store alias)
  if command -v "$c" >/dev/null 2>&1 && "$c" -c 'import zipfile' >/dev/null 2>&1; then PY="$c"; break; fi
done

if [ -n "$PY" ]; then
  "$PY" - "$ROOT/skill" "$ROOT/LICENSE" "$TMP" <<'EOF'
import os, sys, zipfile
base, license_path, out = sys.argv[1], sys.argv[2], sys.argv[3]

def skip(name):
    return (name.startswith('.') or name.endswith(('.tmp', '.pyc')) or name == 'Thumbs.db')

entries = []  # (archive name, source path)
for d, dirs, files in os.walk(os.path.join(base, 'google-energy-design')):
    dirs[:] = sorted(x for x in dirs if x != '__pycache__' and not x.startswith('.'))
    for f in sorted(files):
        if not skip(f):
            p = os.path.join(d, f)
            entries.append((os.path.relpath(p, base).replace(os.sep, '/'), p))
entries.append(('google-energy-design/LICENSE', license_path))
entries.sort()
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for arc, p in entries:
        info = zipfile.ZipInfo(arc, date_time=(2026, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        with open(p, 'rb') as fh:
            z.writestr(info, fh.read())
print(f'{len(entries)} files')
EOF
elif command -v zip >/dev/null 2>&1; then
  STAGE="$(mktemp -d)"
  trap 'rm -rf "$STAGE"' EXIT
  cp -R "$SRC" "$STAGE/google-energy-design"
  cp "$ROOT/LICENSE" "$STAGE/google-energy-design/LICENSE"
  (cd "$STAGE" && zip -qrX "$TMP" google-energy-design -x '*/.*' -x '*.tmp' -x '*.pyc' -x '*__pycache__*' -x '*Thumbs.db')
else
  echo "pack-skill: need a working python or zip" >&2; exit 1
fi
mv -f "$TMP" "$OUT"
echo "pack-skill: wrote $OUT ($(wc -c < "$OUT" | tr -d ' ') bytes)"
# Release check: the zip must match the skill folder file for file (fails the script otherwise).
if [ -n "$PY" ]; then
  "$PY" "$ROOT/tools/check-skill-zip.py"
else
  echo "pack-skill: no python, skipped tools/check-skill-zip.py (run it before publishing)" >&2
fi
