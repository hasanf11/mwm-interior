// Contact form: client-side validation, spam protection, safe submission.
// Server-side validation is still required on whatever endpoint receives it.
const RATE_KEY = 'mwm-last-enquiry';
const MIN_FILL_MS = 3500; // humans take longer than this
const RATE_MS = 60_000;

const clean = (v, max) =>
  String(v ?? '')
    .normalize('NFC')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩]/g, '') // control & bidi-override chars
    .trim()
    .slice(0, max);

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

export default function initContact() {
  const form = document.querySelector('[data-form]');
  if (!form) return;
  const status = form.querySelector('[data-status]');
  const submit = form.querySelector('button[type="submit"]');
  const startedAt = Date.now();
  const msg = (k) => form.dataset[`msg${k}`];

  const say = (text, ok) => {
    status.textContent = text;
    status.classList.toggle('is-ok', !!ok);
    status.classList.toggle('is-err', !ok);
  };

  function validate() {
    let valid = true;
    form.querySelectorAll('.field, .check').forEach((f) => f.classList.remove('is-invalid'));
    const mark = (el) => { valid = false; el.closest('.field, .check')?.classList.add('is-invalid'); el.setAttribute('aria-invalid', 'true'); };
    form.querySelectorAll('input, textarea, select').forEach((el) => el.removeAttribute('aria-invalid'));
    const email = form.elements.email;
    if (email.value.trim() && !EMAIL_RE.test(email.value.trim())) mark(email);
    ['name', 'message', 'phone'].forEach((n) => { const el = form.elements[n]; if (!el.checkValidity()) mark(el); });
    if (!form.elements.consent.checked) mark(form.elements.consent);
    return valid;
  }

  form.addEventListener('input', (e) => {
    const f = e.target.closest('.field, .check');
    if (f?.classList.contains('is-invalid') && e.target.checkValidity()) { f.classList.remove('is-invalid'); e.target.removeAttribute('aria-invalid'); }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.classList.contains('is-sending')) return;

    // honeypot: bots fill every field. Pretend success, send nothing.
    if (form.elements.website.value) { form.reset(); say(msg('Success'), true); return; }
    if (Date.now() - startedAt < MIN_FILL_MS) { say(msg('Fast'), false); return; }
    if (!validate()) { say(msg('Invalid'), false); form.querySelector('[aria-invalid="true"]')?.focus(); return; }
    const endpoint = form.dataset.endpoint;
    const useEndpoint = endpoint && /^https:\/\//.test(endpoint);
    if (useEndpoint) {
      let last = 0;
      try { last = Number(localStorage.getItem(RATE_KEY)) || 0; } catch {}
      if (Date.now() - last < RATE_MS) { say(msg('Rate'), false); return; }
    }

    const data = {
      name: clean(form.elements.name.value, 80),
      email: clean(form.elements.email.value, 120),
      phone: clean(form.elements.phone.value, 25),
      type: clean(form.elements.type.value, 60),
      budget: clean(form.elements.budget.value, 60),
      message: clean(form.elements.message.value, 2000),
      language: document.documentElement.lang,
      page: location.pathname,
    };

    // no endpoint configured: open WhatsApp with the enquiry ready to send.
    // Must run synchronously inside the submit event so it is not popup-blocked.
    if (!useEndpoint) {
      let L = {};
      try { L = JSON.parse(form.dataset.waLabels || '{}'); } catch {}
      const lines = [L.intro, '', `*${L.name}:* ${data.name}`];
      if (data.phone) lines.push(`*${L.phone}:* ${data.phone}`);
      if (data.email) lines.push(`*${L.email}:* ${data.email}`);
      lines.push(`*${L.type}:* ${data.type}`, `*${L.budget}:* ${data.budget}`, '', `*${L.message}:*`, data.message);
      const number = String(form.dataset.wa || '').replace(/\D/g, '');
      const url = `https://wa.me/${number}?text=${encodeURIComponent(lines.join('\n'))}`;
      const win = window.open(url, '_blank');
      if (win) win.opener = null;
      else window.location.href = url; // popup blocked: open in this tab
      say(msg('Mail'), true);
      form.reset();
      return;
    }

    form.classList.add('is-sending');
    const label = submit.querySelector('span');
    const original = label.textContent;
    label.textContent = msg('Sending');

    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15000);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data),
        credentials: 'omit',
        referrerPolicy: 'strict-origin-when-cross-origin',
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      say(msg('Success'), true);
      try { localStorage.setItem(RATE_KEY, String(Date.now())); } catch {}
      form.reset();
    } catch {
      say(msg('Error'), false);
    } finally {
      form.classList.remove('is-sending');
      label.textContent = original;
    }
  });
}
