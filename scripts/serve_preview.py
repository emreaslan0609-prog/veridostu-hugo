"""Serve built output with its configured deployment subdirectory."""
import argparse
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import re
from urllib.parse import urlsplit, unquote

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--port', type=int, default=4173)
args = parser.parse_args()
config = {'baseURL': re.search(r'^baseURL\s*=\s*"([^"\n]+)"', (ROOT / 'exampleSite/config.toml').read_text(), re.M).group(1)}
prefix = urlsplit(config['baseURL']).path.rstrip('/')
class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT / 'public'), **kwargs)
    def do_GET(self):
        parsed = urlsplit(self.path)
        if prefix and not (parsed.path == prefix or parsed.path.startswith(prefix + '/')):
            self.send_error(404)
            return
        self.path = parsed.path[len(prefix):] or '/'
        if parsed.query:
            self.path += '?' + parsed.query
        super().do_GET()
    def log_message(self, *_):
        pass
ThreadingHTTPServer(('127.0.0.1', args.port), Handler).serve_forever()
