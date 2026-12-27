// A small server with no dependencies: npm start → http://localhost:8080
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };
export function serve(port = 0) {
  const s = http.createServer(async (req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname), file = normalize(join(ROOT, p.endsWith('/') ? p + 'index.html' : p));
    if (!file.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep)) { res.writeHead(403).end(); return; }
    try { const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(body); }
    catch { res.writeHead(404).end('yok'); }
  });
  return new Promise((ok) => s.listen(port, '127.0.0.1', () => ok({ url: `http://localhost:${s.address().port}/`, close: () => s.close() })));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log('Open: ' + (await serve(Number(process.env.PORT) || 8080)).url);
