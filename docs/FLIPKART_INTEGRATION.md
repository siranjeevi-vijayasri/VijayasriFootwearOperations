# Flipkart Seller API integration

## Current release scope

This release prepares the Vijayasri Footwear Operations product catalogue and server-side adapter for Flipkart Seller API v3 only. Amazon is deferred; no Amazon fields are exposed in the product-entry screen and no Amazon API calls are made.

The adapter source supports:
- Seller Self Access Application authentication test.
- Create a seller listing against an existing Flipkart catalogue FSN.
- Update listing attributes, selling price and location-level inventory.
- Retrieve up to 10 seller SKUs and search seller listings.
- Organization-scoped sync audit records and per-variant listing status.

The Edge Function has been deployed to the dedicated Operations project with JWT verification enabled and is aligned to the current Operations schema (`org_memberships`, `role_permissions`, `marketplace_product_details`, `marketplace_variant_details`, and organization-scoped `marketplace_sync_jobs`). It is not connected to Flipkart yet: the required secrets, Seller API access and seller location ID must be configured before a connection test.

## Catalogue product vs seller listing

Flipkart distinguishes a catalogue product (identified by FSN / `product_id`) from the seller's listing/offer (identified by your seller SKU and listing ID).

- If the footwear model already exists in Flipkart's catalogue, search for it in Seller Hub and map the correct FSN to each matching size/colour SKU in Operations.
- If it does not exist in Flipkart's catalogue, first create/request the catalogue product through Seller Hub's catalogue workflow and obtain its FSN. The Seller API `POST /listings/v3` does not create a new catalogue product or FSN.
- Once the FSN is available, the Seller API creates the seller offer against it.

Flipkart's listing create/update operations accept up to 10 seller SKUs per request. Always inspect per-SKU result statuses and attribute errors.

## Flipkart listing fields captured by Operations

### Product and variant
- Product/model name, model/style number, brand, category/vertical, audience and footwear type.
- Footwear descriptors such as material, closure, pattern, sole material, heel, occasion, ideal use, toe shape, warranty and sales-package contents.
- One unique seller SKU per size/colour variant, with size, colour, cost, MRP, selling price, opening stock and reorder level.
- Optional FSN and existing Flipkart listing ID per variant. A product-level default FSN may be used when every variant maps to the same catalogue FSN. The product catalogue also allows these mappings and brand approval status/request IDs to be updated after the product is saved.
- Category-specific attributes as JSON copied from the exact Seller Hub category/vertical template.

### Tax and legal-metrology/address label
- HSN code and exact Flipkart tax code from Seller Hub. Do not guess the tax code from the GST percentage; the tax code is a marketplace value.
- Country of origin as ISO-2 code (for example `IN`).
- Manufacturer name and full address.
- Packer name and full address.
- Importer name/address where applicable.
- Brand proof type, reference, approval status and Seller Hub approval request ID.

### Package and fulfilment
- Package name/identifier, description, fragile flag, package weight and dimensions.
- Fulfilment profile: `NON_FBF`, `FBF_LITE`, `FBF`, `FBF_AND_FBF_LITE`, or `FBF_AND_NON_FBF`.
- Dispatch SLA in days.
- Shipping provider: `FLIPKART`, `SELLER`, or `FLIPKART_SELLER`.
- Procurement type: `REGULAR`, `EXPRESS`, `INTERNATIONAL`, `MADE_TO_ORDER`, or `DOMESTIC`.
- Local, zonal and national shipping fees where applicable.
- Seller location ID obtained through the Flipkart Onboarding API, location status and available inventory.

Product images are retained as image URLs in Operations for catalogue preparation. The listing API payload itself does not replace the separate Seller Hub catalogue creation/image workflow.

## Brand approval gate

- Walkaroo and Bata require brand authorisation (LOA) for this business workflow. Their product records may be saved in Operations while approval is pending, but the Edge Function blocks create/update listing actions until the stored approval status is `approved`.
- Other brands use a valid purchase invoice as supporting proof; their approval status is recorded as `not_required`.
- Record the Seller Hub request ID and the LOA/invoice reference. Change Walkaroo/Bata status to `approved` only after checking the actual Seller Hub approval result.
- The Edge Function verifies approval status in the Operations database; a client-supplied listing payload cannot override that status.

## Database

