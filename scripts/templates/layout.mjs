import { site, pages } from '../../src/content/site.mjs';
import { esc, url, link, logoSvg, icons } from './partials.mjs';

const NAV = ['about', 'services', 'portfolio', 'process', 'contact'];

function langSwitch(lang, slug, t, variant) {
  const items = site.languages
    .map(
      (L) =>
        `<li><a href="${url(L.code, slug)}" hreflang="${L.code}" lang="${L.code}" data-lang="${L.code}"${L.code === lang ? ' aria-current="true"' : ''}>${L.label}</a></li>`
    )
    .join('');
  if (variant === 'pills') return `<ul class="lang-pills" aria-label="${esc(t.nav.language)}">${items}</ul>`;
  const cur = site.languages.find((l) => l.code === lang);
  return `<div class="lang" data-lang-menu>
    <button class="lang__btn" type="button" aria-haspopup="true" aria-expanded="false" aria-label="${esc(t.nav.language)}">${icons.globe}<span>${cur.short}</span></button>
    <ul class="lang__list" hidden>${items}</ul>
  </div>`;
}

export function layout({ lang, t, page, slug, body, title, desc, noindex = false }) {
  const L = site.languages.find((l) => l.code === lang);
  const canonical = site.url + url(lang, slug);
  const alternates = slug === null ? '' : site.languages
    .map((l) => `<link rel="alternate" hreflang="${l.code}" href="${site.url}${url(l.code, slug)}">`)
    .join('\n    ') + `\n    <link rel="alternate" hreflang="x-default" href="${site.url}${url('en', slug)}">`;
  const navLinks = ['home', ...NAV].map(
    (id) => `<li><a class="nav__link" href="${link(lang, id)}"${id === page ? ' aria-current="page"' : ''}><span>${esc(t.nav[id])}</span></a></li>`
  ).join('');
  const mobileLinks = ['home', ...NAV].map(
    (id, i) => `<li><a href="${link(lang, id)}"${id === page ? ' aria-current="page"' : ''}><small>0${i + 1}</small><span>${esc(t.nav[id])}</span></a></li>`
  ).join('');
  const year = new Date().getFullYear();
  const jsonld = {
    '@context': 'https://schema.org',
    '@type': 'InteriorDesigner',
    name: site.name,
    url: site.url,
    logo: site.url + '/og-image.jpg',
    image: site.url + '/og-image.jpg',
    email: site.email,
    telephone: site.phoneHref,
    sameAs: [site.instagram],
  };

  return `<!doctype html>
<html lang="${lang}" dir="${L.dir}" data-page="${page}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(desc)}">
    ${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical}">`}
    ${alternates}
    <meta name="theme-color" content="#0a241b">
    <meta name="color-scheme" content="dark light">
    <meta name="referrer" content="strict-origin-when-cross-origin">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="${esc(site.name)}">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(desc)}">
    <meta property="og:url" content="${canonical}">
    <meta property="og:image" content="${site.url}/og-image.jpg">
    <meta property="og:locale" content="${L.locale}">
    <meta name="twitter:card" content="summary_large_image">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
    <link rel="apple-touch-icon" href="/apple-touch-icon.png">
    <link rel="manifest" href="/site.webmanifest">
    <link rel="stylesheet" href="/css/main.css">
    <script type="module" src="/js/main.js"></script>
    <noscript><link rel="stylesheet" href="/noscript.css"></noscript>
    <script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>
  </head>
  <body>
    <a class="skip" href="#main">${esc(t.nav.skip)}</a>
    <div class="curtain" aria-hidden="true"><div class="curtain__mono">${logoSvg({ mini: true })}</div></div>
    <div class="grain" aria-hidden="true"></div>

    <header class="header" data-header>
      <a class="header__logo" href="${link(lang, 'home')}" aria-label="${esc(site.name)}, ${esc(t.nav.home)}">${logoSvg({ mini: true })}</a>
      <nav class="nav" aria-label="Main">
        <ul class="nav__list">${navLinks}</ul>
      </nav>
      <div class="header__actions">
        ${langSwitch(lang, slug ?? '', t)}
        <a class="btn btn--gold btn--sm header__cta" href="${link(lang, 'contact')}"><span>${esc(t.nav.cta)}</span></a>
        <button class="burger" type="button" aria-expanded="false" aria-controls="menu" data-burger>
          <span class="burger__lines" aria-hidden="true"><i></i><i></i></span>
          <span class="sr-only" data-open-label="${esc(t.nav.menu)}" data-close-label="${esc(t.nav.close)}">${esc(t.nav.menu)}</span>
        </button>
      </div>
    </header>

    <div class="menu" id="menu" hidden>
      <div class="menu__bg" aria-hidden="true"></div>
      <nav class="menu__inner" aria-label="Mobile">
        <ul class="menu__links">${mobileLinks}</ul>
        <div class="menu__foot">
          ${langSwitch(lang, slug ?? '', t, 'pills')}
          <div class="menu__social">
            <a href="${site.instagram}" target="_blank" rel="noopener noreferrer" aria-label="Instagram">${icons.instagram}</a>
            <a href="https://wa.me/${site.whatsapp}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">${icons.whatsapp}</a>
            <a href="mailto:${site.email}" aria-label="E-mail">${icons.mail}</a>
          </div>
        </div>
      </nav>
    </div>

    <main id="main" tabindex="-1">
