// Single source of truth for the Content-Security-Policy and security headers.
export function csp(formEndpoint = '', { meta = false } = {}) {
  let extra = '';
  try { if (formEndpoint) extra = ' ' + new URL(formEndpoint).origin; } catch {}
  const d = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self' blob:${extra}`,
    "media-src 'self'",
    "manifest-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    `form-action 'self'${extra}`,
    'upgrade-insecure-requests',
  ];
  // frame-ancestors is ignored inside <meta>; it is sent as a header instead
  if (!meta) d.push("frame-ancestors 'none'");
  return d.join('; ');
}

export const headers = (formEndpoint) => ({
  'Content-Security-Policy': csp(formEndpoint),
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Permitted-Cross-Domain-Policies': 'none',
});
