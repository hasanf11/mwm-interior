// Post-build hardening: inject a strict Content-Security-Policy <meta> into
// every page (defence in depth: the same policy is also sent as an HTTP header
// by the host configs in /public/_headers, /public/.htaccess and /vercel.json).
import fs from 'node:fs';
import path from 'node:path';
import { site } from '../src/content/site.mjs';
import { csp } from './security.mjs';

const DIST = path.resolve('dist');
const policy = csp(site.formEndpoint, { meta: true });

// preload the two fonts every page needs for its first paint (headings + body),
// so text renders in the right face without a late swap
const assets = fs.readdirSync(path.join(DIST, 'assets'));
const font = (prefix) => assets.find((f) => f.startsWith(prefix) && f.endsWith('.woff2'));
const preloads = (rtl) => (rtl ? ['tajawal-arabic-300-normal-'] : ['bodoni-moda-latin-400-normal-', 'jost-latin-300-normal-'])
  .map(font).filter(Boolean)
  .map((f) => `<link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin>`).join('\n    ');
let n = 0;
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.html')) {
      let html = fs.readFileSync(p, 'utf8');
      html = html.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n    <meta http-equiv="Content-Security-Policy" content="${policy}">`);
      html = html.replace('<link rel="icon"', `${preloads(/<html[^>]*dir="rtl"/.test(html))}\n    <link rel="icon"`);
      fs.writeFileSync(p, html);
      n++;
    }
  }
})(DIST);
console.log(`✓ CSP injected into ${n} pages`);
