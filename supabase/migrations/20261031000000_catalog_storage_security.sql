insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'fr-medic-catalog',
  'fr-medic-catalog',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

alter table public.categories
  add constraint categories_image_path_owned check (
    image_path is null
    or left(image_path, length('categories/' || id::text || '/')) = 'categories/' || id::text || '/'
  );

alter table public.brands
  add constraint brands_logo_path_owned check (
    logo_path is null
    or left(logo_path, length('brands/' || id::text || '/')) = 'brands/' || id::text || '/'
  );

alter table public.product_images
  add constraint product_images_path_owned check (
    left(storage_path, length('products/' || product_id::text || '/')) = 'products/' || product_id::text || '/'
  );

create unique index product_images_one_primary_per_product
  on public.product_images(product_id)
  where is_primary;

create function public.is_public_catalog_object(object_name text)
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

revoke all on function public.is_public_catalog_object(text) from public;
grant execute on function public.is_public_catalog_object(text) to anon, authenticated;

create policy catalog_assets_signed_read
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'fr-medic-catalog'
    and public.is_public_catalog_object(name)
  );