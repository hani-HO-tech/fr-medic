create type public.product_status as enum ('draft', 'published', 'hidden', 'archived');
create type public.product_type as enum ('simple', 'variable');

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories(id) on delete restrict,
  name_fr text not null,
  name_ar text not null,
  slug text not null unique,
  description_fr text,
  description_ar text,
  image_path text,
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_not_own_parent check (parent_id is null or parent_id <> id),
  constraint categories_name_fr_not_empty check (length(btrim(name_fr)) > 0),
  constraint categories_name_ar_not_empty check (length(btrim(name_ar)) > 0)
);

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  name_fr text not null,
  name_ar text not null,
  slug text not null unique,
  logo_path text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint brands_name_fr_not_empty check (length(btrim(name_fr)) > 0),
  constraint brands_name_ar_not_empty check (length(btrim(name_ar)) > 0)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  product_type public.product_type not null default 'simple',
  status public.product_status not null default 'draft',
  name_fr text not null,
  name_ar text not null,
  slug text not null unique,
  short_description_fr text,
  short_description_ar text,
  description_fr text,
  description_ar text,
  sku text not null unique,
  barcode text unique,
  brand_id uuid references public.brands(id) on delete set null,
  category_id uuid not null references public.categories(id) on delete restrict,
  subcategory_id uuid references public.categories(id) on delete set null,
  country_of_origin text,
  ingredients_fr text,
  ingredients_ar text,
  usage_instructions_fr text,
  usage_instructions_ar text,
  safety_warnings_fr text,
  safety_warnings_ar text,
  technical_specifications jsonb not null default '{}'::jsonb,
  regular_price numeric(12, 2),
  discounted_price numeric(12, 2),
  minimum_stock integer not null default 0,
  seo_title_fr text,
  seo_title_ar text,
  seo_description_fr text,
  seo_description_ar text,
  weight_grams integer,
  length_mm integer,
  width_mm integer,
  height_mm integer,
  is_featured boolean not null default false,
  is_bestseller boolean not null default false,
  is_new boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_name_fr_not_empty check (length(btrim(name_fr)) > 0),
  constraint products_name_ar_not_empty check (length(btrim(name_ar)) > 0),
  constraint products_prices_nonnegative check (
    (regular_price is null or regular_price >= 0)
    and (discounted_price is null or discounted_price >= 0)
  ),
  constraint products_discount_below_regular check (
    discounted_price is null or (regular_price is not null and discounted_price < regular_price)
  ),
  constraint products_simple_price_required check (
    product_type = 'variable' or regular_price is not null
  ),
  constraint products_minimum_stock_nonnegative check (minimum_stock >= 0),
  constraint products_dimensions_nonnegative check (
    (weight_grams is null or weight_grams >= 0)
    and (length_mm is null or length_mm >= 0)
    and (width_mm is null or width_mm >= 0)
    and (height_mm is null or height_mm >= 0)
  ),
  constraint products_subcategory_parent_matches check (subcategory_id is null or subcategory_id <> category_id)
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name_fr text not null,
  name_ar text not null,
  sku text not null unique,
  barcode text unique,
  regular_price numeric(12, 2) not null,
  discounted_price numeric(12, 2),
  weight_grams integer,
  length_mm integer,
  width_mm integer,
  height_mm integer,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_variants_id_product_unique unique (id, product_id),
  constraint product_variants_name_fr_not_empty check (length(btrim(name_fr)) > 0),
  constraint product_variants_name_ar_not_empty check (length(btrim(name_ar)) > 0),
  constraint product_variants_prices_nonnegative check (
    regular_price >= 0 and (discounted_price is null or discounted_price >= 0)
  ),
  constraint product_variants_discount_below_regular check (
    discounted_price is null or discounted_price < regular_price
  ),
  constraint product_variants_dimensions_nonnegative check (
    (weight_grams is null or weight_grams >= 0)
    and (length_mm is null or length_mm >= 0)
    and (width_mm is null or width_mm >= 0)
    and (height_mm is null or height_mm >= 0)
  )
);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  storage_path text not null unique,
  alt_text_fr text,
  alt_text_ar text,
  sort_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.inventory_levels (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid,
  on_hand_stock integer not null default 0,
  reserved_stock integer not null default 0,
  minimum_stock integer not null default 0,
  updated_at timestamptz not null default now(),
  constraint inventory_levels_variant_product_fk
    foreign key (variant_id, product_id)
    references public.product_variants(id, product_id)
    on delete cascade,
  constraint inventory_levels_nonnegative check (
    on_hand_stock >= 0 and reserved_stock >= 0 and minimum_stock >= 0
  ),
  constraint inventory_levels_reserved_within_on_hand check (reserved_stock <= on_hand_stock)
);

