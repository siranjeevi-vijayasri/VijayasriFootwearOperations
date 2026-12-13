# Vijayasri Footwear Operations

A dedicated operations workspace for Vijayasri Footwear, separate from the existing public catalogue.

## Current build
- Dashboard with calculated local demo metrics
- Product/SKU catalogue with multiple size/colour variant entry
- Shared footwear product fields for Flipkart and Amazon: HSN/GST, manufacturer/packer/importer details, package dimensions, fulfilment and image URLs
- Amazon product-type, ASIN/GTIN, browse-node, variation, bullet-point, search-term and schema-driven category attributes
- Marketplace readiness workspace and organization-scoped metadata migration
- Supplier directory
- Purchase recording and goods-receipt stock updates
- Inventory overview, adjustments and movement ledger
- POS sales with stock checks, payment method and operator-entered GST rate
- Customer directory
- Staff directory with role labels
- CSV exports for products, sales, purchases and stock ledger

## Local run
Requirements: Node.js 20.9+ and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Data is saved in this browser's local storage for demonstration and local testing.

## Important limitations
This is a local prototype, not production-ready accounting or multi-user inventory software. The product-entry UI is still browser-local at this stage. The dedicated VijayasriOperations Supabase project is active, and the new organization-scoped dual-marketplace migration prepares the compatible database model, but the migration and application-level product persistence/auth wiring are not yet complete. Data does not sync between devices or users. Authentication, enforced roles, database row-level security, server-side validation, atomic concurrent stock operations, tax invoice/PDF generation, refunds, supplier payment reconciliation and marketplace integrations require the dedicated operations Supabase project and further implementation. Do not enter real customer or financial data in this demo.

The existing public catalogue repository and its Supabase project must remain unchanged. Never commit credentials or secrets.


## Marketplace product metadata

Amazon listing requirements are product-type and marketplace specific. Use Amazon's Product Type Definitions API to retrieve the current Amazon.in JSON Schema and validate required and conditional attributes; do not assume a fixed universal footwear template. The current form captures common fields and a flexible category-attributes JSON payload but does not submit listings. See [docs/AMAZON_SP_API.md](docs/AMAZON_SP_API.md) and [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md).

## Production release
See [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md) for the coordinated catalogue maintenance, database migration order, role/security requirements, model/colour image model, integration plan and explicit go-live gates. The current Next.js UI remains a localStorage prototype; do not use it for live shop transactions until the checklist is complete.
