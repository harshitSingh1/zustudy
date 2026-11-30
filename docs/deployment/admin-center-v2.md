# Admin Center v2 branch validation
- Dedicated workspace, unified academic navigation, weekly/biweekly content only.
- New bounded student RPC: fixed projections, explicit target, admin check, AAL2 for financial/security reads, read audit, 50+1 pagination.
- Existing profile edits, league reset, moderation and commerce workflows remain; no direct edits to payment evidence or ledgers.
- Missing: new page-level usage telemetry, login geography, secure recovery and MFA enrollment UX, authoritative overview financial aggregates, expanded audited write actions. Existing legacy authorization must be audited before production rollout.
- Test only against local or staging. Apply 20261130000002 after previous migrations. Verify unauthenticated/non-admin denial and AAL1 finance denial; AAL2 admin positive reads; cross-account UI clearing; pagination; real avatar; league reset on synthetic account; content import and scheduling.
- Do not merge to main until typecheck, tests, SQL authorization tests and browser acceptance pass.
