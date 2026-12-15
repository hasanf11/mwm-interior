import { site, projects, instagram } from '../../src/content/site.mjs';
import { esc, strip, pad, link, picture, logoSvg, icons, archSvg } from './partials.mjs';

// numerals: Arabic pages use Arabic-Indic digits for counters
const num = (lang, n) => (lang === 'ar' ? String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n));
const npad = (lang, n) => num(lang, pad(n));

// text for the rotating CircularText badges
const ringText = (t) => `MWM ✦ ${t.common.interiorDesign} ✦ ${t.nav.about} ✦ `.toUpperCase();
const kicker = (txt) => `<p class="kicker" data-reveal><span class="kicker__line" aria-hidden="true"></span><span class="shiny">${esc(txt)}</span></p>`;
const h2 = (html, cls = '') => `<h2 class="display ${cls}" data-split>${html}</h2>`;

function pageHero(t, { kick, title, text }, variant = '') {
  return `
      <section class="phero ${variant}">
        <div class="phero__bg" aria-hidden="true">
          <div class="phero__glow"></div>
          ${archSvg('phero__arch phero__arch--1')}
          ${archSvg('phero__arch phero__arch--2')}
          ${archSvg('phero__arch phero__arch--3')}
        </div>
        <div class="container phero__inner">
          ${kicker(kick)}
          <h1 class="display display--xl" data-split>${title}</h1>
          <p class="lead" data-reveal>${esc(text)}</p>
        </div>
        <div class="phero__scroll" aria-hidden="true"><span></span></div>
      </section>`;
}

function cta(t, lang) {
  return `
      <section class="cta">
        <div class="cta__arch" aria-hidden="true">${archSvg()}${archSvg()}</div>
        <div class="container cta__inner">
          ${h2(t.home.ctaTitle, 'display--lg')}
          <p class="lead" data-reveal>${esc(t.home.ctaText)}</p>
          <div class="cta__btns" data-reveal>
            <a class="btn btn--gold" href="${link(lang, 'contact')}" data-magnetic><span>${esc(t.common.startProject)}</span>${icons.arrow}</a>
            <a class="btn btn--ghost" href="https://wa.me/${site.whatsapp}" target="_blank" rel="noopener noreferrer">${icons.whatsapp}<span>WhatsApp</span></a>
          </div>
        </div>
      </section>`;
}

