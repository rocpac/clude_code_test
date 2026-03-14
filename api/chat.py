"""Vercel serverless function — proxies chat requests to n8n."""

import json
import os
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from urllib.error import URLError, HTTPError
from flask import Flask, request, Response

app = Flask(__name__)


@app.route("/api/chat", methods=["POST"])
def chat():
    try:
        webhook_url = os.environ.get("N8N_WEBHOOK_URL", "").strip()

        if not webhook_url:
            return Response(
                json.dumps({"error": "N8N_WEBHOOK_URL not configured"}),
                status=500,
                content_type="application/json",
            )

        data = request.get_json(silent=True) or {}
        message = data.get("message", "")

        # Forward to n8n as GET with query parameter
        params = urlencode({"message": message})
        url = f"{webhook_url}?{params}"

        req = Request(url, method="GET")
        req.add_header("Accept", "application/json")
        with urlopen(req, timeout=30) as resp:
            response_body = resp.read()
            content_type = resp.headers.get("Content-Type", "text/plain")

        return Response(response_body, status=200, content_type=content_type)

    except HTTPError as e:
        return Response(
            json.dumps({"error": f"n8n error: {e.reason}"}),
            status=e.code,
            content_type="application/json",
        )
    except Exception as e:
        return Response(
            json.dumps({"error": str(e)}),
            status=500,
            content_type="application/json",
        )