${body}
    </main>

    <footer class="footer">
      <div class="footer__arch" aria-hidden="true"></div>
      <div class="footer__top container">
        <div class="footer__brand">
          <a href="${link(lang, 'home')}" class="footer__logo" aria-label="${esc(site.name)}">${logoSvg({ mini: true })}<span>${esc(t.common.interiorDesign)}</span></a>
          <p>${esc(t.footer.tagline)}</p>
          <a class="btn btn--ghost" href="${site.instagram}" target="_blank" rel="noopener noreferrer">${icons.instagram}<span>${esc(site.instagramHandle)}</span></a>
        </div>
        <div class="footer__col">
          <h2>${esc(t.footer.explore)}</h2>
          <ul>${['home', ...NAV].map((id) => `<li><a href="${link(lang, id)}"${id === page ? ' aria-current="page"' : ''}>${esc(t.nav[id])}</a></li>`).join('')}</ul>
        </div>
        <div class="footer__col">
          <h2>${esc(t.footer.contact)}</h2>
          <ul>
            <li><a href="mailto:${site.email}" dir="ltr">${esc(site.email)}</a></li>
            <li><a href="tel:${site.phoneHref}" dir="ltr">${esc(site.phone)}</a></li>
            <li><a href="https://wa.me/${site.whatsapp}" target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
          </ul>
        </div>
        <div class="footer__col">
          <h2>${esc(t.footer.legal)}</h2>
          <ul>
            <li><a href="${link(lang, 'privacy')}">${esc(t.footer.privacy)}</a></li>
            <li><a href="${link(lang, 'terms')}">${esc(t.footer.terms)}</a></li>
          </ul>
          ${langSwitch(lang, slug ?? '', t, 'pills')}
        </div>
      </div>
      <div class="footer__word" aria-hidden="true">${logoSvg({ mini: true })}</div>
      <div class="footer__bottom container">
        <p>© ${year} ${esc(site.name)}. ${esc(t.footer.rights)}</p>
        <p class="footer__credit">${esc(t.footer.credit)} <a href="https://shabaka-lb.com" target="_blank" rel="noopener">Shabaka</a></p>
        <button class="footer__top-btn" type="button" data-to-top>${esc(t.footer.top)} <span aria-hidden="true">↑</span></button>
      </div>
    </footer>

    <a class="wa-fab" href="https://wa.me/${site.whatsapp}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">${icons.whatsapp}</a>
    <div class="cursor" aria-hidden="true"><span></span></div>
  </body>
</html>
`;
}

export { pages };
