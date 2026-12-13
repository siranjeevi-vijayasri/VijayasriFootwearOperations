"use client";

import { useState } from "react";

const templateHeaders = [
  "seller_sku",
  "product_title",
  "model_code",
  "vertical",
  "brand",
  "audience",
  "footwear_type",
  "category_attributes_json",
  "flipkart_product_id_fsn",
  "flipkart_listing_id",
  "mrp",
  "selling_price",
  "barcode",
  "hsn",
  "gst_rate",
  "flipkart_tax_code",
  "location_id",
  "inventory",
  "fulfillment_profile",
  "shipping_provider",
  "procurement_type",
  "dispatch_sla_days",
  "shipping_fee",
  "package_weight_kg",
  "package_length_cm",
  "package_width_cm",
  "package_height_cm",
  "manufacturer_name",
  "manufacturer_address",
  "packer_name",
  "packer_address",
  "importer_name",
  "importer_address",
  "brand_approval_reference",
  "country_of_origin",
  "primary_image_url",
  "additional_image_urls",
  "amazon_product_type",
  "amazon_item_type_keyword",
  "amazon_browse_node_id",
  "amazon_asin",
  "amazon_external_product_id",
  "amazon_external_product_id_type",
  "amazon_manufacturer_part_number",
  "amazon_model_name",
  "amazon_target_gender",
  "amazon_age_range_description",
  "amazon_size_system",
  "amazon_size_class",
  "amazon_variation_theme",
  "amazon_parent_seller_sku",
  "amazon_fulfillment_channel",
  "amazon_condition_type",
  "amazon_bullet_points_json",
  "amazon_search_terms",
  "amazon_category_attributes_json"
];

