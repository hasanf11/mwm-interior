// Home: drives the 3D scrolly hero.
function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && c.getContext('webgl2'));
  } catch { return false; }
}

export default async function initHome({ gsap, ScrollTrigger, reduced }) {
  const section = document.querySelector('[data-scrolly]');
  if (!section) return;
  const canvas = section.querySelector('[data-scene]');
  const chapters = [...section.querySelectorAll('[data-chapter]')];
  const intro = section.querySelector('[data-intro]');
  const hint = section.querySelector('[data-hint]');
  const bar = section.querySelector('[data-progress]');

  const saveData = navigator.connection?.saveData;
  if (reduced || saveData || !webglAvailable()) {
    section.classList.add('is-static');
    ScrollTrigger.refresh();
    return;
  }

  // start downloading the 3D scene right away, in parallel with the timeline setup
  const scenePromise = import('./scene/scene.js');

  // chapter overlays on a scrubbed timeline (same length as the scene).
  // Paused: only scroll may move it. Unpaused it would play on its own while
  // the 3D chunk downloads (slow on phones) and flash the last chapter.
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  tl.to(intro, { autoAlpha: 0, y: -40, duration: 0.07 }, 0.02)
    .to(hint, { autoAlpha: 0, duration: 0.04 }, 0.01);
  const windows = [[0.12, 0.27], [0.34, 0.5], [0.56, 0.72], [0.82, 0.97]];
  chapters.forEach((el, i) => {
    const [a, b] = windows[i];
    const kids = el.children;
    tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.03 }, a)
      .fromTo(kids, { y: 50 }, { y: 0, stagger: 0.01, duration: 0.05, ease: 'power2.out' }, a);
    if (i < chapters.length - 1) tl.to(el, { autoAlpha: 0, y: -30, duration: 0.04 }, b);
  });
  tl.set({}, {}, 1); // normalise timeline length to 1

  const quality = matchMedia('(pointer: coarse)').matches || innerWidth < 800 || (navigator.hardwareConcurrency || 4) <= 4 ? 'low' : 'high';
  let api;
  try {
    const { createScene } = await scenePromise;
    api = createScene(canvas, { quality });
  } catch (err) {
    console.warn('3D scene unavailable', err);
    section.classList.add('is-static');
    ScrollTrigger.refresh();
    return;
  }

  const st = ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    animation: tl,
    onUpdate: (self) => {
      api.setProgress(self.progress);
      if (bar) bar.style.transform = `scaleY(${self.progress})`;
    },
  });
  api.jump(st.progress);

  // reveal canvas once the first frame is ready
  requestAnimationFrame(() => section.classList.add('is-live'));

  // pointer parallax (desktop) / gentle gyro-free idle on mobile
  addEventListener('pointermove', (e) => api.setPointer((e.clientX / innerWidth - 0.5) * 2, -(e.clientY / innerHeight - 0.5) * 2), { passive: true });

  // render only while on screen
  const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? api.start() : api.stop()), { rootMargin: '100px' });
  io.observe(section);
  document.addEventListener('visibilitychange', () => (document.hidden ? api.stop() : ScrollTrigger.isInViewport(section) && api.start()));

  let rt;
  const ro = new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => api.resize(), 120); });
  ro.observe(canvas);

  // WebGL context loss: fall back to the static poster
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); api.stop(); section.classList.remove('is-live'); });
}
