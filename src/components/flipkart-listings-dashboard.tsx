"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

type ProductRow = {
  id: string; modelId: string; name: string; brand: string; sku: string;
  size: string; color: string; price: number; stock: number; flipkartFsn: string;
  flipkartListingId: string; listingStatus: string;
};
type ListingRow = {
  seller_sku: string; product_id: string; variant_id: string;
  external_product_id: string | null; flipkart_listing_id: string | null;
  listing_status: string | null; last_sync_status: string | null;
  last_sync_at: string | null; last_error: string | null;
};
type Filter = "All" | "Active" | "Inactive" | "Pending";

export default function FlipkartListingsDashboard({ supabase, orgId, products, onList }: {
  supabase: SupabaseClient; orgId: string; products: ProductRow[];
  onList: (product: ProductRow) => Promise<void>;
}) {
  const [rows, setRows] = useState<ListingRow[]>([]);
  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    const { data, error: fetchError } = await supabase
      .from("marketplace_variant_details")
      .select("seller_sku,product_id,variant_id,external_product_id,flipkart_listing_id,listing_status,last_sync_status,last_sync_at,last_error")
      .eq("org_id", orgId).eq("marketplace", "flipkart");
    if (fetchError) setError(fetchError.message);
    else { setRows((data || []) as ListingRow[]); setError(""); }
    setLoading(false);
    setRefreshing(false);
  }, [supabase, orgId]);

  useEffect(() => { void refresh(); }, [refresh]);

  const bySku = useMemo(() => new Map(rows.map(row => [row.seller_sku, row])), [rows]);
  const productsWithStatus = useMemo(() => products.map(product => {
    const row = bySku.get(product.sku);
    const raw = (row?.listing_status || product.listingStatus || "pending").toLowerCase();
    const status = raw === "active" ? "Active" : raw === "inactive" ? "Inactive" : "Pending";
    return { product, row, status };
  }), [products, bySku]);

  const counts = useMemo(() => ({
    All: productsWithStatus.length,
    Active: productsWithStatus.filter(x => x.status === "Active").length,
    Inactive: productsWithStatus.filter(x => x.status === "Inactive").length,
    Pending: productsWithStatus.filter(x => x.status === "Pending").length,
  }), [productsWithStatus]);

  const visible = productsWithStatus.filter(({ product, status }) =>
    (filter === "All" || status === filter) &&
    [product.name, product.brand, product.sku, product.flipkartFsn].join(" ").toLowerCase().includes(query.toLowerCase())
  );

  return <>
    <section className="metric-grid">
      <article className="metric-card"><div className="metric-top"><span>Total SKUs</span><span className="metric-icon">▤</span></div><strong className="metric-value">{counts.All}</strong><p>Size/colour variants in Operations</p></article>
      <article className="metric-card"><div className="metric-top"><span>Active</span><span className="metric-icon">✓</span></div><strong className="metric-value">{counts.Active}</strong><p>Confirmed active listing state</p></article>
      <article className="metric-card"><div className="metric-top"><span>Inactive</span><span className="metric-icon">Ⅱ</span></div><strong className="metric-value">{counts.Inactive}</strong><p>Created but not active</p></article>
      <article className="metric-card"><div className="metric-top"><span>Pending</span><span className="metric-icon">◷</span></div><strong className="metric-value">{counts.Pending}</strong><p>Not yet confirmed by Flipkart</p></article>
    </section>
    <section className="panel">
      <div className="panel-title">
        <div><h2>Flipkart listings</h2><p>One row per sellable size/colour SKU. Status is read from the Operations marketplace record.</p></div>
        <button className="button secondary" onClick={() => void refresh()} disabled={refreshing}>{refreshing ? "Refreshing…" : "↻ Refresh"}</button>
      </div>
      <div className="listing-filters">
        {(["All", "Active", "Inactive", "Pending"] as Filter[]).map(item =>
          <button key={item} className={filter === item ? "button primary" : "button secondary"} onClick={() => setFilter(item)}>{item} ({counts[item]})</button>
        )}
        <input className="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search product, brand or seller SKU…" />
      </div>
      {error && <div className="notice"><span>!</span><p>Could not load Flipkart listing statuses: {error}</p></div>}
      {loading ? <div className="empty"><strong>Loading listing status…</strong></div> :
        visible.length ? <div className="table-wrap"><table><thead><tr><th>Product / SKU</th><th>Size / colour</th><th>FSN</th><th>Listing ID</th><th>Price</th><th>Stock</th><th>Status</th><th>Last sync</th><th>Action / error</th></tr></thead><tbody>
          {visible.map(({ product, row, status }) => <tr key={product.id}>
            <td><strong>{product.name}</strong><small>{product.brand} · {product.sku}</small></td>
            <td>{product.size} / {product.color}</td>
            <td className="mono">{row?.external_product_id || product.flipkartFsn || "Not mapped"}</td>
            <td className="mono">{row?.flipkart_listing_id || product.flipkartListingId || "—"}</td>
            <td>₹{product.price.toLocaleString("en-IN")}</td><td>{product.stock}</td>
            <td><span className={status === "Active" ? "pill success" : status === "Inactive" ? "pill" : "pill warning"}>{status}</span></td>
            <td>{row?.last_sync_at ? new Date(row.last_sync_at).toLocaleString("en-IN") : "Never"}</td>
            <td>{row?.last_error ? <span className="listing-error" title={row.last_error}>{row.last_error}</span> :
              status === "Pending" ? <button className="button secondary" onClick={() => void onList(product)}>List on Flipkart</button> :
              <span className="pill">{row?.last_sync_status || "No recent sync"}</span>}</td>
          </tr>)}
        </tbody></table></div> : <div className="empty"><strong>No SKUs in this filter</strong><p>Change the status filter or add product variants in the Products section.</p></div>}
      <div className="report-note">New seller listings are submitted as INACTIVE first. A successful API request is not treated as an active listing; the status shown here comes from the recorded per-SKU listing state. Resolve any displayed error before retrying.</div>
    </section>
  </>;
}