export default function MarketplacePanel() {
  const [copied, setCopied] = useState(false);

  const downloadTemplate = () => {
    const csv = templateHeaders.map(value => `"${value}"`).join(",") + "\n";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "vijayasri-dual-marketplace-product-template.csv";
    anchor.click();
    URL.revokeObjectURL(url);
    setCopied(true);
  };

  return (
    <>
      <section className="metric-grid">
        <article className="metric-card">
          <div className="metric-top"><span>Marketplace</span><span className="metric-icon">⇄</span></div>
          <strong className="metric-value">Flipkart</strong>
          <p>Seller API v3 integration</p>
        </article>
        <article className="metric-card">
          <div className="metric-top"><span>Connection</span><span className="metric-icon">◎</span></div>
          <strong className="metric-value">Not connected</strong>
          <p>Credentials and account approval pending</p>
        </article>
        <article className="metric-card">
          <div className="metric-top"><span>Listing sync</span><span className="metric-icon">↗</span></div>
          <strong className="metric-value">Not started</strong>
          <p>No live listing changes have been sent</p>
        </article>
        <article className="metric-card">
          <div className="metric-top"><span>Stock protection</span><span className="metric-icon">▤</span></div>
          <strong className="metric-value">Required</strong>
          <p>Available stock must be reserved before sync</p>
        </article>
      </section>

      <section className="panel">
        <div className="panel-title">
          <div><h2>Flipkart connection</h2><p>Secure server-side connection for Vijayasri Footwear's own seller account.</p></div>
          <span className="pill warning">Setup pending</span>
        </div>
        <div className="notice"><span>i</span><p>The integration code is being prepared in this Operations workspace. The dedicated VijayasriOperations Supabase project is active. Live API calls remain disabled until the current organization-scoped marketplace migration is applied, marketplace credentials are configured server-side and seller access is confirmed.</p></div>
        <div className="form-grid">
          <div><p className="eyebrow">AUTHENTICATION</p><strong>Self Access Application</strong><p className="subheading">Uses Flipkart's client-credentials flow for your own seller account.</p></div>
          <div><p className="eyebrow">SECRET STORAGE</p><strong>Supabase Edge Function secrets</strong><p className="subheading">Application ID and Secret stay server-side. Never enter them in this browser page or commit them to Git.</p></div>
          <div><p className="eyebrow">API ENVIRONMENT</p><strong>Flipkart production API</strong><p className="subheading">Live marketplace operations remain disabled until the seller account is authorised and tested.</p></div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-title">
          <div><h2>Amazon Seller Central / SP-API</h2><p>Product-type-driven listing preparation for the India marketplace.</p></div>
          <span className="pill warning">Not connected</span>
        </div>
        <div className="notice"><span>i</span><p>Amazon requirements are not a single fixed footwear template. The Product Type Definitions API returns a versioned JSON Schema for the selected product type and marketplace, including required and conditional attributes. The product form captures common footwear fields and retains the full schema-driven category attributes as JSON. No Amazon listing is submitted by this form.</p></div>
        <div className="form-grid">
          <div><p className="eyebrow">AUTHENTICATION</p><strong>SP-API application authorisation</strong><p className="subheading">Seller authorisation, developer profile and Product Listing role approval are required.</p></div>
          <div><p className="eyebrow">PRODUCT REQUIREMENTS</p><strong>Product Type Definitions API</strong><p className="subheading">Fetch the correct product type schema for Amazon.in, then validate mandatory and conditional fields before submission.</p></div>
          <div><p className="eyebrow">LISTING OPERATIONS</p><strong>Listings Items API</strong><p className="subheading">Create/update seller SKUs, read listing issues and status, and maintain offer/inventory data after authorisation.</p></div>
        </div>
        <div className="report-note">Amazon ASIN identifies a catalogue item; seller SKU identifies your offer/variant. For size and colour families, parent/child relationships and variation themes must follow the returned product-type schema.</div>
      </section>

      <section className="panel">
        <div className="panel-title"><div><h2>Supported listing operations</h2><p>Flipkart Seller API v3 endpoints implemented in the server adapter.</p></div></div>
        <DataRows />
        <div className="report-note">Flipkart's create-listing endpoint requires an existing Flipkart Product ID (FSN), seller SKU, tax and fulfilment details, package information and an authorised selling location. It creates the seller's offer against an existing catalogue product; it does not create a new Flipkart catalogue/FSN record.</div>
      </section>

      <section className="panel">
        <div className="panel-title"><div><h2>Marketplace SKU template</h2><p>Prepare shared product, variant, Flipkart and Amazon mapping fields in one CSV template.</p></div><button className="button secondary" onClick={downloadTemplate}>↓ Download CSV template</button></div>
        <div className="steps">
          <span>01 · Match Operations SKU</span>
          <span>02 · Add Flipkart FSN / Amazon ASIN</span>
          <span>03 · Confirm HSN / tax code</span>
          <span>04 · Confirm Amazon product type and variation theme</span>
        </div>
        {copied && <div className="toast" role="status">CSV mapping template downloaded.</div>}
      </section>

      <section className="panel">
        <div className="panel-title"><div><h2>Activation checklist</h2><p>Complete these items before the first live listing or stock update.</p></div></div>
        <ul className="checklist">
          <li><span className="pill success">Active</span> Dedicated VijayasriOperations Supabase project is active.</li>
          <li><span className="pill warning">Pending</span> Apply the current organization-scoped dual-marketplace migration after reviewing it against the live schema.</li>
          <li><span className="pill warning">Pending</span> Configure Flipkart credentials and Amazon SP-API LWA / AWS signing configuration as Supabase Edge Function secrets.</li>
          <li><span className="pill warning">Pending</span> Confirm Flipkart Seller API access and fulfilment location ID; complete Amazon developer registration, seller authorisation and Product Listing role approval.</li>
          <li><span className="pill warning">Pending</span> Complete category-specific footwear attributes, package dimensions, manufacturer/packer details, HSN/tax code, FSN/ASIN and marketplace SKU mapping.</li>
          <li><span className="pill warning">Pending</span> Run connection test, then test one existing listing before any bulk operation.</li>
        </ul>
      </section>
    </>
  );
}

function DataRows() {
  const rows = [
    ["Create seller listing", "POST /listings/v3", "Requires an existing Flipkart FSN"],
    ["Update listing attributes", "POST /listings/v3/update", "Existing seller SKU only"],
    ["Update selling price", "POST /listings/v3/update/price", "MRP and selling price"],
    ["Update stock", "POST /listings/v3/update/inventory", "Requires authorised location ID"],
    ["Read listing", "GET /listings/v3/{sku-ids}", "Up to 10 SKUs per request"],
    ["Search seller listings", "POST /listings/v3/search", "Paginated listing lookup"]
  ];
  return <div className="table-wrap"><table><thead><tr><th>Operation</th><th>Flipkart endpoint</th><th>Notes</th></tr></thead><tbody>{rows.map(row=><tr key={row[0]}><td><strong>{row[0]}</strong></td><td className="mono">{row[1]}</td><td>{row[2]}</td></tr>)}</tbody></table></div>;
}
