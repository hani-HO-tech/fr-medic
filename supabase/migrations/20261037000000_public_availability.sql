create function public.get_public_product_availability(p_product_ids uuid[])
returns table(product_id uuid, variant_id uuid, available boolean)
language sql
stable
security definer
set search_path = ''
as $fn$
  with visible_products as (
    select product.id, product.product_type
    from public.products as product
    join public.categories as category on category.id = product.category_id
    where product.id = any(p_product_ids)
      and product.status = 'published'
      and product.archived_at is null
      and category.is_visible
      and category.archived_at is null
      and (
        product.subcategory_id is null
        or exists (
          select 1
          from public.categories as subcategory
          where subcategory.id = product.subcategory_id
            and subcategory.is_visible
            and subcategory.archived_at is null
        )
      )
  )
  select
    product.id,
    null::uuid,
    coalesce(inventory.on_hand_stock - inventory.reserved_stock > 0, false)
  from visible_products as product
  left join public.inventory_levels as inventory
    on inventory.product_id = product.id
    and inventory.variant_id is null
  where product.product_type = 'simple'
  union all
  select
    product.id,
    variant.id,
    coalesce(inventory.on_hand_stock - inventory.reserved_stock > 0, false)
  from visible_products as product
  join public.product_variants as variant
    on variant.product_id = product.id
    and variant.is_active
  left join public.inventory_levels as inventory
    on inventory.product_id = product.id
    and inventory.variant_id = variant.id
  where product.product_type = 'variable';
$fn$;

revoke all on function public.get_public_product_availability(uuid[]) from public;
grant execute on function public.get_public_product_availability(uuid[]) to anon, authenticated;