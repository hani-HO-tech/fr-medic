# Development progress

## Current implementation checkpoint

- Exact project path: `C:\Users\NC STORE\Downloads\fr-medic-phase0\fr-medic-phase0`
- Added wishlist, product comparison, search results, brand routes, informational/legal routes, sitemap, robots, consent-gated cookie UI, and an admin login/dashboard entry.
- Added database models for shipments, tracking events, COD settlements, imported statements, discounts, reviews, homepage sections, settings, and cookie consent.
- Implementable storefront, checkout, tracking, and inventory foundations remain constrained by unconfigured live services.

This checklist is based on the current starter and the owner-approved requirements. Complete and verify each phase before starting the next. Missing credentials or provider contracts block only the dependent integration work.

## Phase 0 — Project foundation

- [x] Inspect the existing App Router starter, configuration, and project docs.
- [x] Install the declared dependencies, Tailwind CSS, Lucide React, and ESLint; record resolved versions.
- [x] Run lint, standalone TypeScript check, and a production build under temporary Node.js 22.23.4.
- [x] Preserve `.nvmrc` and `package.json` Node 22 target; the system-wide runtime remains Node 24.19.0.
- [ ] Owner creates Supabase project and approves its region.
- [ ] Owner confirms a commercially permitted hosting provider before production deployment.
- [x] Add an initial SQL migration workflow and read-only catalog schema foundation.
- [ ] Apply/test migrations against a disposable Supabase development project after the owner creates it.

## Phase 1 — Premium bilingual storefront

- [x] Build responsive header, hero, category discovery, and footer.
- [x] Translate visible storefront copy to French and Arabic; persist language locally and update document language/direction.
- [x] Add category search across French/Arabic labels and search terms.
- [x] Keep catalog empty and disclose that the shop is being prepared; do not fabricate products or claims.
- [x] Validate French/Arabic switching, reload persistence, category search, hero image loading, and desktop/mobile overflow in the browser.
- [ ] Replace the editorial image with owner-approved brand photography when supplied.

## Phase 2 — Product catalog

- [x] Add server-only Supabase JS client and RLS-governed public catalog queries.
- [x] Install `@supabase/supabase-js` in the active app package and lock it in the nested project lockfile.
- [x] Author catalog and private Storage migrations, category seeds, constraints, indexes, and public read-only RLS policies.
- [x] Harden public reads for hidden subcategories and constrain slugs before route construction.
- [x] Enforce simple/variable product price and variant consistency in PostgreSQL.
- [x] Add bilingual category and product pages, variants, brands, localized price display, and short-lived signed image URLs.
- [x] Build passes under Node.js 22.23.4; browser fallback, Arabic search, desktop/mobile overflow, and unknown-product 404 verified.
- [ ] Apply and validate migrations and real catalog reads against a disposable Supabase development project; project credentials are not available here.
- [ ] Add protected product/category/brand CRUD and image uploads after admin authorization and the approved second-factor flow exist.
- [ ] Add category-specific filters, sorting, wishlist, and comparison.
- [ ] Seed categories only; wait for owner-provided product facts, imagery, prices, and stock.

## Phase 3 — Cart and guest checkout

- [x] Add persistent anonymous cart, Add to Cart/Buy Now, and current-price/stock quote endpoint.
- [x] Implement validated guest COD request, payload-bound idempotency, immutable order snapshots, and hashed tracking tokens.
- [x] Keep order pending confirmation; label fallback fees as estimates and leave the final amount unset until manager approval.
- [x] Add transactional order creation, privacy-limited public tracking, and confirmation response.
- [x] Load Wilaya/municipality/office options only from configured database tables; do not invent locations.
- [x] Disable checkout when Supabase, locations, a live quote, or available stock is missing.
- [ ] Apply/test against live Supabase and load verified location/rate data; no project credentials or official locality source are configured.

## Phase 4 — Admin and inventory

- [ ] Resolve the secure email second-factor design before granting admin access.
- [ ] Build protected admin workflows, product/content management, activity log, and exports.
- [x] Implement service-role-only atomic stock reservation, release, delivery deduction, movement audit, and aged-reservation review records; PGlite integration-tested.
- [ ] Expose inventory/order functions only through protected admin routes after authentication/MFA exists.
- [ ] Add order management, reports, reviews eligibility, returns, and COD reconciliation.

## Phase 5 — Shipping

- [ ] Obtain official Yalidine API documentation and credentials; do not infer endpoints or payloads.
- [ ] Implement and test a typed provider adapter, location/rate lookup, manual shipment creation, and tracking.
- [ ] Configure fallback rates as estimates and require manager confirmation.

## Phase 6 — Marketing, communication, and SEO

- [ ] Add consent-gated analytics and advertising integrations.
- [ ] Add secure email provider adapter and bilingual templates; test with real credentials.
- [ ] Add manual WhatsApp links, editable SEO, sitemap/robots, legal-content placeholders, and cookie settings.
- [ ] Preserve the approved same-URL language strategy and document its indexing limitation.

## Phase 7 — Verification and production

- [ ] Add focused unit/integration tests for catalog, checkout, inventory concurrency, tracking authorization, admin MFA, shipping failure, imports, and consent.
- [x] Add and run in-memory PostgreSQL integration tests for migration execution, RLS visibility, checkout idempotency, stock release/deduction, and oversell-on-confirmation.
- [ ] Run final ESLint, TypeScript, test suite, production build, and security review for the complete implementation.
- [ ] Validate mobile behavior, accessibility, backup/restore, and real provider integrations.
- [ ] Obtain owner approval for hosting and verify current commercial terms before launch.

## Current blockers

- `psql`, Supabase CLI, and a Supabase project are unavailable, so the authored SQL migrations and real database queries have not been applied or integration-tested.
- No real wilaya/municipality cache or verified fallback delivery prices are configured, so checkout correctly disables submission instead of inventing destinations or fees.
- Checkout requires `SUPABASE_SECRET_KEY` set in a trusted server environment; it is not configured in this workspace.
- Secure admin email OTP, admin provisioning, order-confirmation UI, and settings are still required before service-role inventory functions can be called by a human administrator.
- Email delivery requires the owner to configure a Gmail App Password and sender address; no message is sent or claimed sent without that configuration.
- No Supabase project, product data, Yalidine API specification/credentials, email sending credentials, custom domain, or approved production host has been supplied.
- Email OTP is not native Supabase MFA. Do not ship an email second-factor flow until its design and abuse controls are reviewed; request approval for native TOTP if secure email OTP cannot be established.
- A free Supabase tier does not provide production-equivalent automated backups; backup/restore must be verified before storing production-critical data.