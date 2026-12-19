# MarketRise Solutions — Vercel + Supabase edition

**Status: deployable source, not live yet.** No custom domain required. Vercel assigns a secure `<project>.vercel.app` address when you publish.

This migration uses the approved V11 / V12 website design. It includes the WhatsApp option in the **Let's Talk** popup, the **optional** “About your project” textarea, and the **48px scroll-up** mobile header threshold. Other previously agreed visual features are preserved.

## What changed from V12

- `public/` is the static, cacheable website. There is no always-running Node server.
- `api/contact.js`: Vercel Function for enquiry submissions and validation. No credentials in browser code.
- `supabase/schema.sql`: private PostgreSQL enquiries table, RLS, atomic deduplication and abuse throttling.
- `api/cron.js`: scheduled email retry worker and deletion of expired leads.
- `api/health.js`: availability/notification status.
- `scripts/leads.mjs`: optional read-only list of the latest leads, though the Supabase Table Editor is easier.
- `scripts/build.mjs`: generates static SEO metadata, sitemap, robots.txt, privacy, contact and success pages using the Vercel-provided HTTPS URL.
- No paid domain is required to host the site.

## IMPORTANT: Plan restrictions and real email

1. **Vercel Hobby is non-commercial.** For a website advertising a paid agency, use Vercel Pro. Confirm plan costs and usage limits in the dashboard before purchase. The `*/10 * * * *` notification retry schedule is for Pro/Enterprise, not Hobby.
2. **Supabase Free may pause after approximately a week of low activity.** Its free tier is suitable for staging, but an active business site should be monitored and may require a paid plan. Confirm current billing terms.
3. **Resend's `onboarding@resend.dev` test sender is restricted.** This project can save enquiries without a domain, but real email notifications to arbitrary recipient addresses require an approved email-sending setup. If Resend is configured with its test sender, the recipient generally must be the address registered to the Resend account; do not treat test sender as production mail. WhatsApp continues to work separately. Never claim that an email was delivered merely because Resend accepted the API call.
4. The privacy-policy text included here is a **draft**. The owner must approve it and check actual legal/business practices, data retention, consent and provider locations. Set `PRIVACY_APPROVED=1` only after this review; the contact backend rejects submissions until approval. This prevents collection with an unapproved policy.
5. If you use the existing laptop V12 project, its local SQLite enquiries do **not** automatically migrate to Supabase. Retain a private backup; don't commit it to GitHub.

## Owner setup — easiest path with GitHub/Vercel/Supabase

### 1. Create an owned Supabase project

- Go to https://supabase.com/dashboard and sign in with your friend's account (or their company team).
- Create a new project, keeping the database password private.
- In **SQL Editor**, paste the contents of `supabase/schema.sql` and run it once.
- In **Table Editor**, verify `public.enquiries` exists. Do not create permissive `anon` policies; the table should be private.
- In **Project Settings → API Keys**, copy the **Project URL** and **secret key** (`sb_secret_...`) for server-side Vercel only. Never share it in chat or commit it to GitHub. New secret keys are preferable to the legacy `service_role` JWT.

### 2. Upload this project to a private GitHub repository

- Create a private repository owned by your friend at https://github.com/new.
- Upload **the CONTENTS of the `marketrise-vercel` folder** to the repository root, keeping the `api`, `public`, `lib`, `scripts`, `site` and `supabase` folders.
- Do not upload `.env`, `.vercel/`, `data/`, or old `*.sqlite` files. The `.gitignore` already excludes these.
- Keep `vercel.json`, `package.json` and `.env.example` in the repository root.

### 3. Import into Vercel

