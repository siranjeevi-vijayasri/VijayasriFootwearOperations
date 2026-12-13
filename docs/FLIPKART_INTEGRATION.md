# Flipkart Seller API integration

## Scope

This adapter is for Vijayasri Footwear's own Flipkart seller account using a Seller Self Access Application. It is not a third-party aggregator integration.

The adapter supports:
- Seller API authentication test using the client-credentials flow.
- Create a seller listing against an existing Flipkart Product ID (FSN).
- Update listing attributes for an existing seller SKU.
- Update price and location-level inventory.
- Retrieve up to 10 seller SKUs and search seller listings.
- Audit each request in `marketplace_sync_jobs`.

## Important catalogue distinction

Flipkart's `POST /listings/v3` creates a seller listing/offer for an existing `product_id` in Flipkart Marketplace. The required product ID is a 13–16 character Flipkart catalogue identifier (FSN). It does not create a new Flipkart catalogue product/FSN. If a footwear model does not yet exist in Flipkart's catalogue, create or request the catalogue product through Seller Hub's supported catalogue workflow first, then use the returned FSN here.

Listing create/update/price/inventory calls support a maximum batch size of 10 SKUs. Listing search supports pagination and batches up to 500.

## Required Supabase setup

1. Resume the dedicated `VijayasriOperations` Supabase project. Do not use the public `VijayasriFootwear` catalogue project for Operations data.
2. Apply the four base migrations in `docs/PRODUCTION_READINESS.md` in order.
3. Apply `supabase/migrations/20261210_flipkart_marketplace.sql`.
4. Apply `supabase/migrations/20261213_marketplace_product_attributes.sql`.
5. Deploy the Edge Function `flipkart-marketplace` with JWT verification enabled.
6. Set Edge Function secrets:
   - `FLIPKART_APP_ID`
   - `FLIPKART_APP_SECRET`
   - `OPS_ALLOWED_ORIGIN` (the actual Operations app origin)
6. Ensure the signed-in user has an active row in `public.staff_profiles` with role `owner`, `admin` or `manager`.

## Product-entry fields

The Operations product form groups shared model data and one or more sellable SKU variants. Variant rows carry seller SKU, size, colour, barcode, HSN/GST, MRP, selling price, cost and stock. Channel-specific product details are stored separately for Flipkart and Amazon, including vertical, category-specific attributes, generic name, manufacturer/packer/importer identity and address, country of origin, brand approval reference, tax code, package weight/dimensions, fulfilment profile, dispatch SLA, shipping provider, procurement type, shipping fee and image URLs.

Footwear attributes include audience, footwear type, material, closure, pattern, sole material, heel/ankle/heel details, occasion, ideal use, toe shape, warranty and sales-package contents. The category attributes JSON field is intentionally extensible: populate the exact category-specific keys and accepted values from the Seller Hub template for the selected Flipkart vertical. A generic form cannot guarantee every category-specific mandatory attribute in advance.

Saving a product is separate from marketplace publishing. Keep the listing inactive until its FSN, seller location, tax mapping, brand approval (where required) and category validations have been confirmed.

The function uses Supabase's built-in `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` environment variables. Do not expose these secrets to the browser or commit them to Git.

## Request contract

POST to `/functions/v1/flipkart-marketplace` with the signed-in user's Supabase JWT in the Authorization header.

Connection test:
```json
{ "action": "connection_test" }
```

Create listing (the request value is the Flipkart API's SKU-keyed payload):
```json
{
  "action": "create_listing",
  "listings": {
    "VJS-EXAMPLE-7": {
      "product_id": "13_TO_16_CHAR_FS​​N",
      "price": { "mrp": 999, "selling_price": 799, "currency": "INR" },
      "tax": { "hsn": "640299", "tax_code": "GST_Footwear" },
      "listing_status": "INACTIVE",
      "fulfillment_profile": "NON_FBF",
      "fulfillment": {
        "dispatch_sla": 2,
        "shipping_provider": "SELLER",
        "procurement_type": "REGULAR"
      },
      "locations": [{ "id": "YOUR_LOCATION_ID", "status": "ENABLED", "inventory": 0 }],
      "address_label": {
        "manufacturer_details": ["Manufacturer name and address"],
        "packer_details": ["Packer name and address"],
        "countries_of_origin": ["IN"]
      }
    }
  }
}
```

Use the exact tax code, HSN, fulfilment profile, shipping provider, procurement type, package details and location returned/accepted for your Flipkart seller account. Do not use the illustrative payload to publish a real listing without checking category-specific requirements.

Other actions use the same `listings` map for `update_listing`, `update_price` and `update_inventory`; `get_listings` uses `skuIds: ["SELLER-SKU"]`; `search_listings` uses `search: { "filters": {}, "page_id": null }`.

## Stock safety

Before enabling automatic inventory sync, implement and test a shared available-stock calculation that deducts reservations for POS orders and marketplace orders. Do not send raw on-hand stock to Flipkart when the same stock is available to the physical shop or another marketplace. Start with manual, owner-approved sync for one SKU, then test multi-channel reservation and failure/retry handling.

## Validation sequence

1. Deploy the migration and function to the dedicated Operations project.
2. Run `connection_test` and confirm the audit row is successful.
3. Read one existing seller SKU.
4. Update the price for one existing SKU.
5. Update inventory for one existing SKU using the correct location ID.
6. Create one seller listing in `INACTIVE` state against a verified FSN.
7. Review per-SKU result statuses and errors before enabling bulk operations.

## Official references

- https://seller.flipkart.com/api-docs/FMSAPI.html
- https://seller.flipkart.com/api-docs/listing-api-docs/LMAPIRef.html
- https://seller.flipkart.com/api-docs/listing-api-docs/v3/CreateListingsAPI.html
