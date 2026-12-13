-- Flipkart-specific seller listing fields for Vijayasri Operations.
-- Additive only. Amazon is deliberately not activated by this release.

alter table public.marketplace_product_details
  add column if not exists flipkart_location_id text,
  add column if not exists flipkart_location_status text not null default 'ENABLED'
    check (flipkart_location_status in ('ENABLED','DISABLED')),
  add column if not exists flipkart_package_name text,
  add column if not exists flipkart_package_description text,
  add column if not exists flipkart_package_fragile boolean,
  add column if not exists flipkart_shipping_fee_local numeric(12,2) check (flipkart_shipping_fee_local is null or flipkart_shipping_fee_local >= 0),
  add column if not exists flipkart_shipping_fee_zonal numeric(12,2) check (flipkart_shipping_fee_zonal is null or flipkart_shipping_fee_zonal >= 0),
  add column if not exists flipkart_shipping_fee_national numeric(12,2) check (flipkart_shipping_fee_national is null or flipkart_shipping_fee_national >= 0),
  add column if not exists brand_approval_required boolean not null default false,
  add column if not exists brand_approval_status text not null default 'not_required'
    check (brand_approval_status in ('not_required','pending','approved','rejected')),
  add column if not exists brand_approval_request_id text,
  add column if not exists brand_proof_type text
    check (brand_proof_type is null or brand_proof_type in ('brand_authorization_letter','purchase_invoice','not_required')),
  add column if not exists brand_proof_reference text;

alter table public.marketplace_variant_details
  add column if not exists flipkart_listing_id text;

create index if not exists marketplace_product_details_flipkart_brand_status_idx
  on public.marketplace_product_details(org_id, marketplace, brand_approval_status)
  where marketplace='flipkart';

create or replace function public.create_product_with_flipkart_details(
  p_org_id uuid,
  p_product jsonb,
  p_variants jsonb,
  p_flipkart_details jsonb
) returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_product_id uuid;
  v_variant jsonb;
  v_variant_id uuid;
  v_sku text;
  v_brand text;
  v_approval_required boolean;
  v_approval_status text;
  v_proof_type text;
