# FR MEDIC

Foundation and storefront for the FR MEDIC parapharmacy e-commerce project.

## Status

The project has a bilingual storefront, server-side Supabase catalog integration, product/category routes, a persistent guest cart, quote/checkout/tracking APIs, and transactional order/inventory SQL. The database and private Storage migrations are authored and locally integration-tested with PGlite, but not applied to Supabase. Until project values, real wilayas/municipalities, and shipping rates are configured, ordering stays disabled and only approved category names are shown. Admin product CRUD/uploads, secure admin MFA, and Yalidine remain pending.

## Requirements

- Node.js 22 LTS (required by the project runtime target)
- npm
- Git
- Visual Studio Code

## Run locally

1. Open the project folder containing this README and `package.json` in VS Code.
2. Confirm Node.js 22 is installed with `node --version`.
3. Run `npm install` in this project folder.
4. Copy `.env.example` to `.env.local` after creating a development Supabase project. Set the project URL and publishable key; guest order creation also requires the service-role secret in the server-only `SUPABASE_SECRET_KEY` variable. Never expose that key to browser code or chat.
5. Run `npm run dev` and open `http://localhost:3000`.

Useful commands:

- `npm run dev` — local development server
- `npm run typecheck` — TypeScript check
- `npm run build` — production build
- `npm run start` — serve a production build locally

On Windows PowerShell systems that block the `npm.ps1` shim, use `npm.cmd` (for example, `npm.cmd install`).

## GitHub

Create a private repository named `fr-medic`, then add and push this folder. Do not commit `.env.local`, API keys, passwords, service-role keys, or other secrets.

## Supabase

Create a Supabase account and a development project. Keep database credentials private. The current storefront uses the publishable key only in a server-only module and relies on Postgres RLS; no service-role key is used. Review `docs/SUPABASE_SETUP.md` before applying migrations. Do not configure production customer data yet.

## Hosting

Vercel Hobby is not suitable for the live commercial store because its terms restrict it to personal, non-commercial use. Netlify Free is a potential zero-cost commercial host for a small launch, but has a hard monthly usage cap; when the cap is reached, projects pause. Confirm current plan terms and usage before production use. The hosting choice is intentionally not locked in by this scaffold.

## Important pending choices

See `docs/OPEN_DECISIONS.md` and `docs/PROGRESS.md` before connecting production services or enabling customer orders.
