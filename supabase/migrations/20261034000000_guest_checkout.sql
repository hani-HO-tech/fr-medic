create type public.delivery_method as enum ('HOME', 'YALIDINE_OFFICE');
create type public.order_status as enum (
  'NEW',
  'PENDING_CONFIRMATION',
  'CONFIRMED',
  'READY_TO_SHIP',
  'SENT_TO_YALIDINE',
  'IN_DELIVERY',
  'DELIVERED',
  'DELIVERY_FAILED',
  'CANCELLED',
  'RETURNED'
);
create type public.shipping_fee_status as enum ('UNCONFIRMED', 'ESTIMATE', 'CONFIRMED');

create table public.wilayas (
  id uuid primary key default gen_random_uuid(),
  code smallint not null unique check (code between 1 and 58),
  name_fr text not null,
  name_ar text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint wilayas_name_fr_not_empty check (length(btrim(name_fr)) > 0),
  constraint wilayas_name_ar_not_empty check (length(btrim(name_ar)) > 0)
);

create table public.municipalities (
  id uuid primary key default gen_random_uuid(),
  wilaya_id uuid not null references public.wilayas(id) on delete restrict,
  name_fr text not null,
  name_ar text not null,
  slug text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (wilaya_id, slug),
  unique (id, wilaya_id),
  constraint municipalities_name_fr_not_empty check (length(btrim(name_fr)) > 0),
  constraint municipalities_name_ar_not_empty check (length(btrim(name_ar)) > 0),
  constraint municipalities_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create table public.pickup_locations_cache (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider = 'YALIDINE'),
  provider_code text not null,
  municipality_id uuid not null references public.municipalities(id) on delete restrict,
  name_fr text not null,
  name_ar text not null,
  is_active boolean not null default true,
  synced_at timestamptz,
  unique (provider, provider_code),
  constraint pickup_locations_name_fr_not_empty check (length(btrim(name_fr)) > 0),
  constraint pickup_locations_name_ar_not_empty check (length(btrim(name_ar)) > 0)
);

create table public.shipping_fallback_rates (
  id uuid primary key default gen_random_uuid(),
  wilaya_id uuid not null references public.wilayas(id) on delete restrict,
  delivery_method public.delivery_method not null,
  fee_dzd numeric(12, 2) not null check (fee_dzd > 0),
  is_active boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (wilaya_id, delivery_method)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_reference text not null unique,
  tracking_token_hash text not null unique,
  status public.order_status not null default 'PENDING_CONFIRMATION',
  full_name text not null,
  primary_phone text not null,
  email text,
  wilaya_id uuid not null references public.wilayas(id) on delete restrict,
  municipality_id uuid not null,
  delivery_method public.delivery_method not null,
  pickup_location_id uuid references public.pickup_locations_cache(id) on delete restrict,
  detailed_address text,
  customer_notes text,
  currency char(3) not null default 'DZD' check (currency = 'DZD'),
  item_subtotal numeric(12, 2) not null check (item_subtotal > 0),
  shipping_fee_status public.shipping_fee_status not null,
  shipping_fee_estimate numeric(12, 2),
  shipping_fee_confirmed numeric(12, 2),
  total_amount numeric(12, 2),
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_municipality_wilaya_fk
    foreign key (municipality_id, wilaya_id)
    references public.municipalities(id, wilaya_id)
    on delete restrict,
  constraint orders_tracking_hash_format check (tracking_token_hash ~ '^[0-9a-f]{64}$'),
  constraint orders_name_not_empty check (length(btrim(full_name)) between 2 and 160),
  constraint orders_phone_format check (primary_phone ~ '^(\+213[567][0-9]{8}|0[567][0-9]{8})$'),
  constraint orders_email_length check (email is null or length(email) <= 254),
  constraint orders_home_address_required check (
    (delivery_method = 'HOME' and detailed_address is not null and length(btrim(detailed_address)) between 5 and 500 and pickup_location_id is null)
    or (delivery_method = 'YALIDINE_OFFICE' and pickup_location_id is not null and detailed_address is null)
  ),
  constraint orders_shipping_amounts_nonnegative check (
    (shipping_fee_estimate is null or shipping_fee_estimate > 0)
    and (shipping_fee_confirmed is null or shipping_fee_confirmed > 0)
    and (total_amount is null or total_amount = item_subtotal + shipping_fee_confirmed)
  ),
  constraint orders_shipping_state_consistent check (
    (shipping_fee_status = 'UNCONFIRMED' and shipping_fee_confirmed is null and total_amount is null)
    or (shipping_fee_status = 'ESTIMATE' and shipping_fee_estimate is not null and shipping_fee_confirmed is null and total_amount is null)
    or (shipping_fee_status = 'CONFIRMED' and shipping_fee_confirmed is not null and total_amount is not null)
  )
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_sku text not null,
  product_name_fr text not null,
  product_name_ar text not null,
  variant_name_fr text,
  variant_name_ar text,
  quantity integer not null check (quantity between 1 and 99),
  regular_unit_price numeric(12, 2) not null check (regular_unit_price >= 0),
  applied_discount_per_unit numeric(12, 2) not null default 0 check (applied_discount_per_unit >= 0),
  final_unit_price numeric(12, 2) not null check (final_unit_price > 0),
  line_total numeric(12, 2) not null check (line_total > 0),
  created_at timestamptz not null default now(),
  constraint order_items_price_snapshot_consistent check (
    regular_unit_price - applied_discount_per_unit = final_unit_price
    and final_unit_price * quantity = line_total
  )
);

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  status public.order_status not null,
  actor_id uuid,
  note text,
  created_at timestamptz not null default now()
);

