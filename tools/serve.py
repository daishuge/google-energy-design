#!/usr/bin/env python3
"""Tiny static server for site/ (stdlib only), mirroring the production server:
same CSP and security headers, extensionless pretty URLs (/skill -> skill.html),
directory index.html, 404.html for misses, no caching.

Usage: python tools/serve.py [PORT] [--root DIR] [--bind 127.0.0.1]
"""
import argparse
import functools
import http.server
import os
import posixpath
import socketserver
import sys
import threading
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
CSP = ("default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; "
       "font-src 'self'; connect-src 'self'; media-src 'self' blob:; object-src 'none'; base-uri 'none'; "
       "frame-ancestors 'none'; form-action 'none'")
TYPES = {
    ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8", ".html": "text/html; charset=utf-8", ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2", ".woff": "font/woff",
    ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".ico": "image/x-icon",
    ".txt": "text/plain; charset=utf-8", ".xml": "application/xml; charset=utf-8", ".md": "text/markdown; charset=utf-8", ".mp4": "video/mp4", ".webm": "video/webm",
}


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, **TYPES}

    def log_message(self, fmt, *args):
        if os.environ.get("ENERGY_SERVE_QUIET"):
            return
        super().log_message(fmt, *args)

    def end_headers(self):
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def _resolve(self, path):
        clean = posixpath.normpath(urllib.parse.unquote(urllib.parse.urlsplit(path).path))
        if "/." in clean:
            return None
        fs = os.path.join(self.directory, clean.lstrip("/").replace("/", os.sep))
        if os.path.isdir(fs):
            fs = os.path.join(fs, "index.html")
        if os.path.isfile(fs):
            return fs
        if not posixpath.splitext(clean)[1] and os.path.isfile(fs + ".html"):
            return fs + ".html"
        return None

    def send_head(self):
        fs = self._resolve(self.path)
        status = 200
        if fs is None:
            fs = os.path.join(self.directory, "404.html")
            status = 404
            if not os.path.isfile(fs):
                self.send_error(404)
                return None
        ext = os.path.splitext(fs)[1].lower()
        try:
            f = open(fs, "rb")
        except OSError:
            self.send_error(404)
            return None
        size = os.fstat(f.fileno()).st_size
        self.send_response(status)
        self.send_header("Content-Type", self.extensions_map.get(ext, "application/octet-stream"))
        self.send_header("Content-Length", str(size))
        self.end_headers()
        return f


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def make_server(port=0, root=SITE, bind="127.0.0.1"):
    """Create (not start) a server. port 0 picks a free port; read it from server.server_address[1]."""
    return Server((bind, port), functools.partial(Handler, directory=os.path.abspath(root)))


def serve_in_thread(port=0, root=SITE, bind="127.0.0.1"):
    srv = make_server(port, root, bind)
    th = threading.Thread(target=srv.serve_forever, daemon=True)
    th.start()
    return srv


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("port", nargs="?", type=int, default=8737)
    ap.add_argument("--root", default=SITE)
    ap.add_argument("--bind", default="127.0.0.1")
    a = ap.parse_args()
    srv = make_server(a.port, a.root, a.bind)
    host, port = srv.server_address[:2]
    print(f"serving {os.path.abspath(a.root)} at http://{host}:{port}/", flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    sys.exit(main())
