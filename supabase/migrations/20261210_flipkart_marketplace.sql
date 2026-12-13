-- Flipkart marketplace mappings and audit trail.
-- Apply ONLY to the dedicated VijayasriOperations Supabase project,
-- after the four base Operations migrations listed in docs/PRODUCTION_READINESS.md.

create table if not exists public.marketplace_listing_mappings (
  id uuid primary key default gen_random_uuid(),
  marketplace text not null default 'flipkart' check (marketplace = 'flipkart'),
  product_id uuid not null references public.products(id) on delete restrict,
  variant_id uuid not null references public.product_variants(id) on delete restrict,
  seller_sku text not null,
  flipkart_product_id text not null,
  flipkart_listing_id text,
  listing_status text not null default 'UNMAPPED'
    check (listing_status in ('UNMAPPED','ACTIVE','INACTIVE','PENDING','ERROR')),
  last_sync_status text,
  last_sync_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (marketplace, seller_sku),
  unique (marketplace, variant_id)
);

create index if not exists marketplace_listing_mappings_product_idx
  on public.marketplace_listing_mappings(product_id);
create index if not exists marketplace_listing_mappings_status_idx
  on public.marketplace_listing_mappings(listing_status, last_sync_at desc);

create table if not exists public.marketplace_sync_jobs (
  id uuid primary key default gen_random_uuid(),
  marketplace text not null default 'flipkart' check (marketplace = 'flipkart'),
  action text not null check (action in ('connection_test','create_listing','update_listing','update_price','update_inventory','get_listings','search_listings')),
  status text not null default 'queued' check (status in ('queued','success','partial','failed')),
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

create index if not exists marketplace_sync_jobs_created_idx
  on public.marketplace_sync_jobs(created_at desc);
create index if not exists marketplace_sync_jobs_status_idx
  on public.marketplace_sync_jobs(status, created_at desc);

alter table public.marketplace_listing_mappings enable row level security;
alter table public.marketplace_sync_jobs enable row level security;

create policy "Marketplace managers can read listing mappings"
  on public.marketplace_listing_mappings for select to authenticated
  using (public.ops_has_role(array['owner','admin','manager']));
create policy "Marketplace managers can manage listing mappings"
  on public.marketplace_listing_mappings for all to authenticated
  using (public.ops_has_role(array['owner','admin','manager']))
  with check (public.ops_has_role(array['owner','admin','manager']));

create policy "Marketplace managers can read sync jobs"
  on public.marketplace_sync_jobs for select to authenticated
  using (public.ops_has_role(array['owner','admin','manager']));
create policy "Marketplace managers can create sync jobs"
  on public.marketplace_sync_jobs for insert to authenticated
  with check (public.ops_has_role(array['owner','admin','manager']));