create index municipalities_wilaya_name_idx on public.municipalities(wilaya_id, name_fr) where is_active;
create index pickup_locations_municipality_idx on public.pickup_locations_cache(municipality_id) where is_active;
create index orders_status_created_idx on public.orders(status, created_at desc);
create index order_items_order_idx on public.order_items(order_id);
create index order_status_history_order_idx on public.order_status_history(order_id, created_at);

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

alter table public.wilayas enable row level security;
alter table public.municipalities enable row level security;
alter table public.pickup_locations_cache enable row level security;
alter table public.shipping_fallback_rates enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;

create policy active_wilayas_public_read
  on public.wilayas for select to anon, authenticated using (is_active);
create policy active_municipalities_public_read
  on public.municipalities for select to anon, authenticated using (
    is_active and exists (select 1 from public.wilayas as wilaya where wilaya.id = municipalities.wilaya_id and wilaya.is_active)
  );
create policy active_pickup_locations_public_read
  on public.pickup_locations_cache for select to anon, authenticated using (
    is_active and exists (
      select 1 from public.municipalities as municipality
      join public.wilayas as wilaya on wilaya.id = municipality.wilaya_id
      where municipality.id = pickup_locations_cache.municipality_id
        and municipality.is_active and wilaya.is_active
    )
  );

grant select on public.wilayas, public.municipalities, public.pickup_locations_cache to anon, authenticated;

