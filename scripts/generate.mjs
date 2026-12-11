// Generates one static HTML file per page and language into /src,
// plus sitemap.xml and robots.txt into /public.
import fs from 'node:fs';
import path from 'node:path';
import { site, pages } from '../src/content/site.mjs';
import { layout } from './templates/layout.mjs';
import * as P from './templates/pages.mjs';
import { ROOT, url } from './templates/partials.mjs';
import en from '../src/content/en.mjs';
import ar from '../src/content/ar.mjs';
import fr from '../src/content/fr.mjs';

const dict = { en, ar, fr };
const SRC = path.join(ROOT, 'src');
const PUB = path.join(ROOT, 'public');

// Make sure every language has every key the English file has.
function checkKeys(a, b, trail = '') {
  for (const k of Object.keys(a)) {
    if (!(k in b)) throw new Error(`Missing translation key: ${trail}${k}`);
    if (a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) checkKeys(a[k], b[k], `${trail}${k}.`);
  }
}
checkKeys(en, ar, 'ar:');
checkKeys(en, fr, 'fr:');

// Remove previously generated html
function rmHtml(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { rmHtml(p); if (!fs.readdirSync(p).length) fs.rmdirSync(p); }
    else if (e.name.endsWith('.html')) fs.unlinkSync(p);
  }
}
rmHtml(SRC);

const write = (rel, html) => {
  const out = path.join(SRC, rel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
};

let count = 0;
for (const L of site.languages) {
  const t = dict[L.code];
  for (const pg of pages) {
    const render = P[pg.id];
    const html = layout({
      lang: L.code, t, page: pg.id, slug: pg.slug,
      title: t.meta[pg.id].title, desc: t.meta[pg.id].desc,
      body: render(t, L.code),
    });
    const rel = path.join(L.prefix.replace(/^\//, ''), pg.slug, 'index.html');
    write(rel, html);
    count++;
  }
}
// 404 (English, links to every language)
write('404.html', layout({ lang: 'en', t: en, page: 'notFound', slug: null, title: en.meta.notFound.title, desc: en.meta.notFound.desc, body: P.notFound(en, 'en'), noindex: true }));

// sitemap + robots
const today = new Date().toISOString().slice(0, 10);
const urls = pages.flatMap((pg) =>
  site.languages.map((L) => {
    const alts = site.languages.map((A) => `<xhtml:link rel="alternate" hreflang="${A.code}" href="${site.url}${url(A.code, pg.slug)}"/>`).join('');
    return `<url><loc>${site.url}${url(L.code, pg.slug)}</loc><lastmod>${today}</lastmod>${alts}</url>`;
  })
);
fs.writeFileSync(path.join(PUB, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(PUB, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);

console.log(`✓ generated ${count + 1} pages`);
