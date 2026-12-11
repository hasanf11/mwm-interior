// Writes security headers for common hosts from scripts/security.mjs.
// Run after editing the policy: `node scripts/write-host-configs.mjs`
import fs from 'node:fs';
import { site } from '../src/content/site.mjs';
import { headers } from './security.mjs';

const H = headers(site.formEndpoint);

// Netlify / Cloudflare Pages
fs.writeFileSync('public/_headers', `/*\n${Object.entries(H).map(([k, v]) => `  ${k}: ${v}`).join('\n')}\n\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n\n/images/*\n  Cache-Control: public, max-age=2592000\n`);

// Vercel
fs.writeFileSync('vercel.json', JSON.stringify({
  cleanUrls: true,
  trailingSlash: true,
  headers: [
    { source: '/(.*)', headers: Object.entries(H).map(([key, value]) => ({ key, value })) },
    { source: '/assets/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
  ],
}, null, 2) + '\n');

// Apache (.htaccess), common on shared hosting
fs.writeFileSync('public/.htaccess', `# MWM Interior: Apache security configuration
Options -Indexes -MultiViews
ServerSignature Off
ErrorDocument 404 /404.html

<IfModule mod_rewrite.c>
  RewriteEngine On
  # force HTTPS
  RewriteCond %{HTTPS} !=on
  RewriteCond %{HTTP:X-Forwarded-Proto} !https
  RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
  # force the apex domain (remove www)
  RewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]
  RewriteRule ^ https://%1%{REQUEST_URI} [L,R=301]
  # block hidden files except .well-known
  RewriteRule "(^|/)\\.(?!well-known/)" - [F]
  # only GET/HEAD/OPTIONS for a static site
  RewriteCond %{REQUEST_METHOD} !^(GET|HEAD|OPTIONS)$
  RewriteRule ^ - [R=405,L]
</IfModule>

<IfModule mod_headers.c>
${Object.entries(H).map(([k, v]) => `  Header always set ${k} "${v}"`).join('\n')}
  Header always unset X-Powered-By
  <FilesMatch "\\.(js|css|woff2?|svg|webp|png|jpg)$">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>
  <FilesMatch "\\.html$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
</IfModule>

<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css application/javascript image/svg+xml application/json text/xml
</IfModule>
`);

// nginx snippet (documentation)
fs.writeFileSync('deploy/nginx.conf', `# Include inside your server { } block\n${Object.entries(H).map(([k, v]) => `add_header ${k} "${v}" always;`).join('\n')}\nserver_tokens off;\nlocation ~ /\\.(?!well-known) { deny all; }\nlocation /assets/ { add_header Cache-Control "public, max-age=31536000, immutable"; }\nerror_page 404 /404.html;\n`);
console.log('✓ host configs written');
