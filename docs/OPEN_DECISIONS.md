# Open decisions — do not silently assume

These items require owner confirmation or provider-specific verification before implementation or production launch.

## 1. Hosting provider

- Vercel Hobby is not allowed for the commercial production store under its current non-commercial restriction.
- Netlify Free is a candidate because Netlify's published announcement permits commercial projects. Its current free plan is credit-based (300 credits/month); production deploys consume 15 credits, bandwidth consumes 20 credits/GB, and compute consumes 10 credits/GB-hour. Projects pause when the free monthly hard limit is exhausted.
- Netlify currently documents support for the Next.js App Router, SSR, Route Handlers, Server Actions, ISR, and Image Optimization.
- Before production: owner must approve Netlify Free (or another host) after checking the current terms, limits, and regional performance.

## 2. Supabase Free plan suitability

- Good for development and early tests.
- Free projects can pause after a week of low activity.
- Automated daily backups are not included in Free; off-site logical database exports are needed.
- Database backups do not include Storage objects, so product images/files need a separate backup plan.
- Do not store production-critical customer data until the backup/restore process has been tested.

## 3. Two-factor authentication

The requested second factor is a temporary email code. Supabase's built-in MFA currently supports TOTP authenticator apps and phone verification as second factors, not email OTP as a native MFA factor. If email OTP remains the requirement, it must be designed as a separate server-side second-step flow with expiring, single-use codes, rate limits, replay protection, and careful session gating. Owner approval is required before selecting this implementation. Built-in TOTP is the simpler native alternative.

## 4. Language URL strategy

The owner selected the same URL with content changing by language. This can work for user experience, but is weaker for indexing two language versions than separate locale URLs. Revisit before final SEO implementation. Do not change this choice without approval.

## 5. Admin subdomain

A separate admin subdomain requires a domain and DNS control. Until a custom domain exists, use a protected `/admin` route or a separate preview deployment only if the owner approves.

## 6. Session lifetime

The owner selected manual logout instead of inactivity timeout. This does not mean a forever-valid session: provider token expiry, refresh-token rotation, password changes, and security revocation still apply. Confirm the exact session policy before implementation.

## 7. Email sending

A personal Gmail account is available. Do not embed a Gmail password in the app. Select an approved sending method and test deliverability; a transactional email provider may have free limits or verification requirements.

## 8. Yalidine API

No API credentials or current API contract have been supplied. Implement only after verifying the official account access, supported endpoints, permitted polling/webhook pattern, service zones, office pickup list, and shipping price behavior.

## 9. Product expiry tracking

The initial release tracks quantities only. Expiry dates and batch/lot tracing are deferred by owner choice; review before onboarding supplements and other expiry-sensitive products.
