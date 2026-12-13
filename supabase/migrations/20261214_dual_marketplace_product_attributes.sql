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


-- Atomic product + channel metadata creation. The existing product RPC owns
-- brand/category/variant/initial-stock creation; this wrapper adds both
-- marketplace records in the same transaction so a partial save is rolled back.
create or replace function public.create_product_with_marketplace_details(
  p_org_id uuid,
  p_product jsonb,
  p_variants jsonb,
  p_marketplace_details jsonb
) returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_product_id uuid;
  v_channel jsonb;
  v_variant jsonb;
  v_marketplace text;
  v_variant_id uuid;
begin
  if auth.uid() is null or not public.has_org_permission(p_org_id, 'catalog.write') then
    raise exception 'Not authorised to create marketplace products' using errcode = '42501';
  end if;
  if jsonb_typeof(coalesce(p_marketplace_details, '[]'::jsonb)) <> 'array' then
    raise exception 'Marketplace details must be an array';
  end if;

  v_product_id := public.create_product_with_variants(p_org_id, p_product, p_variants);

  for v_channel in select value from jsonb_array_elements(coalesce(p_marketplace_details, '[]'::jsonb))
  loop
    v_marketplace := v_channel->>'marketplace';
    if v_marketplace not in ('flipkart','amazon') then
      raise exception 'Unsupported marketplace: %', v_marketplace;
    end if;

    insert into public.marketplace_product_details (
      org_id, product_id, marketplace, product_type, product_type_version,
      product_type_schema, schema_checksum, external_product_id,
      external_product_id_type, asin, item_type_keyword, browse_node_id,
      manufacturer_part_number, model_name, target_gender, age_range_description,
      size_system, size_class, variation_theme, parent_seller_sku, bullet_points,
      search_terms, generic_name, country_of_origin, manufacturer_name,
      manufacturer_address, packer_name, packer_address, importer_name,
      importer_address, brand_authorization_reference, tax_code,
      package_weight_kg, package_length_cm, package_width_cm, package_height_cm,
      fulfillment_channel, fulfillment_profile, dispatch_sla_days,
      shipping_provider, procurement_type, shipping_fee, category_attributes,
      image_urls, readiness_status
    ) values (
      p_org_id, v_product_id, v_marketplace,
      nullif(v_channel->>'product_type',''), nullif(v_channel->>'product_type_version',''),
      coalesce(v_channel->'product_type_schema','{}'::jsonb), nullif(v_channel->>'schema_checksum',''),
      nullif(v_channel->>'external_product_id',''), nullif(v_channel->>'external_product_id_type',''),
      nullif(v_channel->>'asin',''), nullif(v_channel->>'item_type_keyword',''),
      nullif(v_channel->>'browse_node_id',''), nullif(v_channel->>'manufacturer_part_number',''),
      nullif(v_channel->>'model_name',''), nullif(v_channel->>'target_gender',''),
      nullif(v_channel->>'age_range_description',''), nullif(v_channel->>'size_system',''),
      nullif(v_channel->>'size_class',''), nullif(v_channel->>'variation_theme',''),
      nullif(v_channel->>'parent_seller_sku',''),
      case when jsonb_typeof(v_channel->'bullet_points')='array' then v_channel->'bullet_points' else '[]'::jsonb end,
      nullif(v_channel->>'search_terms',''), nullif(v_channel->>'generic_name',''),
      nullif(v_channel->>'country_of_origin',''), nullif(v_channel->>'manufacturer_name',''),
      nullif(v_channel->>'manufacturer_address',''), nullif(v_channel->>'packer_name',''),
      nullif(v_channel->>'packer_address',''), nullif(v_channel->>'importer_name',''),
      nullif(v_channel->>'importer_address',''), nullif(v_channel->>'brand_authorization_reference',''),
      nullif(v_channel->>'tax_code',''), nullif(v_channel->>'package_weight_kg','')::numeric,
      nullif(v_channel->>'package_length_cm','')::numeric,
      nullif(v_channel->>'package_width_cm','')::numeric,
      nullif(v_channel->>'package_height_cm','')::numeric,
      nullif(v_channel->>'fulfillment_channel',''), nullif(v_channel->>'fulfillment_profile',''),
      nullif(v_channel->>'dispatch_sla_days','')::integer,
      nullif(v_channel->>'shipping_provider',''), nullif(v_channel->>'procurement_type',''),
      nullif(v_channel->>'shipping_fee','')::numeric,
      case when jsonb_typeof(v_channel->'category_attributes')='object' then v_channel->'category_attributes' else '{}'::jsonb end,
      case when jsonb_typeof(v_channel->'image_urls')='array' then v_channel->'image_urls' else '[]'::jsonb end,
      'incomplete'
    );

    for v_variant in select value from jsonb_array_elements(coalesce(v_channel->'variants','[]'::jsonb))
    loop
      select id into v_variant_id from public.product_variants
      where org_id=p_org_id and product_id=v_product_id and sku=nullif(v_variant->>'seller_sku','');
      if v_variant_id is null then
        raise exception 'Marketplace SKU % does not match a newly created product variant', v_variant->>'seller_sku';
      end if;
      insert into public.marketplace_variant_details (
        org_id, product_id, variant_id, marketplace, seller_sku, asin,
        external_product_id, external_product_id_type, parent_seller_sku,
        variation_theme, color_name, size_label, size_map, offer_price,
        list_price, fulfillment_channel, listing_status
      ) values (
        p_org_id, v_product_id, v_variant_id, v_marketplace,
        v_variant->>'seller_sku', nullif(v_variant->>'asin',''),
        nullif(v_variant->>'external_product_id',''),
        nullif(v_variant->>'external_product_id_type',''),
        nullif(v_variant->>'parent_seller_sku',''),
        nullif(v_variant->>'variation_theme',''),
        nullif(v_variant->>'color_name',''), nullif(v_variant->>'size_label',''),
        nullif(v_variant->>'size_map',''), nullif(v_variant->>'offer_price','')::numeric,
        nullif(v_variant->>'list_price','')::numeric,
        nullif(v_variant->>'fulfillment_channel',''), 'unmapped'
      );
      v_variant_id := null;
    end loop;
  end loop;

  return v_product_id;
end;
$function$;

revoke all on function public.create_product_with_marketplace_details(uuid,jsonb,jsonb,jsonb) from public;
grant execute on function public.create_product_with_marketplace_details(uuid,jsonb,jsonb,jsonb) to authenticated;
