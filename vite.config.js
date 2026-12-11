import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('src');

// Hosts allowed to reach the local dev/preview server (Vite blocks unknown hosts).
// A leading dot allows every subdomain, e.g. any Cloudflare quick tunnel.
// Add more with: ALLOWED_HOSTS=example.com,.ngrok-free.app npm run dev
const allowedHosts = ['.trycloudflare.com', '.up.railway.app', ...(process.env.ALLOWED_HOSTS || '').split(',').filter(Boolean)];

// every generated .html file is an entry point
function htmlEntries(dir, out = {}) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) htmlEntries(p, out);
    else if (e.name.endsWith('.html')) out[path.relative(root, p).replace(/\\/g, '/')] = p;
  }
  return out;
}

export default defineConfig({
  root,
  publicDir: path.resolve('public'),
  appType: 'mpa',
  build: {
    outDir: path.resolve('dist'),
    emptyOutDir: true,
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 700,
    assetsInlineLimit: 0, // keep everything as files: strict CSP, no data: scripts
    rollupOptions: { input: htmlEntries(root) },
  },
  // Local ports (never 3000). Override with: PORT=8080 npm run dev
  server: { host: true, port: Number(process.env.PORT) || 5180, strictPort: false, open: true, allowedHosts },
  preview: { host: true, port: Number(process.env.PORT) || 4180, strictPort: false, allowedHosts },
});
