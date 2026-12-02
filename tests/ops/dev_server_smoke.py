#!/usr/bin/env python3
"""Exercise npm start, its application bundle and API proxy on Linux (stub API)."""
from __future__ import annotations

import json
import os
import re
import signal
import socket
import subprocess
import tempfile
import threading
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


class StubAPI(BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        body = json.dumps({"source": "development-proxy-smoke", "path": self.path}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args) -> None:
        pass


def main() -> None:
    # Ignore machine-wide proxies: both services are disposable loopback listeners.
    client = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with ThreadingHTTPServer(("127.0.0.1", 0), StubAPI) as api:
        thread = threading.Thread(target=api.serve_forever, daemon=True)
        thread.start()
        with socket.socket() as probe:
            probe.bind(("127.0.0.1", 0))
            port = probe.getsockname()[1]
        base = f"http://127.0.0.1:{port}"
        with tempfile.TemporaryFile(mode="w+") as log:
            process = subprocess.Popen(
                ["npm", "start", "--", "--host", "127.0.0.1", "--port", str(port)],
                cwd=ROOT / "frontend",
                env={**os.environ, "SERVER_PORT": str(api.server_port), "CI": "true"},
                stdout=log, stderr=subprocess.STDOUT, start_new_session=True,
            )
            try:
                deadline = time.monotonic() + 90
                while True:
                    if process.poll() is not None:
                        raise RuntimeError(f"npm start exited with {process.returncode}")
                    try:
                        with client.open(base + "/", timeout=2) as response:
                            html = response.read().decode()
                        break
                    except (urllib.error.URLError, TimeoutError):
                        if time.monotonic() >= deadline:
                            raise RuntimeError("Development server did not become ready")
                        time.sleep(0.5)
                assert "<app-root" in html, "Application index was not served"
                bundle = re.search(r'<script[^>]+src="([^\"]*main[^\"]*\.js)"', html)
                assert bundle, "Application bundle was not referenced"
                with client.open(base + "/" + bundle[1].lstrip("/"), timeout=10) as response:
                    assert response.status == 200 and len(response.read()) > 1000
                for path in ("/api/health", "/api/auth/csrf?smoke=1"):
                    with client.open(base + path, timeout=10) as response:
                        result = json.load(response)
                    assert result == {"source": "development-proxy-smoke", "path": path}, result
                print("PASS: npm start serves Angular and proxies nested API paths with SERVER_PORT")
            except BaseException:
                log.seek(0)
                print(log.read())
                raise
            finally:
                try:
                    os.killpg(process.pid, signal.SIGTERM)
                except ProcessLookupError:
                    pass
                try:
                    process.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    os.killpg(process.pid, signal.SIGKILL)
                    process.wait(timeout=5)
                api.shutdown()
                thread.join(timeout=5)


if __name__ == "__main__":
    main()
