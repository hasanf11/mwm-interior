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
  const sources = [...dlg.querySelectorAll('[data-lb-sources] > div')].map((d) => [...d.querySelectorAll('img, .ph')]);
  const media = dlg.querySelector('[data-lb-media]');
  const thumbs = dlg.querySelector('[data-lb-thumbs]');
  const counter = dlg.querySelector('[data-lb-counter]');
  const q = (s) => dlg.querySelector(s);
  let idx = 0; // project
  let img = 0; // photo inside the project
  let opener = null;
  const animate = (els) => { if (!reduced) gsap.fromTo(els, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.04, ease: 'expo.out' }); };

  function showImage(k) {
    const list = sources[idx];
    img = (k + list.length) % list.length;
    const node = list[img].cloneNode(true);
    node.removeAttribute('loading');
    media.replaceChildren(node);
    counter.textContent = list.length > 1 ? `${img + 1} / ${list.length}` : '';
    thumbs.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-current', String(i === img)));
    if (!reduced) gsap.fromTo(node, { opacity: 0, scale: 1.03 }, { opacity: 1, scale: 1, duration: 0.7, ease: 'expo.out' });
  }

  function show(i, startAt = 0) {
    idx = (i + data.length) % data.length;
    const d = data[idx];
    q('[data-lb-cat]').textContent = d.cat;
    q('[data-lb-title]').textContent = d.t;
    q('[data-lb-place]').textContent = d.p;
    q('[data-lb-desc]').textContent = d.d;
    thumbs.replaceChildren(...(sources[idx].length > 1 ? sources[idx].map((n, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lightbox__thumb';
      b.setAttribute('aria-label', `${d.t} ${k + 1}`);
      const t = n.cloneNode(true);
      t.alt = '';
      b.append(t);
      b.addEventListener('click', () => showImage(k));
      return b;
    }) : []));
    showImage(startAt < 0 ? sources[idx].length - 1 : startAt);
    animate(dlg.querySelectorAll('.lightbox__info > *'));
  }

  // arrows walk through the photos, then on to the next project
  const step = (dir) => {
    const next = img + dir;
    if (next >= 0 && next < sources[idx].length) showImage(next);
    else show(idx + dir, dir < 0 ? -1 : 0);
  };

  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-lightbox]');
    if (!btn) return;
    opener = btn;
    show(Number(btn.dataset.lightbox));
    dlg.showModal();
    lenis?.stop();
  });
  q('[data-lb-prev]').addEventListener('click', () => step(-1));
  q('[data-lb-next]').addEventListener('click', () => step(1));
  q('[data-lb-close]').addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => { lenis?.start(); opener?.focus(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', (e) => {
    const rtl = document.documentElement.dir === 'rtl';
    if (e.key === 'ArrowRight') step(rtl ? -1 : 1);
    if (e.key === 'ArrowLeft') step(rtl ? 1 : -1);
  });
  // swipe
  let sx = null;
  dlg.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  dlg.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx;
    const rtl = document.documentElement.dir === 'rtl';
    if (Math.abs(dx) > 50) step((dx < 0) !== rtl ? 1 : -1);
    sx = null;
  });
}
