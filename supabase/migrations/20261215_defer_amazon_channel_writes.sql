-- Keep the current release strictly Flipkart-only.
-- Generic Amazon columns remain dormant for a later release, but authenticated
-- Operations users cannot create or mutate Amazon channel rows in this release.

drop policy if exists marketplace_product_details_write on public.marketplace_product_details;
create policy marketplace_product_details_write on public.marketplace_product_details
  for all to authenticated
  using (marketplace='flipkart' and public.has_org_permission(org_id,'catalog.write'))
  with check (marketplace='flipkart' and public.has_org_permission(org_id,'catalog.write'));

drop policy if exists marketplace_variant_details_write on public.marketplace_variant_details;
create policy marketplace_variant_details_write on public.marketplace_variant_details
  for all to authenticated
  using (marketplace='flipkart' and public.has_org_permission(org_id,'catalog.write'))
  with check (marketplace='flipkart' and public.has_org_permission(org_id,'catalog.write'));

drop policy if exists marketplace_sync_jobs_create on public.marketplace_sync_jobs;
create policy marketplace_sync_jobs_create on public.marketplace_sync_jobs
  for insert to authenticated
  with check (marketplace='flipkart' and public.has_org_permission(org_id,'catalog.write'));

revoke all on function public.create_product_with_marketplace_details(uuid,jsonb,jsonb,jsonb) from authenticated;
