#!/usr/bin/env node
// Fail-closed safety gate for staging Cloudflare Workers Static Assets.
// Checks the *built* frontend, because Vite embeds VITE_* settings at build time.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const STAGING_REF = 'imbswjnmzfvdpspaxsnb';
const PRODUCTION_REF = 'ytdkzdjlpnqzkaafeaqi';
const dist = resolve('dist');
const worker = readFileSync('wrangler.staging.jsonc', 'utf8');
const failures = [];
if (!/"name"\s*:\s*"zustudy-staging"/.test(worker)) {
  failures.push('Staging Worker name differs from zustudy-staging.');
}
if (/"routes?"\s*:|"custom_domains?"\s*:/.test(worker)) {
  failures.push('Staging Worker must not declare a public custom domain/route.');
}
if (!existsSync(join(dist, 'index.html'))) {
  failures.push('dist/index.html missing; run npm run build using staging Supabase settings.');
}
let foundStaging = false;
let foundProduction = false;
let jsFiles = 0;
function scan(dir) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const file = join(dir, name);
    if (statSync(file).isDirectory()) {
      scan(file);
    } else if (/\.(?:js|html|json)$/i.test(name)) {
      if (name.endsWith('.js')) jsFiles++;
      const content = readFileSync(file, 'utf8');
      if (content.includes(STAGING_REF)) foundStaging = true;
      if (content.includes(PRODUCTION_REF)) foundProduction = true;
    }
  }
}
scan(dist);
if (jsFiles === 0) failures.push('No built JavaScript assets in dist.');
if (!foundStaging) {
  failures.push('Staging Supabase project reference missing in dist; check VITE_SUPABASE_URL at build time.');
}
if (foundProduction) {
  failures.push('PRODUCTION Supabase project reference detected in built assets. DO NOT DEPLOY.');
}
if (failures.length) {
  for (const message of failures) console.error('BLOCKED:', message);
  process.exit(1);
}
console.log('PASS: Static build targets staging Supabase and separate Cloudflare preview Worker.');
console.log('This does NOT confirm user auth, RLS, cloud sync, membership enforcement or DNS readiness.');
