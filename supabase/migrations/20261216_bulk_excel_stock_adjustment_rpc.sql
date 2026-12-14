-- Secure, idempotent stock adjustment entry point for the approved Excel import workflow.
-- The stock_movements trigger remains the only writer to derived inventory balances.
create or replace function public.ops_bulk_adjust_stock(
  p_org_id uuid,
  p_variant_id uuid,
  p_quantity_delta integer,
  p_idempotency_key text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_movement_id uuid;
begin
  if auth.uid() is null or not public.has_org_permission(p_org_id, 'catalog.write') then
    raise exception 'Not authorised to adjust inventory for this organisation' using errcode = '42501';
  end if;
  if p_quantity_delta = 0 or p_idempotency_key is null or length(trim(p_idempotency_key)) < 12 then
    raise exception 'A non-zero quantity delta and unique idempotency key are required';
  end if;
  if not exists (
    select 1
    from public.product_variants v
    join public.products p on p.id = v.product_id
    where v.id = p_variant_id and p.org_id = p_org_id
  ) then
    raise exception 'Variant does not belong to this organisation' using errcode = '42501';
  end if;

  insert into public.stock_movements(
    variant_id, quantity_delta, movement_type, reason, source_type, idempotency_key, actor_id
  ) values (
    p_variant_id, p_quantity_delta, 'adjustment', 'Bulk Excel inventory import', 'bulk_import',
    p_idempotency_key, auth.uid()
  )
  on conflict (idempotency_key) do nothing
  returning id into v_movement_id;

  return v_movement_id;
end;
$$;

revoke all on function public.ops_bulk_adjust_stock(uuid,uuid,integer,text) from public;
grant execute on function public.ops_bulk_adjust_stock(uuid,uuid,integer,text) to authenticated;
