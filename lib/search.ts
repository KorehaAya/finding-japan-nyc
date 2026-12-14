import type { Database } from "./database.types";
import type { ShopPin } from "./discovery";
import type { Point } from "./map";

type Search = Database["public"]["Functions"]["search_shops"];
// The deployed RPC includes match_kind ahead of the generated types on main.
type Row = Search["Returns"][number] & { match_kind?: string | null };
export type Query = {
  mode: "item" | "category";
  category: ShopPin["category"] | null;
  item_name: string | null;
  tags: string[];
  fallback: boolean;
};

export const sourceNames = {
  claimed_shop: "Shop confirmed", official: "Official", user_report: "Visitor report", social: "Social post",
};

export type Sighting = {
  source_level: keyof typeof sourceNames;
  source_url: string | null;
  seen_at: string;
  age_days: number;
  item_name: string;
  item_status: "seen" | "out_of_stock" | "reported_missing";
  is_sample: boolean;
  unverified: boolean;
};
export type Hit = ShopPin & {
  kind: "lead" | "likely" | "category";
  sighting: Sighting | null;
  reason?: string;
  claimed: boolean;
};

export function meaningful(text: string) {
  const s = text.trim().toLowerCase();
  if (!/\p{L}/u.test(s) || /^(.)\1{2,}$/u.test(s)) return false;
  return s.length < 4 || !["qwertyuiop", "asdfghjkl", "zxcvbnm"].some(row => row.includes(s));
}

export function keywords(text: string): Query {
  const item_name = text.trim();
  const words = item_name.toLowerCase().split(/\s+/);
  return { mode: "item", item_name, tags: [...new Set(words)].slice(0, 6), category: null, fallback: true };
}

export function searchArgs(query: Query, position?: Point): Search["Args"] {
  return {
    ...(query.category && { p_category: query.category }),
    ...(query.mode === "item" && { p_tags: query.tags, p_item: query.item_name || undefined }),
    ...(position && { p_lat: position.lat, p_lng: position.lng }),
    p_limit: 50,
  };
}

// Keep the RPC's ranking. Never turn a shop suggestion into a stock claim.
export function results(rows: Row[], mode: Query["mode"]): Hit[] {
  return rows.flatMap(row => {
    const kind = mode === "category" ? "category" : row.match_kind === "likely" ? "likely" : "lead";
    const sighting = kind === "lead" ? row.best_sighting as Sighting | null : null;
    if (kind === "lead" && (!sighting || !Object.hasOwn(sourceNames, sighting.source_level)
      || !Number.isFinite(Date.parse(sighting.seen_at)) || !Number.isFinite(sighting.age_days)
      || sighting.age_days < 0 || sighting.age_days > 180)) return [];
    return [{
      id: row.shop_id, name: row.name, lat: row.lat, lng: row.lng, category: row.category,
      kind, sighting, reason: row.why_go?.[0], claimed: row.claimed,
    }];
  });
}

export function freshness(days: number) {
  const weeks = Math.floor(days / 7);
  const seen = days === 0 ? "Seen today" : days === 1 ? "Seen 1 day ago" :
    days > 30 && days <= 90 ? `Seen ${weeks} weeks ago` : `Seen ${days} days ago`;
  const label = days <= 30 ? "Recent" : days <= 90 ? "May have changed" : "Old lead";
  return { seen, label };
}

export function withoutTag(query: Query, tag: string) {
  return { ...query, tags: query.tags.filter(t => t !== tag) };
}

// Only probe alternatives after an empty response. Never reparse the user's text.
export async function bestRemoval(query: Query, count: (query: Query) => Promise<number>) {
  const options = await Promise.all(query.tags.map(async tag => ({
    tag, gain: await count(withoutTag(query, tag)),
  })));
  return options.sort((a, b) => b.gain - a.gain)[0];
}
