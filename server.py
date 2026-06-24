import json
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, quote, urlparse

ROOT = Path(__file__).resolve().parent
HOST = '0.0.0.0'
PORT = 8000


def fetch_json(url):
    req = urllib.request.Request(url, headers={
        'User-Agent': 'distance-app/1.0',
        'Accept-Language': 'ko',
    })
    with urllib.request.urlopen(req, timeout=20) as response:
        body = response.read().decode('utf-8')
        return json.loads(body)


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path.startswith('/api/search'):
            try:
                query = parse_qs(parsed.query).get('q', [''])[0]
                limit = parse_qs(parsed.query).get('limit', ['5'])[0]
                url = f"https://nominatim.openstreetmap.org/search?format=jsonv2&limit={limit}&q={quote(query)}&addressdetails=1"
                data = fetch_json(url)
                self.send_response(200)
                self.send_header('Content-Type', 'application/json; charset=utf-8')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(json.dumps(data).encode('utf-8'))
            except Exception as exc:
                print('SEARCH ERROR:', exc)
                self.send_response(500)
                self.send_header('Content-Type', 'application/json; charset=utf-8')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(json.dumps({'error': str(exc)}).encode('utf-8'))
            return

        if parsed.path.startswith('/api/route'):
            try:
                params = parse_qs(parsed.query)
                start_lat = params.get('startLat', [''])[0]
                start_lon = params.get('startLon', [''])[0]
                end_lat = params.get('endLat', [''])[0]
                end_lon = params.get('endLon', [''])[0]
                url = f"https://router.project-osrm.org/route/v1/driving/{start_lon},{start_lat};{end_lon},{end_lat}?overview=false"
                data = fetch_json(url)
                self.send_response(200)
                self.send_header('Content-Type', 'application/json; charset=utf-8')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(json.dumps(data).encode('utf-8'))
            except Exception as exc:
                print('ROUTE ERROR:', exc)
                self.send_response(500)
                self.send_header('Content-Type', 'application/json; charset=utf-8')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(json.dumps({'error': str(exc)}).encode('utf-8'))
            return

        file_path = ROOT / parsed.path.lstrip('/')
        if parsed.path in ('/', '/index.html'):
            file_path = ROOT / 'index.html'
        if file_path.exists() and file_path.is_file():
            content = file_path.read_bytes()
            self.send_response(200)
            if file_path.suffix == '.css':
                self.send_header('Content-Type', 'text/css; charset=utf-8')
            elif file_path.suffix == '.js':
                self.send_header('Content-Type', 'application/javascript; charset=utf-8')
            else:
                self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.end_headers()
            self.wfile.write(content)
        else:
            self.send_response(404)
            self.end_headers()

    def log_message(self, format, *args):
        return


if __name__ == '__main__':
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f'Listening on http://localhost:{PORT}')
    server.serve_forever()
