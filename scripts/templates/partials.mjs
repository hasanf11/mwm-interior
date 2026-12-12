import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LETTERS, LOGO_WIDTH } from '../../src/js/logo-shapes.js';
import { site, pages } from '../../src/content/site.mjs';

// fileURLToPath handles Windows drive letters correctly (C:\...)
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

// ── helpers ──────────────────────────────────────────────────
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ESC[c]);
export const strip = (s = '') => String(s).replace(/<[^>]+>/g, '');
export const pad = (n) => String(n).padStart(2, '0');

export function url(lang, slug = '') {
  const L = site.languages.find((l) => l.code === lang);
  return `${L.prefix}/${slug ? slug + '/' : ''}`;
}
export const pageSlug = (id) => pages.find((p) => p.id === id).slug;
export const link = (lang, id) => url(lang, pageSlug(id));

/** Width and height of a .webp file (VP8, VP8L or VP8X), read from its header. */
function webpSize(file) {
  const b = fs.readFileSync(file);
  const chunk = b.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (chunk === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)]; }
  if (chunk === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  return [1600, 1000];
}

/** Image with responsive webp, or an art-directed placeholder until the file exists. */
export function picture(dir, name, alt, { cls = '', sizes = '(min-width: 900px) 50vw, 100vw', eager = false } = {}) {
  const base = `/images/${dir}/${name}`;
  const file = path.join(ROOT, 'public', base + '.webp');
  if (!fs.existsSync(file)) {
    return `<div class="ph ${cls}" role="img" aria-label="${esc(alt)}"><span class="ph__mono">${logoSvg({ mini: true })}</span></div>`;
  }
  const [w, h] = webpSize(file);
  const small = fs.existsSync(path.join(ROOT, 'public', base + '-800.webp'));
  const srcset = small ? ` srcset="${base}-800.webp 800w, ${base}.webp ${w}w" sizes="${sizes}"` : '';
  return `<img class="${cls}" src="${base}.webp"${srcset} alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" width="${w}" height="${h}">`;
}

// ── brand ────────────────────────────────────────────────────
export function logoSvg({ mini = false, title = site.name } = {}) {
  const pathFor = (pts) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${(100 - y).toFixed(1)}`).join('L') + 'Z';
  const groups = LETTERS.map(
    (L) => `<g class="logo__${L.key}">${L.parts.map((p) => `<path class="logo__${p.tone}" d="${pathFor(p.pts)}"/>`).join('')}</g>`
  ).join('');
  const vb = `-2 -3 ${LOGO_WIDTH + 4} 106`;
  return mini
    ? `<svg class="logo-mono" viewBox="${vb}" aria-hidden="true" focusable="false">${groups}</svg>`
    : `<svg class="logo-mono" viewBox="${vb}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${groups}</svg>`;
}

// ── icons ────────────────────────────────────────────────────
const ic = (d, vb = '0 0 24 24') => `<svg class="icon" viewBox="${vb}" aria-hidden="true" focusable="false">${d}</svg>`;
export const icons = {
  arrow: ic('<path d="M4 12h15m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'),
  plus: ic('<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'),
  close: ic('<path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'),
  globe: ic('<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18" fill="none" stroke="currentColor" stroke-width="1.3"/>'),
  instagram: ic('<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor"/>'),
  whatsapp: ic('<path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8.6 8.3c.2-.5.5-.5.8-.5h.5c.2 0 .4 0 .6.5l.7 1.6c.1.3 0 .5-.1.7l-.5.6c-.1.2-.2.3 0 .6.6 1 1.5 1.9 2.6 2.4.3.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.6.8c.3.1.4.3.4.5 0 .9-.6 1.8-1.6 2-.8.2-1.9.1-3.6-.8-2-1.1-3.3-3.1-3.6-3.6-.3-.5-.9-1.6-.7-2.7.1-.4.3-.7.4-1Z" fill="currentColor"/>'),
  mail: ic('<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.5"/>'),
  phone: ic('<path d="M6.6 3.5h2.6l1.4 4-2 1.3a11 11 0 0 0 6.6 6.6l1.3-2 4 1.4v2.6c0 1-.9 1.9-2 1.8A16.5 16.5 0 0 1 4.8 5.5c-.1-1.1.8-2 1.8-2Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>'),
  clock: ic('<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'),
};

/** Decorative arch frame drawn in hairline gold. */
export const archSvg = (cls = '') =>
  `<svg class="arch-line ${cls}" viewBox="0 0 200 300" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M1 299V100a99 99 0 0 1 198 0v199" fill="none" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>`;
