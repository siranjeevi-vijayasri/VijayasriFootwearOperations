# Production readiness and coordinated catalogue release

## Release boundary

- The Operations app uses a dedicated Supabase project.
- The customer catalogue keeps its current Supabase project and Storage bucket until a separately tested migration is approved.
- Never copy the Operations service-role key into browser code or Git.
- The catalogue maintenance switch is controlled in the catalogue repository's deployment branch. Deploying that branch is what actually puts the customer site into maintenance; creating a Git branch alone does not change production.
- Keep VJSManage accessible to the owner while the customer-facing catalogue is in maintenance.

## Product and image model

- One product model contains one or more colour/size SKU variants.
- Each sellable size + colour combination has a unique SKU.
- Model images and colour-specific image galleries are stored as separate image records; colour galleries are shared across all size SKUs of that colour.
- Images support both Storage uploads and externally hosted HTTPS URLs.
- Each gallery has a primary image, ordering and alt text.
- The public catalogue groups by brand + model and renders colour swatches; selecting a swatch changes the gallery and available-size list.
- Legacy catalogue rows continue to render while variant data is populated gradually.

## Operations database migrations

Apply these files in order to the dedicated Operations Supabase project only:

1. `supabase/migrations/20261121_operations_core.sql`
2. `supabase/migrations/20261122_operations_transactions_audit.sql`
3. `supabase/migrations/20261123_sales_returns_role_rls.sql`
4. `supabase/migrations/20261124_immutable_ledger_permissions.sql`
5. `supabase/migrations/20261210_flipkart_marketplace.sql`
6. `supabase/migrations/20261213_marketplace_product_attributes.sql`

These migrations establish the relational product/colour/SKU/image model, inventory balances and ledger, idempotent reservations, purchase receipt, POS sale, customer return request/approval, staff profiles, role-aware RLS, audit events, image Storage and private invoice/document Storage.

The migrations do not migrate live catalogue records and do not connect the two Supabase projects. The Operations schema keeps colour options separate from size SKUs so one gallery can be reused across every size of the same colour. Back up the target project and review the SQL in a staging project before applying it to production.

## Flipkart marketplace integration

- [x] Confirm the dedicated Operations Supabase project is active.
- [ ] Review and apply `20261214_dual_marketplace_product_attributes.sql` against the current live schema.
- [ ] Complete the app's Supabase Auth/session integration and use the atomic product RPC for product + marketplace metadata creation.
- [ ] Deploy the Flipkart adapter with JWT verification enabled and configure its credentials as Edge Function secrets.
- [ ] Complete Amazon SP-API developer registration, seller authorisation, Product Listing role approval and LWA/AWS signing configuration.
- [ ] Fetch Amazon.in Product Type Definitions for each selected footwear product type; persist the schema version/checksum and validate required/conditional attributes.
- [ ] Confirm seller account API access, Flipkart FSNs/location ID and Amazon ASIN/GTIN exemption/product identifiers.
- [ ] Validate one SKU read, one price update, one stock update and one inactive test listing per channel before bulk operations.
- [ ] Implement shared available-stock calculation and marketplace order reservations before enabling automatic inventory sync.

## Still required before live shop transactions

- [ ] Configure the two public Supabase environment variables in Netlify and confirm the authenticated Operations login works.
- [ ] Build and functionally validate the new product creation/read path, organisation membership resolution, stock aggregation and marketplace metadata persistence.
- [ ] Verify RLS with owner, manager, inventory and cashier roles and confirm anonymous access is denied.
- [ ] Keep suppliers, purchases, receipts, POS sales, customers, staff, stock adjustments and reports disabled for real transactions until those modules are connected to their database RPCs.
- [x] Expand product entry with shared footwear details, size/colour SKU rows, HSN/GST, manufacturer/packer/importer data, packaging, fulfilment, Flipkart fields and Amazon product-type, identifier, variation, bullet-point, search-term and category-attribute fields.
- [x] Connect product creation and product/variant reads to the dedicated Operations Supabase schema. Category-specific Amazon/Flipkart required-field validation still needs the live marketplace schemas.
- [ ] Implement Storage uploads in the Operations product-image library, multi-file previews, URL entries, primary image, ordering, removal and variant association.
- [ ] Connect supplier, purchase, receipt, POS, customer, return, staff and report screens to the database RPCs and tables.
- [ ] Add invoice/PDF generation, GST configuration and numbering, payment settlement/refunds and supplier reconciliation.
- [ ] Add backup/restore and operational monitoring.
- [ ] Add an authenticated, retryable catalogue sync worker using the Operations integration outbox. Do not let the public browser write into Operations tables.
- [ ] Migrate catalogue products/images with a mapping report and duplicate/missing-image checks.
- [ ] Test stock sync, size availability, colour image selection, cart and WhatsApp enquiry end to end.
- [ ] Complete server-side Amazon SP-API and Flipkart adapters only after seller API access and approval; the product-entry fields and metadata schema do not themselves publish listings.
- [ ] Run security review, accessibility/mobile checks, load checks and full regression tests.

## Go-live gates

Do not disable maintenance mode or accept real inventory/POS transactions until:

1. Operations authentication and database-backed screens are complete.
2. RLS and transaction/concurrency tests pass.
3. Image upload and URL galleries pass on desktop and mobile.
4. Catalogue migration counts reconcile with source counts.
5. Colour selection switches to the correct image set and sizes.
6. Cart preserves model, colour and size.
7. Existing catalogue search, filters, image zoom, WhatsApp enquiry, cart, theme and VJSManage sign-in pass regression.
8. A rollback plan and verified backup exist.

## Deployment notes

- The Operations app is Next.js and needs a compatible Next.js host/runtime. Do not assume a static Cloudflare Pages upload is sufficient; configure the host's supported Next.js deployment adapter/runtime.
- The catalogue is static HTML/JavaScript and can be deployed through its existing static-site hosting pipeline.
- The maintenance flag is enabled on the catalogue feature branch for a planned maintenance deployment. It is not live until that branch is deployed to the active production host.
