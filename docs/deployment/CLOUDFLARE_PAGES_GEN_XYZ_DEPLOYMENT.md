# [Superseded] Legacy Cloudflare Pages Draft for `gen.xyz`

> **Superseded:** Do not follow this early draft. Use [`DEPLOYMENT_GUIDE.md`](../../DEPLOYMENT_GUIDE.md) for the active **`https://zustudy.xyz`** deployment on **Cloudflare Workers Static Assets** (`wrangler.jsonc` with `assets.directory: "./dist"` and `assets.not_found_handling: "single-page-application"`). Do **not** create `public/_redirects` (Cloudflare Workers rejects absolute URLs, `301!`, and `/* /index.html 200` with error `100324`); configure `www.zustudy.xyz -> https://zustudy.xyz` via Cloudflare Zone Redirect Rules instead.

This is deployment preparation. No hosting account, DNS, or live Supabase settings have been changed.

Use Node 24.17.0 and npm 11. In PowerShell or CMD, run `npm install`, copy `.env.example` to `.env.local`, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the existing project's public frontend values, then run `npm run dev`. Never put a service-role key in a VITE variable.

Create a free Cloudflare account and add `zustudy.xyz` as a zone. Before changing registrar nameservers on `gen.xyz`, export/review existing DNS and copy all needed records into Cloudflare, including any MX, TXT, SPF, DKIM, DMARC, verification, CAA, and unrelated subdomain records. Replace nameservers only with the exact pair assigned to your zone.

Configure canonical `www.zustudy.xyz -> https://zustudy.xyz` redirects using a Cloudflare **Single Redirect Rule** (`301`, preserve query string) and enable **Always Use HTTPS** under **SSL/TLS -> Edge Certificates**.

Cloudflare Workers Static Assets handles SPA deep-linking natively via `not_found_handling: "single-page-application"` in `wrangler.jsonc`, so no catch-all `_redirects` rule is needed. Verify direct visits and refreshes at `/login`, `/app/profile`, `/app/subjects`, and protected admin routes. Access controls must still run in the application and Supabase.

The MCQ publication plugin emits only published topic JSON. The existing 250 questions remain draft, 57 topics remain empty, and the bank is not complete. Do not copy the raw content directory into public assets or automatically seed Supabase at startup.

In Supabase Auth URL Configuration, set Site URL to `https://gen.xyz`. Add the actual callback and password-recovery paths used by the application for both root and www hosts and localhost development. Confirm exact paths against `src/services/auth/authService.ts` before deployment; this document's callback list is pending that audit. Avoid broad production wildcards. Test Google OAuth, email OTP, password login, recovery, logout, ownership isolation, and admin authorization with test accounts. No live authentication or database verification has yet been performed.

References: [custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/), [SPA serving behavior](https://developers.cloudflare.com/pages/configuration/serving-pages/), [build image](https://developers.cloudflare.com/pages/configuration/build-image/), [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls).
