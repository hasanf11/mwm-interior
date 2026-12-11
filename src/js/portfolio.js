// Portfolio: category filters + accessible lightbox (native <dialog>).
export default function initPortfolio({ gsap, lenis, reduced }) {
  const grid = document.querySelector('[data-pgrid]');
  if (!grid) return;
  const cards = [...grid.querySelectorAll('.pcard')];
  const buttons = [...document.querySelectorAll('[data-filter]')];

  buttons.forEach((b) =>
    b.addEventListener('click', () => {
      const f = b.dataset.filter;
      buttons.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      const show = cards.filter((c) => f === 'all' || c.dataset.cat === f);
      cards.forEach((c) => c.classList.toggle('is-hidden', !show.includes(c)));
      if (!reduced) gsap.fromTo(show, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.06, ease: 'expo.out' });
      window.dispatchEvent(new Event('resize'));
    })
  );

  const dlg = document.querySelector('[data-lightbox-dialog]');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  const data = JSON.parse(dlg.querySelector('[data-lb-data]').content.textContent);
  const sources = [...dlg.querySelectorAll('[data-lb-sources] > div')];
  const media = dlg.querySelector('[data-lb-media]');
  const q = (s) => dlg.querySelector(s);
  let idx = 0;
  let opener = null;

  function show(i) {
    idx = (i + data.length) % data.length;
    const d = data[idx];
    media.replaceChildren(...[...sources[idx].children].map((n) => n.cloneNode(true)));
    q('[data-lb-cat]').textContent = `${d.cat} · ${d.year}`;
    q('[data-lb-title]').textContent = d.t;
    q('[data-lb-place]').textContent = d.p;
    q('[data-lb-desc]').textContent = d.d;
    if (!reduced) gsap.fromTo([media, ...dlg.querySelectorAll('.lightbox__info > *')], { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.04, ease: 'expo.out' });
  }

  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-lightbox]');
    if (!btn) return;
    opener = btn;
    show(Number(btn.dataset.lightbox));
    dlg.showModal();
    lenis?.stop();
  });
  q('[data-lb-prev]').addEventListener('click', () => show(idx - 1));
  q('[data-lb-next]').addEventListener('click', () => show(idx + 1));
  q('[data-lb-close]').addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => { lenis?.start(); opener?.focus(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', (e) => {
    const rtl = document.documentElement.dir === 'rtl';
    if (e.key === 'ArrowRight') show(idx + (rtl ? -1 : 1));
    if (e.key === 'ArrowLeft') show(idx + (rtl ? 1 : -1));
  });
  // swipe
  let sx = null;
  dlg.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  dlg.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx;
    const rtl = document.documentElement.dir === 'rtl';
    if (Math.abs(dx) > 50) show(idx + ((dx < 0) !== rtl ? 1 : -1));
    sx = null;
  });
}
