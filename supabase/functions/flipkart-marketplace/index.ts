import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigin = Deno.env.get("OPS_ALLOWED_ORIGIN") ?? "*";
const corsHeaders = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const API_BASE = "https://api.flipkart.net/sellers";
const TOKEN_URL = "https://api.flipkart.net/oauth-service/oauth/token?grant_type=client_credentials&scope=Seller_Api";

type Action = "connection_test" | "create_listing" | "update_listing" | "update_price" | "update_inventory" | "get_listings" | "search_listings";
type JsonObject = Record<string, unknown>;

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}
function object(value: unknown, label: string): JsonObject {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(label + " must be a JSON object.");
  return value as JsonObject;
}
function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
async function getAccessToken(appId: string, appSecret: string): Promise<string> {
  const response = await fetch(TOKEN_URL, {
    method: "GET",
    headers: { Authorization: "Basic " + btoa(appId + ":" + appSecret), Accept: "application/json" },
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !nonEmpty(result.access_token)) {
    throw new Error("Flipkart token request failed (" + response.status + "): " + JSON.stringify(result).slice(0, 1200));
  }
  return result.access_token;
}
function validateCreateListing(sku: string, raw: unknown, storedFsn: string, locationId: string, approvalRequired: boolean, approvalStatus: string) {
  const listing = object(raw, "Listing for SKU " + sku);
  if (approvalRequired && approvalStatus !== "approved") {
    throw new Error("SKU " + sku + " is blocked: brand approval is " + approvalStatus + ". Do not publish until Seller Hub approval is confirmed.");
  }
  if (!nonEmpty(storedFsn) || !/^[A-Za-z0-9]{13,16}$/.test(storedFsn)) throw new Error("SKU " + sku + " has no valid 13–16 character Flipkart FSN mapped in Operations.");
  if (listing.product_id !== storedFsn) throw new Error("SKU " + sku + " payload FSN does not match the FSN saved in Operations.");
  const price = object(listing.price, "price for SKU " + sku);
  const tax = object(listing.tax, "tax for SKU " + sku);
  const fulfillment = object(listing.fulfillment, "fulfillment for SKU " + sku);
  const locations = Array.isArray(listing.locations) ? listing.locations : [];
  const address = object(listing.address_label, "address_label for SKU " + sku);
  const required = [
    ["price.mrp", price.mrp], ["price.selling_price", price.selling_price],
    ["tax.hsn", tax.hsn], ["tax.tax_code", tax.tax_code],
    ["listing_status", listing.listing_status], ["fulfillment_profile", listing.fulfillment_profile],
    ["fulfillment.shipping_provider", fulfillment.shipping_provider],
    ["fulfillment.procurement_type", fulfillment.procurement_type],
  ] as Array<[string, unknown]>;
  for (const [name, value] of required) if (value === undefined || value === null || value === "") throw new Error("SKU " + sku + " is missing mandatory field " + name + ".");
  if (!["ACTIVE", "INACTIVE"].includes(String(listing.listing_status))) throw new Error("SKU " + sku + " listing_status must be ACTIVE or INACTIVE.");
  if (!Number.isInteger(Number(price.mrp)) || !Number.isInteger(Number(price.selling_price)) || Number(price.mrp) < 0 || Number(price.selling_price) < 0) throw new Error("SKU " + sku + " MRP and selling price must be non-negative integer values.");
  if (!["NON_FBF", "FBF_LITE", "FBF", "FBF_AND_FBF_LITE", "FBF_AND_NON_FBF"].includes(String(listing.fulfillment_profile))) throw new Error("SKU " + sku + " has an unsupported fulfillment_profile.");
  if (!["FLIPKART", "SELLER", "FLIPKART_SELLER"].includes(String(fulfillment.shipping_provider))) throw new Error("SKU " + sku + " has an unsupported shipping_provider.");
  if (!["REGULAR", "EXPRESS", "INTERNATIONAL", "MADE_TO_ORDER", "DOMESTIC"].includes(String(fulfillment.procurement_type))) throw new Error("SKU " + sku + " has an unsupported procurement_type.");
  if (locations.length !== 1) throw new Error("SKU " + sku + " must contain exactly one authorised seller location.");
  const location = object(locations[0], "location for SKU " + sku);
  if (!nonEmpty(location.id) || location.id !== locationId) throw new Error("SKU " + sku + " location ID does not match the seller location saved in Operations.");
  if (!["ENABLED", "DISABLED"].includes(String(location.status)) || !Number.isInteger(Number(location.inventory)) || Number(location.inventory) < 0) {
    throw new Error("SKU " + sku + " has invalid location status or inventory.");
  }
  for (const field of ["manufacturer_details", "packer_details", "countries_of_origin"]) {
    if (!Array.isArray(address[field]) || !(address[field] as unknown[]).some(nonEmpty)) throw new Error("SKU " + sku + " is missing address_label." + field + ".");
  }
  const packages = Array.isArray(listing.packages) ? listing.packages : [];
  for (const pkgRaw of packages) {
    const pkg = object(pkgRaw, "package for SKU " + sku);
    if (!nonEmpty(pkg.name)) throw new Error("SKU " + sku + " package.name is mandatory.");
    if (pkg.dimensions) {
      const dimensions = object(pkg.dimensions, "package dimensions for SKU " + sku);
      for (const key of ["length", "breadth", "height"]) if (!Number.isFinite(Number(dimensions[key])) || Number(dimensions[key]) <= 0) throw new Error("SKU " + sku + " package dimension " + key + " must be greater than zero.");
      if (!Number.isFinite(Number(pkg.weight)) || Number(pkg.weight) <= 0) throw new Error("SKU " + sku + " package weight is mandatory when dimensions are provided.");
    }
  }
}
Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json(405, { error: "Method not allowed." });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) return json(500, { error: "Operations Supabase environment is incomplete." });

  const jwt = (request.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!jwt) return json(401, { error: "A signed-in Operations user is required." });
  const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: "Bearer " + jwt } }, auth: { persistSession: false } });
  const { data: userData, error: userError } = await userClient.auth.getUser(jwt);
  if (userError || !userData.user) return json(401, { error: "Invalid or expired Operations session." });

  const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  let input: JsonObject;
  let action: Action;
  let orgId: string;
  try {
    input = object(await request.json(), "Request");
    action = input.action as Action;
    const allowed: Action[] = ["connection_test", "create_listing", "update_listing", "update_price", "update_inventory", "get_listings", "search_listings"];
    if (!allowed.includes(action)) throw new Error("Unsupported Flipkart action.");
    if (!nonEmpty(input.orgId)) throw new Error("orgId is required.");
    orgId = input.orgId;
  } catch (error) {
    return json(400, { error: error instanceof Error ? error.message : "Invalid request." });
  }

  const { data: membership, error: membershipError } = await admin.from("org_memberships")
    .select("org_id,role").eq("org_id", orgId).eq("user_id", userData.user.id).eq("status", "active").maybeSingle();
  if (membershipError || !membership) return json(403, { error: "No active membership for this Operations organisation." });
  const { data: permission, error: permissionError } = await admin.from("role_permissions")
    .select("permission_key").eq("role", membership.role).eq("permission_key", "catalog.write").maybeSingle();
  if (permissionError || !permission) return json(403, { error: "Marketplace operations require catalogue write permission." });

  const appId = Deno.env.get("FLIPKART_APP_ID");
  const appSecret = Deno.env.get("FLIPKART_APP_SECRET");
  if (!appId || !appSecret) return json(503, { error: "Flipkart credentials are not configured. Add FLIPKART_APP_ID and FLIPKART_APP_SECRET as Supabase Edge Function secrets." });

  const skuIds = Array.isArray(input.skuIds) ? input.skuIds.filter(nonEmpty) : [];
  const listings = input.listings && typeof input.listings === "object" && !Array.isArray(input.listings) ? input.listings as JsonObject : null;
  if (["create_listing", "update_listing", "update_price", "update_inventory"].includes(action)) {
    if (!listings || Object.keys(listings).length === 0 || Object.keys(listings).length > 10) return json(400, { error: "Provide 1–10 seller SKUs per request." });
  }
  if (action === "get_listings" && (skuIds.length === 0 || skuIds.length > 10)) return json(400, { error: "Provide 1–10 seller SKUs." });
  if (action === "search_listings" && !input.search) return json(400, { error: "Provide the Flipkart listing search payload." });

  let jobId: string | null = null;
  try {
    if (["create_listing", "update_listing", "update_price", "update_inventory"].includes(action)) {
      const skus = Object.keys(listings ?? {});
      const { data: mappings, error: mappingError } = await admin.from("marketplace_variant_details")
        .select("seller_sku,product_id,variant_id,external_product_id,listing_status")
        .eq("org_id", orgId).eq("marketplace", "flipkart").in("seller_sku", skus);
      if (mappingError) throw new Error("Could not verify Flipkart SKU mappings: " + mappingError.message);
      const mappingBySku = new Map((mappings ?? []).map(row => [row.seller_sku, row]));
      const productIds = [...new Set((mappings ?? []).map(row => row.product_id))];
      const { data: productDetails, error: detailError } = await admin.from("marketplace_product_details")
        .select("product_id,flipkart_location_id,brand_approval_required,brand_approval_status")
        .eq("org_id", orgId).eq("marketplace", "flipkart").in("product_id", productIds);
      if (detailError) throw new Error("Could not verify Flipkart product readiness: " + detailError.message);
      const detailsByProduct = new Map((productDetails ?? []).map(row => [row.product_id, row]));
      for (const sku of skus) {
        const mapping = mappingBySku.get(sku);
        if (!mapping) throw new Error("SKU " + sku + " has not been mapped to a Flipkart FSN in Operations.");
        const detail = detailsByProduct.get(mapping.product_id);
        if (!detail) throw new Error("SKU " + sku + " is missing its Flipkart product details.");
        if (detail.brand_approval_required && detail.brand_approval_status !== "approved") {
          throw new Error("SKU " + sku + " is blocked until brand approval is approved.");
        }
        if (action === "create_listing") {
          if (!["unmapped", "error"].includes(mapping.listing_status)) throw new Error("SKU " + sku + " already has a Flipkart listing state. Use update_listing instead of creating it again.");
          validateCreateListing(sku, listings?.[sku], mapping.external_product_id ?? "", detail.flipkart_location_id ?? "", detail.brand_approval_required, detail.brand_approval_status);
        }
        if (action === "update_listing" && ["unmapped", "error"].includes(mapping.listing_status)) throw new Error("SKU " + sku + " has no successfully created Flipkart listing to update.");
        if (["update_price", "update_inventory"].includes(action) && !["active", "inactive"].includes(mapping.listing_status)) throw new Error("SKU " + sku + " must have an active or inactive Flipkart listing before price or inventory updates.");
        if (action === "update_inventory") {
          const inventoryUpdate = object(listings?.[sku], "Inventory update for SKU " + sku);
          if (inventoryUpdate.product_id !== mapping.external_product_id) throw new Error("SKU " + sku + " inventory payload FSN does not match the saved Flipkart mapping.");
          const locations = Array.isArray(inventoryUpdate.locations) ? inventoryUpdate.locations : [];
          if (locations.length !== 1) throw new Error("SKU " + sku + " must contain exactly one authorised seller location.");
          const location = object(locations[0], "Inventory location for SKU " + sku);
          if (location.id !== detail.flipkart_location_id) throw new Error("SKU " + sku + " location does not match the authorised seller location saved in Operations.");
          if (!Number.isInteger(Number(location.inventory)) || Number(location.inventory) < 0) throw new Error("SKU " + sku + " inventory must be a non-negative whole number.");
        }
      }
    }

    const job = await admin.from("marketplace_sync_jobs").insert({
      org_id: orgId, marketplace: "flipkart", action, status: "queued",
      sku_count: listings ? Object.keys(listings).length : skuIds.length,
      request_payload: action === "connection_test" ? {} : input,
      created_by: userData.user.id, started_at: new Date().toISOString(),
    }).select("id").single();
    if (job.error) throw new Error("Could not create Flipkart sync audit record: " + job.error.message);
    jobId = job.data.id;

    const token = await getAccessToken(appId, appSecret);
    if (action === "connection_test") {
      await admin.from("marketplace_sync_jobs").update({ status: "success", http_status: 200, response_payload: { connected: true }, completed_at: new Date().toISOString() }).eq("id", jobId);
      return json(200, { connected: true, message: "Flipkart authentication succeeded.", jobId });
    }

    let method = "POST";
    let path = "";
    let body: unknown;
    if (action === "create_listing") { path = "/listings/v3"; body = listings; }
    if (action === "update_listing") { path = "/listings/v3/update"; body = listings; }
    if (action === "update_price") { path = "/listings/v3/update/price"; body = listings; }
    if (action === "update_inventory") { path = "/listings/v3/update/inventory"; body = listings; }
    if (action === "get_listings") { method = "GET"; path = "/listings/v3/" + skuIds.map(encodeURIComponent).join(","); }
    if (action === "search_listings") { path = "/listings/v3/search"; body = input.search; }

    const response = await fetch(API_BASE + path, {
      method,
      headers: { Authorization: "Bearer " + token, Accept: "application/json", "Content-Type": "application/json; charset=utf-8" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const result = await response.json().catch(() => ({}));
    const responseMap = result && typeof result === "object" ? result as Record<string, Record<string, unknown>> : {};
    const values = Object.values(responseMap);
    const hasSkuFailure = values.some(value => value && typeof value === "object" && ["failure", "warning"].includes(String(value.status).toLowerCase()));
    const missingInventoryResults = action === "update_inventory" && Object.keys(listings ?? {}).some(sku => !responseMap[sku] || !nonEmpty(responseMap[sku].status));
    const status = !response.ok ? "failed" : hasSkuFailure || missingInventoryResults ? "partial" : "success";

    if (listings && ["create_listing", "update_listing", "update_inventory", "update_price"].includes(action)) {
      const now = new Date().toISOString();
      for (const sku of Object.keys(listings)) {
        const remote = responseMap[sku] ?? {};
        const remoteStatus = String(remote.status ?? (response.ok && action !== "update_inventory" ? "success" : "failure")).toLowerCase();
        const missingInventoryStatus = action === "update_inventory" && !nonEmpty(remote.status);
        const update: Record<string, unknown> = {
          last_sync_status: remoteStatus,
          last_sync_at: now,
          last_error: missingInventoryStatus ? "Flipkart did not return a per-SKU inventory status." : remoteStatus === "failure" || remoteStatus === "warning" ? JSON.stringify(remote).slice(0, 2000) : null,
          updated_at: now,
        };
        if (action === "create_listing" || action === "update_listing") {
          update.listing_status = remoteStatus === "failure" ? "error" : remoteStatus === "warning" ? "pending" : String((listings[sku] as JsonObject).listing_status ?? "INACTIVE").toLowerCase();
        }
        const { error: syncUpdateError } = await admin.from("marketplace_variant_details").update(update)
          .eq("org_id", orgId).eq("marketplace", "flipkart").eq("seller_sku", sku);
        if (syncUpdateError) console.error("Could not update Flipkart sync state for", sku, syncUpdateError.message);
      }
    }
    await admin.from("marketplace_sync_jobs").update({
      status, http_status: response.status, response_payload: result,
      error_message: response.ok ? null : JSON.stringify(result).slice(0, 2000),
      completed_at: new Date().toISOString(),
    }).eq("id", jobId);

    return json(response.ok ? 200 : response.status, { ok: response.ok, action, status, jobId, result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Flipkart request failed.";
    if (jobId) await admin.from("marketplace_sync_jobs").update({ status: "failed", error_message: message.slice(0, 2000), completed_at: new Date().toISOString() }).eq("id", jobId);
    return json(400, { error: message, jobId });
  }
});
