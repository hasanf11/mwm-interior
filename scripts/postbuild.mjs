// Post-build hardening: inject a strict Content-Security-Policy <meta> into
// every page (defence in depth: the same policy is also sent as an HTTP header
// by the host configs in /public/_headers, /public/.htaccess and /vercel.json).
import fs from 'node:fs';
import path from 'node:path';
import { site } from '../src/content/site.mjs';
import { csp } from './security.mjs';

const DIST = path.resolve('dist');
const policy = csp(site.formEndpoint, { meta: true });
let n = 0;
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.html')) {
      let html = fs.readFileSync(p, 'utf8');
      html = html.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n    <meta http-equiv="Content-Security-Policy" content="${policy}">`);
      fs.writeFileSync(p, html);
      n++;
    }
  }
})(DIST);
console.log(`✓ CSP injected into ${n} pages`);
