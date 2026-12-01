# Hosting assessment — zero-budget preference

## Current recommendation: evaluate Netlify Free first

Netlify's official announcement for its Free plan states that commercial projects may be deployed on the plan. Its current pricing page lists a 300-credit monthly hard limit. Current meters include:

- 15 credits per production deployment.
- 20 credits per GB of bandwidth.
- 10 credits per GB-hour of compute.
- When the free monthly limit is exhausted, projects pause until the next billing cycle.

Netlify's current Next.js documentation describes support for App Router, SSR, Route Handlers, Server Actions, ISR, image optimization, and other major Next.js features through its OpenNext adapter.

This makes Netlify Free a practical candidate for a low-traffic pilot, not a guarantee of uninterrupted production service. Before public launch, re-check the current agreement, credit usage, regional latency from Algeria, and project fit. Keep auto-recharge/paid add-ons disabled unless the owner explicitly approves spending.

## Vercel

Do not deploy the commercial store on Vercel Hobby. Current Vercel documentation and terms restrict Hobby to personal/non-commercial use. Vercel Pro is paid and conflicts with the current zero-budget preference.

## Cloudflare

Cloudflare Workers has a Free plan, but Cloudflare currently recommends vinext for new Next.js apps and identifies vinext as beta. OpenNext remains documented for existing apps. For this project, avoid locking in a Cloudflare adapter before validating compatibility with the exact Next.js features and Supabase server-side flow we need.

## Production readiness warning

A free host may pause or limit a store during a traffic spike or once usage credits are exhausted. Before accepting real orders, assess whether that operational risk is acceptable. If it is not, a paid plan or alternative architecture will be needed.
