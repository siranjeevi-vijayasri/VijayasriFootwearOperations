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
  "additional_image_urls"
];

export default function MarketplacePanel() {
  const [copied, setCopied] = useState(false);

  const downloadTemplate = () => {
    const csv = templateHeaders.map(value => `"${value}"`).join(",") + "\n";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "vijayasri-flipkart-listing-mapping-template.csv";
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
        <div className="notice"><span>i</span><p>The integration code is being prepared in this Operations workspace. The dedicated VijayasriOperations Supabase project is currently paused, so live API calls cannot be enabled until that project is resumed, the database migration is applied and the required secrets are configured.</p></div>
        <div className="form-grid">
          <div><p className="eyebrow">AUTHENTICATION</p><strong>Self Access Application</strong><p className="subheading">Uses Flipkart's client-credentials flow for your own seller account.</p></div>
          <div><p className="eyebrow">SECRET STORAGE</p><strong>Supabase Edge Function secrets</strong><p className="subheading">Application ID and Secret stay server-side. Never enter them in this browser page or commit them to Git.</p></div>
          <div><p className="eyebrow">API ENVIRONMENT</p><strong>Flipkart production API</strong><p className="subheading">Live marketplace operations remain disabled until the seller account is authorised and tested.</p></div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-title"><div><h2>Supported listing operations</h2><p>Flipkart Seller API v3 endpoints implemented in the server adapter.</p></div></div>
        <DataRows />
        <div className="report-note">Flipkart's create-listing endpoint requires an existing Flipkart Product ID (FSN), seller SKU, tax and fulfilment details, package information and an authorised selling location. It creates the seller's offer against an existing catalogue product; it does not create a new Flipkart catalogue/FSN record.</div>
      </section>

      <section className="panel">
        <div className="panel-title"><div><h2>SKU mapping template</h2><p>Prepare the fields needed to map Operations SKUs to Flipkart catalogue products and selling locations.</p></div><button className="button secondary" onClick={downloadTemplate}>↓ Download CSV template</button></div>
        <div className="steps">
          <span>01 · Match Operations SKU</span>
          <span>02 · Add Flipkart FSN</span>
          <span>03 · Confirm HSN / tax code</span>
          <span>04 · Confirm location ID</span>
        </div>
        {copied && <div className="toast" role="status">CSV mapping template downloaded.</div>}
      </section>

      <section className="panel">
        <div className="panel-title"><div><h2>Activation checklist</h2><p>Complete these items before the first live listing or stock update.</p></div></div>
        <ul className="checklist">
          <li><span className="pill warning">Pending</span> Resume the dedicated VijayasriOperations Supabase project.</li>
          <li><span className="pill warning">Pending</span> Apply the Flipkart mapping/sync migration and the new marketplace product-attributes migration after the four Operations base migrations.</li>
          <li><span className="pill warning">Pending</span> Add FLIPKART_APP_ID and FLIPKART_APP_SECRET as Supabase Edge Function secrets.</li>
          <li><span className="pill warning">Pending</span> Confirm Seller API access and the seller's fulfilment location ID.</li>
          <li><span className="pill warning">Pending</span> Complete category-specific footwear attributes, package dimensions, manufacturer/packer details, HSN/tax code, FSN and authorised location for each seller SKU.</li>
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
