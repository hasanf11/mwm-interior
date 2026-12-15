import '../css/main.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initReactBits } from './reactbits.js';

gsap.registerPlugin(ScrollTrigger);

const html = document.documentElement;
html.classList.add('js');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const page = html.dataset.page;
const lang = html.lang;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

// ── language preference ───────────────────────────────────────
const LANG_KEY = 'mwm-lang';
function safeStore(fn) { try { return fn(); } catch { return null; } }
$$('[data-lang]').forEach((a) => a.addEventListener('click', () => safeStore(() => localStorage.setItem(LANG_KEY, a.dataset.lang))));
(function redirectToPreferred() {
  // only for visitors arriving from outside the site, on the English home
  if (page !== 'home' || lang !== 'en') return;
  const pref = safeStore(() => localStorage.getItem(LANG_KEY));
  let internal = false;
  try { internal = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch {}
  if (!internal && (pref === 'ar' || pref === 'fr')) location.replace(`/${pref}/`);
})();

// ── smooth scroll ─────────────────────────────────────────────
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.95 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}
export const getLenis = () => lenis;

// ── curtain: intro + page transitions ─────────────────────────
const curtain = $('.curtain');
const mono = $('.curtain__mono');
function revealPage() {
  html.classList.add('is-loading');
  const tl = gsap.timeline({ onComplete: () => { html.classList.add('is-ready'); document.dispatchEvent(new Event('mwm:ready')); } });
  if (reduced) { tl.set(curtain, { autoAlpha: 0 }); return; }
  tl.set(curtain, { visibility: 'visible', animation: 'none' })
    .fromTo(mono, { autoAlpha: 0, y: 20, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.6, ease: 'power3.out' })
    .to(mono, { autoAlpha: 0, y: -16, duration: 0.45, ease: 'power2.in' }, '+=0.15')
    .to(curtain, { yPercent: -100, duration: 0.9, ease: 'expo.inOut' }, '-=0.15')
    .set(curtain, { visibility: 'hidden', yPercent: 0 });
}
revealPage();
window.addEventListener('pageshow', (e) => { if (e.persisted) gsap.set(curtain, { visibility: 'hidden', yPercent: 0 }); });

document.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a || reduced || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  if (a.target === '_blank' || a.hasAttribute('download')) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return;
  if (url.pathname === location.pathname && url.hash) return;
  if (url.pathname === location.pathname && url.search === location.search) { e.preventDefault(); return; }
  e.preventDefault();
  closeMenu();
  html.classList.remove('is-ready');
  gsap.timeline({ onComplete: () => { location.href = url.href; } })
    .set(curtain, { visibility: 'visible', yPercent: 100 })
    .set(mono, { autoAlpha: 0 })
    .to(curtain, { yPercent: 0, duration: 0.7, ease: 'expo.inOut' })
    .to(mono, { autoAlpha: 1, duration: 0.3 }, '-=0.2');
});

