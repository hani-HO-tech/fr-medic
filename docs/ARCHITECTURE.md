# Architecture

## Approved direction

- Next.js App Router, React, and strict TypeScript for the storefront and isolated `/admin` route group.
- Tailwind CSS for styling and Lucide React for interface icons.
- Supabase Auth, PostgreSQL, and Storage for later server-validated features.
- Route Handlers and Server Actions for privileged operations. Service-role credentials, when introduced, stay server-only.
- The storefront uses the same URL for French and Arabic, saves the locale locally, and synchronizes document `lang`/`dir`.

## Implemented now

- Server-rendered home, category, and product routes with French/Arabic category discovery, catalog search suggestions, variant details, and responsive layout.
- Server-only Supabase publishable-key client for RLS-governed public reads and short-lived signed URLs from the private catalog bucket.
- Tailwind/PostCSS and ESLint configuration.
- Catalog and private Storage SQL migrations with published-only public reads and no browser write policies. They are not applied to a database.

No Supabase project values are configured, so real catalog reads cannot be tested here. There is no admin authentication, product CRUD/upload route, cart, checkout, order processing, shipping adapter, email sender, or deployment connection yet. The page does not fabricate product records or live integrations.

## Planned boundaries

- Public routes read published catalog data only.
- Admin pages are isolated under `/admin`; every privileged server operation performs centralized authorization.
- Inventory/order changes use database transactions or atomic Postgres functions, never client-calculated stock writes.
- Yalidine, email, and analytics use provider adapters. Their production implementation waits for official documentation, credentials, consent, and real tests.
- Migration files are the only supported source of database schema changes.

## Hosting and language

Hosting is not selected. Do not deploy the commercial store until the owner approves a provider and its current terms. Same-URL language switching is owner-approved; it limits language-specific indexing compared with `/fr` and `/ar` routes. See `OPEN_DECISIONS.md` before proposing a URL change.