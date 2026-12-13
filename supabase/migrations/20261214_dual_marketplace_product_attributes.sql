-- Shared marketplace product metadata for Flipkart and Amazon on the current
-- organization-scoped Operations schema (organizations/products/product_variants).
-- Additive only: does not migrate or delete existing product or inventory rows.

create table if not exists public.marketplace_product_details (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  marketplace text not null check (marketplace in ('flipkart','amazon')),
  product_type text,
  product_type_version text,
  product_type_schema jsonb not null default '{}'::jsonb,
  schema_checksum text,
  external_product_id text,
  external_product_id_type text,
  asin text,
  item_type_keyword text,
  browse_node_id text,
  manufacturer_part_number text,
  model_name text,
  target_gender text,
  age_range_description text,
  size_system text,
  size_class text,
  variation_theme text,
  parent_seller_sku text,
  bullet_points jsonb not null default '[]'::jsonb,
  search_terms text,
  generic_name text,
  country_of_origin text,
  manufacturer_name text,
  manufacturer_address text,
  packer_name text,
  packer_address text,
  importer_name text,
  importer_address text,
  brand_authorization_reference text,
  tax_code text,
  package_weight_kg numeric(10,3) check (package_weight_kg is null or package_weight_kg > 0),
  package_length_cm numeric(10,2) check (package_length_cm is null or package_length_cm > 0),
  package_width_cm numeric(10,2) check (package_width_cm is null or package_width_cm > 0),
  package_height_cm numeric(10,2) check (package_height_cm is null or package_height_cm > 0),
  fulfillment_channel text,
  fulfillment_profile text,
  dispatch_sla_days integer check (dispatch_sla_days is null or dispatch_sla_days >= 0),
  shipping_provider text,
  procurement_type text,
  shipping_fee numeric(12,2) check (shipping_fee is null or shipping_fee >= 0),
  category_attributes jsonb not null default '{}'::jsonb,
  image_urls jsonb not null default '[]'::jsonb,
  readiness_status text not null default 'incomplete'
    check (readiness_status in ('incomplete','ready_for_catalog','ready_for_listing','submitted','live','rejected')),
  validation_errors jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, product_id, marketplace)
);

create table if not exists public.marketplace_variant_details (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  marketplace text not null check (marketplace in ('flipkart','amazon')),
  seller_sku text not null,
  asin text,
  external_product_id text,
  external_product_id_type text,
  parent_seller_sku text,
  variation_theme text,
  color_name text,
  size_label text,
  size_map text,
  offer_price numeric(12,2) check (offer_price is null or offer_price >= 0),
  list_price numeric(12,2) check (list_price is null or list_price >= 0),
  fulfillment_channel text,
  listing_status text not null default 'unmapped'
    check (listing_status in ('unmapped','inactive','active','pending','error','suppressed')),
  last_sync_status text,
  last_sync_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, marketplace, variant_id),
  unique (org_id, marketplace, seller_sku)
);

create index if not exists marketplace_product_details_org_marketplace_idx
  on public.marketplace_product_details(org_id, marketplace, readiness_status);
create index if not exists marketplace_variant_details_org_marketplace_idx
  on public.marketplace_variant_details(org_id, marketplace, listing_status);
create index if not exists marketplace_variant_details_asin_idx
  on public.marketplace_variant_details(asin) where asin is not null;

create table if not exists public.marketplace_sync_jobs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  marketplace text not null check (marketplace in ('flipkart','amazon')),
  action text not null,
  status text not null default 'queued'
    check (status in ('queued','success','partial','failed')),
  sku_count integer not null default 0 check (sku_count >= 0),
  request_payload jsonb not null default '{}'::jsonb,
  response_payload jsonb,
  http_status integer,
  error_message text,
  created_by uuid references auth.users(id) on delete set null,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists marketplace_sync_jobs_org_created_idx
  on public.marketplace_sync_jobs(org_id, created_at desc);
create index if not exists marketplace_sync_jobs_org_status_idx
  on public.marketplace_sync_jobs(org_id, marketplace, status, created_at desc);

alter table public.marketplace_product_details enable row level security;
alter table public.marketplace_variant_details enable row level security;
alter table public.marketplace_sync_jobs enable row level security;

drop policy if exists marketplace_product_details_read on public.marketplace_product_details;
create policy marketplace_product_details_read on public.marketplace_product_details
  for select to authenticated using (public.has_org_permission(org_id, 'catalog.read'));
drop policy if exists marketplace_product_details_write on public.marketplace_product_details;
create policy marketplace_product_details_write on public.marketplace_product_details
  for all to authenticated using (public.has_org_permission(org_id, 'catalog.write'))
  with check (public.has_org_permission(org_id, 'catalog.write'));

drop policy if exists marketplace_variant_details_read on public.marketplace_variant_details;
create policy marketplace_variant_details_read on public.marketplace_variant_details
  for select to authenticated using (public.has_org_permission(org_id, 'catalog.read'));
drop policy if exists marketplace_variant_details_write on public.marketplace_variant_details;
create policy marketplace_variant_details_write on public.marketplace_variant_details
  for all to authenticated using (public.has_org_permission(org_id, 'catalog.write'))
  with check (public.has_org_permission(org_id, 'catalog.write'));

drop policy if exists marketplace_sync_jobs_read on public.marketplace_sync_jobs;
create policy marketplace_sync_jobs_read on public.marketplace_sync_jobs
  for select to authenticated using (public.has_org_permission(org_id, 'catalog.read'));
drop policy if exists marketplace_sync_jobs_create on public.marketplace_sync_jobs;
create policy marketplace_sync_jobs_create on public.marketplace_sync_jobs
  for insert to authenticated with check (public.has_org_permission(org_id, 'catalog.write'));

grant select, insert, update, delete on public.marketplace_product_details to authenticated;
grant select, insert, update, delete on public.marketplace_variant_details to authenticated;
grant select, insert on public.marketplace_sync_jobs to authenticated;

comment on table public.marketplace_product_details is
  'Shared channel-specific product content and category schema metadata for Flipkart and Amazon.';
comment on table public.marketplace_variant_details is
  'Marketplace SKU, ASIN/FSN mapping, variation and offer state per sellable product variant.';
comment on column public.marketplace_product_details.product_type_schema is
  'Versioned Amazon Product Type Definitions JSON schema; use it to drive required/conditional fields rather than assuming a fixed universal field list.';