begin
  if auth.uid() is null or not public.has_org_permission(p_org_id, 'catalog.write') then
    raise exception 'Not authorised to create Flipkart product data' using errcode = '42501';
  end if;
  if p_flipkart_details is null or jsonb_typeof(p_flipkart_details) <> 'object' then
    raise exception 'Flipkart listing details must be a JSON object';
  end if;

  v_brand := lower(trim(coalesce(p_product->>'brand','')));
  v_approval_required := coalesce((p_flipkart_details->>'brand_approval_required')::boolean, v_brand in ('walkaroo','bata'));
  v_approval_status := coalesce(nullif(p_flipkart_details->>'brand_approval_status',''),
    case when v_approval_required then 'pending' else 'not_required' end);
  v_proof_type := coalesce(nullif(p_flipkart_details->>'brand_proof_type',''),
    case when v_approval_required then 'brand_authorization_letter' else 'purchase_invoice' end);

  if v_approval_required and v_approval_status not in ('pending','approved','rejected') then
    raise exception 'Walkaroo/Bata brand approval must be pending, approved or rejected';
  end if;
  if not v_approval_required and v_approval_status <> 'not_required' then
    raise exception 'Brand approval status must be not_required when LOA approval is not required';
  end if;

  v_product_id := public.create_product_with_variants(p_org_id, p_product, p_variants);

  insert into public.marketplace_product_details (
    org_id, product_id, marketplace, external_product_id, tax_code,
    generic_name, country_of_origin, manufacturer_name, manufacturer_address,
    packer_name, packer_address, importer_name, importer_address,
    brand_authorization_reference, package_weight_kg, package_length_cm,
    package_width_cm, package_height_cm, fulfillment_profile,
    dispatch_sla_days, shipping_provider, procurement_type, shipping_fee,
    category_attributes, image_urls, readiness_status,
    flipkart_location_id, flipkart_location_status, flipkart_package_name,
    flipkart_package_description, flipkart_package_fragile,
    flipkart_shipping_fee_local, flipkart_shipping_fee_zonal,
    flipkart_shipping_fee_national, brand_approval_required,
    brand_approval_status, brand_approval_request_id, brand_proof_type,
    brand_proof_reference
  ) values (
    p_org_id, v_product_id, 'flipkart',
    nullif(p_flipkart_details->>'flipkart_product_id',''),
    nullif(p_flipkart_details->>'tax_code',''),
    nullif(p_flipkart_details->>'generic_name',''),
    coalesce(nullif(p_flipkart_details->>'country_of_origin',''),'India'),
    nullif(p_flipkart_details->>'manufacturer_name',''),
    nullif(p_flipkart_details->>'manufacturer_address',''),
    nullif(p_flipkart_details->>'packer_name',''),
    nullif(p_flipkart_details->>'packer_address',''),
    nullif(p_flipkart_details->>'importer_name',''),
    nullif(p_flipkart_details->>'importer_address',''),
    nullif(p_flipkart_details->>'brand_authorization_reference',''),
    nullif(p_flipkart_details->>'package_weight_kg','')::numeric,
    nullif(p_flipkart_details->>'package_length_cm','')::numeric,
    nullif(p_flipkart_details->>'package_width_cm','')::numeric,
    nullif(p_flipkart_details->>'package_height_cm','')::numeric,
    nullif(p_flipkart_details->>'fulfillment_profile',''),
    nullif(p_flipkart_details->>'dispatch_sla_days','')::integer,
    nullif(p_flipkart_details->>'shipping_provider',''),
    nullif(p_flipkart_details->>'procurement_type',''),
    nullif(p_flipkart_details->>'shipping_fee','')::numeric,
    case when jsonb_typeof(p_flipkart_details->'category_attributes')='object' then p_flipkart_details->'category_attributes' else '{}'::jsonb end,
    case when jsonb_typeof(p_flipkart_details->'image_urls')='array' then p_flipkart_details->'image_urls' else '[]'::jsonb end,
    case when v_approval_required and v_approval_status <> 'approved' then 'incomplete' else 'ready_for_catalog' end,
    nullif(p_flipkart_details->>'location_id',''),
    coalesce(nullif(p_flipkart_details->>'location_status',''),'ENABLED'),
    coalesce(nullif(p_flipkart_details->>'package_name',''),'DEFAULT'),
    nullif(p_flipkart_details->>'package_description',''),
    nullif(p_flipkart_details->>'package_fragile','')::boolean,
    nullif(p_flipkart_details->>'shipping_fee_local','')::numeric,
    nullif(p_flipkart_details->>'shipping_fee_zonal','')::numeric,
    nullif(p_flipkart_details->>'shipping_fee_national','')::numeric,
    v_approval_required, v_approval_status,
    nullif(p_flipkart_details->>'brand_approval_request_id',''),
    v_proof_type, nullif(p_flipkart_details->>'brand_proof_reference','')
  );

  for v_variant in select value from jsonb_array_elements(p_variants)
  loop
    v_sku := nullif(trim(v_variant->>'sku'),'');
    select id into v_variant_id from public.product_variants
      where org_id=p_org_id and product_id=v_product_id and sku=v_sku;
    if v_variant_id is null then
      raise exception 'Could not resolve created Flipkart SKU %', v_sku;
    end if;
    insert into public.marketplace_variant_details (
      org_id, product_id, variant_id, marketplace, seller_sku,
      external_product_id, color_name, size_label, offer_price,
      list_price, listing_status, flipkart_listing_id
    ) values (
      p_org_id, v_product_id, v_variant_id, 'flipkart', v_sku,
      nullif(v_variant->>'flipkart_product_id',''),
      nullif(v_variant->>'color_name',''), nullif(v_variant->>'size_label',''),
      nullif(v_variant->>'selling_price','')::numeric,
      nullif(v_variant->>'mrp','')::numeric,
      'unmapped', nullif(v_variant->>'flipkart_listing_id','')
    );
  end loop;

  return v_product_id;
end;
$function$;

revoke all on function public.create_product_with_flipkart_details(uuid,jsonb,jsonb,jsonb) from public;
grant execute on function public.create_product_with_flipkart_details(uuid,jsonb,jsonb,jsonb) to authenticated;
