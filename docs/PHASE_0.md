# Phase 0 — Project foundation

## Confirmed from the project owner

- Project: Fr medic, Algerian parapharmacy e-commerce.
- Stack direction: Next.js + Supabase + PostgreSQL.
- GitHub account: already available.
- Supabase account: needs to be created by the owner.
- Development environment: Visual Studio Code is ready.
- Hosting budget: zero-cost preference; commercial use must be allowed.
- Delivery launch strategy: phased rollout.

## Prepared and locally verified

- Next.js App Router project structure.
- TypeScript strict-mode configuration.
- Brand constants (FR MEDIC, French default, Arabic secondary, DZD).
- Responsive French/Arabic storefront using the agreed medical-green direction.
- `.env.example` with placeholders only.
- `.gitignore` that excludes local environment files and build output.
- Tailwind CSS, PostCSS, Lucide React, and ESLint setup.
- Project setup, architecture, security, database, integration, deployment, backup, and open-decision documentation.

## Not yet done

- No GitHub repository has been created or modified by this assistant.
- No Supabase account or project has been created.
- No database schema has been applied. The first catalog migration has been authored but cannot be executed or validated against a database because Supabase and PostgreSQL tooling are unavailable.
- No real secrets, API keys, SMTP settings, or Yalidine credentials have been added.
- No production hosting account has been connected.
- Dependencies installed from the actual project root on 2026-10-30: Next.js 16.4.3, React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4.3.3, Lucide React 1.64.0, and ESLint 9.39.5. npm reported zero vulnerabilities in 48 audited packages after setup.
- The system runtime is Node.js 24.19.0. Node.js 22.23.4 was obtained temporarily through `npm exec` without changing the machine-wide runtime or project dependencies.
- ESLint, standalone TypeScript check, and production build completed successfully under temporary Node.js 22.23.4.
- A stale, empty lockfile exists in the outer download wrapper. The active project has its own generated lockfile; run npm commands from the directory containing this README and `package.json`.

## Phase 0 acceptance checklist

- [ ] Owner creates a Supabase account.
- [ ] Owner creates a Supabase project and chooses its region.
- [ ] Owner creates a private GitHub repository named `fr-medic`.
- [ ] Owner opens this scaffold in VS Code.
- [x] Dependencies install from the project root and resolve to the declared package versions.
- [x] Run ESLint, standalone TypeScript check, and the production build under the available runtime.
- [x] Run ESLint, standalone TypeScript check, and production build under Node.js 22.23.4.
- [ ] Owner confirms the hosting provider after reviewing the open decisions.
- [ ] Owner shares only non-secret project identifiers needed for the next step; never share passwords or secret keys in chat.
