import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('src');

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
  server: { host: true },
});
