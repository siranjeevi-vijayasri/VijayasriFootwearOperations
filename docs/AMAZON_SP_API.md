# Amazon Selling Partner API product listing preparation

## Scope

This release adds Amazon.in product-entry fields and a database model for product-type-specific listing data. It does not yet authenticate to SP-API, create/update listings, change inventory on Amazon, or publish offers.

## Why the form is schema-driven

Amazon listing requirements are not a single fixed set of fields for every footwear item. The Product Type Definitions API returns a product-type JSON Schema for a specific marketplace and requirements mode. The schema identifies required and conditional attributes and is versioned. The integration should retrieve and persist the schema version/checksum, generate or validate the category attribute payload against it, and refresh it when Amazon changes the definition.

For footwear, select the exact Amazon product type and marketplace (Amazon.in) first. Do not assume that one generic set of footwear fields satisfies every shoes, sandals, slippers, boots or kids footwear category.

## Captured fields

Shared fields:
- Product/model title, brand, model number, description, audience and footwear type.
- Size/colour SKU variants, seller SKU, MRP, selling price, cost and opening stock.
- HSN/GST, country of origin, manufacturer/packer/importer identity and addresses.
- Package weight/dimensions, primary/additional image URLs and brand authorisation reference.

Amazon-specific fields:
- Product type, item type keyword and browse node ID.
- Existing ASIN and external product identifier/type (EAN, GTIN, UPC or exemption workflow).
- Manufacturer part number and model name.
- Target gender, age range, size system and size class/map.
- Parent seller SKU and variation theme for size/colour families.
- Fulfilment channel and condition type.
- Bullet points, backend search terms and full category attribute JSON.

These fields are a preparation layer. The returned Amazon product-type schema remains authoritative for exact attribute names, data types, allowed values, conditionality and marketplace identifiers.

## Database model

Apply `supabase/migrations/20261214_dual_marketplace_product_attributes.sql` to the dedicated organization-scoped Operations project after reviewing the live migration head and taking a backup. It adds:
- `marketplace_product_details`: one row per product model and marketplace, including product-type schema/version/checksum and category data.
- `marketplace_variant_details`: per-variant seller SKU, ASIN/GTIN, parent-child variation and offer/listing state.
- `marketplace_sync_jobs`: audit records for future server-side listing and inventory calls.
- `create_product_with_marketplace_details`: an authenticated, atomic RPC that creates the shared product/variants and both channel metadata records in one transaction.

This migration is additive and does not import, delete or rewrite existing public catalogue products. Do not apply the older `20261213_marketplace_product_attributes.sql` draft: it targets a different schema generation.

## Required Amazon onboarding before API calls

1. Complete Amazon developer registration and create the SP-API application.
2. Obtain seller authorisation for the Vijayasri Footwear seller account.
3. Ensure the developer profile has the Product Listing role and required approvals.
4. Configure Login with Amazon (LWA) refresh-token/client credentials and AWS signing configuration only as server-side Supabase Edge Function secrets.
5. Retrieve the Amazon.in marketplace ID and the exact product type definition for each product type.
6. Validate the schema-driven listing payload before submitting one inactive/test SKU.
7. Inspect listing status and issues before enabling bulk listing or inventory updates.

Never place LWA refresh tokens, client secrets, AWS secret keys or service-role credentials in browser code, Netlify public variables, or Git.

## Important product/offer distinction

An ASIN identifies a catalogue item. A seller SKU identifies the seller's offer/variant. If an item already exists in Amazon's catalogue, match it to the correct ASIN and provide the seller SKU/offer data. If it is a new catalogue item, the required external product identifier or an approved exemption and full product-type attributes are needed. A product family must use the exact parent/child relationship and variation theme permitted by the retrieved schema.

## Official Amazon references

- Manage Product Listings: https://developer-docs.amazon.com/sp-api/lang-en_EN/docs/manage-product-listings-guide
- Retrieve a Product Type Definition: https://developer-docs.amazon.com/sp-api/lang-en_EN/docs/retrieve-a-product-type-definition
- SP-API onboarding: https://developer-docs.amazon.com/sp-api/docs/onboarding-overview
