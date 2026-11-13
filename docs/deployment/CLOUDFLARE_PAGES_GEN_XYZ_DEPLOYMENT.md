# Cloudflare Pages deployment for gen.xyz

This is deployment preparation. No hosting account, DNS, or live Supabase settings have been changed. TypeScript remediation and local verification are still in progress.

Use Node 24.17.0 and npm 11. In PowerShell or CMD, run `npm install`, copy `.env.example` to `.env.local`, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the existing project's public frontend values, then run `npm run dev`. Never put a service-role key in a VITE variable.

Create a free Cloudflare account and add the domain as a zone. Before changing registrar nameservers, export/review existing DNS and copy all needed records into Cloudflare, including any MX, TXT, SPF, DKIM, DMARC, verification, CAA, and unrelated subdomain records. Email may or may not be configured; inspect rather than assume. Replace nameservers only with the exact pair assigned to your zone.

Push the repository to GitHub. In Workers & Pages create a **Pages** project, connect the repository, select your production branch, and use:

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Output directory | `dist` |
| Root directory | Repository root |
| NODE_VERSION | `24.17.0` |
| Environment | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` |

Configure production and preview variables separately. Subsequent pushes build automatically; branch previews can be enabled. Do not upload `.env.local` or CLI administrator tokens.

After the first successful pages.dev deployment, add `gen.xyz` and `www.gen.xyz` through the project's Custom domains screen. Use the DNS records requested by that screen, normally CNAME `@` and `www` pointing to the assigned `<project>.pages.dev` hostname, with Cloudflare flattening the apex. Do not invent the project hostname or manually add a CNAME before associating the domain with Pages. Wait for domain verification and HTTPS certificate activation.

The canonical address is `https://gen.xyz`. The tracked `public/_redirects` redirects the www hostname while preserving the path. Verify query strings as well. For a subdomain hosted outside a Cloudflare-managed zone, associate it with Pages first, then create a CNAME at its DNS provider pointing to the actual pages.dev hostname. The root-domain setup requires Cloudflare nameservers.

Cloudflare's default SPA fallback works when there is no top-level `404.html`; this Vite SPA does not need a server runtime or a catch-all redirect. Verify direct visits and refreshes at `/login`, `/app/profile`, `/app/subjects`, and protected admin routes. Access controls must still run in the application and Supabase.

The MCQ publication plugin emits only published topic JSON. The existing 250 questions remain draft, 57 topics remain empty, and the bank is not complete. Do not copy the raw content directory into public assets or automatically seed Supabase at startup.

In Supabase Auth URL Configuration, set Site URL to `https://gen.xyz`. Add the actual callback and password-recovery paths used by the application for both root and www hosts and localhost development. Confirm exact paths against `src/services/auth/authService.ts` before deployment; this document's callback list is pending that audit. Avoid broad production wildcards. Test Google OAuth, email OTP, password login, recovery, logout, ownership isolation, and admin authorization with test accounts. No live authentication or database verification has yet been performed.

References: [custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/), [SPA serving behavior](https://developers.cloudflare.com/pages/configuration/serving-pages/), [build image](https://developers.cloudflare.com/pages/configuration/build-image/), [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls).
