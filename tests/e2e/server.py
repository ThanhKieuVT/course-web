"""Máy chủ kiểm thử: phục vụ repo như http.server, nhưng trả site/js/config.js
trỏ tới Supabase giả (tests/e2e/mock-supabase.js). Không đụng tới file config.js thật.

    python3 tests/e2e/server.py 8766
"""
import http.server
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
TEST_CONFIG = b"""export const SUPABASE_URL = "http://mock.local";
export const SUPABASE_ANON_KEY = "test-key";
export const SUPABASE_SDK = "/tests/e2e/mock-supabase.js";
"""


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def do_GET(self):
        if self.path.split("?")[0] == "/site/js/config.js":
            self.send_response(200)
            self.send_header("Content-Type", "text/javascript; charset=utf-8")
            self.send_header("Content-Length", str(len(TEST_CONFIG)))
            self.end_headers()
            self.wfile.write(TEST_CONFIG)
            return
        super().do_GET()

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8766
    http.server.ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
