import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const migrationDirectory = join(projectRoot, "supabase", "migrations");
const database = new PGlite();

before(async () => {
  await database.exec(`
    create role anon;
    create role authenticated;
    create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql as 'select null::uuid';
    create function auth.jwt() returns jsonb language sql as 'select ''{}''::jsonb';
    create schema storage;
    create table storage.buckets (
      id text primary key,
      name text not null,
      public boolean not null default false,
      file_size_limit bigint,
      allowed_mime_types text[]
    );
    create table storage.objects (
      id uuid primary key default gen_random_uuid(),
      bucket_id text not null,
      name text not null
    );
  `);

  const migrationFiles = (await readdir(migrationDirectory))
    .filter((name) => name.endsWith(".sql"))
    .sort();

  for (const migrationFile of migrationFiles) {
    await database.exec(await readFile(join(migrationDirectory, migrationFile), "utf8"));
  }
});

after(async () => {
  await database.close();
});

test("migrations and guest COD checkout preserve server pricing and privacy", async () => {
  const wilayaId = randomUUID();
  const municipalityId = randomUUID();
  const productId = randomUUID();
  const token = randomBytes(32);
  const tokenHash = createHash("sha256").update(token).digest("hex");

  const { rows: categoryRows } = await database.query("select id from public.categories where slug = 'soin-de-la-peau'");
  assert.ok(categoryRows.length > 0);

  await database.query(
    "insert into public.wilayas (id, code, name_fr, name_ar) values ($1, 16, 'Test Wilaya', 'ولاية اختبار')",
    [wilayaId],
  );
  await database.query(
    "insert into public.municipalities (id, wilaya_id, name_fr, name_ar, slug) values ($1, $2, 'Test Municipality', 'بلدية اختبار', 'test-municipality')",
    [municipalityId, wilayaId],
  );
  await database.query(
    `insert into public.products (
      id, status, name_fr, name_ar, slug, sku, category_id, regular_price
    ) values ($1, 'published', 'Test product', 'منتج اختبار', 'test-product', 'TESTSKU', $2, 1200.00)`,
    [productId, categoryRows[0].id],
  );
  await database.query(
    "insert into public.inventory_levels (product_id, on_hand_stock, reserved_stock) values ($1, 5, 0)",
    [productId],
  );

  await database.exec("set role anon");
  const { rows: publicRows } = await database.query(
    "select id from public.products where id = $1",
    [productId],
  );
  assert.equal(publicRows.length, 1);
  assert.equal((await database.query("select has_table_privilege('anon', 'public.admin_profiles', 'select') as allowed")).rows[0].allowed, false);
  assert.equal((await database.query("select has_table_privilege('anon', 'public.admin_mfa_challenges', 'select') as allowed")).rows[0].allowed, false);
  assert.equal((await database.query("select has_table_privilege('anon', 'public.inventory_levels', 'select') as allowed")).rows[0].allowed, false);
  assert.equal((await database.query("select has_table_privilege('anon', 'public.orders', 'insert') as allowed")).rows[0].allowed, false);
  assert.equal((await database.query("select has_function_privilege('anon', 'public.create_guest_order(text,text,text,text,text,uuid,uuid,public.delivery_method,uuid,text,text,jsonb)', 'execute') as allowed")).rows[0].allowed, false);
  assert.equal((await database.query("select has_function_privilege('service_role', 'public.create_guest_order(text,text,text,text,text,uuid,uuid,public.delivery_method,uuid,text,text,jsonb)', 'execute') as allowed")).rows[0].allowed, true);
  assert.equal((await database.query("select has_function_privilege('anon', 'public.confirm_guest_order(uuid,uuid,numeric,timestamp with time zone)', 'execute') as allowed")).rows[0].allowed, false);

  const cartItems = [{ productId, variantId: null, quantity: 2 }];
  const quote = (await database.query("select public.get_guest_cart_quote($1::jsonb) as quote", [JSON.stringify(cartItems)])).rows[0].quote;
  assert.equal(Number(quote.subtotal), 2400);
  assert.equal(quote.items[0].available, true);
  assert.equal(Number(quote.items[0].unitPrice), 1200);

  await database.exec("reset role");
  const variableProductId = randomUUID();
  const variantId = randomUUID();
  await database.query(
    `insert into public.products (
      id, product_type, status, name_fr, name_ar, slug, sku, category_id
    ) values ($1, 'variable', 'published', 'Variable product', 'منتج متعدد', 'variable-product', 'VARIABLESKU', $2)`,
    [variableProductId, categoryRows[0].id],
  );
  await database.query(
    `insert into public.product_variants (
      id, product_id, name_fr, name_ar, sku, regular_price, discounted_price
    ) values ($1, $2, 'Small', 'صغير', 'VARIABLE-SM', 950, 850)`,
    [variantId, variableProductId],
  );
  await database.query(
    "insert into public.inventory_levels (product_id, variant_id, on_hand_stock, reserved_stock) values ($1, $2, 4, 0)",
    [variableProductId, variantId],
  );
  const variantQuote = (await database.query(
    "select public.get_guest_cart_quote($1::jsonb) as quote",
    [JSON.stringify([{ productId: variableProductId, variantId, quantity: 1 }])],
  )).rows[0].quote;
  assert.equal(Number(variantQuote.subtotal), 850);
  assert.equal(variantQuote.items[0].sku, "VARIABLE-SM");

  assert.match(tokenHash, /^[0-9a-f]{64}$/);

  const orderArguments = [
    "FR-TEST-ORDER-001",
    tokenHash,
    "Test Customer",
    "0551234567",
    null,
    wilayaId,
    municipalityId,
    "HOME",
    null,
    "12 Test Street, Test City",
    null,
    JSON.stringify(cartItems),
  ];
  await database.exec("reset role; set role service_role");
  const created = (await database.query(
    "select public.create_guest_order($1, $2, $3, $4, $5, $6, $7, $8::public.delivery_method, $9, $10, $11, $12::jsonb) as result",
    orderArguments,
  )).rows[0].result;

  assert.equal(created.status, "PENDING_CONFIRMATION");
  assert.equal(created.shippingFeeStatus, "UNCONFIRMED");
  assert.equal(created.shippingFeeEstimate, null);
  assert.equal(Number(created.itemSubtotal), 2400);
  assert.equal(created.replayed, false);

  const replayed = (await database.query(
    "select public.create_guest_order($1, $2, $3, $4, $5, $6, $7, $8::public.delivery_method, $9, $10, $11, $12::jsonb) as result",
    ["FR-TEST-ORDER-002", ...orderArguments.slice(1)],
  )).rows[0].result;
  assert.equal(replayed.replayed, true);
  assert.equal(replayed.orderReference, created.orderReference);

  await database.exec("reset role; set role anon");
  const tracking = (await database.query(
    "select public.get_public_order_tracking($1) as result",
    [tokenHash],
  )).rows[0].result;
  assert.equal(tracking.orderReference, created.orderReference);
  assert.equal("primaryPhone" in tracking, false);
  assert.equal("detailedAddress" in tracking, false);
  assert.equal(tracking.items[0].nameFr, "Test product");

  await database.exec("reset role");
  const stock = (await database.query(
    "select on_hand_stock, reserved_stock from public.inventory_levels where product_id = $1",
    [productId],
  )).rows[0];
  assert.equal(stock.on_hand_stock, 5);
  assert.equal(stock.reserved_stock, 0);

  const firstOrderId = (await database.query("select id from public.orders where order_reference = $1", [created.orderReference])).rows[0].id;
  const actorId = randomUUID();
  const reservationReviewAfter = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  await database.exec("set role service_role");
  const confirmed = (await database.query(
    "select public.confirm_guest_order($1, $2, 500, $3::timestamptz) as result",
    [firstOrderId, actorId, reservationReviewAfter],
  )).rows[0].result;
  assert.equal(confirmed.status, "CONFIRMED");
  assert.equal(Number(confirmed.totalAmount), 2900);
  await database.exec("reset role");

  const reservedStock = (await database.query(
    "select on_hand_stock, reserved_stock from public.inventory_levels where product_id = $1",
    [productId],
  )).rows[0];
  assert.equal(reservedStock.on_hand_stock, 5);
  assert.equal(reservedStock.reserved_stock, 2);

  await database.query("update public.orders set status = 'DELIVERY_FAILED' where id = $1", [firstOrderId]);
  await database.exec("set role service_role");
  await database.query(
    "select public.release_order_reservations($1, $2, 'Customer confirmed cancellation')",
    [firstOrderId, actorId],
  );
  await database.exec("reset role");

  const releasedStock = (await database.query(
    "select on_hand_stock, reserved_stock from public.inventory_levels where product_id = $1",
    [productId],
  )).rows[0];
  assert.equal(releasedStock.on_hand_stock, 5);
  assert.equal(releasedStock.reserved_stock, 0);
  assert.equal((await database.query("select count(*)::integer as count from public.stock_reservations where order_id = $1 and status = 'RELEASED'", [firstOrderId])).rows[0].count, 1);

  const secondTokenHash = createHash("sha256").update(randomBytes(32)).digest("hex");
  const secondOrderArguments = [
    "FR-TEST-ORDER-004", secondTokenHash, "Test Customer", "0551234567", null,
    wilayaId, municipalityId, "HOME", null, "12 Test Street, Test City", null,
    JSON.stringify([{ productId, variantId: null, quantity: 2 }]),
  ];
  await database.exec("set role service_role");
  const secondOrder = (await database.query(
    "select public.create_guest_order($1, $2, $3, $4, $5, $6, $7, $8::public.delivery_method, $9, $10, $11, $12::jsonb) as result",
    secondOrderArguments,
  )).rows[0].result;
  await database.exec("reset role");
  const secondOrderId = (await database.query("select id from public.orders where order_reference = $1", [secondOrder.orderReference])).rows[0].id;

  const thirdTokenHash = createHash("sha256").update(randomBytes(32)).digest("hex");
  const thirdOrder = (await database.query(
    "select public.create_guest_order($1, $2, $3, $4, $5, $6, $7, $8::public.delivery_method, $9, $10, $11, $12::jsonb) as result",
    ["FR-TEST-ORDER-005", thirdTokenHash, "Test Customer", "0551234567", null, wilayaId, municipalityId, "HOME", null, "12 Test Street, Test City", null, JSON.stringify([{ productId, variantId: null, quantity: 4 }])],
  )).rows[0].result;
  const thirdOrderId = (await database.query("select id from public.orders where order_reference = $1", [thirdOrder.orderReference])).rows[0].id;

  await database.exec("set role service_role");
  await database.query(
    "select public.confirm_guest_order($1, $2, 500, $3::timestamptz)",
    [secondOrderId, actorId, reservationReviewAfter],
  );
  await assert.rejects(database.query(
    "select public.confirm_guest_order($1, $2, 500, $3::timestamptz)",
    [thirdOrderId, actorId, reservationReviewAfter],
  ));
  await database.exec("reset role");
  assert.equal((await database.query("select status from public.orders where id = $1", [thirdOrderId])).rows[0].status, "PENDING_CONFIRMATION");
  assert.equal((await database.query("select count(*)::integer as count from public.stock_reservations where order_id = $1", [thirdOrderId])).rows[0].count, 0);
  await database.query("update public.orders set status = 'IN_DELIVERY' where id = $1", [secondOrderId]);
  await database.exec("set role service_role");
  const delivered = (await database.query(
    "select public.mark_order_delivered($1, $2, 'Delivery confirmed') as result",
    [secondOrderId, actorId],
  )).rows[0].result;
  assert.equal(delivered.status, "DELIVERED");
  await database.exec("reset role");

  const deliveredStock = (await database.query(
    "select on_hand_stock, reserved_stock from public.inventory_levels where product_id = $1",
    [productId],
  )).rows[0];
  assert.equal(deliveredStock.on_hand_stock, 3);
  assert.equal(deliveredStock.reserved_stock, 0);
  assert.equal((await database.query("select count(*)::integer as count from public.inventory_movements where inventory_level_id = (select id from public.inventory_levels where product_id = $1 and variant_id is null)", [productId])).rows[0].count, 4);

  const insufficientTokenHash = createHash("sha256").update(randomBytes(32)).digest("hex");
  await assert.rejects(database.query(
    "select public.create_guest_order($1, $2, $3, $4, $5, $6, $7, $8::public.delivery_method, $9, $10, $11, $12::jsonb)",
    ["FR-TEST-ORDER-003", insufficientTokenHash, "Test Customer", "0551234567", null, wilayaId, municipalityId, "HOME", null, "12 Test Street", null, JSON.stringify([{ productId, variantId: null, quantity: 6 }])],
  ));

  const orders = (await database.query("select count(*)::integer as count from public.orders")).rows[0].count;
  assert.equal(orders, 3);
});