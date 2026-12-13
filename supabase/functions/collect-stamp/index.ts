// collect-stamp (PRD F8). See docs/API.md.
// POST { shop_id, lat, lng, accuracy_m, find_item?, find_tags? }  (signed-in users only)
// Location is used once for the distance check and never stored; only a distance band is kept.
// Shop coordinates come from `shops` (open data we own), so no refresh is needed.
import { corsHeaders, json, serviceClient, userIdFrom } from "../_shared/http.ts";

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
