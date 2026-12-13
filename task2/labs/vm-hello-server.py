"""Minimal HTTP server to run on a GCP Compute Engine VM for Task 2."""

from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import os
import socket


class StatusHandler(BaseHTTPRequestHandler):
    """Respond with VM hostname and deployment verification JSON."""

    def do_GET(self):
        payload = {
            "status": "ok",
            "message": "Hello from Google Compute Engine VM!",
            "student": "Bal Govind B (AM.SC.U4CSE25028)",
            "hostname": socket.gethostname(),
            "path": self.path,
        }
        body = json.dumps(payload, indent=2).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def main():
    port = int(os.environ.get("PORT", "8080"))
    server = HTTPServer(("0.0.0.0", port), StatusHandler)
    print(f"VM test server listening on 0.0.0.0:{port}")
    server.serve_forever()


if __name__ == "__main__":
    main()
