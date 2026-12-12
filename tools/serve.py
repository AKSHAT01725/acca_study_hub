#!/usr/bin/env python3
"""Local test server WITH HTTP Range support (python -m http.server has none, so large PDFs would load slowly).
Usage:  python tools/serve.py 8000   then open http://localhost:8000"""
import os, re, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.mjs': 'text/javascript', '.webp': 'image/webp', '.json': 'application/json'}
    def end_headers(self):
        self.send_header('Accept-Ranges', 'bytes')
        super().end_headers()
    def send_head(self):
        rng = self.headers.get('Range')
        path = self.translate_path(self.path)
        if not rng or not os.path.isfile(path):
            return super().send_head()
        m = re.fullmatch(r'bytes=(\d*)-(\d*)', rng.strip())
        size = os.path.getsize(path)
        if not m or not (m[1] or m[2]):
            return super().send_head()
        start = max(0, size - int(m[2])) if not m[1] else int(m[1])
        end = min(size - 1, int(m[2])) if (m[1] and m[2]) else size - 1
        if start > end or start >= size:
            self.send_error(416); return None
        f = open(path, 'rb'); f.seek(start)
        self.send_response(206)
        self.send_header('Content-Type', self.guess_type(path))
        self.send_header('Content-Range', 'bytes %d-%d/%d' % (start, end, size))
        self.send_header('Content-Length', str(end - start + 1))
        self.end_headers()
        self._left = end - start + 1
        return f
    def copyfile(self, source, outputfile):
        left = getattr(self, '_left', None)
        if left is None:
            return super().copyfile(source, outputfile)
        while left > 0:
            b = source.read(min(1 << 20, left))
            if not b: break
            outputfile.write(b); left -= len(b)
        self._left = None

if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print('Serving on http://localhost:%d  (Ctrl+C to stop)' % port)
    ThreadingHTTPServer(('127.0.0.1', port), Handler).serve_forever()
