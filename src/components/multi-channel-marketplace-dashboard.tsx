"use client";

import { useMemo, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import FlipkartListingsDashboard from "@/components/flipkart-listings-dashboard";

type ProductRow = {
  id: string; modelId: string; name: string; brand: string; sku: string;
  category?: string; size: string; color: string; price: number; stock: number;
  flipkartFsn: string; flipkartListingId: string; listingStatus: string;
};

type ChannelId = "flipkart" | "amazon" | "meesho" | "website" | "blinkit" | "zepto";

const channels: {
  id: ChannelId; name: string; description: string; state: string;
  detail: string; portal?: string; portalLabel?: string;
}[] = [
  { id: "flipkart", name: "Flipkart", description: "Seller listings and per-SKU status", state: "Connected", detail: "Existing Seller API v3 listing workflow.", portal: "https://seller.flipkart.com/", portalLabel: "Seller Hub" },
  { id: "amazon", name: "Amazon", description: "Seller onboarding and catalogue", state: "Not connected", detail: "Amazon integration is deferred; no live listing or inventory sync is performed.", portal: "https://sellercentral.amazon.in/", portalLabel: "Amazon Seller Central" },
  { id: "meesho", name: "Meesho", description: "Supplier onboarding and catalogue", state: "Not connected", detail: "Supplier account and listing workflow are not integrated yet.", portal: "https://supplier.meesho.com/", portalLabel: "Meesho Supplier" },
  { id: "website", name: "Own website", description: "Vijayasri public catalogue", state: "Separate catalogue", detail: "The public catalogue is managed separately. Shared Operations inventory and order sync are not connected here." },
  { id: "blinkit", name: "Blinkit", description: "Quick-commerce brand onboarding", state: "Onboarding required", detail: "Apply through Blinkit Seller Hub. Approval, commercial terms and dark-store allocation must be confirmed before treating products as listed.", portal: "https://seller.blinkit.com/", portalLabel: "Blinkit Seller Hub" },
  { id: "zepto", name: "Zepto", description: "Quick-commerce brand onboarding", state: "Onboarding required", detail: "Zepto reviews brand, catalogue and product documentation. No live catalogue or stock sync is configured.", portal: "https://brands.zepto.co.in/", portalLabel: "Zepto Brand Portal" },
];

function statusClass(state: string) {
  return state === "Connected" ? "pill success" : state === "Onboarding required" ? "pill warning" : "pill";
}

export default function MultiChannelMarketplaceDashboard({ supabase, orgId, products, onList }: {
  supabase: SupabaseClient; orgId: string; products: ProductRow[];
  onList: (product: ProductRow) => Promise<void>;
}) {
  const [selected, setSelected] = useState<ChannelId>("flipkart");
  const [category, setCategory] = useState("All categories");
  const [query, setQuery] = useState("");

  const categories = useMemo(() => ["All categories", ...Array.from(new Set(products.map(p => p.category || "").filter(Boolean))).sort()], [products]);
  const filteredProducts = useMemo(() => products.filter(p =>
    (category === "All categories" || p.category === category) &&
    [p.name, p.brand, p.sku, p.category || ""].join(" ").toLowerCase().includes(query.toLowerCase())
  ), [products, category, query]);

  const connectedCount = channels.filter(c => c.state === "Connected").length;
  const current = channels.find(c => c.id === selected)!;

  return <>
    <section className="metric-grid">
      <article className="metric-card"><div className="metric-top"><span>Sales channels</span><span className="metric-icon">⇄</span></div><strong className="metric-value">{channels.length}</strong><p>Channels configured in this view</p></article>
      <article className="metric-card"><div className="metric-top"><span>Connected integrations</span><span className="metric-icon">✓</span></div><strong className="metric-value">{connectedCount}</strong><p>Only Flipkart currently has a listing workflow</p></article>
      <article className="metric-card"><div className="metric-top"><span>Product SKUs</span><span className="metric-icon">▤</span></div><strong className="metric-value">{products.length}</strong><p>Variants loaded from Operations</p></article>
      <article className="metric-card"><div className="metric-top"><span>Categories</span><span className="metric-icon">◇</span></div><strong className="metric-value">{categories.length - 1}</strong><p>Categories present in the product catalogue</p></article>
    </section>

    <section className="panel">
      <div className="panel-title"><div><h2>Marketplace channels</h2><p>Channel readiness at a glance. A status of onboarding or not connected does not mean products are listed.</p></div></div>
      <div className="listing-filters">
        {channels.map(channel => <button key={channel.id} className={selected === channel.id ? "button primary" : "button secondary"} onClick={() => setSelected(channel.id)}>{channel.name}</button>)}
      </div>
      <div className="panel-title">
        <div><h2>{current.name}</h2><p>{current.description}</p></div>
        <span className={statusClass(current.state)}>{current.state}</span>
      </div>
      <p>{current.detail}</p>
      {current.id === "flipkart" ? (
        <FlipkartListingsDashboard supabase={supabase} orgId={orgId} products={products} onList={onList} />
      ) : (
        <>
          {current.portal && <div className="report-actions"><a className="button secondary" href={current.portal} target="_blank" rel="noreferrer">{current.portalLabel} ↗</a></div>}
          <div className="notice"><span>i</span><p>{current.id === "website" ? "Website catalogue and Operations inventory are currently separate. Do not assume stock or orders are synchronised." : "This channel is shown for planning and onboarding visibility only. Product listing, pricing updates, order ingestion and inventory synchronisation are not implemented for this channel yet."}</p></div>
          <div className="panel-title"><div><h2>Catalogue readiness</h2><p>Review the products available in the Operations catalogue before preparing channel-specific listings.</p></div></div>
          <div className="listing-filters">
            <select className="search" aria-label="Filter by product category" value={category} onChange={e => setCategory(e.target.value)}>{categories.map(item => <option key={item} value={item}>{item}</option>)}</select>
            <input className="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search product, brand, SKU or category…" />
          </div>
          {filteredProducts.length ? <div className="table-wrap"><table><thead><tr><th>Product / SKU</th><th>Category</th><th>Size / colour</th><th>Selling price</th><th>Available stock</th><th>Channel status</th></tr></thead><tbody>
            {filteredProducts.map(product => <tr key={product.id}><td><strong>{product.name}</strong><small>{product.brand} · {product.sku}</small></td><td>{product.category || "Uncategorised"}</td><td>{product.size || "—"} / {product.color || "—"}</td><td>₹{product.price.toLocaleString("en-IN")}</td><td>{product.stock}</td><td><span className="pill">Not listed</span></td></tr>)}
          </tbody></table></div> : <div className="empty"><strong>No matching products</strong><p>Add product variants or change the category/search filters.</p></div>}
        </>
      )}
    </section>
    <section className="panel">
      <div className="panel-title"><div><h2>Educational toys launch note</h2><p>Marketplace view is channel-aware, but toy-specific listing compliance is not yet wired into the product form.</p></div><span className="pill warning">Preparation required</span></div>
      <p>Before submitting educational toys, add the applicable toy category attributes, age grading, manufacturer/packer/importer declarations, barcode details and product-specific BIS licence or conformity evidence. Do not reuse footwear attributes or treat a footwear listing as a toy listing.</p>
    </section>
  </>;
}
