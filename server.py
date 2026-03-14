#!/usr/bin/env python3
"""Simple HTTP server that serves static files and proxies chat requests to n8n."""

import json
import os
from http.server import HTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from urllib.error import URLError, HTTPError

# Load .env file for local development
_env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
if os.path.exists(_env_path):
    with open(_env_path) as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, val = line.split("=", 1)
                os.environ.setdefault(key.strip(), val.strip())

N8N_WEBHOOK_URL = os.environ.get("N8N_WEBHOOK_URL", "")
PORT = 8080


class ChatProxyHandler(SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path == "/api/chat":
            self._handle_chat()
        else:
            self.send_error(404)

    def _handle_chat(self):
        # Read the request body
        content_length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_length)

        try:
            data = json.loads(body)
            message = data.get("message", "")
        except (json.JSONDecodeError, KeyError):
            self.send_error(400, "Invalid JSON body")
            return

        # Forward to n8n as a GET request with query parameter
        params = urlencode({"message": message})
        url = f"{N8N_WEBHOOK_URL}?{params}"

        try:
            req = Request(url, method="GET")
            req.add_header("Accept", "application/json")
            with urlopen(req, timeout=30) as resp:
                response_body = resp.read()
                content_type = resp.headers.get("Content-Type", "text/plain")
        except HTTPError as e:
            self.send_error(e.code, f"n8n error: {e.reason}")
            return
        except (URLError, TimeoutError) as e:
            self.send_error(502, f"Could not reach n8n: {e}")
            return

        # Return n8n's response to the browser
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(response_body)))
        self.end_headers()
        self.wfile.write(response_body)

    def log_message(self, format, *args):
        # Colour the log line for /api/chat requests
        if len(args) > 0 and "/api/chat" in str(args[0]):
            print(f"\033[35m[PROXY]\033[0m {args[0]}")
        else:
            super().log_message(format, *args)


if __name__ == "__main__":
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    server = HTTPServer(("", PORT), ChatProxyHandler)
    print(f"\033[35m🐾 NEKO server running at http://localhost:{PORT}\033[0m")
    print(f"   Chat proxy → {N8N_WEBHOOK_URL}")
    print(f"   Press Ctrl+C to stop\n")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n\033[35m🐾 Server stopped.\033[0m")
        server.server_close()
