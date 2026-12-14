import { Constants } from "./database.types";
import type { Point } from "./map";
import { keywords, results, searchArgs, type Query } from "./search";
import { getSupabase } from "./supabase";

type Parsed = Query & { source: "ai" | "cache" | "fallback" | "skipped" };

export async function parseSearch(text: string, signal: AbortSignal): Promise<Query | null> {
  const db = getSupabase();
  if (!db) return keywords(text);
  try {
    const { data, error } = await db.functions.invoke<Parsed>("search-parse", {
      body: { q: text }, signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
    });
    if (error || !data) return keywords(text);
    if (data.source === "skipped") return null;
    const category = data.category && Constants.public.Enums.shop_category.includes(data.category)
      ? data.category : null;
    if (data.mode === "category" && category) {
      return { mode: "category", category, tags: [], item_name: null, fallback: !!data.fallback };
    }
    if (data.mode !== "item" || !Array.isArray(data.tags)) return keywords(text);
    return { mode: "item", category, tags: [...new Set(data.tags)].slice(0, 6),
      item_name: data.item_name || text, fallback: !!data.fallback };
  } catch {
    return keywords(text);
  }
}

export async function searchShops(query: Query, position: Point | undefined, signal: AbortSignal) {
  const db = getSupabase();
  if (!db) throw new Error("Search unavailable");
  const { data, error } = await db.rpc("search_shops", searchArgs(query, position)).abortSignal(signal);
  if (error) throw error;
  return results(data, query.mode);
}
