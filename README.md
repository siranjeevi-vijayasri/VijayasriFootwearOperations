# Vijayasri Footwear Operations

A dedicated operations workspace for Vijayasri Footwear, separate from the existing public catalogue.

## Current build
- Dashboard with calculated local demo metrics
- Product/SKU catalogue with multiple size/colour variant entry
- Flipkart-ready footwear product fields: HSN/GST, manufacturer/packer/importer labels, package dimensions, fulfilment, shipping fees, seller location, images and category attributes
- Per-size/colour seller SKU with FSN and seller listing ID mapping
- Brand approval tracking with Walkaroo/Bata LOA gate and invoice proof for other brands
- Flipkart Seller API v3 adapter and organization-scoped sync audit
- Supplier directory
- Purchase recording and goods-receipt stock updates
- Inventory overview, adjustments and movement ledger
- POS sales with stock checks, payment method and operator-entered GST rate
- Customer directory
- Staff directory with role labels
- Flipkart listings view with per-SKU inactive listing submission and sync status
- Excel (.xlsx) template, upload validation, preview and confirmed bulk import for new models and existing SKUs
- CSV exports for products, sales, purchases and stock ledger

## Local run
Requirements: Node.js 20.9+ and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without Supabase environment variables, the app runs in local demo mode. To use the shared product catalogue, copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from the dedicated VijayasriOperations project. Netlify requires the same variables in its site environment settings.

## Important limitations
This is a local prototype, not production-ready accounting or multi-user inventory software. The product catalogue now has an authenticated Supabase path: when the two public environment variables are configured, the app signs in with Supabase Auth, loads the organisation's products/variants/available stock, and creates products plus Flipkart metadata through an atomic RPC. The Flipkart seller-fields migration has been applied to the dedicated VijayasriOperations project. The other Operations modules (sales, purchases, suppliers, customer records, adjustments and reports) are still local-only; do not use them for live transactions yet. The latest Flipkart listings and XLSX bulk-import changes have not yet been built or functionally tested. Apply the new stock-adjustment RPC migration before importing stock changes. Data does not sync between devices or users. Database-backed POS, purchases, suppliers, customer records, stock adjustments, invoice/PDF generation, refunds, supplier reconciliation and live marketplace API calls still require further implementation. RLS and product creation are enforced by the Operations database; no service-role key is used in the browser. Do not enter real customer or financial data in this demo.

The existing public catalogue repository and its Supabase project must remain unchanged. Never commit credentials or secrets.


## Flipkart integration

The product form and server adapter are scoped to Flipkart Seller API v3. Seller listings require an existing Flipkart catalogue FSN; new catalogue products must first be created/requested through Seller Hub. Walkaroo and Bata listing actions remain blocked until their brand LOA approvals are confirmed. Amazon is deferred and is not exposed in this release. See [docs/FLIPKART_INTEGRATION.md](docs/FLIPKART_INTEGRATION.md) and [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md).

## Production release
See [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md) for the coordinated catalogue maintenance, database migration order, role/security requirements, model/colour image model, integration plan and explicit go-live gates. The product catalogue has a Supabase-backed path when environment variables are configured. Other Operations modules remain local-only; do not use the app for live shop transactions until the checklist is complete.