The dedicated `VijayasriOperations` Supabase project is active. The additive migration `20261214_flipkart_seller_listing_fields.sql` has been applied. It adds Flipkart location, package, shipping fee and brand approval fields, per-variant listing ID mapping, and the `create_product_with_flipkart_details` RPC. The `persist_footwear_attributes` migration also stores footwear descriptors (material, closure, pattern, sole, heel, occasion, use, toe shape, warranty and sales-package data) in the product attributes JSON. The follow-up migration `20261215_defer_amazon_channel_writes.sql` has also been applied: authenticated channel writes and sync-job creation are restricted to `flipkart`, and the generic dual-channel creation RPC is no longer executable by authenticated users.

The earlier `20261214_dual_marketplace_product_attributes.sql` migration created reusable channel metadata tables. This release only writes the `flipkart` channel. Amazon-specific metadata columns remain dormant and are not writable by authenticated Operations users in this release. No Amazon API integration or product migration is part of this release.

The RPC creates the shared product and size/colour variants, then records Flipkart metadata and per-variant FSN/listing mappings in one transaction. It does not migrate or delete existing catalogue records. The separate customer-facing `VijayasriFootwear` Supabase project is unchanged.

## Edge Function deployment and secrets

Deploy `supabase/functions/flipkart-marketplace` to the dedicated Operations project with JWT verification enabled.

Set these Supabase Edge Function secrets:
- `FLIPKART_APP_ID`
- `FLIPKART_APP_SECRET`
- `OPS_ALLOWED_ORIGIN` (the actual Operations application origin)

Supabase provides `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` to the Edge Function. Never expose the service-role key or Flipkart credentials to browser code, Netlify public variables or Git.

The function checks the caller's active `org_memberships` row and `catalog.write` permission. It records each request in the organization-scoped `marketplace_sync_jobs` table and updates `marketplace_variant_details` after per-SKU results.

## Create-listing payload shape

The Edge Function accepts an `orgId` plus a SKU-keyed `listings` map. The actual Flipkart request body follows this general shape:

```json
{
  "VJS-EXAMPLE-7": {
    "product_id": "ABC1234567890",
    "price": { "mrp": 999, "selling_price": 799, "currency": "INR" },
    "tax": { "hsn": "640299", "tax_code": "COPY_EXACT_CODE_FROM_SELLER_HUB" },
    "listing_status": "INACTIVE",
    "fulfillment_profile": "NON_FBF",
    "fulfillment": {
      "dispatch_sla": 2,
      "shipping_provider": "SELLER",
      "procurement_type": "REGULAR"
    },
    "packages": [{
      "name": "DEFAULT",
      "dimensions": { "length": 30, "breadth": 20, "height": 12 },
      "weight": 0.8
    }],
    "locations": [{
      "id": "YOUR_ONBOARDING_LOCATION_ID",
      "status": "ENABLED",
      "inventory": 0
    }],
    "address_label": {
      "manufacturer_details": ["Manufacturer name and full address"],
      "packer_details": ["Packer name and full address"],
      "countries_of_origin": ["IN"]
    }
  }
}
```

The example values are illustrative only. Use the exact tax code, FSN, fulfilment values, package information, legal-metrology details and location accepted for the Vijayasri seller account. Create the first listing as `INACTIVE` and inspect the per-SKU response before considering activation.

## Stock safety

Do not push raw on-hand stock to Flipkart while the same inventory is available to the physical store or other sales channels. Before enabling automatic stock sync, implement available-stock calculation that deducts POS reservations, marketplace orders and damaged stock. Start with manual owner-approved updates for a single SKU.

## Activation sequence

1. Configure Self Access Application credentials and deploy the updated Edge Function.
2. Confirm the connection test and its audit record.
3. Retrieve the seller location ID using the Onboarding API.
4. Confirm brand approval for Walkaroo/Bata before listing those brands.
5. Match the correct FSN to each seller SKU and complete HSN/tax, address-label, fulfilment and package data.
6. Read an existing seller SKU, then test a price and inventory update.
7. Create one inactive listing for an approved brand and inspect per-SKU errors.
8. Only after successful manual checks, consider larger batches.

## Official Flipkart references

- https://seller.flipkart.com/api-docs/FMSAPI.html
- https://seller.flipkart.com/api-docs/listing-api-docs/LMAPIRef.html
- https://seller.flipkart.com/api-docs/listing-api-docs/v3/CreateListingsAPI.html
- https://flipkart.github.io/fk-api-platform-docs/docs/listing-management-intro
