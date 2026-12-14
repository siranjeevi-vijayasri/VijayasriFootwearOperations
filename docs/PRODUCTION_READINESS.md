# Production readiness and coordinated catalogue release

## Release boundary

- The Operations app uses the dedicated `VijayasriOperations` Supabase project (`rudytaivapdswntucxry`).
- The customer-facing Vijayasri Footwear catalogue continues using its existing separate Supabase project and Storage bucket.
- No existing product catalogue rows have been migrated, deleted or rewritten as part of this release.
- Never copy the Operations service-role key into browser code or Git.
- Keep the customer-facing catalogue and Operations POS go-live decisions separate.

## Live Operations database migration history

The dedicated Operations Supabase project currently reports these applied migrations:

1. `20261121171100 grant_authenticated_read_org_memberships_and_organizations`
2. `20261121173915 grant_authenticated_select_public_tables`
3. `20261121175926 product_edit_and_image_metadata`
4. `20261121180922 add_product_model_number`
5. `20261121180935 support_model_number_in_product_rpcs`
6. `20261121183308 pos_cash_tender_and_gst_invoice`
7. `20261213094743 add_flipkart_listing_readiness`
8. `20261213094748 add_flipkart_channel_configuration`
9. `20261213111505 dual_marketplace_product_attributes`
10. `20261213112853 flipkart_seller_listing_fields`
11. `20261213113423 defer_amazon_channel_writes`
12. `20261213113613 persist_footwear_attributes`

The marketplace migrations add reusable product/variant metadata, Flipkart-specific seller location, package, shipping fee and brand approval fields, the `create_product_with_flipkart_details` RPC, and persistence for detailed footwear descriptors in `products.attributes.footwear_attributes`. The latest migration restricts authenticated marketplace writes and sync jobs to `flipkart` and revokes access to the generic dual-channel creation RPC. Amazon-specific metadata columns remain dormant for a later release. These migrations are additive and do not migrate/delete existing products.

Do not apply the older `20261213_marketplace_product_attributes.sql` draft: it targets a different schema generation (`staff_profiles` / `ops_has_role`) and is not the schema currently used by the live Operations project.

## Product catalogue and Flipkart readiness

- [x] Product entry supports one product model with multiple unique size/colour seller SKUs.
- [x] Product entry captures model/style, footwear descriptors, HSN, GST rate, exact Flipkart tax code, country of origin ISO-2 code, manufacturer/packer/importer labels, package dimensions/weight, fulfilment profile, dispatch SLA, shipping provider, procurement type, local/zonal/national shipping fees, seller location ID, images and category attributes.
- [x] FSN and existing listing ID can be mapped per sellable SKU.
- [x] Marketplace navigation and per-SKU listing status view are wired into Operations.
- [x] Per-SKU “List on Flipkart” submits an INACTIVE offer with zero initial inventory; it requires an existing FSN, seller location, tax/address-label data and approved LOA for Walkaroo/Bata.
- [x] ExcelJS-based .xlsx template, upload validation, row preview, and explicit import confirmation are implemented.
- [x] New models with multiple size/colour variants and updates to existing SKUs are supported by the bulk import. Existing SKU stock changes go through an idempotent, permission-checked stock-ledger RPC.
- [ ] Apply `20261216_bulk_excel_stock_adjustment_rpc.sql` to the dedicated Operations Supabase project before using Excel imports that change stock.
- [ ] Verify the Excel import RPC and stock ledger adjustment against the live Operations schema before production use.
- [x] Walkaroo and Bata are marked as requiring brand LOA approval; their records can be saved while approval is pending.
- [x] Other brands use purchase-invoice proof and do not require the LOA gate.
- [x] The Flipkart Edge Function checks organization membership and catalogue-write permission, writes organization-scoped sync audit records, and blocks create/update listing actions for Walkaroo/Bata until stored approval status is `approved`.
- [x] Deploy `supabase/functions/flipkart-marketplace` to the Operations project with JWT verification enabled.
- [ ] Configure `FLIPKART_APP_ID`, `FLIPKART_APP_SECRET` and `OPS_ALLOWED_ORIGIN` as Supabase Edge Function secrets.
- [ ] Confirm Seller API access and run a connection test.
- [ ] Retrieve the seller location ID from the Flipkart Onboarding API and store it in product listing details.
- [ ] Confirm Walkaroo and Bata LOA approvals in Seller Hub; save each approval request ID and proof reference.
- [ ] Match an existing catalogue FSN to every size/colour SKU. If a catalogue product does not exist, create/request it through Seller Hub first; the listing API cannot create the catalogue FSN.
- [ ] Complete category-specific Seller Hub attributes, HSN/tax code, manufacturer/packer/importer label data, package and fulfilment fields.
- [ ] Read one existing seller SKU, test one price update and one inventory update, then create one inactive listing for an approved brand.
- [ ] Review per-SKU API statuses/errors before any bulk operations (maximum 10 SKUs per create/update listing request).

Amazon is explicitly deferred. No Amazon product-entry fields or SP-API operations are exposed in this release. The reusable database metadata tables contain generic channel columns, but the application writes only the `flipkart` channel. Do not configure Amazon credentials or attempt Amazon listing operations in this release.

## Operations app status

- [x] Supabase browser client and email/password sign-in path added.
- [x] Organization membership resolution added.
- [x] Product and variant reads connected to the dedicated Operations database.
- [x] Product creation connected to the atomic Flipkart product RPC.
- [ ] Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the Netlify site environment before using the shared product catalogue.
- [ ] Build and functionally validate authentication, product creation, variant mapping, stock aggregation, RLS, brand approval persistence, XLSX parsing and bulk import.
- [ ] Implement Operations image Storage uploads and image gallery management.
- [ ] Connect suppliers, purchases, receipts, POS sales, customers, returns, staff, stock adjustments and reports to database tables/RPCs.
- [ ] Implement invoice/PDF generation, GST configuration/numbering, payment settlement/refunds and supplier reconciliation.
- [ ] Implement shared available-stock calculation that deducts POS and marketplace reservations before any automatic inventory sync.
- [ ] Add backup/restore and operational monitoring.

The product catalogue can use the Supabase path when its public environment variables are configured. The other Operations modules still use browser-local demo state. Do not use them for live shop transactions yet.

## Go-live gates

Do not use the Operations app for live shop billing or stock transactions until:
1. Authentication and organization access are confirmed.
2. Product creation and retrieval have been built and functionally verified.
3. RLS is verified for owner, manager, inventory and cashier roles.
4. POS, purchases, returns and stock movements are database-backed and transaction-safe.
5. Invoice/PDF and GST workflows are validated.
6. Backup and rollback are confirmed.

Do not enable live Flipkart listing or inventory sync until the separate Flipkart checklist above is complete. Do not activate listings for brands with pending or rejected approval.

## Deployment notes

- The Operations app is Next.js and requires a compatible Next.js host/runtime. Configure the host's supported Next.js deployment adapter/runtime.
- The customer-facing catalogue remains on its existing hosting pipeline; changes to Operations do not deploy or modify the public catalogue.
- No build, lint or functional tests were run for this feature update. Apply the new stock RPC migration and run build/typecheck plus authenticated import/listing tests before deployment. Keep production marketplace actions disabled until Flipkart credentials and seller location are configured.
