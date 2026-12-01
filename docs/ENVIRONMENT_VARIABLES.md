# Environment variables

The tracked `.env.example` currently contains placeholders for:

| Variable | Use | Exposure |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL when a project exists | Browser-visible identifier |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key when a project exists | Browser-visible; protect data with RLS |
| `SUPABASE_SECRET_KEY` | Required by the server-only guest-order RPC adapter; also reserved for future privileged operations | Server only; never prefix with `NEXT_PUBLIC_` |
| `EMAIL_FROM` | Reserved sender address | Server configuration |
| `EMAIL_PROVIDER_API_KEY` | Reserved email-provider credential | Server only |

The public server-only Supabase JS client uses the project URL and publishable key for RLS-governed reads, signed catalog image URLs, quotes, and tracking. A separate `server-only` client uses `SUPABASE_SECRET_KEY` only for the narrow order-creation/inventory RPCs; it never enters client bundles. No real project values are configured, so catalog reads/checkout remain unavailable. No email credential is configured or used. Keep values in ignored `.env.local` for local work and the approved host's secret manager for deployment. Do not request or paste secrets into chat, screenshots, source code, logs, or committed files.

Add new variables to `.env.example` with safe placeholders and document whether each is required, optional, and server-only. Implement startup validation when a real integration is introduced.