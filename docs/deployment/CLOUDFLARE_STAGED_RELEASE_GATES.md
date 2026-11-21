# ZUSTUDY — Cloudflare staging preview → production release gates

**Current state:** Bot tiers and RLS snapshot table were validated in staging; the core cross-browser check passed. This document is not a production approval.

**Never** point staging frontend at production Supabase or attach `zustudy.xyz` to the staging Worker. Production Supabase is `ytdkzdjlpnqzkaafeaqi`; staging is `imbswjnmzfvdpspaxsnb`.

## Release phases

1. **Staging app and data integrity.** Fix existing failing full-suite tests, then run TypeScript, build, all targeted suites, and `npm run test`. Complete real-world two-account/two-device scenarios for onboarding, avatar, achievements, quizzes, revision, goals, timetable, focus, missions, League, Study Rooms, friends, notifications, and logout/login. Verify offline edits and no cross-account leakage.
2. **Server-authoritative access policy.** Using two *actual* Supabase authenticated users, verify Free/Pro restrictions on each premium route and RPC (not only React button visibility). Include expired Pro and revoked Pro and confirm old progress is not deleted. Review publicly published MCQ JSON files: client-side 25/50 filtering cannot make the extra 25 questions private. If paywall is meant to protect actual questions, serve paid bank content through authorized backend endpoints before launch.
3. **Preview on isolated Cloudflare Worker `zustudy-staging`.** Configure `.env.local` for public staging Supabase URL/anon key only. Confirm `npm run build` embeds staging ref. Run `npm run check:cloudflare:staging`. Preview deployment can then use `npx wrangler deploy --config wrangler.staging.jsonc` **only after the user is logged into the correct Cloudflare account**. This creates a `*.workers.dev` preview without touching the canonical domain. Validate direct reloads of `/app/profile`, `/app/practice`, /login, and OAuth callback as relevant.
4. **Production readiness review.** Back up existing production data; review exact production migration plan, secrets, RLS, Edge Functions, rate limiting, mobile/PWA/cache behavior and real browser SSO. Payment switches remain disabled until compliance and live payment tests pass. Only proceed with the user's explicit approval.
5. **Final Cloudflare release.** Existing `wrangler.jsonc` is named `zustudy` and serves `./dist` with SPA fallback. It is a separate *production* Worker. Confirm Cloudflare account, custom domain ownership, DNS/MX records, SSL, CORS and OAuth allowed redirects, and production client environment variables. Never deploy it using a build containing staging credentials.
6. **Post-release smoke and rollback.** Check HTTPS, CSP, navigation, OAuth, PWA update, both subscription tiers and each data page on desktop/mobile. Preserve previous Worker deployment and database snapshots to support rollback.

## Practical staging commands

```powershell
git fetch origin
git merge --ff-only origin/fix/staging-social-match-lifecycle
npm ci
node scripts/check-staging-sql.mjs
npm run typecheck
npm run build
npm test -- tests/quizCrossDeviceSync.test.ts tests/membershipAccountSwitchIsolation.test.ts tests/leagueAndKnockout.test.tsx
npm run test
npm run check:cloudflare:staging
# Only after staging release gates pass and Cloudflare login is configured:
# npx wrangler deploy --config wrangler.staging.jsonc
```

`npm run check:cloudflare:staging` fails if the generated bundle has no staging Supabase reference, includes the production reference, or if the preview Wrangler config declares a routed domain. This is a release *preflight*, not a comprehensive security test. Never paste API keys into chat.

## Critical open blockers

- Latest observed full GitHub test suite: **34 failed / 493 passed**. Some old navigation fixtures are stale, but profile overwrite, Study Room authorization and study-tracking behavior require investigation rather than mass changes to tests.
- Some minor settings remain local-only as documented in `docs/audit/12-staging-cross-device-entitlement-audit.md`. Cross-device checks performed so far do not cover every feature.
- The question bank's published static JSON is inherently accessible to any website visitor with the asset URL, even if the UI shows only a Free subset.
- No Cloudflare account is available via the connected tools in this conversation; no Worker, DNS, domain, or production database has been deployed or changed by these code commits.
