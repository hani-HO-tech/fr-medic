create table public.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  provider text not null default 'YALIDINE',
  tracking_number text,
  status text not null default 'NOT_CREATED',
  provider_payload jsonb not null default '{}'::jsonb,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shipments_tracking_not_empty check (tracking_number is null or length(btrim(tracking_number)) between 3 and 120)
);

create table public.tracking_events (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  event_code text not null,
  event_label text,
  event_payload jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null,
  received_at timestamptz not null default now()
);

create table public.cod_settlements (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete restrict,
  tracking_number text,
  expected_amount numeric(12,2) not null check (expected_amount >= 0),
  collected_amount numeric(12,2) not null default 0 check (collected_amount >= 0),
  transferred_amount numeric(12,2) not null default 0 check (transferred_amount >= 0),
  status text not null default 'UNMATCHED',
  difference_amount numeric(12,2) not null default 0,
  import_batch_id uuid,
  manual_adjustment_note text,
  reconciled_at timestamptz,
  created_at timestamptz not null default now(),
  constraint cod_settlements_status check (status in ('UNMATCHED','MATCHED','PENDING_REVIEW','RECONCILED','ADJUSTED'))
);

create table public.imported_statements (
  id uuid primary key default gen_random_uuid(),
  source_name text not null,
  file_name text not null,
  original_row_count integer not null check (original_row_count >= 0),
  accepted_row_count integer not null default 0 check (accepted_row_count >= 0),
  duplicate_count integer not null default 0 check (duplicate_count >= 0),
  unmatched_count integer not null default 0 check (unmatched_count >= 0),
  payload jsonb not null default '{}'::jsonb,
  imported_by uuid,
  imported_at timestamptz not null default now()
);

create table public.discounts (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  name_fr text not null,
  name_ar text,
  discount_type text not null,
  value numeric(12,2) not null check (value >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  usage_limit integer check (usage_limit is null or usage_limit >= 0),
  times_used integer not null default 0 check (times_used >= 0),
  created_at timestamptz not null default now(),
  constraint discounts_code_not_empty check (length(btrim(code)) between 2 and 60),
  constraint discounts_type check (discount_type in ('PERCENT','FIXED')),
  constraint discounts_period check (starts_at is null or ends_at is null or ends_at >= starts_at)
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  order_id uuid references public.orders(id) on delete restrict,
  author_name text not null,
  rating smallint not null check (rating between 1 and 5),
  body text,
  status text not null default 'PENDING',
  created_at timestamptz not null default now(),
  constraint reviews_status check (status in ('PENDING','APPROVED','REJECTED'))
);

create table public.homepage_sections (
  id uuid primary key default gen_random_uuid(),
  section_key text not null unique,
  title_fr text,
  title_ar text,
  sort_order integer not null default 10,
  is_visible boolean not null default true,
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.cookie_consents (
  id uuid primary key default gen_random_uuid(),
  consent_token_hash text not null check (consent_token_hash ~ '^[0-9a-f]{64}$'),
  analytics boolean not null default false,
  advertising boolean not null default false,
  personalization boolean not null default false,
  consent_version text not null,
  created_at timestamptz not null default now()
);

create index shipments_order_idx on public.shipments(order_id);
create index shipments_tracking_idx on public.shipments(tracking_number);
create index tracking_events_shipment_idx on public.tracking_events(shipment_id, occurred_at desc);
create index cod_settlements_order_idx on public.cod_settlements(order_id);
create index cod_settlements_tracking_idx on public.cod_settlements(tracking_number);
create index reviews_product_status_idx on public.reviews(product_id, status, created_at desc);
create index homepage_sections_order_idx on public.homepage_sections(sort_order);

alter table public.shipments enable row level security;
alter table public.tracking_events enable row level security;
alter table public.cod_settlements enable row level security;
alter table public.imported_statements enable row level security;
alter table public.discounts enable row level security;
alter table public.reviews enable row level security;
alter table public.homepage_sections enable row level security;
alter table public.settings enable row level security;
alter table public.cookie_consents enable row level security;

revoke all on table public.shipments, public.tracking_events, public.cod_settlements,
  public.imported_statements, public.discounts, public.reviews, public.homepage_sections,
  public.settings, public.cookie_consents from public, anon, authenticated;
