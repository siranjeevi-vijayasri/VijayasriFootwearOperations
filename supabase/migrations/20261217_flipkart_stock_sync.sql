-- Persist stock changes made from the Operations UI through the immutable stock movement ledger.
-- The existing stock movement trigger updates inventory_balances atomically.
create or replace function public.ops_record_stock_movement(
  p_org_id uuid,
  p_variant_id uuid,
  p_quantity_delta integer,
  p_movement_type text,
  p_reason text,
  p_idempotency_key text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null or not public.has_org_permission(p_org_id, 'catalog.write') then
    raise exception 'Not authorised to record stock movements for this organisation' using errcode = '42501';
  end if;
  if p_quantity_delta = 0
    or p_movement_type not in ('purchase_receipt','sale','adjustment')
    or length(trim(coalesce(p_reason,''))) = 0
    or length(trim(coalesce(p_idempotency_key,''))) < 12 then
    raise exception 'A non-zero quantity, supported movement type, reason and idempotency key are required';
  end if;
  if (p_movement_type = 'purchase_receipt' and p_quantity_delta < 0)
    or (p_movement_type = 'sale' and p_quantity_delta > 0) then
    raise exception 'Movement quantity sign does not match movement type';
  end if;
  if not exists (
    select 1 from public.product_variants v
    join public.products p on p.id = v.product_id
    where v.id = p_variant_id and v.active = true and p.org_id = p_org_id
  ) then
    raise exception 'Active product variant not found' using errcode = '23503';
  end if;
  insert into public.stock_movements(
    variant_id, quantity_delta, movement_type, reason, source_type, idempotency_key, actor_id
  ) values (
    p_variant_id, p_quantity_delta, p_movement_type, p_reason, 'operations_ui', p_idempotency_key, auth.uid()
  )
  on conflict (idempotency_key) do nothing
  returning id into v_id;
  if v_id is null then
    select id into v_id from public.stock_movements where idempotency_key = p_idempotency_key;
  end if;
  return v_id;
end;
$$;
revoke all on function public.ops_record_stock_movement(uuid,uuid,integer,text,text,text) from public;
grant execute on function public.ops_record_stock_movement(uuid,uuid,integer,text,text,text) to authenticated;
