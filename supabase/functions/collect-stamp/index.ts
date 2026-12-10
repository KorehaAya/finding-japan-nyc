// collect-stamp (PRD F8). See docs/API.md.
// POST { shop_id, lat, lng, accuracy_m, find_item?, find_tags? }  (signed-in users only)
// Location is used once for the distance check and never stored; only a distance band is kept.
import { corsHeaders, json, serviceClient, userIdFrom } from "../_shared/http.ts";

const COORDS_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // Google: cached lat/lng max 30 days

type Body = {
  shop_id?: unknown;
  lat?: unknown;
  lng?: unknown;
  accuracy_m?: unknown;
  find_item?: unknown;
  find_tags?: unknown;
};

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Refresh shop coordinates from Places when they are older than 30 days (needs the server key).
async function refreshCoordsIfStale(
  admin: ReturnType<typeof serviceClient>,
  shopId: string,
): Promise<void> {
  const key = Deno.env.get("GOOGLE_PLACES_API_KEY");
  if (!key) return;
  const { data: shop } = await admin
    .from("shops")
    .select("place_id, coords_fetched_at")
    .eq("id", shopId)
    .maybeSingle();
  if (!shop || Date.now() - new Date(shop.coords_fetched_at).getTime() < COORDS_MAX_AGE_MS) return;
  try {
    const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(shop.place_id)}`, {
      headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": "location" },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return;
    const place = await res.json();
    const lat = place?.location?.latitude, lng = place?.location?.longitude;
    if (isNum(lat) && isNum(lng)) {
      await admin.from("shops")
        .update({ lat, lng, coords_fetched_at: new Date().toISOString() })
        .eq("id", shopId);
    }
  } catch {
    // Keep the stored coordinates; the check still runs.
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);

  const admin = serviceClient();
  const userId = await userIdFrom(req, admin);
  if (!userId) return json({ ok: false, error: "not_signed_in" }, 401);

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, error: "bad_input" }, 400);
  }

  const { shop_id, lat, lng, accuracy_m } = body;
  if (typeof shop_id !== "string" || !UUID.test(shop_id) || !isNum(lat) || !isNum(lng) || !isNum(accuracy_m)) {
    return json({ ok: false, error: "bad_input" }, 400);
  }
  const findItem = typeof body.find_item === "string" ? body.find_item.slice(0, 200) : null;
  const findTags = Array.isArray(body.find_tags)
    ? body.find_tags.filter((t): t is string => typeof t === "string").slice(0, 12).map((t) => t.slice(0, 40))
    : [];

  await refreshCoordsIfStale(admin, shop_id);

  const { data, error } = await admin.rpc("collect_stamp", {
    p_user: userId,
    p_shop: shop_id,
    p_lat: lat,
    p_lng: lng,
    p_accuracy_m: accuracy_m,
    p_find_item: findItem,
    p_find_tags: findTags,
  });
  if (error) {
    console.error("collect_stamp failed", error.message);
    return json({ ok: false, error: "server_error" }, 500);
  }
  return json(data, 200);
});