function serviceCards(t, lang, { full = false } = {}) {
  return t.services
    .map(
      (s, i) => `
          <article class="scard" id="${s.id}" data-tilt>
            <div class="scard__num">${npad(lang, i + 1)}</div>
            <div class="scard__icon" aria-hidden="true">${serviceGlyph(i)}</div>
            <h3>${esc(s.t)}</h3>
            <p>${esc(s.d)}</p>
            ${full ? `<ul class="scard__list">${s.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : `<a class="link-arrow" href="${link(lang, 'services')}#${s.id}">${esc(t.common.learnMore)} ${icons.arrow}</a>`}
          </article>`
    )
    .join('');
}

// minimal line illustrations for each service
function serviceGlyph(i) {
  const g = [
    '<path d="M8 40V22L24 10l16 12v18M18 40V28h12v12"/>',
    '<rect x="8" y="10" width="32" height="30"/><path d="M8 20h32M18 20v20M30 20v20"/>',
    '<path d="M12 22h24a12 12 0 0 1-24 0ZM24 10v4M18 12l2 3M30 12l-2 3M10 40h28"/>',
    '<path d="M24 8 40 17v16L24 42 8 33V17Z"/><path d="M8 17l16 9 16-9M24 26v16"/>',
    '<path d="M10 40h28M14 40V18h20v22M14 18l10-8 10 8M21 40v-9h6v9"/>',
    '<path d="M10 30h28v6H10zM14 36v4M34 36v4M12 30v-8a4 4 0 0 1 8 0v8M28 30v-8a4 4 0 0 1 8 0v8"/>',
  ];
  return `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round">${g[i % g.length]}</svg>`;
}

function processList(t, lang, { detailed = false, items = t.process } = {}) {
  return `<ol class="process" data-process>
          <li class="process__line" aria-hidden="true"><span></span></li>
          ${items
            .map(
              (p, i) => `
          <li class="process__step" data-reveal>
            <span class="process__dot" aria-hidden="true"></span>
            <span class="process__num">${npad(lang, i + 1)}</span>
            <div class="process__body">
              <h3>${esc(p.t)}</h3>
              <p>${esc(p.d)}</p>
              ${detailed ? `<p class="process__label">${esc(t.processPage.deliverables)}</p><ul class="chips">${t.processPage.deliv[i].map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
            </div>
          </li>`
            )
            .join('')}
        </ol>`;
}

function igGrid(t) {
  return `
      <section class="ig section">
        <div class="container ig__head">
          <div>${kicker(t.home.igKicker)}${h2(t.home.igTitle)}</div>
          <a class="btn btn--ghost" href="${site.instagram}" target="_blank" rel="noopener noreferrer" data-reveal>${icons.instagram}<span>${esc(site.instagramHandle)}</span></a>
        </div>
        <ul class="ig__grid container">
          ${instagram
            .map(
              (p, i) => `<li data-reveal><a class="ig__tile" href="${esc(p.href)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram: ${esc(site.instagramHandle)} ${i + 1}">${picture('work', p.img, '', { sizes: '(min-width: 900px) 25vw, 50vw' })}<span class="ig__hover" aria-hidden="true">${icons.instagram}</span></a></li>`
            )
            .join('')}
        </ul>
      </section>`;
}

function projectCard(t, lang, p, i) {
  const c = t.projects[p.id];
  return `
          <article class="pcard" data-cat="${p.cat}" data-reveal>
            <button class="pcard__btn" type="button" data-lightbox="${i}" aria-label="${esc(t.common.viewProject)}: ${esc(c.t)}">
              <div class="pcard__media">${picture('work', p.imgs[0], c.t, { sizes: '(min-width: 900px) 33vw, 100vw' })}${p.imgs.length > 1 ? `<span class="pcard__count" dir="auto">${num(lang, p.imgs.length)} ${esc(t.common.photos)}</span>` : ''}</div>
              <div class="pcard__meta">
                <span class="pcard__cat">${esc(t.categories[p.cat])}</span>
                <h3>${esc(c.t)}</h3>
                <p>${esc(c.p)}</p>
              </div>
              <span class="pcard__plus" aria-hidden="true">${icons.plus}</span>
            </button>
          </article>`;
}

function lightbox(t, lang) {
  const data = projects.map((p) => ({ t: t.projects[p.id].t, p: t.projects[p.id].p, d: t.projects[p.id].d, cat: t.categories[p.cat] }));
  return `
      <dialog class="lightbox" data-lightbox-dialog aria-label="${esc(t.common.viewProject)}">
        <div class="lightbox__stage">
          <div class="lightbox__media" data-lb-media></div>
          <span class="lightbox__counter" data-lb-counter dir="ltr"></span>
        </div>
        <div class="lightbox__info">
          <span class="pcard__cat" data-lb-cat></span>
          <h2 class="display" data-lb-title></h2>
          <p class="lightbox__place" data-lb-place></p>
          <p data-lb-desc></p>
          <div class="lightbox__thumbs" data-lb-thumbs></div>
          <div class="lightbox__nav">
            <button type="button" class="round-btn" data-lb-prev aria-label="${esc(t.common.prev)}">${icons.arrow}</button>
            <button type="button" class="round-btn" data-lb-next aria-label="${esc(t.common.next)}">${icons.arrow}</button>
          </div>
        </div>
        <button type="button" class="round-btn lightbox__close" data-lb-close aria-label="${esc(t.nav.close)}">${icons.close}</button>
        <template data-lb-data>${esc(JSON.stringify(data))}</template>
        <div hidden data-lb-sources>${projects.map((p) => `<div>${p.imgs.map((im, k) => picture('work', im, `${t.projects[p.id].t} ${k + 1}`, { sizes: '(min-width: 900px) 60vw, 100vw' })).join('')}</div>`).join('')}</div>
      </dialog>`;
}

// ─────────────────────────────────────────────────────────────
//  HOME
// ─────────────────────────────────────────────────────────────
export function home(t, lang) {
  const chapters = t.hero.chapters
    .map(
      (c, i) => `
          <div class="chapter chapter--${i + 1}" data-chapter="${i}">
            <p class="chapter__kicker"><span class="shiny">${esc(c.kicker)}</span></p>
            <h2 class="chapter__title">${c.title}</h2>
            <p class="chapter__text">${esc(c.text)}</p>
          </div>`
    )
    .join('');

  const materials = t.materials
    .map(
      (m, i) => `
          <li class="mat mat--${i + 1}" data-reveal>
            <button type="button" class="mat__btn" aria-expanded="${i === 0}">
              <span class="mat__swatch" aria-hidden="true"></span>
              <span class="mat__name"><small>${npad(lang, i + 1)}</small>${esc(m.n)}</span>
              <span class="mat__desc">${esc(m.d)}</span>
            </button>
          </li>`
    )
    .join('');

  const featured = projects.slice(0, 4)
    .map((p, i) => {
      const c = t.projects[p.id];
      return `
          <article class="stack__card" data-stack>
            <div class="stack__media">${picture('work', p.imgs[0], c.t, { sizes: '(min-width: 900px) 60vw, 100vw' })}</div>
            <div class="stack__info">
              <span class="stack__num">${npad(lang, i + 1)} / ${npad(lang, 4)}</span>
              <span class="pcard__cat">${esc(t.categories[p.cat])}</span>
              <h3 class="display">${esc(c.t)}</h3>
              <p>${esc(c.d)}</p>
              <a class="link-arrow" href="${link(lang, 'portfolio')}">${esc(t.common.viewProject)} ${icons.arrow}</a>
            </div>
          </article>`;
    })
    .join('');

  const marqueeWords = t.services.map((s) => `<span>${esc(s.t)}</span><i aria-hidden="true">✦</i>`).join('');

  return `
      <section class="scrolly" data-scrolly aria-label="${esc(t.hero.eyebrow)}">
        <div class="scrolly__sticky">
          <div class="scrolly__poster" aria-hidden="true">
            <div class="poster__room"><span class="poster__arch"></span><span class="poster__arch"></span><span class="poster__arch"></span><span class="poster__floor"></span></div>
          </div>
          <canvas class="scrolly__canvas" data-scene aria-hidden="true"></canvas>
          <div class="scrolly__vignette" aria-hidden="true"></div>
          <div class="scrolly__intro" data-intro>
            <p class="kicker kicker--center"><span class="kicker__line" aria-hidden="true"></span>${esc(t.hero.eyebrow)}<span class="kicker__line" aria-hidden="true"></span></p>
            <h1 class="sr-only">${esc(site.name)}: ${esc(strip(t.hero.chapters[0].title))}</h1>
            <div class="scrolly__logo" aria-hidden="true">${logoSvg({ mini: true })}<span class="shiny">${esc(t.common.interiorDesign)}</span></div>
          </div>
          <div class="scrolly__chapters">${chapters}</div>
          <div class="scrolly__progress" aria-hidden="true"><span data-progress></span></div>
          <div class="scrolly__hint" data-hint><span class="mouse" aria-hidden="true"></span>${esc(t.common.scroll)}</div>
        </div>
      </section>

      <section class="intro section">
        <div class="container intro__grid">
          <div class="intro__badge" aria-hidden="true" data-circular="${esc(ringText(t))}">${logoSvg({ mini: true })}</div>
          ${kicker(t.home.introKicker)}
          <p class="intro__text" data-words>${t.home.intro}</p>
          <a class="btn btn--line" href="${link(lang, 'about')}" data-reveal><span>${esc(t.home.introCta)}</span>${icons.arrow}</a>
        </div>
        <div class="container pillars">
          ${t.home.pillars.map((p, i) => `<div class="pillar" data-reveal><span class="pillar__num">${npad(lang, i + 1)}</span><h3>${esc(p.t)}</h3><p>${esc(p.d)}</p></div>`).join('')}
        </div>
      </section>

      <div class="marquee" aria-hidden="true"><div class="marquee__track">${marqueeWords}${marqueeWords}</div></div>

      <section class="services section" data-hscroll>
        <div class="container section__head">
          <div>${kicker(t.home.servicesKicker)}${h2(t.home.servicesTitle)}</div>
          <a class="btn btn--line" href="${link(lang, 'services')}" data-reveal><span>${esc(t.common.discover)}</span>${icons.arrow}</a>
        </div>
        <div class="hscroll" data-hscroll-viewport>
          <div class="hscroll__track" data-hscroll-track>${serviceCards(t, lang)}
          </div>
        </div>
      </section>

      <section class="featured section">
        <div class="container section__head">
          <div>${kicker(t.home.projectsKicker)}${h2(t.home.projectsTitle)}</div>
          <a class="btn btn--line" href="${link(lang, 'portfolio')}" data-reveal><span>${esc(t.common.viewAll)}</span>${icons.arrow}</a>
        </div>
        <div class="container stack">${featured}
        </div>
      </section>

      <section class="palette section">
        <div class="container palette__grid">
          <div class="palette__copy">
            ${kicker(t.home.paletteKicker)}
            ${h2(t.home.paletteTitle)}
            <p class="lead" data-reveal>${esc(t.home.paletteText)}</p>
          </div>
          <ul class="mats" data-mats>${materials}
          </ul>
        </div>
      </section>

      <section class="quote">
        <div class="quote__arch" aria-hidden="true"></div>
        <figure class="container quote__inner">
          <blockquote><p class="display display--lg" data-words>${t.home.quote}</p></blockquote>
          <figcaption data-reveal>${esc(t.home.quoteBy)}</figcaption>
        </figure>
      </section>

      <section class="section how">
        <div class="container section__head">
          <div>${kicker(t.home.processKicker)}${h2(t.home.processTitle)}</div>
          <a class="btn btn--line" href="${link(lang, 'process')}" data-reveal><span>${esc(t.common.learnMore)}</span>${icons.arrow}</a>
        </div>
        <div class="container">${processList(t, lang)}</div>
      </section>
${igGrid(t)}
${cta(t, lang)}`;
}

// ─────────────────────────────────────────────────────────────
export function about(t, lang) {
  const a = t.about;
  return `${pageHero(t, { kick: a.heroKicker, title: a.heroTitle, text: a.heroText })}
      <section class="section story">
        <div class="container story__grid">
          <div class="story__media" data-parallax>
            <div class="story__frame">${picture('work', 'residence-3', t.projects.residence.t, { cls: 'story__img' })}</div>
            <div class="story__badge" aria-hidden="true" data-circular="${esc(ringText(t))}">${logoSvg({ mini: true })}</div>
          </div>
          <div class="story__copy">
            ${kicker(a.storyKicker)}
            ${h2(a.storyTitle)}
            ${a.story.map((p) => `<p data-reveal>${esc(p)}</p>`).join('')}
          </div>
        </div>
      </section>

      <section class="section family">
        <div class="container section__head"><div>${kicker(a.familyKicker)}${h2(a.familyTitle)}<p class="family__lead" data-reveal>${esc(a.familyText)}</p></div></div>
        <div class="container family__grid">
          ${a.family.map((m, i) => `<article class="fam" data-reveal data-tilt>
            <div class="fam__arch" aria-hidden="true"><span class="fam__letter fam__letter--${['mint', 'gold', 'sage'][i]}">${['M', 'W', 'M'][i]}</span></div>
            <h3 class="fam__name">${esc(m.n)}</h3>
            <p class="fam__role">${esc(m.r)}</p>
            <p class="fam__text">${esc(m.d)}</p>
          </article>`).join('')}
        </div>
      </section>

      <section class="section journey">
        <div class="container section__head"><div>${kicker(a.journeyKicker)}${h2(a.journeyTitle)}</div></div>
        <div class="container">${processList(t, lang, { items: a.journey })}</div>
      </section>

      <section class="quote quote--small">
        <div class="container quote__inner">
          ${kicker(a.philosophyKicker)}
          <p class="display display--xl" data-words>${a.philosophy}</p>
        </div>
      </section>

      <section class="section">
        <div class="container section__head"><div>${kicker(a.valuesKicker)}${h2(a.valuesTitle)}</div></div>
        <div class="container values">
          ${a.values.map((v, i) => `<div class="value" data-reveal data-tilt><span class="value__num">${npad(lang, i + 1)}</span><h3>${esc(v.t)}</h3><p>${esc(v.d)}</p></div>`).join('')}
        </div>
      </section>

      <div class="marquee" aria-hidden="true"><div class="marquee__track">${t.materials.map((m) => `<span>${esc(m.n)}</span><i>✦</i>`).join('').repeat(2)}</div></div>
${cta(t, lang)}`;
}

export function services(t, lang) {
  const s = t.servicesPage;
  return `${pageHero(t, { kick: s.heroKicker, title: s.heroTitle, text: s.heroText })}
      <section class="section">
        <div class="container sgrid">${serviceCards(t, lang, { full: true })}
        </div>
      </section>

      <section class="section faq">
        <div class="container faq__grid">
          <div>${kicker(s.faqKicker)}${h2(s.faqTitle)}</div>
          <div class="accordion">
            ${s.faq.map((f) => `<details class="acc" data-reveal><summary><span>${esc(f.q)}</span><i aria-hidden="true">${icons.plus}</i></summary><div class="acc__body"><p>${esc(f.a)}</p></div></details>`).join('')}
          </div>
        </div>
      </section>
${cta(t, lang)}`;
}

export function portfolio(t, lang) {
  const p = t.portfolioPage;
  const cats = ['all', 'residential', 'commercial', 'hospitality'];
  return `${pageHero(t, { kick: p.heroKicker, title: p.heroTitle, text: p.heroText })}
      <section class="section">
        <div class="container">
          <div class="filters" role="group" aria-label="${esc(p.heroKicker)}" data-filters>
            ${cats.map((c, i) => `<button type="button" class="filter" data-filter="${c}" aria-pressed="${i === 0}">${esc(t.categories[c])}</button>`).join('')}
          </div>
          <div class="pgrid" data-pgrid>${projects.map((pr, i) => projectCard(t, lang, pr, i)).join('')}
          </div>
        </div>
      </section>
${lightbox(t, lang)}
${igGrid(t)}
${cta(t, lang)}`;
}

export function process(t, lang) {
  const p = t.processPage;
  return `${pageHero(t, { kick: p.heroKicker, title: p.heroTitle, text: p.heroText })}
      <section class="section">
        <div class="container">${processList(t, lang, { detailed: true })}</div>
      </section>
${cta(t, lang)}`;
}

export function contact(t, lang) {
  const c = t.contactPage;
  const opt = (arr) => arr.map((o) => `<option>${esc(o)}</option>`).join('');
  return `${pageHero(t, { kick: c.heroKicker, title: c.heroTitle, text: c.heroText }, 'phero--short')}
      <section class="section contact">
        <div class="container contact__grid">
          <form class="form" data-form novalidate data-endpoint="${esc(site.formEndpoint)}" data-wa="${esc(site.whatsapp)}" data-wa-labels="${esc(JSON.stringify(c.wa))}"
            data-msg-success="${esc(c.success)}" data-msg-mail="${esc(c.mailOpened)}" data-msg-error="${esc(c.error)}"
            data-msg-fast="${esc(c.tooFast)}" data-msg-invalid="${esc(c.invalid)}" data-msg-rate="${esc(c.rate)}" data-msg-sending="${esc(c.sending)}">
            <h2 class="display">${esc(c.formTitle)}</h2>
            <div class="field">
              <input id="f-name" name="name" type="text" autocomplete="name" required minlength="2" maxlength="80" placeholder=" ">
              <label for="f-name">${esc(c.name)} *</label>
            </div>
            <div class="field-row">
              <div class="field">
                <input id="f-email" name="email" type="email" autocomplete="email" maxlength="120" placeholder=" " dir="ltr">
                <label for="f-email">${esc(c.email)}</label>
              </div>
              <div class="field">
                <input id="f-phone" name="phone" type="tel" autocomplete="tel" maxlength="25" pattern="[0-9+\\(\\)\\-\\s]{6,25}" placeholder=" " dir="ltr">
                <label for="f-phone">${esc(c.phone)}</label>
              </div>
            </div>
            <div class="field-row">
              <div class="field field--select">
                <select id="f-type" name="type" required>${opt(c.typeOptions)}</select>
                <label for="f-type">${esc(c.type)}</label>
              </div>
              <div class="field field--select">
                <select id="f-budget" name="budget">${opt(c.budgetOptions)}</select>
                <label for="f-budget">${esc(c.budget)}</label>
              </div>
            </div>
            <div class="field">
              <textarea id="f-msg" name="message" rows="5" required minlength="10" maxlength="2000" placeholder=" "></textarea>
              <label for="f-msg">${esc(c.message)} *</label>
            </div>
            <div class="hp" aria-hidden="true">
              <label for="f-website">Website</label>
              <input id="f-website" name="website" type="text" tabindex="-1" autocomplete="off">
            </div>
            <label class="check">
              <input type="checkbox" name="consent" required>
              <span class="check__box" aria-hidden="true"></span>
              <span>${esc(c.consent)} <a href="${link(lang, 'privacy')}">${esc(t.footer.privacy)}</a></span>
            </label>
            <button class="btn btn--gold btn--block" type="submit" data-magnetic>${icons.whatsapp}<span>${esc(c.send)}</span>${icons.arrow}</button>
            <p class="form__status" role="status" aria-live="polite" data-status></p>
          </form>

          <aside class="details">
            <h2 class="display">${esc(c.detailsTitle)}</h2>
            <ul class="details__list">
              <li data-reveal>${icons.mail}<div><small>${esc(c.emailLabel)}</small><a href="mailto:${site.email}" dir="ltr">${esc(site.email)}</a></div></li>
              <li data-reveal>${icons.phone}<div><small>${esc(c.phoneLabel)}</small><a href="tel:${site.phoneHref}" dir="ltr">${esc(site.phone)}</a></div></li>
              <li data-reveal>${icons.instagram}<div><small>Instagram</small><a href="${site.instagram}" target="_blank" rel="noopener noreferrer" dir="ltr">${esc(site.instagramHandle)}</a></div></li>
              <li data-reveal>${icons.clock}<div><small>${esc(c.hoursLabel)}</small><span>${esc(c.hours)}</span><span class="muted">${esc(c.visitNote)}</span></div></li>
            </ul>
            <a class="btn btn--wa btn--block" href="https://wa.me/${site.whatsapp}" target="_blank" rel="noopener noreferrer" data-reveal>${icons.whatsapp}<span>${esc(c.whatsapp)}</span></a>
            <div class="details__arch" aria-hidden="true">${logoSvg({ mini: true })}</div>
          </aside>
        </div>
      </section>`;
}

function legal(t, lang, d) {
  return `
      <section class="legal">
        <div class="container legal__inner">
          <h1 class="display display--lg" data-split>${esc(d.title)}</h1>
          <p class="muted" data-reveal>${esc(d.updated)}</p>
          ${d.sections.map(([h, p], i) => `<div class="legal__block" data-reveal><h2><span>${npad(lang, i + 1)}</span>${esc(h)}</h2><p>${esc(p)}</p></div>`).join('')}
        </div>
      </section>`;
}
export const privacy = (t, lang) => legal(t, lang, t.privacy);
export const terms = (t, lang) => legal(t, lang, t.terms);

export function notFound(t, lang) {
  return `
      <section class="nf">
        <div class="nf__arch" aria-hidden="true">${archSvg()}<span>404</span></div>
        <div class="container nf__inner">
          <h1 class="display display--lg" data-split>${t.notFound.title}</h1>
          <p class="lead" data-reveal>${esc(t.notFound.text)}</p>
          <a class="btn btn--gold" href="${link(lang, 'home')}" data-reveal><span>${esc(t.common.back)}</span>${icons.arrow}</a>
        </div>
      </section>`;
}