create function public.create_guest_order(
  p_order_reference text,
  p_tracking_token_hash text,
  p_full_name text,
  p_primary_phone text,
  p_email text,
  p_wilaya_id uuid,
  p_municipality_id uuid,
  p_delivery_method public.delivery_method,
  p_pickup_location_id uuid,
  p_detailed_address text,
  p_customer_notes text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  request_item record;
  current_product record;
  current_variant record;
  available_quantity integer;
  regular_price numeric(12, 2);
  final_price numeric(12, 2);
  discount_amount numeric(12, 2);
  product_sku text;
  variant_name_fr text;
  variant_name_ar text;
  item_subtotal numeric(12, 2) := 0;
  shipping_estimate numeric(12, 2);
  order_id uuid;
  existing_order public.orders%rowtype;
begin
  if p_tracking_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception using errcode = '22023', message = 'Invalid idempotency token';
  end if;

  select * into existing_order
  from public.orders
  where tracking_token_hash = p_tracking_token_hash;

  if found then
    return jsonb_build_object(
      'orderReference', existing_order.order_reference,
      'itemSubtotal', existing_order.item_subtotal,
      'shippingFeeEstimate', existing_order.shipping_fee_estimate,
      'shippingFeeStatus', existing_order.shipping_fee_status,
      'status', existing_order.status,
      'replayed', true
    );
  end if;

  if p_order_reference !~ '^FR-[A-Z0-9-]{8,40}$'
    or length(btrim(p_full_name)) not between 2 and 160
    or p_primary_phone !~ '^(\+213[567][0-9]{8}|0[567][0-9]{8})$'
    or (p_email is not null and length(p_email) > 254)
    or jsonb_typeof(p_items) <> 'array'
    or jsonb_array_length(p_items) not between 1 and 50
  then
    raise exception using errcode = '22023', message = 'Invalid checkout details';
  end if;

  if p_delivery_method = 'HOME' then
    if p_detailed_address is null or length(btrim(p_detailed_address)) not between 5 and 500 or p_pickup_location_id is not null then
      raise exception using errcode = '22023', message = 'Invalid home delivery address';
    end if;
  elsif p_delivery_method = 'YALIDINE_OFFICE' then
    if p_pickup_location_id is null or p_detailed_address is not null then
      raise exception using errcode = '22023', message = 'Invalid pickup location';
    end if;

    if not exists (
      select 1 from public.pickup_locations_cache as pickup
      where pickup.id = p_pickup_location_id
        and pickup.municipality_id = p_municipality_id
        and pickup.is_active
    ) then
      raise exception using errcode = '22023', message = 'Pickup location is unavailable';
    end if;
  else
    raise exception using errcode = '22023', message = 'Invalid delivery method';
  end if;

  if not exists (
    select 1
    from public.municipalities as municipality
    join public.wilayas as wilaya on wilaya.id = municipality.wilaya_id
    where municipality.id = p_municipality_id
      and municipality.wilaya_id = p_wilaya_id
      and municipality.is_active
      and wilaya.is_active
  ) then
    raise exception using errcode = '22023', message = 'Municipality is unavailable';
  end if;

  for request_item in
    select
      (entry.value ->> 'productId')::uuid as product_id,
      nullif(entry.value ->> 'variantId', '')::uuid as variant_id,
      sum((entry.value ->> 'quantity')::integer)::integer as quantity
    from jsonb_array_elements(p_items) as entry(value)
    group by (entry.value ->> 'productId')::uuid, nullif(entry.value ->> 'variantId', '')::uuid
  loop
    if request_item.product_id is null or request_item.quantity not between 1 and 99 then
      raise exception using errcode = '22023', message = 'Invalid cart item';
    end if;

    select product.* into current_product
    from public.products as product
    join public.categories as category on category.id = product.category_id
    where product.id = request_item.product_id
      and product.status = 'published'
      and product.archived_at is null
      and category.is_visible
      and category.archived_at is null
      and (product.subcategory_id is null or exists (
        select 1 from public.categories as subcategory
        where subcategory.id = product.subcategory_id
          and subcategory.is_visible
          and subcategory.archived_at is null
      ))
    for share of product;

    if not found then
      raise exception using errcode = '22023', message = 'A product is no longer available';
    end if;

    if current_product.product_type = 'simple' then
      if request_item.variant_id is not null then
        raise exception using errcode = '22023', message = 'Invalid product variant';
      end if;
      regular_price := current_product.regular_price;
      final_price := coalesce(current_product.discounted_price, current_product.regular_price);
      product_sku := current_product.sku;
      variant_name_fr := null;
      variant_name_ar := null;
    else
      if request_item.variant_id is null then
        raise exception using errcode = '22023', message = 'Select a product variant';
      end if;

      select variant.* into current_variant
      from public.product_variants as variant
      where variant.id = request_item.variant_id
        and variant.product_id = request_item.product_id
        and variant.is_active
      for share;

      if not found then
        raise exception using errcode = '22023', message = 'A product variant is no longer available';
      end if;

      regular_price := current_variant.regular_price;
      final_price := coalesce(current_variant.discounted_price, current_variant.regular_price);
      product_sku := current_variant.sku;
      variant_name_fr := current_variant.name_fr;
      variant_name_ar := current_variant.name_ar;
    end if;

    select (inventory.on_hand_stock - inventory.reserved_stock)::integer into available_quantity
    from public.inventory_levels as inventory
    where inventory.product_id = request_item.product_id
      and inventory.variant_id is not distinct from request_item.variant_id
    for share;

    if not found or available_quantity < request_item.quantity then
      raise exception using errcode = '22023', message = 'Requested quantity is unavailable';
    end if;

    item_subtotal := item_subtotal + final_price * request_item.quantity;
  end loop;

  select rate.fee_dzd into shipping_estimate
  from public.shipping_fallback_rates as rate
  where rate.wilaya_id = p_wilaya_id
    and rate.delivery_method = p_delivery_method
    and rate.is_active;

  insert into public.orders (
    order_reference,
    tracking_token_hash,
    status,
    full_name,
    primary_phone,
    email,
    wilaya_id,
    municipality_id,
    delivery_method,
    pickup_location_id,
    detailed_address,
    customer_notes,
    item_subtotal,
    shipping_fee_status,
    shipping_fee_estimate
  ) values (
    p_order_reference,
    p_tracking_token_hash,
    'PENDING_CONFIRMATION',
    btrim(p_full_name),
    p_primary_phone,
    nullif(btrim(p_email), ''),
    p_wilaya_id,
    p_municipality_id,
    p_delivery_method,
    p_pickup_location_id,
    nullif(btrim(p_detailed_address), ''),
    nullif(btrim(p_customer_notes), ''),
    item_subtotal,
    case when shipping_estimate is null then 'UNCONFIRMED'::public.shipping_fee_status else 'ESTIMATE'::public.shipping_fee_status end,
    shipping_estimate
  ) on conflict (tracking_token_hash) do nothing
  returning id into order_id;

  if order_id is null then
    select * into existing_order
    from public.orders
    where tracking_token_hash = p_tracking_token_hash;
    return jsonb_build_object(
      'orderReference', existing_order.order_reference,
      'itemSubtotal', existing_order.item_subtotal,
      'shippingFeeEstimate', existing_order.shipping_fee_estimate,
      'shippingFeeStatus', existing_order.shipping_fee_status,
      'status', existing_order.status,
      'replayed', true
    );
  end if;

  for request_item in
    select
      (entry.value ->> 'productId')::uuid as product_id,
      nullif(entry.value ->> 'variantId', '')::uuid as variant_id,
      sum((entry.value ->> 'quantity')::integer)::integer as quantity
    from jsonb_array_elements(p_items) as entry(value)
    group by (entry.value ->> 'productId')::uuid, nullif(entry.value ->> 'variantId', '')::uuid
  loop
    select product.* into current_product from public.products as product where product.id = request_item.product_id;
    if current_product.product_type = 'simple' then
      regular_price := current_product.regular_price;
      final_price := coalesce(current_product.discounted_price, current_product.regular_price);
      product_sku := current_product.sku;
      variant_name_fr := null;
      variant_name_ar := null;
    else
      select variant.* into current_variant
      from public.product_variants as variant
      where variant.id = request_item.variant_id and variant.product_id = request_item.product_id;
      regular_price := current_variant.regular_price;
      final_price := coalesce(current_variant.discounted_price, current_variant.regular_price);
      product_sku := current_variant.sku;
      variant_name_fr := current_variant.name_fr;
      variant_name_ar := current_variant.name_ar;
    end if;

    discount_amount := regular_price - final_price;

    insert into public.order_items (
      order_id, product_id, variant_id, product_sku, product_name_fr, product_name_ar,
      variant_name_fr, variant_name_ar, quantity, regular_unit_price,
      applied_discount_per_unit, final_unit_price, line_total
    ) values (
      order_id, request_item.product_id, request_item.variant_id, product_sku,
      current_product.name_fr, current_product.name_ar, variant_name_fr, variant_name_ar,
      request_item.quantity, regular_price, discount_amount, final_price,
      final_price * request_item.quantity
    );
  end loop;

  insert into public.order_status_history (order_id, status, note)
  values (order_id, 'PENDING_CONFIRMATION', 'Guest checkout submitted');

  return jsonb_build_object(
    'orderReference', p_order_reference,
    'itemSubtotal', item_subtotal,
    'shippingFeeEstimate', shipping_estimate,
    'shippingFeeStatus', case when shipping_estimate is null then 'UNCONFIRMED' else 'ESTIMATE' end,
    'status', 'PENDING_CONFIRMATION',
    'replayed', false
  );
end;
$fn$;

revoke all on function public.create_guest_order(text, text, text, text, text, uuid, uuid, public.delivery_method, uuid, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.create_guest_order(text, text, text, text, text, uuid, uuid, public.delivery_method, uuid, text, text, jsonb) to service_role;

revoke all on table public.orders, public.order_items, public.order_status_history, public.shipping_fallback_rates from anon, authenticated;