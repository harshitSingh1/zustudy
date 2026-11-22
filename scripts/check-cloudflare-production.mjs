#!/usr/bin/env node
// Fail-closed guard for the production Cloudflare build. No deployment actions.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const PROD_REF = 'ytdkzdjlpnqzkaafeaqi';
const STAGING_REF = 'imbswjnmzfvdpspaxsnb';
const errors = [];
const dist = resolve('dist');
if (!existsSync(join(dist, 'index.html'))) {
  errors.push('dist/index.html is missing. Build with production Vite settings first.');
}
const config = readFileSync('wrangler.jsonc', 'utf8');
if (!/"name"\s*:\s*"zustudy"/.test(config)) {
  errors.push('Production Wrangler Worker name must be zustudy.');
}
if (/"name"\s*:\s*"zustudy-staging"/.test(config)) {
  errors.push('Staging Worker config cannot be deployed to production.');
}
let hasProdRef = false;
let hasStagingRef = false;
let javascriptCount = 0;
function scan(dir) {
  if (!existsSync(dir)) return;
  for (const filename of readdirSync(dir)) {
    const file = join(dir, filename);
    if (statSync(file).isDirectory()) {
      scan(file);
    } else if (/\.(js|html|json)$/i.test(filename)) {
      if (filename.endsWith('.js')) javascriptCount++;
      const text = readFileSync(file, 'utf8');
      if (text.includes(PROD_REF)) hasProdRef = true;
      if (text.includes(STAGING_REF)) hasStagingRef = true;
    }
  }
}
scan(dist);
if (!javascriptCount) errors.push('No JavaScript assets found in dist.');
if (!hasProdRef) errors.push('PRODUCTION Supabase reference not found in built assets.');
if (hasStagingRef) errors.push('STAGING Supabase reference present in production assets. Do not deploy.');
if (errors.length) {
  for (const err of errors) console.error('BLOCKED:', err);
  process.exit(1);
}
console.log('PASS: Production build targets production Supabase and separate zustudy Worker.');
console.log('This does NOT validate RLS, migrations, auth redirects, payments, security or DNS.');