- In https://vercel.com/new, choose **Import Git Repository** and select the private repository.
- Framework preset: **Other**. Root directory: `./`.
- **Build Command**: `npm run build` (already specified in `vercel.json`).
- The project contains the static `public/` folder and native Vercel `api/` Functions. Keep the output directory at its default (don't configure a separate static-only framework).
- Use the **Pro plan** for this commercial business website. Do not enable public indexing/real enquiries until the privacy policy and mail configuration have been approved/tested.

### 4. Configure secret environment variables in Vercel

In **Project → Settings → Environment Variables**, for **Production** set:

| Name | Value |
|------|-------|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SECRET_KEY` | Your `sb_secret_...` key, server-side only |
| `RATE_LIMIT_SECRET` | At least 32 random characters |
| `CRON_SECRET` | At least 32 other random characters |
| `RESEND_API_KEY` | API key from your existing Resend account |
| `MAIL_FROM` | A sender that your email provider permits |
| `MAIL_TO` | `marketrisesolution@gmail.com` (or approved mailbox) |
| `RETENTION_DAYS` | `90` |
| `PRIVACY_APPROVED` | Start with `0`. Set `1` only after policy approval and a mail plan. |

Generate separate strong secrets in your own **PowerShell** terminal:

```powershell
$bytes = New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
[Convert]::ToHexString($bytes)
```

Run twice, using the outputs for `RATE_LIMIT_SECRET` and `CRON_SECRET`. Do not paste these values into ChatGPT or a GitHub file.

**Don't set `SITE_URL` initially.** The build script uses Vercel's `VERCEL_PROJECT_PRODUCTION_URL` to generate canonical metadata for your automatically assigned `.vercel.app` URL. No custom domain necessary.

### 5. Deploy the production branch

- Press **Deploy**, or redeploy after entering the environment variables.
- Vercel produces a public URL such as `https://your-project.vercel.app` (example only; your actual link is shown in the Vercel dashboard).
- Visit `/api/health` on the new URL. It should report `{"ok":true,"delayedNotifications":0}` once Supabase is connected and SQL installed.
- Test Let's Talk + WhatsApp at mobile and desktop sizes. Enable `PRIVACY_APPROVED=1` only after owner review, then submit a fictional test enquiry. Confirm the reference in the browser and the stored record in Supabase.
- Check the agency email inbox *and* spam folder, and confirm Reply goes to the visitor's email. Email provider acceptance does not prove delivery.
- Vercel Cron (`/api/cron`) retries pending notifications every 10 minutes and performs configured deletion of old records. The endpoint requires Vercel `CRON_SECRET` (never share the key).
- Confirm `/robots.txt`, `/sitemap.xml` and the page's canonical URL refer to your actual `.vercel.app` domain when deployed to Production. Submit sitemap via Google Search Console after launch.

## How to view your enquiries

Easiest: **Supabase Dashboard → Table Editor → `enquiries`**. Filter by newest `created_at`. The `state` column shows `pending`, `sending`, `sent` or `needs_review` (delivery failures needing manual attention). Supabase is the source of truth, not email.

Optional read-only terminal command: configure a private `.env` from `.env.example`, then run:

```powershell
node --env-file=.env scripts/leads.mjs
```

To see the message text, add `--details` (never paste real customer details into public chats).

## Developer verification

```powershell
node -v
npm.cmd run build
npm.cmd test
```

No external npm packages are needed. Node.js >= 22 is required. For local interactive development, install Vercel CLI and use `vercel dev` after authenticating and configuring your environment. A plain static file server can display the frontend but cannot accept real enquiries.

This code was tested using mocked Supabase and Resend requests, plus Chromium mobile/desktop interaction checks. A **real Vercel deployment, real Supabase SQL execution, real email delivery, physical-device checks and policy review** have not yet been completed. Those require connected owner accounts.

## Troubleshooting

- **`503` on Submit:** `PRIVACY_APPROVED` not yet `1`, missing secret, SQL migration not run, or database paused. Check Vercel function logs. Do not bypass approval or disable the validation.
- **Reference shown, no email:** The lead is saved. Check Supabase `state`, provider configuration and retry cron. For `needs_review`, investigate and retry manually rather than assuming delivery.
- **`401` when opening `/api/cron`:** Expected. It is restricted to Vercel's scheduled calls with your `CRON_SECRET`.
- **`/api/health` is `503`:** Check database connectivity and delayed notifications.
- **Search engines see `noindex`:** A Preview deployment is intentionally not indexable; deploy Production and verify build variables (`VERCEL_ENV` and `VERCEL_PROJECT_PRODUCTION_URL`).
- **Existing local enquiries:** The old database isn't auto-imported. Don't delete `data/` from the Windows project before exporting or securely backing up records.
