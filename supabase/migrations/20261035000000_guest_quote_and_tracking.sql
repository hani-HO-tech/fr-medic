create function public.get_guest_cart_quote(p_items jsonb)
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
  product_sku text;
  variant_name_fr text;
  variant_name_ar text;
  quote_lines jsonb := '[]'::jsonb;
  quote_subtotal numeric(12, 2) := 0;
  line_available boolean;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 50 then
    raise exception using errcode = '22023', message = 'Invalid cart';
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
      ));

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
        and variant.is_active;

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
      and inventory.variant_id is not distinct from request_item.variant_id;

    line_available := found and available_quantity >= request_item.quantity;
    quote_subtotal := quote_subtotal + final_price * request_item.quantity;
    quote_lines := quote_lines || jsonb_build_array(jsonb_build_object(
      'productId', request_item.product_id,
      'variantId', request_item.variant_id,
      'sku', product_sku,
      'productNameFr', current_product.name_fr,
      'productNameAr', current_product.name_ar,
      'variantNameFr', variant_name_fr,
      'variantNameAr', variant_name_ar,
      'quantity', request_item.quantity,
      'regularUnitPrice', regular_price,
      'unitPrice', final_price,
      'lineTotal', final_price * request_item.quantity,
      'available', line_available
    ));
  end loop;

  return jsonb_build_object('items', quote_lines, 'subtotal', quote_subtotal);
end;
$fn$;

create function public.get_public_order_tracking(p_tracking_token_hash text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $fn$
  select jsonb_build_object(
    'orderReference', order_row.order_reference,
    'status', order_row.status,
    'deliveryMethod', order_row.delivery_method,
    'itemSubtotal', order_row.item_subtotal,
    'shippingFeeStatus', order_row.shipping_fee_status,
    'shippingFeeEstimate', order_row.shipping_fee_estimate,
    'shippingFeeConfirmed', order_row.shipping_fee_confirmed,
    'totalAmount', order_row.total_amount,
    'createdAt', order_row.created_at,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'nameFr', item.product_name_fr,
        'nameAr', item.product_name_ar,
        'variantNameFr', item.variant_name_fr,
        'variantNameAr', item.variant_name_ar,
        'quantity', item.quantity,
        'unitPrice', item.final_unit_price,
        'lineTotal', item.line_total
      ) order by item.created_at, item.id)
      from public.order_items as item
      where item.order_id = order_row.id
    ), '[]'::jsonb),
    'events', coalesce((
      select jsonb_agg(jsonb_build_object('status', event.status, 'createdAt', event.created_at) order by event.created_at)
      from public.order_status_history as event
      where event.order_id = order_row.id
    ), '[]'::jsonb)
  )
  from public.orders as order_row
  where p_tracking_token_hash ~ '^[0-9a-f]{64}$'
    and order_row.tracking_token_hash = p_tracking_token_hash;
$fn$;

create function public.prevent_order_item_mutation()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  raise exception 'Order item snapshots are immutable';
end;
$fn$;

create trigger order_items_immutable
  before update or delete on public.order_items
  for each row execute function public.prevent_order_item_mutation();

revoke all on function public.get_guest_cart_quote(jsonb) from public;
revoke all on function public.get_public_order_tracking(text) from public;
grant execute on function public.get_guest_cart_quote(jsonb) to anon, authenticated;
grant execute on function public.get_public_order_tracking(text) to anon, authenticated;