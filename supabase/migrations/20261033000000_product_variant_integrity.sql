alter table public.products
  drop constraint products_simple_price_required,
  add constraint products_price_matches_type check (
    (product_type = 'simple' and regular_price is not null)
    or (product_type = 'variable' and regular_price is null and discounted_price is null)
  );

create function public.ensure_variable_product_variant()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  if not exists (
    select 1
    from public.products as product
    where product.id = new.product_id
      and product.product_type = 'variable'
  ) then
    raise exception 'Variants can only be attached to variable products';
  end if;

  return new;
end;
$fn$;

create trigger product_variants_require_variable_product
  before insert or update of product_id on public.product_variants
  for each row execute function public.ensure_variable_product_variant();

create function public.prevent_simple_product_with_variants()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  if new.product_type = 'simple'
    and exists (
      select 1
      from public.product_variants as variant
      where variant.product_id = new.id
    )
  then
    raise exception 'Products with variants cannot be changed to simple products';
  end if;

  return new;
end;
$fn$;

create trigger products_preserve_variant_type
  before update of product_type on public.products
  for each row execute function public.prevent_simple_product_with_variants();