// ── header ────────────────────────────────────────────────────
const header = $('[data-header]');
let lastY = 0;
function onScroll() {
  const y = window.scrollY;
  header.classList.toggle('is-scrolled', y > 40);
  header.classList.toggle('is-hidden', y > 400 && y > lastY && !menuOpen);
  lastY = y;
  $('.wa-fab')?.classList.toggle('is-visible', y > window.innerHeight * 0.8);
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// language dropdown
$$('[data-lang-menu]').forEach((wrap) => {
  const btn = $('.lang__btn', wrap);
  const list = $('.lang__list', wrap);
  const set = (open) => { btn.setAttribute('aria-expanded', open); list.hidden = !open; };
  btn.addEventListener('click', (e) => { e.stopPropagation(); set(list.hidden); });
  document.addEventListener('click', () => set(false));
  wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') { set(false); btn.focus(); } });
});

// mobile menu
const burger = $('[data-burger]');
const menu = $('#menu');
let menuOpen = false;
const isRtl = html.dir === 'rtl';
const origin = isRtl ? '3rem 2.2rem' : 'calc(100% - 3rem) 2.2rem';
function openMenu() {
  menuOpen = true;
  menu.hidden = false;
  burger.setAttribute('aria-expanded', 'true');
  const label = $('.sr-only', burger); label.textContent = label.dataset.closeLabel;
  lenis?.stop();
  document.body.style.overflow = 'hidden';
  gsap.timeline()
    .fromTo('.menu__bg', { clipPath: `circle(0% at ${origin})` }, { clipPath: `circle(150% at ${origin})`, duration: 0.9, ease: 'expo.inOut' })
    .fromTo('.menu__links a', { yPercent: 110 }, { yPercent: 0, duration: 0.8, stagger: 0.06, ease: 'expo.out' }, '-=0.4')
    .fromTo('.menu__foot', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.6 }, '-=0.5');
  $('.menu__links a')?.focus({ preventScroll: true });
}
function closeMenu() {
  if (!menuOpen) return;
  menuOpen = false;
  burger.setAttribute('aria-expanded', 'false');
  const label = $('.sr-only', burger); label.textContent = label.dataset.openLabel;
  lenis?.start();
  document.body.style.overflow = '';
  gsap.timeline({ onComplete: () => { menu.hidden = true; } })
    .to('.menu__links a, .menu__foot', { autoAlpha: 0, duration: 0.25 })
    .to('.menu__bg', { clipPath: `circle(0% at ${origin})`, duration: 0.6, ease: 'expo.inOut' })
    .set('.menu__links a, .menu__foot', { clearProps: 'opacity,visibility' });
}
burger.addEventListener('click', () => (menuOpen ? closeMenu() : openMenu()));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
addEventListener('resize', () => { if (innerWidth >= 1080) closeMenu(); });

// back to top
$('[data-to-top]')?.addEventListener('click', () => (lenis ? lenis.scrollTo(0, { duration: 2 }) : scrollTo({ top: 0, behavior: 'smooth' })));

// ── text splitting ────────────────────────────────────────────
function splitWords(el, cls) {
  const walk = (node) => {
    const frag = document.createDocumentFragment();
    node.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(document.createTextNode(' ')); return; }
          const outer = document.createElement('span');
          outer.className = cls;
          if (cls === 'sw') { const inner = document.createElement('span'); inner.textContent = part; outer.append(inner); }
          else outer.textContent = part;
          frag.append(outer);
        });
      } else if (n.nodeType === 1) {
        const clone = n.cloneNode(false);
        clone.append(walk(n));
        frag.append(clone);
      }
    });
    return frag;
  };
  const label = el.textContent.trim();
  const out = walk(el);
  el.textContent = '';
  el.append(out);
  if (!el.hasAttribute('aria-label')) {
    // keep a clean reading for assistive tech
    el.setAttribute('aria-label', label);
    $$(`.${cls}`, el).forEach((s) => s.setAttribute('aria-hidden', 'true'));
  }
}

const bootAt = performance.now();
// elements visible on first paint wait for the curtain to lift
const introDelay = (el) => (performance.now() - bootAt < 1200 && el.closest('.phero, .legal, .nf') ? 1.25 : 0);

function initReveals() {
  $$('[data-split]').forEach((el) => {
    splitWords(el, 'sw');
    const words = $$('.sw > span', el);
    if (reduced) { el.classList.add('is-revealed'); return; }
    gsap.fromTo(words, { yPercent: 145, y: 0 }, {
      yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: 0.045, delay: introDelay(el),
      onComplete: () => el.classList.add('is-revealed'),
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    });
  });

  $$('[data-words]').forEach((el) => {
    splitWords(el, 'w');
    if (reduced) return;
    gsap.to($$('.w', el), {
      opacity: 1, stagger: 0.08, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true },
    });
  });

  if (reduced) return;
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 90%', once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08, overwrite: true, delay: introDelay(els[0]) + (introDelay(els[0]) ? 0.3 : 0) }),
  });
  $$('.kicker__line').forEach((l) => gsap.from(l, { scaleX: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: l, start: 'top 92%', once: true } }));
}

