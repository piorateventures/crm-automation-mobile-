const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 5173);
const ROOT = path.resolve(__dirname, '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.csv': 'text/csv; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

function safeJoin(root, reqPath) {
  const decoded = decodeURIComponent(reqPath);
  const cleaned = decoded.replace(/\0/g, '');
  const joined = path.normalize(path.join(root, cleaned));
  if (!joined.startsWith(root)) return null;
  return joined;
}

function send(res, code, body, headers) {
  res.writeHead(code, headers);
  res.end(body);
}

function serveFile(res, filePath) {
  fs.readFile(filePath, (err, buf) => {
    if (err) {
      send(res, 404, 'Not Found', { 'Content-Type': 'text/plain; charset=utf-8' });
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    send(res, 200, buf, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
  });
}

const server = http.createServer((req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    // Default document
    const pathname = url.pathname === '/' ? '/index.html' : url.pathname;

    // Serve static files
    const filePath = safeJoin(ROOT, pathname);
    if (!filePath) {
      send(res, 400, 'Bad Request', { 'Content-Type': 'text/plain; charset=utf-8' });
      return;
    }

    fs.stat(filePath, (err, stats) => {
      if (!err && stats.isFile()) {
        serveFile(res, filePath);
        return;
      }

      // SPA fallback: if this is a browser navigation, return index.html
      const accept = String(req.headers.accept || '');
      if (accept.includes('text/html')) {
        serveFile(res, path.join(ROOT, 'index.html'));
        return;
      }

      // If request was for a missing asset, 404
      send(res, 404, 'Not Found', { 'Content-Type': 'text/plain; charset=utf-8' });
    });
  } catch (e) {
    send(res, 500, 'Server Error', { 'Content-Type': 'text/plain; charset=utf-8' });
  }
});

server.listen(PORT, () => {
  console.log(`Dev server running: http://localhost:${PORT}`);
  console.log('Press Ctrl+C to stop.');
});
