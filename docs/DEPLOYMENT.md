# Deployment

## Current state

No production host or domain is connected. The owner selected a zero-cost preference, not a provider. Vercel Hobby must not be used for a commercial store where its terms prohibit commercial use. Netlify Free is only a candidate noted in `HOSTING_NOTES.md`; terms, quotas, regional performance, and current Next.js compatibility must be rechecked and the provider approved before deployment.

## Local checks

- Runtime target: Node.js 22 (`.nvmrc`, `package.json`). The system runtime is Node 24.19.0; lint, standalone typecheck, and production build were verified with temporary Node.js 22.23.4.
- Install dependencies from the directory containing this file and `package.json` (`npm install`; PowerShell may require `npm.cmd install`).
- Run `npm run lint`, `npm run typecheck`, and `npm run build` before a deployment candidate.

The local development server is not a production deployment. Do not enable customer orders until database authorization, pricing/stock transactions, tracking, backups, shipping confirmation, and provider-specific security have passed the production checklist.