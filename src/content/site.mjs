// ─────────────────────────────────────────────────────────────
//  Studio settings: edit these values, then run `npm run build`.
//  Every value marked TODO is a placeholder to replace.
// ─────────────────────────────────────────────────────────────
export const site = {
  url: 'https://mwminterior.com', // production origin, no trailing slash
  name: 'MWM Interior Design',
  shortName: 'MWM',
  email: 'info@mwminterior.com', // TODO confirm
  phone: '+000 00 000 000', // TODO real number (display format)
  phoneHref: '+00000000000', // TODO digits only, with country code
  whatsapp: '00000000000', // TODO digits only, with country code, for wa.me links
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

// Portfolio items. Sample entries: replace titles, places and images with
// real projects. Images live in /public/images/projects/.
export const projects = [
  { id: 'cedar', cat: 'residential', img: 'cedar', year: 2025 },
  { id: 'olive', cat: 'residential', img: 'olive', year: 2025 },
  { id: 'atelier', cat: 'hospitality', img: 'atelier', year: 2024 },
  { id: 'verde', cat: 'commercial', img: 'verde', year: 2024 },
  { id: 'linen', cat: 'residential', img: 'linen', year: 2024 },
  { id: 'amber', cat: 'hospitality', img: 'amber', year: 2023 },
];

// Instagram tiles. To use real posts, save each photo to /public/images/ig/
// as ig-1.webp ... ig-8.webp and paste the post links below.
export const instagram = [
  { img: 'ig-1', href: 'https://www.instagram.com/mwm.interior/' },
  { img: 'ig-2', href: 'https://www.instagram.com/mwm.interior/' },
  { img: 'ig-3', href: 'https://www.instagram.com/mwm.interior/' },
  { img: 'ig-4', href: 'https://www.instagram.com/mwm.interior/' },
  { img: 'ig-5', href: 'https://www.instagram.com/mwm.interior/' },
  { img: 'ig-6', href: 'https://www.instagram.com/mwm.interior/' },
  { img: 'ig-7', href: 'https://www.instagram.com/mwm.interior/' },
  { img: 'ig-8', href: 'https://www.instagram.com/mwm.interior/' },
];
