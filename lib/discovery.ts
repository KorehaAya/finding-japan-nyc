import type { Enums, Tables } from "./database.types";
import { getSupabase } from "./supabase";

const categories = {
  Grocery: ["grocery"],
  Stationery: ["stationery"],
  Culture: ["culture_spot"],
  "Books & manga": ["books_manga"],
  "Tea & sweets": ["cafe_tea", "bakery_sweets"],
  "Home goods": ["home_goods"],
  "Anime & games": ["anime_games"],
  Fashion: ["japanese_brand"],
} satisfies Record<string, Enums<"shop_category">[]>;

export type Category = keyof typeof categories;
export type MapEvent = Pick<Tables<"events">,
  "id" | "lat" | "lng" | "title" | "summary" | "why_go" | "starts_at" | "ends_at" |
  "venue_name" | "icon" | "source_url" | "source_level" | "updated_at" | "is_sample" | "status"
>;
export type Place = MapEvent | {
  id: string; lat: number; lng: number; title: string; reasons: string[];
};

export function expiry(place: Place) {
  return "starts_at" in place ? Date.parse(place.ends_at ?? place.starts_at) : Infinity;
}

export async function fetchPlaces(category: Category | "", signal: AbortSignal): Promise<Place[]> {
  const db = getSupabase();
  if (!db) throw new Error("Missing public Supabase settings");

  if (!category) {
    const now = new Date().toISOString();
    const { data, error } = await db.from("events")
      .select("id,lat,lng,title,summary,why_go,starts_at,ends_at,venue_name,icon,source_url,source_level,updated_at,is_sample,status")
      .eq("status", "approved")
      .or(`ends_at.gte.${now},and(ends_at.is.null,starts_at.gte.${now})`)
      .order("starts_at")
      .abortSignal(signal);
    if (error) throw error;
    // Also check at receipt, including for readers with admin privileges.
    return data.filter(event => event.status === "approved" && expiry(event) > Date.now());
  }

  const groups = await Promise.all(categories[category].map(async p_category => {
    const { data, error } = await db.rpc("search_shops", { p_category, p_limit: 200 }).abortSignal(signal);
    if (error) throw error;
    return data.map(({ shop_id, lat, lng, name, why_go }) => ({
      id: shop_id, lat, lng, title: name, reasons: why_go ?? [],
    }));
  }));
  return groups.flat();
}
