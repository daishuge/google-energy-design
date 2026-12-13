"""Shared helper: launch Playwright's Chromium even when the installed browser
build does not match the Python package version (falls back to the newest
chrome-headless-shell / chrome found under the ms-playwright cache)."""
import glob
import os


def _candidates():
    roots = []
    if os.environ.get("PLAYWRIGHT_BROWSERS_PATH"):
        roots.append(os.environ["PLAYWRIGHT_BROWSERS_PATH"])
    local = os.environ.get("LOCALAPPDATA")
    if local:
        roots.append(os.path.join(local, "ms-playwright"))
    roots.append(os.path.expanduser("~/.cache/ms-playwright"))
    roots.append(os.path.expanduser("~/Library/Caches/ms-playwright"))
    pats = [
        "chromium_headless_shell-*/chrome-headless-shell-*/chrome-headless-shell*",
        "chromium-*/chrome-win*/chrome.exe",
        "chromium-*/chrome-linux*/chrome",
        "chromium-*/chrome-mac*/Chromium.app/Contents/MacOS/Chromium",
    ]
    found = []
    for r in roots:
        for p in pats:
            for f in glob.glob(os.path.join(r, p)):
                if os.path.isfile(f) and not f.endswith((".pak", ".dll", ".dat")):
                    found.append(f)

    def build(f):
        for part in f.replace("\\", "/").split("/"):
            if "-" in part and part.split("-")[-1].isdigit():
                return int(part.split("-")[-1])
        return 0

    return sorted(set(found), key=build, reverse=True)


def launch_chromium(p, **kw):
    """Launch chromium via a sync_playwright() handle `p`."""
    try:
        return p.chromium.launch(**kw)
    except Exception as first:  # browser build mismatch
        for exe in _candidates():
            try:
                return p.chromium.launch(executable_path=exe, **kw)
            except Exception:
                continue
        raise first
