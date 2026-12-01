alter table public.categories
  add constraint categories_slug_format
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

alter table public.brands
  add constraint brands_slug_format
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

alter table public.products
  add constraint products_slug_format
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

drop policy if exists products_public_read on public.products;
create policy products_public_read
  on public.products for select to anon, authenticated
  using (
    status = 'published'
    and archived_at is null
    and exists (
      select 1
      from public.categories as category
      where category.id = products.category_id
        and category.is_visible
        and category.archived_at is null
    )
    and (
      subcategory_id is null
      or exists (
        select 1
        from public.categories as subcategory
        where subcategory.id = products.subcategory_id
          and subcategory.is_visible
          and subcategory.archived_at is null
      )
    )
  );

drop policy if exists product_variants_public_read on public.product_variants;
create policy product_variants_public_read
  on public.product_variants for select to anon, authenticated
  using (
    is_active
    and exists (
      select 1
      from public.products as product
      join public.categories as category on category.id = product.category_id
      where product.id = product_variants.product_id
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
  );

drop policy if exists product_images_public_read on public.product_images;
create policy product_images_public_read
  on public.product_images for select to anon, authenticated
  using (
    exists (
      select 1
      from public.products as product
      join public.categories as category on category.id = product.category_id
      where product.id = product_images.product_id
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
  );

create or replace function public.is_public_catalog_object(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select exists (
    select 1
    from public.product_images as image
    join public.products as product on product.id = image.product_id
    join public.categories as category on category.id = product.category_id
    where image.storage_path = object_name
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
  or exists (
    select 1
    from public.brands as brand
    where brand.logo_path = object_name
      and brand.is_active
  )
  or exists (
    select 1
    from public.categories as category
    where category.image_path = object_name
      and category.is_visible
      and category.archived_at is null
  );
$fn$;