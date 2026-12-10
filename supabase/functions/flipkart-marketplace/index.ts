import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("OPS_ALLOWED_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

const API_BASE = "https://api.flipkart.net/sellers";
const TOKEN_URL = "https://api.flipkart.net/oauth-service/oauth/token?grant_type=client_credentials&scope=Seller_Api";

type Action = "connection_test" | "create_listing" | "update_listing" | "update_price" | "update_inventory" | "get_listings" | "search_listings";

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

function asObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Expected a JSON object.");
  return value as Record<string, unknown>;
}

async function getAccessToken(appId: string, appSecret: string): Promise<string> {
  const basic = btoa(`${appId}:${appSecret}`);
  const response = await fetch(TOKEN_URL, {
    method: "GET",
    headers: { Authorization: `Basic ${basic}`, Accept: "application/json" },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || typeof data.access_token !== "string") {
    throw new Error(`Flipkart token request failed (${response.status}): ${JSON.stringify(data).slice(0, 1200)}`);
  }
  return data.access_token;
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json(405, { error: "Method not allowed." });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const appId = Deno.env.get("FLIPKART_APP_ID");
  const appSecret = Deno.env.get("FLIPKART_APP_SECRET");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) return json(500, { error: "Operations Supabase environment is incomplete." });

  const authorization = request.headers.get("Authorization") ?? "";
  const jwt = authorization.replace(/^Bearer\s+/i, "");
  if (!jwt) return json(401, { error: "A signed-in Operations user is required." });

  const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: `Bearer ${jwt}` } }, auth: { persistSession: false } });
  const { data: userData, error: userError } = await userClient.auth.getUser(jwt);
  if (userError || !userData.user) return json(401, { error: "Invalid or expired Operations session." });

  const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: staff, error: staffError } = await admin
    .from("staff_profiles")
    .select("role,active")
    .eq("user_id", userData.user.id)
    .maybeSingle();
  if (staffError || !staff?.active || !["owner", "admin", "manager"].includes(staff.role)) {
    return json(403, { error: "Marketplace access is restricted to active owners, admins and managers." });
  }

  if (!appId || !appSecret) {
    return json(503, { error: "Flipkart credentials are not configured. Add FLIPKART_APP_ID and FLIPKART_APP_SECRET as Edge Function secrets." });
  }

  let action: Action;
  let input: Record<string, unknown>;
  try {
    input = asObject(await request.json());
    action = input.action as Action;
    const allowed: Action[] = ["connection_test", "create_listing", "update_listing", "update_price", "update_inventory", "get_listings", "search_listings"];
    if (!allowed.includes(action)) throw new Error("Unsupported action.");
  } catch (error) {
    return json(400, { error: error instanceof Error ? error.message : "Invalid request." });
  }

  let jobId: string | null = null;
  try {
    const skuIds = Array.isArray(input.skuIds) ? input.skuIds.filter((value): value is string => typeof value === "string" && value.trim().length > 0) : [];
    const listings = input.listings && typeof input.listings === "object" && !Array.isArray(input.listings)
      ? input.listings as Record<string, unknown> : null;

    if (["create_listing", "update_listing", "update_price", "update_inventory"].includes(action)) {
      if (!listings || Object.keys(listings).length === 0 || Object.keys(listings).length > 10) {
        return json(400, { error: "Provide a non-empty SKU-to-listing map containing no more than 10 SKUs per request." });
      }
    }
    if (action === "get_listings" && (skuIds.length === 0 || skuIds.length > 10)) {
      return json(400, { error: "Provide between 1 and 10 seller SKUs." });
    }
    if (action === "search_listings" && !input.search) {
      return json(400, { error: "Provide the Flipkart listing search payload." });
    }

    const job = await admin.from("marketplace_sync_jobs").insert({
      marketplace: "flipkart",
      action,
      status: "queued",
      sku_count: listings ? Object.keys(listings).length : skuIds.length,
      request_payload: action === "connection_test" ? {} : input,
      created_by: userData.user.id,
      started_at: new Date().toISOString(),
    }).select("id").single();
    if (!job.error) jobId = job.data.id;

    const token = await getAccessToken(appId, appSecret);
    if (action === "connection_test") {
      if (jobId) await admin.from("marketplace_sync_jobs").update({ status: "success", http_status: 200, response_payload: { connected: true }, completed_at: new Date().toISOString() }).eq("id", jobId);
      return json(200, { connected: true, message: "Flipkart authentication succeeded." });
    }

    let method = "POST";
    let path = "";
    let body: unknown = undefined;
    if (action === "create_listing") { path = "/listings/v3"; body = listings; }
    if (action === "update_listing") { path = "/listings/v3/update"; body = listings; }
    if (action === "update_price") { path = "/listings/v3/update/price"; body = listings; }
    if (action === "update_inventory") { path = "/listings/v3/update/inventory"; body = listings; }
    if (action === "get_listings") { method = "GET"; path = `/listings/v3/${skuIds.map(encodeURIComponent).join(",")}`; }
    if (action === "search_listings") { path = "/listings/v3/search"; body = input.search; }

    const response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json", "Content-Type": "application/json; charset=utf-8" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const result = await response.json().catch(() => ({}));
    const hasSkuFailure = result && typeof result === "object" && Object.values(result).some((value: unknown) =>
      value && typeof value === "object" && "status" in value && ["failure", "warning"].includes(String((value as Record<string, unknown>).status).toLowerCase())
    );
    const status = !response.ok ? "failed" : hasSkuFailure ? "partial" : "success";
    if (response.ok && Array.isArray(input.mappings)) {
      const responseMap = result && typeof result === "object" ? result as Record<string, Record<string, unknown>> : {};
      const mappingRows = input.mappings.flatMap((raw: unknown) => {
        if (!raw || typeof raw !== "object") return [];
        const item = raw as Record<string, unknown>;
        const sku = typeof item.seller_sku === "string" ? item.seller_sku : "";
        const flipkartProductId = typeof item.flipkart_product_id === "string" ? item.flipkart_product_id : "";
        const remoteStatus = String(responseMap[sku]?.status ?? "success").toLowerCase();
        if (!sku || !flipkartProductId || typeof item.product_id !== "string" || typeof item.variant_id !== "string" || remoteStatus === "failure") return [];
        return [{
          marketplace: "flipkart",
          product_id: item.product_id,
          variant_id: item.variant_id,
          seller_sku: sku,
          flipkart_product_id: flipkartProductId,
          flipkart_listing_id: typeof item.flipkart_listing_id === "string" ? item.flipkart_listing_id : null,
          listing_status: typeof item.listing_status === "string" ? item.listing_status : "PENDING",
          last_sync_status: remoteStatus === "warning" ? "warning" : "success",
          last_sync_at: new Date().toISOString(),
          last_error: remoteStatus === "warning" ? JSON.stringify(responseMap[sku]) : null,
          updated_at: new Date().toISOString(),
        }];
      });
      if (mappingRows.length) {
        const { error: mappingError } = await admin.from("marketplace_listing_mappings")
          .upsert(mappingRows, { onConflict: "marketplace,seller_sku" });
        if (mappingError) console.error("Flipkart mapping upsert failed:", mappingError.message);
      }
    }
    if (jobId) await admin.from("marketplace_sync_jobs").update({
      status,
      http_status: response.status,
      response_payload: result,
      error_message: response.ok ? null : JSON.stringify(result).slice(0, 2000),
      completed_at: new Date().toISOString(),
    }).eq("id", jobId);

    return json(response.ok ? 200 : response.status, { ok: response.ok, action, status, jobId, result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Flipkart request failed.";
    if (jobId) await admin.from("marketplace_sync_jobs").update({ status: "failed", error_message: message.slice(0, 2000), completed_at: new Date().toISOString() }).eq("id", jobId);
    return json(502, { error: message, jobId });
  }
});
