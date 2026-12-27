"""Local-only home guide. Run with Python 3.9+."""
import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent
ASSETS = {"/": "text/html", "/index.html": "text/html", "/style.css": "text/css",
          "/postcodes.js": "text/javascript", "/app.js": "text/javascript", "/plan.svg": "image/svg+xml"}
PORT = int(os.getenv("PORT", "8765"))


class Handler(BaseHTTPRequestHandler):
    def reply(self, body, mime="application/json", status=200):
        self.send_response(status)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy", "default-src 'self'; img-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split("?")[0]
        if path not in ASSETS:
            return self.send_error(404)
        self.reply((ROOT / (path[1:] or "index.html")).read_bytes(), ASSETS[path])

    def do_POST(self):
        host = self.headers.get("Host")
        if (self.path != "/ask" or host not in {f"127.0.0.1:{PORT}", f"localhost:{PORT}"}
                or self.headers.get("Origin") != f"http://{host}"
                or self.headers.get_content_type() != "application/json"):
            return self.send_error(403)
        try:
            size = int(self.headers["Content-Length"])
            if not 0 < size <= 8192:
                raise ValueError
            data = json.loads(self.rfile.read(size))
            q, report = data["q"].strip(), data["report"].strip()
            if not q or len(q) > 450 or len(report) > 2000:
                raise ValueError
        except (ValueError, AttributeError, KeyError, TypeError):
            return self.send_error(400)
        payload = dict(model=os.getenv("OLLAMA_MODEL", "gemma3:4b"), stream=False,
                       system="你是澳洲住宅顾问。用中文简短回答，只能看到用户手填信息。区分民俗与可验证的环境因素，不预测吉凶，不编造户型或提供投资保证。给出一项实地核查的方法。",
                       prompt=report + "\n问题：" + q, options={"num_predict": 400})
        try:
            req = Request("http://127.0.0.1:11434/api/generate", json.dumps(payload).encode(),
                          {"Content-Type": "application/json"})
            with urlopen(req, timeout=150) as res:
                answer = json.load(res)["response"].strip()
                if not answer:
                    raise ValueError
        except (OSError, KeyError, ValueError):
            return self.reply(b'{}', status=503)
        self.reply(json.dumps({"answer": answer}).encode())


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
