alter table public.flipkart_channel_settings add column if not exists default_tax_code text;

create unique index if not exists variant_barcodes_org_barcode_uq
  on public.variant_barcodes(org_id, barcode);

create unique index if not exists variant_barcodes_variant_primary_uq
  on public.variant_barcodes(org_id, variant_id)
  where is_primary;

create or replace function public.vjs_assign_variant_barcode()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.variant_barcodes b
    where b.org_id = new.org_id and b.variant_id = new.id and b.is_primary
  ) then
    insert into public.variant_barcodes(org_id, variant_id, barcode, is_primary)
    values (
      new.org_id,
      new.id,
      'VJS' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
      true
    )
    on conflict do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists vjs_assign_variant_barcode_after_insert on public.product_variants;
create trigger vjs_assign_variant_barcode_after_insert
after insert on public.product_variants
for each row execute function public.vjs_assign_variant_barcode();

insert into public.variant_barcodes(org_id, variant_id, barcode, is_primary)
select
  v.org_id,
  v.id,
  'VJS' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
  true
from public.product_variants v
where not exists (
  select 1 from public.variant_barcodes b
  where b.org_id = v.org_id and b.variant_id = v.id and b.is_primary
)
on conflict do nothing;
