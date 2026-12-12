// ─────────────────────────────────────────────────────────────
//  Studio settings: edit these values, then run `npm run build`.
//  Every value marked TODO is a placeholder to replace.
// ─────────────────────────────────────────────────────────────
export const site = {
  url: 'https://mwminterior.com', // production origin, no trailing slash
  name: 'MWM Interior Design',
  shortName: 'MWM',
  email: 'info@mwminterior.com', // TODO confirm
  phone: '+961 78 998 323', // display format
  phoneHref: '+96178998323', // tel: link, with country code
  whatsapp: '96178998323', // wa.me link: digits only, with country code
  instagram: 'https://www.instagram.com/mwm.interior/',
  instagramHandle: '@mwm.interior',
  // Optional form endpoint (Formspree, Basin, Getform, your own API...).
  // Leave empty and the form opens a pre-filled e-mail instead.
  formEndpoint: '',
  languages: [
    { code: 'en', label: 'English', short: 'EN', dir: 'ltr', locale: 'en_US', prefix: '' },
    { code: 'ar', label: 'العربية', short: 'ع', dir: 'rtl', locale: 'ar_AR', prefix: '/ar' },
    { code: 'fr', label: 'Français', short: 'FR', dir: 'ltr', locale: 'fr_FR', prefix: '/fr' },
  ],
};

// Pages generated for every language. slug '' = home.
export const pages = [
  { id: 'home', slug: '' },
  { id: 'about', slug: 'about' },
  { id: 'services', slug: 'services' },
  { id: 'portfolio', slug: 'portfolio' },
  { id: 'process', slug: 'process' },
  { id: 'contact', slug: 'contact' },
  { id: 'privacy', slug: 'privacy' },
  { id: 'terms', slug: 'terms' },
];

// Portfolio. Photos live in /public/images/work/ as <name>.webp (+ <name>-800.webp).
// The first image is the cover; the others form the project's gallery.
// Texts for each id are in src/content/{en,ar,fr}.mjs under `projects`.
// Order matters: the first four are featured on the home page.
export const projects = [
  { id: 'residence', cat: 'residential', imgs: ['residence-1', 'residence-2', 'residence-3', 'residence-4'] },
  { id: 'restaurant', cat: 'hospitality', imgs: ['restaurant-1'] },
  { id: 'apartment', cat: 'residential', imgs: ['apartment-1', 'apartment-2', 'apartment-3', 'apartment-4', 'apartment-5', 'apartment-6'] },
  { id: 'office', cat: 'commercial', imgs: ['office-1'] },
  { id: 'gym', cat: 'commercial', imgs: ['gym-1'] },
  { id: 'kids', cat: 'residential', imgs: ['kids-1'] },
];

// Instagram tiles: any photo from /public/images/work/ + the post link
// (paste each post's own URL to link straight to it).
export const instagram = [
  { img: 'residence-1', href: 'https://www.instagram.com/mwm.interior/' },
  { img: 'apartment-2', href: 'https://www.instagram.com/mwm.interior/' },
  { img: 'kids-1', href: 'https://www.instagram.com/mwm.interior/' },
  { img: 'restaurant-1', href: 'https://www.instagram.com/mwm.interior/' },
  { img: 'residence-3', href: 'https://www.instagram.com/mwm.interior/' },
  { img: 'gym-1', href: 'https://www.instagram.com/mwm.interior/' },
  { img: 'apartment-1', href: 'https://www.instagram.com/mwm.interior/' },
  { img: 'apartment-5', href: 'https://www.instagram.com/mwm.interior/' },
];
