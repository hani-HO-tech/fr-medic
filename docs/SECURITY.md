# Security

## Current state

- No admin login or customer account is enabled. Guest checkout endpoints are implemented but return unavailable until Supabase is configured.
- `.env.example` contains placeholders only. Do not commit `.env.local` or share credentials in chat.
- The catalog migration enables RLS, allows anonymous/authenticated reads only for visible categories, active brands, and published products/variants/images, and grants no browser writes. Inventory has no public policy or browser grant.
- Catalog media is stored in a private bucket. A security-definer predicate narrowly allows signed reads for public catalog assets; there are no browser upload, update, or delete policies. Image management must wait for server-side admin authorization and MFA.
- The application creates clients in `server-only` modules and disables session persistence/refresh. Public reads use the publishable key. Only the guest-order RPC adapter uses the service-role secret; no direct table write is granted to anon/authenticated.
- `create_guest_order`, `confirm_guest_order`, `release_order_reservations`, and `mark_order_delivered` are executable only by `service_role`. Customer checkout cannot reserve or deduct stock. Confirmation/release/delivery are not yet exposed through an admin route.
- Tracking accepts a random 256-bit bearer token, stores only a 64-character SHA-256 hash, and returns order snapshots/status/amounts without phone or address data. Tracking routes are no-index; configure a no-referrer response policy before production.
- No production database has been connected or independently reviewed.

## Required before real orders

- Add centralized server-side authorization to every admin route/action and test direct-call bypass attempts.
- Provision exactly one admin through an owner-controlled process; never permit self-service admin enrollment.
- Resolve the email second-factor design before granting privileged access. Supabase does not provide native email MFA. Any custom OTP requires secure code generation, hash-only storage, short expiry, attempt/resend limits, replay protection, enumeration resistance, and tests. Obtain owner approval for native TOTP if those controls cannot be delivered.
- Keep Supabase service-role/secret keys server-only. Add least-privilege database policies and verify them with anonymous, authenticated, and admin-role tests.
- Validate all checkout inputs and recalculate prices, discounts, shipping estimates, and stock server-side.
- Use cryptographically secure tracking tokens and store only token hashes where practical. Do not expose sequential IDs as credentials.
- Add rate limits, idempotency, audit logs, dependency review, backup/restore testing, and security tests before launch.

No statement of regulatory or security compliance is made by this scaffold.