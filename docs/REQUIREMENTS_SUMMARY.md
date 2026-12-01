# Fr medic — requirements summary

## Business and storefront

- Algerian parapharmacy store; no medicines in scope.
- Products: skincare, hair care, body care/personal hygiene, cosmetics/makeup, supplements, mother & baby, medical devices/supplies, oral care, medical glasses, medical footwear, and future categories.
- Payment: cash on delivery only.
- Delivery: all 58 wilayas; Yalidine home delivery or pickup office.
- Currency: DZD only.
- No free shipping.
- French default storefront; Arabic also supported. Current preference: same URL with language state (SEO implications documented separately).
- Visual direction: premium/quiet, white and medical green; elegant medical symbol + Fr medic wordmark.

## Customer experience

- Guest checkout only; no customer accounts.
- Checkout fields: full name, primary phone, wilaya, municipality, home/office delivery, home address when applicable, optional notes, optional email.
- Cart persists locally across visits; wishlist persists locally across visits.
- Buttons: add to cart and buy now.
- Search suggestions appear while typing, with thumbnails and prices.
- Category-specific filters; product comparison.
- Product page: multiple photos, bilingual name/description, brand/country, ingredients, directions/warnings, technical specs, availability, price/discount, related items.
- Variants supported, with independent price and stock where needed.
- Out-of-stock item/variant remains visible but cannot be purchased.
- Before checkout, revalidate current price and availability and notify of changes.
- After order: detailed confirmation with reference and private tracking link.
- Reviews only after manager manually verifies delivery.

## Admin

- One admin account.
- Product/category/brand/content/customer/order/stock/promo/analytics management.
- Bilingual admin UI (Arabic/French), automatic RTL/LTR.
- Full homepage section/banner/text/button ordering and visibility controls.
- Product CRUD with drafts, direct publishing, hide, archive, guarded permanent deletion.
- Generated unique internal SKU editable; optional barcode; per-variant code.
- Custom low-stock threshold per product.
- Product quantity reserved after admin confirmation; final stock decrement only after confirmed delivery; release reservation only after cancellation/non-delivery is confirmed.
- Reservation-age alert; no automatic release.
- No expiry/lot tracking in initial release.
- No cost/profit tracking; sales and order analytics only.
- Exports for products, stock, orders, customers, and sales reports to CSV/XLSX.
- Online order management; printing not required initially.
- Audit log for sign-ins and admin changes.
- Manual cancellation through manager; manager-only return/exchange workflow.
- Admin chooses phone or WhatsApp for order confirmation; WhatsApp messages are manually sent from prepared links.

## Yalidine and COD reconciliation

- API integration only after credentials and endpoint capabilities are verified.
- Shipping fee: API quote when available; manual fallback table if unavailable, shown as an estimate requiring manager confirmation.
- Customer selects home or office; area/office lists from API if available, with a fallback strategy.
- Manager manually clicks to create a shipment after confirming the order.
- Tracking status sync automatic when supported, with manual refresh/retry.
- COD dashboard: expected vs collected vs transferred/pending funds.
- Import CSV/XLSX statements; manual corrections supported.
- Auto-match by tracking/order reference; duplicates/unmatched items go to review and are never auto-approved.
- Difference warning to manager.
- Failed delivery handled case by case by manager; manager notes reason/action.

## Security, marketing and operations

- Email/password admin login plus requested email one-time-code step; implementation detail pending.
- Manual logout preference; no idle auto-logout, but standard token expiry/revocation still applies.
- Protected admin subdomain desired, domain not yet owned; temporary path or preview only after approval.
- Spam prevention: validation, rate limits, CAPTCHA on suspicious activity.
- Cookie consent: accept all / reject optional / customize; optional analytics/ads only after consent.
- Meta Pixel, TikTok Pixel, Google Analytics, Search Console, SEO, WhatsApp contact.
- SEO default metadata generation with manual bilingual edits.
- Automatic order email if customer supplies email; important status updates (confirmed, sent, delivered, cancelled).
- Gmail account available; secure sending approach pending.
- Automated backups desired; free-plan backup limitations and Storage file backup must be addressed.
- Next.js responsive site first; PWA later.
- GitHub + CI deployment pipeline desired; production deployment provider still pending.
- Launch strategy: phased rollout.
