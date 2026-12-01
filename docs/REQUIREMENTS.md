# Requirements

The owner-provided FR MEDIC development brief is the source of truth. This project must remain a parapharmacy store; it must not sell prescription medicines or invent product facts, health claims, testimonials, contact details, prices, or stock.

The reviewed business summary is in `REQUIREMENTS_SUMMARY.md`; the detailed decisions and blockers are in `OPEN_DECISIONS.md`. Preserve the approved choices: French default and Arabic secondary on the same URLs, guest checkout, DZD, cash on delivery, manager-confirmed delivery charges, inventory reserved after admin confirmation and deducted only after successful delivery, one administrator, email OTP as the requested second factor pending secure design, and no PWA initially.

## Current acceptance status

- Foundation and a bilingual responsive storefront are implemented.
- The catalog migration is authored but unapplied; the catalog and admin workflows are not operational.
- No customer orders can be placed. Checkout, payment collection, delivery, tracking, and inventory workflows are not implemented.
- Production hosting and external integrations require real accounts, documentation, credentials, and owner approval as listed in `OPEN_DECISIONS.md`.

The end-to-end phase checklist and verification state are tracked in `PROGRESS.md`. Do not mark a feature complete merely because its page or schema exists; exercise its real data and security path.