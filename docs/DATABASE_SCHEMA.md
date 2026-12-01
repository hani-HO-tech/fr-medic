# Database schema

## Current state

The catalog migrations are authored at `supabase/migrations/20261030000000_catalog_foundation.sql` and `supabase/migrations/20261031000000_catalog_storage_security.sql`. They have not been applied: no Supabase project or credentials have been provided. Do not treat this schema as deployed or production-ready until it has been applied to a disposable development project and verified there.

The migration introduces:

- `categories`: bilingual, ordered, visibility-controlled, and parent-linked categories. It seeds only the 11 owner-approved category names.
- `brands`: bilingual brand records, optional logo path, and active state.
- `products`: bilingual descriptions, ingredients, usage and warnings, optional origin, category and brand references, pricing, dimensions, SEO fields, status, and merchandising flags.
- `product_variants`: independent bilingual variant, SKU, barcode, price, and shipping dimensions.
- `product_images`: ordered product image paths and bilingual alt text.
- `inventory_levels`: on-hand and reserved quantities for either a simple product or an individual variant. Available stock is `on_hand_stock - reserved_stock`.

The follow-up migration `supabase/migrations/20261031000000_catalog_storage_security.sql` creates the private `fr-medic-catalog` Storage bucket with a 5 MiB limit and image MIME allowlist. It constrains object paths to their owning product/category/brand and allows signed reads only when the related catalog record is public. There are deliberately no client insert/update/delete policies.

The visibility hardening migration `supabase/migrations/20261032000000_catalog_visibility_and_slugs.sql` constrains route slugs and ensures product, variant, image, and signed-image reads also respect main/subcategory visibility.

The product integrity migration `supabase/migrations/20261033000000_product_variant_integrity.sql` requires simple products to own their price, requires variable products to price through their variants, and prevents variants from attaching to simple products.

The availability migration `supabase/migrations/20261037000000_public_availability.sql` exposes only an in-stock boolean for published simple products and active variants. Anonymous clients never receive on-hand or reserved quantities.

Guest COD orders and inventory are defined in `supabase/migrations/20261034000000_guest_checkout.sql`, `20261035000000_guest_quote_and_tracking.sql`, and `20261036000000_inventory_lifecycle.sql`. Tracking tokens are stored as SHA-256 hex text. PGlite integration tests apply the entire migration chain and cover server pricing, immutable order snapshots, idempotency, hidden inventory, private tracking output, confirmation reservations, failure release, successful-delivery deduction, and oversell rejection. These tests are not a substitute for applying the migrations to the owner's Supabase development project.

The guest checkout migration `supabase/migrations/20261034000000_guest_checkout.sql` adds COD orders, immutable item snapshots, pending shipping amount states, location/rate tables, and an idempotent server-priced creation RPC. `supabase/migrations/20261035000000_guest_quote_and_tracking.sql` adds non-PII quotes/tracking RPCs and enforces immutable item snapshots. Orders are not reserved/deducted until an administrator confirms through a later protected workflow.

The TypeScript catalog read layer is in `src/lib/catalog/public.ts`; it uses the public Supabase key from a `server-only` client, selects only published records under RLS, and creates 15-minute signed URLs for matching private-bucket assets. It returns an explicit unconfigured/unavailable state when configuration or queries fail. No project values are configured in this workspace, so these SQL policies and queries have not been integration-tested against Supabase.

Prices are stored as `numeric(12,2)` in DZD. The migration enforces nonnegative prices/quantities and disallows a discounted price that is not below the regular price. Published catalog reads are available to anonymous and authenticated users; inventory is not granted to browser roles. No client-side write policies are created.

## Still required before product operations

- Apply and test migrations against a new Supabase development project.
- Add order snapshots, orders, stock reservations, immutable stock movements, status history, tracking tokens, shipments, settlements, reviews, activity logs, MFA challenges, settings, and consent records in subsequent migrations.
- Add atomic Postgres functions and concurrency tests for reservation, release, delivery deduction, and stock adjustment.
- Add guarded deletion/archive rules so historical order snapshots remain independent of catalog records.
- Add category/variant validation and global SKU allocation through server-side operations.
- Add protected image-management routes after admin authorization and second-factor verification are implemented.
- Add protected catalog mutation routes/forms after admin authorization and second-factor verification are implemented.
- Connect admin confirmation/release/delivery actions to the service-role-only inventory functions after secure admin session authorization is implemented.
- Validate the private-bucket signed URL policy against a real Supabase project; no Supabase credentials are available in this workspace.

Never manually edit a deployed schema. All changes must be delivered through new forward migrations and verified before production.