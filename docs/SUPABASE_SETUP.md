# Supabase account and project setup

This guide is intentionally manual: the project owner creates and controls the account and keeps all credentials private.

1. Open https://supabase.com and create an account using the owner's own email account.
2. Verify the email address and enable strong account security.
3. Create a new organization if required, then create a project named `fr-medic`.
4. Choose the database region closest to the majority of intended customers from the regions Supabase actually offers. Do not choose a region based only on a guess; check the current list and expected latency.
5. Save the database password in a password manager. Do not send it in chat, commit it to GitHub, or put it in browser code.
6. When the project is ready, open Project Settings → API Keys (the exact dashboard wording can change).
7. Copy the Project URL and the publishable key into the local `.env.local` file. Do not use a secret/service-role key in a `NEXT_PUBLIC_` variable.
8. Keep a private record of the project reference and selected region; these are identifiers, not passwords.
9. Keep the project's service-role/secret key in `.env.local` as `SUPABASE_SECRET_KEY` only if you intend to exercise guest order creation locally. It is not required for public catalog reads and must never be exposed to the browser.

## Apply the catalog migrations to a development project

No Supabase project is currently connected, and these steps have not been run. Use a new development project first; do not point this initial migration set at a database containing data.

1. From the directory containing this guide and `package.json`, initialize and authenticate the Supabase CLI using the owner's own terminal:

	```sh
	npx supabase init
	npx supabase login
	```

2. Link the development project using its project reference, then inspect the pending migrations:

	```sh
	npx supabase link --project-ref YOUR_DEVELOPMENT_PROJECT_REF
	npx supabase migration list
	```

3. Review both SQL files under `supabase/migrations/`, especially the public-read RLS and private Storage access policies. Apply them only after confirming the linked project is the disposable development project:

	```sh
	npx supabase db push
	```

4. Verify the migration history, public category/brand reads, unpublished product denial, and private image access. Do not enable browser uploads: there is intentionally no client upload policy. Image writes need a separately reviewed admin/MFA server path.

The Supabase CLI may prompt for credentials in the owner's terminal. Do not paste database passwords, access tokens, or service-role keys into chat. Do not use `db reset` against any database with data. Production migrations require a separate owner-reviewed deployment step.

## Local environment

Copy `.env.example` to `.env.local` and fill `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for public reads. `SUPABASE_SECRET_KEY` is required only for the server-only guest-order mutation RPC. Do not enable this on production until secure admin confirmation, rate-limiting, locality data, and email/MFA controls are ready.
