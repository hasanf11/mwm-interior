// Production server for /dist (Railway, Render, any Node host).
// No dependencies: static files only, with security headers, clean URLs,
// long-term caching of hashed assets, gzip/brotli, and the custom 404 page.
// Usage: npm run build && npm start   (listens on $PORT, default 8080)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { headers as securityHeaders } from './scripts/security.mjs';
import { site } from './src/content/site.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const PORT = Number(process.env.PORT) || 8080;
const SECURITY = securityHeaders(site.formEndpoint);

if (!fs.existsSync(path.join(ROOT, 'index.html'))) {
  console.error('dist/ is missing: run `npm run build` first.');
  process.exit(1);
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.glb': 'model/gltf-binary',
};
const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.json', '.webmanifest', '.xml', '.txt', '.svg', '.glb']);
const cache = new Map(); // compressed bodies, keyed by file + encoding + mtime

/** Map a URL path to a file inside dist, never outside it. */
function resolve(urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath); } catch { return null; }
  if (p.includes('\0')) return null;
  const full = path.join(ROOT, path.normalize(p));
  if (full !== ROOT && !full.startsWith(ROOT + path.sep)) return null;
  // hide dotfiles except /.well-known
  if (/(^|[\\/])\.(?!well-known)/.test(path.relative(ROOT, full))) return null;
  const candidates = [full, path.join(full, 'index.html')];
  for (const c of candidates) {
    try { const st = fs.statSync(c); if (st.isFile()) return { file: c, st }; } catch {}
  }
  return null;
}

function send(req, res, status, file, st) {
  const ext = path.extname(file).toLowerCase();
  const rel = '/' + path.relative(ROOT, file).split(path.sep).join('/');
  const h = { ...SECURITY, 'Content-Type': TYPES[ext] || 'application/octet-stream', Vary: 'Accept-Encoding' };
  if (rel.startsWith('/assets/')) h['Cache-Control'] = 'public, max-age=31536000, immutable';
  else if (ext === '.html') h['Cache-Control'] = 'no-cache';
  else h['Cache-Control'] = 'public, max-age=2592000';
  h['Last-Modified'] = st.mtime.toUTCString();

  let body = fs.readFileSync(file);
  const accept = String(req.headers['accept-encoding'] || '');
  const enc = COMPRESSIBLE.has(ext) && body.length > 1024 ? (/\bbr\b/.test(accept) ? 'br' : /\bgzip\b/.test(accept) ? 'gzip' : null) : null;
  if (enc) {
    const key = `${file}|${enc}|${st.mtimeMs}`;
    if (!cache.has(key)) cache.set(key, enc === 'br' ? zlib.brotliCompressSync(body) : zlib.gzipSync(body, { level: 9 }));
    body = cache.get(key);
    h['Content-Encoding'] = enc;
  }
  h['Content-Length'] = body.length;
  res.writeHead(status, h);
  res.end(req.method === 'HEAD' ? undefined : body);
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { ...SECURITY, Allow: 'GET, HEAD' });
    return res.end();
  }
  const url = new URL(req.url, 'http://localhost');
  // redirect /about -> /about/ so relative links and canonicals match
  if (!url.pathname.endsWith('/') && !path.extname(url.pathname)) {
    const hit = resolve(url.pathname + '/');
    if (hit) { res.writeHead(301, { ...SECURITY, Location: url.pathname + '/' + url.search }); return res.end(); }
  }
  const hit = resolve(url.pathname);
  if (hit) return send(req, res, 200, hit.file, hit.st);
  const nf = path.join(ROOT, '404.html');
  return send(req, res, 404, nf, fs.statSync(nf));
});

server.headersTimeout = 15_000;
server.requestTimeout = 30_000;
server.listen(PORT, '0.0.0.0', () => console.log(`MWM site on http://localhost:${PORT}`));
