import { eventIcons } from "../components/icons";
import type { Enums, Tables } from "./database.types";
import { sessionsFor, type EventRow, type EventSeries, type EventType, type MapEvent } from "./events";
import type { Point } from "./map";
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
export type Shop = Pick<Tables<"shops">,
  "id" | "name" | "lat" | "lng" | "category" | "address" | "borough" | "website" | "instagram" |
  "hours_text" | "hours_weekly" | "hours_checked_at" | "hours_source_url" | "why_go" |
  "popularity_30d" | "verified" | "tradition" | "tradition_admin" | "tradition_votes" |
  "flag_count" | "flag_reason"
>;
export type ShopPin = Pick<Shop, "id" | "lat" | "lng" | "name" | "category">;
export type Place = ShopPin | MapEvent;

function database() {
  const db = getSupabase();
  if (!db) throw new Error("Missing public Supabase settings");
  return db;
}

export async function fetchEvents(signal: AbortSignal): Promise<EventSeries[]> {
  const { data, error } = await database().from("events")
    .select("id,lat,lng,title,summary,why_go,starts_at,ends_at,last_ends_at,occurrences,schedule_text,venue_name,address,shop_id,event_type,price,photo_url,source_url,source_level,updated_at,is_sample,status")
    .eq("status", "approved")
    .gte("last_ends_at", new Date().toISOString())
    .order("starts_at")
    .abortSignal(signal)
    // event_type is live ahead of the generated types on main.
    .overrideTypes<EventRow[], { merge: false }>();
  if (error) throw error;
  return data.map(row => ({
    ...row,
    sessions: sessionsFor(row),
    event_type: row.event_type && Object.hasOwn(eventIcons, row.event_type)
      ? row.event_type as EventType : "other",
  }));
}

export async function fetchShop(id: string, signal: AbortSignal): Promise<Shop | null> {
  const { data, error } = await database().from("shops")
    .select("id,name,lat,lng,category,address,borough,website,instagram,hours_text,hours_weekly,hours_checked_at,hours_source_url,why_go,popularity_30d,verified,tradition,tradition_admin,tradition_votes,flag_count,flag_reason")
    .eq("status", "approved")
    .eq("id", id)
    .abortSignal(signal)
    .maybeSingle();
  if (error?.code === "22P02") return null;
  if (error) throw error;
  return data;
}

export async function fetchShops(category: Category | "", venue: Point | null, signal: AbortSignal, radius = 1000) {
  const queries = venue
    ? [{ p_lat: venue.lat, p_lng: venue.lng, p_radius_m: radius }]
    : category ? categories[category].map(p_category => ({ p_category })) : [];
  const groups = await Promise.all(queries.map(async params => {
    const { data, error } = await database().rpc("search_shops", { ...params, p_limit: 200 }).abortSignal(signal);
    if (error) throw error;
    return data.map(({ shop_id, lat, lng, name, category }) => ({
      id: shop_id, lat, lng, name, category,
    }));
  }));
  return groups.flat();
}