// ── components ────────────────────────────────────────────────
function initMagnetic() {
  if (!finePointer || reduced) return;
  $$('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, .4)' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, .4)' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.3);
      yTo((e.clientY - r.top - r.height / 2) * 0.4);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

function initTilt() {
  if (!finePointer || reduced) return;
  $$('[data-tilt]').forEach((el) => {
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.8, ease: 'power3.out' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.8, ease: 'power3.out' });
    gsap.set(el, { transformPerspective: 900 });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 8);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 8);
    });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
}

function initCursor() {
  if (!finePointer || reduced) return;
  const c = $('.cursor');
  const xTo = gsap.quickTo(c, 'x', { duration: 0.25, ease: 'power3' });
  const yTo = gsap.quickTo(c, 'y', { duration: 0.25, ease: 'power3' });
  addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); });
  document.addEventListener('pointerover', (e) => c.classList.toggle('is-hover', !!e.target.closest('a, button, summary, [data-tilt]')));
}

function initProcess() {
  $$('[data-process]').forEach((list) => {
    const line = $('.process__line span', list);
    if (!reduced) gsap.to(line, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: list, start: 'top 70%', end: 'bottom 70%', scrub: true } });
    else gsap.set(line, { scaleY: 1 });
    $$('.process__step', list).forEach((s) =>
      ScrollTrigger.create({ trigger: s, start: 'top 70%', onEnter: () => s.classList.add('is-active'), onLeaveBack: () => s.classList.remove('is-active') })
    );
  });
}

function initStack() {
  const cards = $$('[data-stack]');
  if (reduced || cards.length < 2) return;
  cards.forEach((card, i) => {
    if (i === cards.length - 1) return;
    gsap.to(card, {
      scale: 0.92, filter: 'brightness(0.45)', ease: 'none',
      scrollTrigger: { trigger: cards[i + 1], start: 'top 75%', end: 'top 15%', scrub: true },
    });
  });
}

function initHScroll() {
  const sec = $('[data-hscroll]');
  if (!sec || reduced) return;
  const viewport = $('[data-hscroll-viewport]', sec);
  const track = $('[data-hscroll-track]', sec);
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px)', () => {
    viewport.classList.add('is-pinned');
    const dist = () => Math.max(0, track.scrollWidth - viewport.clientWidth + 64);
    const dir = html.dir === 'rtl' ? 1 : -1;
    const tween = gsap.to(track, {
      x: () => dir * dist(), ease: 'none',
      scrollTrigger: { trigger: sec, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.6, invalidateOnRefresh: true },
    });
    return () => { tween.scrollTrigger?.kill(); tween.kill(); gsap.set(track, { clearProps: 'x' }); viewport.classList.remove('is-pinned'); };
  });
}

function initMaterials() {
  const list = $('[data-mats]');
  if (!list) return;
  const btns = $$('.mat__btn', list);
  btns.forEach((b) => b.addEventListener('click', () => btns.forEach((o) => o.setAttribute('aria-expanded', String(o === b)))));
}

function initParallax() {
  if (reduced) return;
  $$('[data-parallax]').forEach((el) => gsap.fromTo(el, { y: 60 }, { y: -60, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } }));
  $$('.phero__glow').forEach((el) => gsap.to(el, { yPercent: 30, ease: 'none', scrollTrigger: { trigger: el.closest('.phero'), start: 'top top', end: 'bottom top', scrub: true } }));
}

// ── boot ──────────────────────────────────────────────────────
initReveals();
initMagnetic();
initTilt();
initCursor();
initProcess();
initStack();
initHScroll();
initMaterials();
initParallax();
initReactBits();

const pageModules = {
  home: () => import('./home.js'),
  portfolio: () => import('./portfolio.js'),
  contact: () => import('./contact.js'),
};
pageModules[page]?.().then((m) => m.default?.({ gsap, ScrollTrigger, lenis, reduced }));

addEventListener('load', () => ScrollTrigger.refresh());
