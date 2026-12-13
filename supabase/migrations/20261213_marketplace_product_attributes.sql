-- Marketplace-ready product and variant attributes for Flipkart now and Amazon later.
-- Apply only to the dedicated VijayasriOperations Supabase project, after
-- 20261210_flipkart_marketplace.sql and the four Operations base migrations.

alter table public.product_variants
  add column if not exists barcode text,
  add column if not exists hsn_code text,
  add column if not exists gst_rate numeric(5,2) not null default 0,
  add column if not exists marketplace_attributes jsonb not null default '{}'::jsonb;

create unique index if not exists product_variants_barcode_unique
  on public.product_variants(barcode)
  where barcode is not null and btrim(barcode) <> '';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.product_variants'::regclass
      and conname = 'product_variants_gst_rate_range_check'
  ) then
    alter table public.product_variants
      add constraint product_variants_gst_rate_range_check
      check (gst_rate >= 0 and gst_rate <= 100);
  end if;
end $$;

create table if not exists public.marketplace_product_details (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  marketplace text not null check (marketplace in ('flipkart','amazon')),
  vertical text,
  generic_name text,
  long_description text,
  country_of_origin text,
  manufacturer_name text,
  manufacturer_address text,
  packer_name text,
  packer_address text,
  importer_name text,
  importer_address text,
  brand_approval_status text not null default 'unknown'
    check (brand_approval_status in ('unknown','pending','approved','rejected')),
  brand_approval_reference text,
  tax_code text,
  package_weight_kg numeric(10,3) check (package_weight_kg is null or package_weight_kg > 0),
  package_length_cm numeric(10,2) check (package_length_cm is null or package_length_cm > 0),
  package_width_cm numeric(10,2) check (package_width_cm is null or package_width_cm > 0),
  package_height_cm numeric(10,2) check (package_height_cm is null or package_height_cm > 0),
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
  unique(product_id, marketplace)
);

create index if not exists marketplace_product_details_marketplace_status_idx
  on public.marketplace_product_details(marketplace, readiness_status);
create index if not exists marketplace_product_details_product_idx
  on public.marketplace_product_details(product_id);

alter table public.marketplace_product_details enable row level security;

drop policy if exists "Marketplace managers can read product details" on public.marketplace_product_details;
create policy "Marketplace managers can read product details"
  on public.marketplace_product_details for select to authenticated
  using (public.ops_has_role(array['owner','admin','manager']));

drop policy if exists "Marketplace managers can manage product details" on public.marketplace_product_details;
create policy "Marketplace managers can manage product details"
  on public.marketplace_product_details for all to authenticated
  using (public.ops_has_role(array['owner','admin','manager']))
  with check (public.ops_has_role(array['owner','admin','manager']));

grant select, insert, update, delete on public.marketplace_product_details to authenticated;

comment on table public.marketplace_product_details is
  'Channel-specific product catalogue, compliance, package and category attributes. One row per product model and marketplace.';
comment on column public.product_variants.marketplace_attributes is
  'Variant-level channel attributes such as marketplace size labels, size-chart values, colour identifiers and barcode metadata.';