create unique index inventory_levels_product_only_unique
  on public.inventory_levels(product_id)
  where variant_id is null;

create unique index inventory_levels_product_variant_unique
  on public.inventory_levels(product_id, variant_id)
  where variant_id is not null;

create index categories_parent_sort_idx on public.categories(parent_id, sort_order);
create index products_public_catalog_idx on public.products(status, category_id, created_at desc);
create index products_brand_idx on public.products(brand_id) where brand_id is not null;
create index products_featured_idx on public.products(created_at desc) where is_featured and status = 'published';
create index product_variants_product_sort_idx on public.product_variants(product_id, sort_order);
create index product_images_product_sort_idx on public.product_images(product_id, sort_order);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

create trigger brands_set_updated_at
  before update on public.brands
  for each row execute function public.set_updated_at();

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create trigger product_variants_set_updated_at
  before update on public.product_variants
  for each row execute function public.set_updated_at();

create trigger inventory_levels_set_updated_at
  before update on public.inventory_levels
  for each row execute function public.set_updated_at();

alter table public.categories enable row level security;
alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images enable row level security;
alter table public.inventory_levels enable row level security;

create policy categories_public_read
  on public.categories for select to anon, authenticated
  using (is_visible and archived_at is null);

create policy brands_public_read
  on public.brands for select to anon, authenticated
  using (is_active);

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
  );

create policy product_variants_public_read
  on public.product_variants for select to anon, authenticated
  using (
    is_active
    and exists (
      select 1
      from public.products as product
      where product.id = product_variants.product_id
        and product.status = 'published'
        and product.archived_at is null
    )
  );

create policy product_images_public_read
  on public.product_images for select to anon, authenticated
  using (
    exists (
      select 1
      from public.products as product
      where product.id = product_images.product_id
        and product.status = 'published'
        and product.archived_at is null
    )
  );

grant select on public.categories, public.brands, public.products,
  public.product_variants, public.product_images to anon, authenticated;

insert into public.categories (name_fr, name_ar, slug, sort_order) values
  ('Soin de la peau', 'العناية بالبشرة', 'soin-de-la-peau', 10),
  ('Soin des cheveux', 'العناية بالشعر', 'soin-des-cheveux', 20),
  ('Corps & hygiène', 'العناية بالجسم والنظافة الشخصية', 'corps-hygiene', 30),
  ('Cosmétiques & maquillage', 'مستحضرات التجميل والمكياج', 'cosmetiques-maquillage', 40),
  ('Compléments alimentaires', 'المكملات الغذائية والصحية', 'complements-alimentaires', 50),
  ('Maman & bébé', 'الأم والطفل', 'maman-bebe', 60),
  ('Matériel médical', 'الأجهزة والمستلزمات الطبية', 'materiel-medical', 70),
  ('Hygiène bucco-dentaire', 'العناية بالفم والأسنان', 'hygiene-bucco-dentaire', 80),
  ('Lunettes médicales', 'النظارات الطبية', 'lunettes-medicales', 90),
  ('Chaussures médicales', 'الأحذية الطبية', 'chaussures-medicales', 100),
  ('Autres univers', 'فئات إضافية', 'autres-univers', 110)
on conflict (slug) do nothing;