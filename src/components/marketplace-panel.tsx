"use client";

import { useState } from "react";

const templateHeaders = [
  "seller_sku","product_title","model_code","vertical","brand","audience","footwear_type",
  "generic_name","material","closure_type","pattern","sole_material","heel_height","occasion",
  "ideal_for","toe_shape","heel_type","ankle_height","warranty","sales_package",
  "category_attributes_json","flipkart_product_id_fsn","flipkart_listing_id",
  "mrp","selling_price","currency","hsn","gst_rate","flipkart_tax_code",
  "seller_location_id","location_status","inventory","fulfillment_profile","dispatch_sla_days",
  "shipping_provider","procurement_type","shipping_fee_local","shipping_fee_zonal","shipping_fee_national",
  "package_name","package_weight_kg","package_length_cm","package_width_cm","package_height_cm",
  "package_description","package_fragile","manufacturer_name","manufacturer_address",
  "packer_name","packer_address","importer_name","importer_address","country_of_origin_iso2",
  "brand_approval_required","brand_approval_status","brand_approval_request_id",
  "brand_proof_type","brand_proof_reference","primary_image_url","additional_image_urls"
];

export default function MarketplacePanel() {
  const [downloaded, setDownloaded] = useState(false);

  const downloadTemplate = () => {
    const csv = templateHeaders.map(value => `"${value}"`).join(",") + "\n";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "vijayasri-flipkart-listing-template.csv";
    anchor.click();
    URL.revokeObjectURL(url);
    setDownloaded(true);
  };

  return (
    <>
      <section className="metric-grid">
        <article className="metric-card"><div className="metric-top"><span>Marketplace</span><span className="metric-icon">⇄</span></div><strong className="metric-value">Flipkart</strong><p>Seller API v3</p></article>
        <article className="metric-card"><div className="metric-top"><span>Connection</span><span className="metric-icon">◎</span></div><strong className="metric-value">Not connected</strong><p>Seller API credentials pending</p></article>
        <article className="metric-card"><div className="metric-top"><span>Brand approval</span><span className="metric-icon">⌁</span></div><strong className="metric-value">In progress</strong><p>Walkaroo and Bata LOA approval</p></article>
        <article className="metric-card"><div className="metric-top"><span>Listing sync</span><span className="metric-icon">↗</span></div><strong className="metric-value">Not started</strong><p>No live listings have been sent</p></article>
      </section>

      <section className="panel">
        <div className="panel-title"><div><h2>Flipkart Seller API connection</h2><p>Secure server-side integration for Vijayasri Footwear's own seller account.</p></div><span className="pill warning">Setup pending</span></div>
        <div className="notice"><span>i</span><p>The Operations database is ready for Flipkart product and SKU data. Live API calls remain disabled until the Self Access Application credentials, Seller API access and seller location ID are configured and confirmed. Credentials must be stored as Supabase Edge Function secrets, never in this form or browser code.</p></div>
        <div className="form-grid">
          <div><p className="eyebrow">AUTHENTICATION</p><strong>Self Access Application</strong><p className="subheading">Uses Flipkart's client-credentials flow for your own seller account.</p></div>
          <div><p className="eyebrow">SECRET STORAGE</p><strong>Supabase Edge Function secrets</strong><p className="subheading">FLIPKART_APP_ID and FLIPKART_APP_SECRET remain server-side.</p></div>
          <div><p className="eyebrow">SELLER LOCATION</p><strong>Onboarding API location ID</strong><p className="subheading">The authorised location ID is required in each create-listing payload.</p></div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-title"><div><h2>Supported Flipkart operations</h2><p>Seller API v3 endpoints in the server adapter.</p></div></div>
        <div className="table-wrap"><table><thead><tr><th>Operation</th><th>Endpoint</th><th>Requirement</th></tr></thead><tbody>
          <tr><td><strong>Create seller listing</strong></td><td className="mono">POST /listings/v3</td><td>Existing Flipkart FSN and seller SKU</td></tr>
          <tr><td><strong>Update listing attributes</strong></td><td className="mono">POST /listings/v3/update</td><td>Existing seller SKU</td></tr>
          <tr><td><strong>Update selling price</strong></td><td className="mono">POST /listings/v3/update/price</td><td>MRP and selling price</td></tr>
          <tr><td><strong>Update stock</strong></td><td className="mono">POST /listings/v3/update/inventory</td><td>Authorised location ID and available stock</td></tr>
          <tr><td><strong>Read seller listing</strong></td><td className="mono">GET /listings/v3/{'{sku-ids}'}</td><td>Up to 10 seller SKUs</td></tr>
          <tr><td><strong>Search seller listings</strong></td><td className="mono">POST /listings/v3/search</td><td>Paginated seller listing search</td></tr>
        </tbody></table></div>
        <div className="report-note">The listing API creates your seller offer against an existing Flipkart catalogue product (FSN). It does not create a new catalogue product/FSN. If the product is not in Flipkart's catalogue, create the catalogue item through Seller Hub first, then map its FSN to each matching Operations SKU.</div>
      </section>

      <section className="panel">
        <div className="panel-title"><div><h2>Brand approval tracking</h2><p>Product entry is allowed while documents are pending; live listing creation is gated.</p></div></div>
        <div className="steps">
          <span>Walkaroo · LOA required · Pending</span>
          <span>Bata · LOA required · Pending</span>
          <span>Other brands · Purchase invoice proof</span>
        </div>
        <div className="notice"><span>!</span><p>Walkaroo and Bata products can be saved in the Operations catalogue while approval is in progress, but they must not be submitted as active Flipkart listings until the relevant brand approval is confirmed. Store the Seller Hub request ID and proof reference against the product. For other brands, retain the valid purchase invoice as supporting evidence.</p></div>
      </section>

      <section className="panel">
        <div className="panel-title"><div><h2>Flipkart SKU template</h2><p>One row per sellable size/colour SKU. Use the exact values accepted in Seller Hub.</p></div><button className="button secondary" onClick={downloadTemplate}>↓ Download CSV template</button></div>
        <div className="steps">
          <span>01 · Add product and unique seller SKU</span>
          <span>02 · Map the correct FSN to each variant</span>
          <span>03 · Confirm HSN and exact Flipkart tax code</span>
          <span>04 · Add location, fulfilment and package data</span>
          <span>05 · Confirm brand approval before listing</span>
        </div>
        {downloaded && <div className="toast" role="status">Flipkart CSV template downloaded.</div>}
      </section>

      <section className="panel">
        <div className="panel-title"><div><h2>Activation checklist</h2><p>Required before the first live listing or inventory update.</p></div></div>
        <ul className="checklist">
          <li><span className="pill success">Ready</span> Organization-scoped Flipkart product metadata and approval fields are in the Operations database.</li>
          <li><span className="pill success">Deployed</span> Flipkart Edge Function is deployed with JWT verification and organization/brand approval checks.</li>
          <li><span className="pill warning">Pending</span> Add FLIPKART_APP_ID and FLIPKART_APP_SECRET as Supabase Edge Function secrets.</li>
          <li><span className="pill warning">Pending</span> Confirm Seller API connection and retrieve the seller location ID through the Onboarding API.</li>
          <li><span className="pill warning">Pending</span> Confirm Walkaroo and Bata brand approvals and retain their request IDs.</li>
          <li><span className="pill warning">Pending</span> Complete FSN-to-SKU mapping, HSN/tax code, manufacturer/packer labels, package dimensions and category attributes.</li>
          <li><span className="pill warning">Pending</span> Validate one inactive listing and one stock/price update before any bulk operation.</li>
        </ul>
      </section>
    </>
  );
}
