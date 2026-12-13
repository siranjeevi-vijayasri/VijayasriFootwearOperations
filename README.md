# Vijayasri Footwear Operations

A dedicated operations workspace for Vijayasri Footwear, separate from the existing public catalogue.

## Current build
- Dashboard with calculated local demo metrics
- Product/SKU catalogue
- Supplier directory
- Purchase recording and goods-receipt stock updates
- Inventory overview, adjustments and movement ledger
- POS sales with stock checks, payment method and operator-entered GST rate
- Customer directory
- Staff directory with role labels
- CSV exports for products, sales, purchases and stock ledger

## Marketplace-ready product entry

The Products form supports shared product-model details and multiple sellable size/colour SKUs. Each variant row uses:

`SKU | Size | Colour | Cost | MRP | Selling price | Opening stock | Reorder level`

The product model captures footwear attributes, description, HSN/GST and Flipkart tax code, country of origin, manufacturer/packer/importer details, brand approval reference, package dimensions and weight, fulfilment/dispatch/shipping settings, Flipkart FSN/listing identifiers, image URLs, and flexible category-specific marketplace attributes. An Amazon attributes field is included for future channel expansion.

These additions currently persist in the browser's local demo storage with the rest of this prototype. They are not yet connected to the dedicated Operations Supabase database or to live Flipkart/Amazon APIs. Saving a product does not publish or change a marketplace listing.

## Local run
Requirements: Node.js 20.9+ and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Data is saved in this browser's local storage for demonstration and local testing.

## Important limitations
This is a local prototype, not production-ready accounting or multi-user inventory software. Data does not sync between devices or users. Authentication, enforced roles, database row-level security, server-side validation, atomic concurrent stock operations, tax invoice/PDF generation, refunds, supplier payment reconciliation and marketplace integrations require the dedicated operations Supabase project and further implementation. Do not enter real customer or financial data in this demo.

The existing public catalogue repository and its Supabase project must remain unchanged. Never commit credentials or secrets.


## Production release
See [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md) for the coordinated catalogue maintenance, database migration order, role/security requirements, model/colour image model, integration plan and explicit go-live gates. The current Next.js UI remains a localStorage prototype; do not use it for live shop transactions until the checklist is complete.
