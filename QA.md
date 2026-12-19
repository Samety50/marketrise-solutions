# QA and deployment readiness — MarketRise Vercel edition

## Verified locally

- [x] Backend validation: optional project description, valid email/service/name/consent; invalid requests rejected.
- [x] Backend persistence-before-confirmation logic, duplicate request semantics, email attempt and failure handling with mocked Supabase/Resend.
- [x] Origin checks, honeypot and configured cron authentication.
- [x] Frontend Chromium checks: 1440px desktop, 390px mobile and 320px mobile, without page-level horizontal overflow or JS console errors.
- [x] Mobile scroll-aware header: hidden on downward scroll, stays hidden for a small upward scroll, reappears after larger upward scroll.
- [x] WhatsApp appears in Let's Talk and opens an external WhatsApp conversation link.
- [x] Project description is no longer required in HTML or backend validation.
- [x] Desktop homepage screenshot pixel-identical to the original V12 (popup not open).
- [x] `npm run build` generates static pages, responsive assets, metadata, privacy and sitemap.

## Must be verified after the owner connects accounts

- [ ] Apply and inspect `supabase/schema.sql` in actual Supabase Postgres.
- [ ] Vercel build passes on the Pro project and creates a public HTTPS `*.vercel.app` URL.
- [ ] Confirm `SUPABASE_SECRET_KEY` kept strictly server-side, RLS enabled, no anon/authenticated grants.
- [ ] Confirm owner approval of the privacy policy and set `PRIVACY_APPROVED=1` only after approval.
- [ ] Confirm test enquiry is persisted in the live database and a confirmation appears to visitor.
- [ ] Confirm notification email arrives in agency Gmail inbox, Reply-To goes to visitor, and retry cron succeeds.
- [ ] Confirm the scheduled job works and data-retention policy is operational; configure backups and incident monitoring.
- [ ] Check Supabase Free project pause risk, hosting spending controls, rate limit and WAF rules.
- [ ] Validate live canonical URL, sitemap, robots, Google Search Console and PageSpeed Insights.
- [ ] Test actual Android/iOS phones, keyboard support and privacy notice accuracy.

## Known limitations

- The user’s copy on their Windows machine may have additional local edits not available in this session. This package includes all edits explicitly discussed (WhatsApp, optional description, approved V11 design).
- Provider acceptances are not proof of email inbox delivery; monitor bounces and suppression events.
- Anti-spam uses a honeypot, exact same-origin POST, hashed IP and email limits in Postgres. Add bot challenges/WAF if abuse occurs.
- Supabase Free can pause on inactivity. Commercial live use requires a permitted Vercel plan.
- The native no-JS fallback returns a receipt or an error page; JavaScript form retains values on transient errors.
