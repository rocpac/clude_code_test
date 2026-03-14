"""Vercel serverless function — proxies chat requests to n8n."""

import json
import os
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from urllib.error import URLError, HTTPError


N8N_WEBHOOK_URL = os.environ.get("N8N_WEBHOOK_URL", "")


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if not N8N_WEBHOOK_URL:
            self.send_response(500)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"error": "N8N_WEBHOOK_URL not configured"}).encode())
            return

        # Read request body
        content_length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_length)

        try:
            data = json.loads(body)
            message = data.get("message", "")
        except (json.JSONDecodeError, KeyError):
            self.send_response(400)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"error": "Invalid JSON body"}).encode())
            return

        # Forward to n8n as GET with query parameter
        params = urlencode({"message": message})
        url = f"{N8N_WEBHOOK_URL}?{params}"

        try:
            req = Request(url, method="GET")
            req.add_header("Accept", "application/json")
            with urlopen(req, timeout=30) as resp:
                response_body = resp.read()
                content_type = resp.headers.get("Content-Type", "text/plain")
        except HTTPError as e:
            self.send_response(e.code)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"error": f"n8n error: {e.reason}"}).encode())
            return
        except (URLError, TimeoutError) as e:
            self.send_response(502)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"error": f"Could not reach n8n: {e}"}).encode())
            return

        # Return n8n's response
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(response_body)))
        self.end_headers()
        self.wfile.write(response_body)
