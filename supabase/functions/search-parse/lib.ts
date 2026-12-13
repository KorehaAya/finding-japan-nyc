// Pure helpers for search-parse (no I/O), so they can be unit-tested.
export const MAX_Q = 200;
export const MAX_TAGS = 6;

export const CATEGORIES = [
  "grocery", "stationery", "books_manga", "anime_games", "home_goods",
  "japanese_brand", "bakery_sweets", "cafe_tea", "culture_spot", "other",
] as const;
export type Category = typeof CATEGORIES[number];

export type Parsed = { mode: "item" | "category"; category: Category | null; item_name: string | null; tags: string[] };
export type Reply = Parsed & {
  source: "ai" | "cache" | "fallback" | "skipped";
  fallback: boolean;
  reason?: "empty" | "nonsense" | "timeout" | "ai_unavailable" | "rate_limited";
};

// Broad words that only stay as tags when the user typed them.
export const GENERIC = new Set([
  "anime", "manga", "collectible", "collectibles", "bakery", "snack", "snacks", "sweet bread", "sauce", "condiment",
  "food", "writing", "cookware", "kitchen", "product", "item", "goods", "stationery", "grocery", "souvenir shop",
]);

// Words that never make useful tags (they describe the search, not the item).
export const STOP = new Set([
  "a", "an", "the", "for", "of", "to", "in", "on", "at", "and", "or", "with", "near", "nearby", "me", "my", "i",
  "want", "need", "buy", "find", "where", "can", "get", "some", "any", "good", "best", "nyc", "new", "york",
  "manhattan", "brooklyn", "queens", "japanese", "japan", "shop", "shops", "store", "stores", "place", "places",
]);

export const SYSTEM = `You turn a search typed in a NYC guide to Japanese shops into structured filters.
The user may write English, Japanese or Chinese. Always answer in English.

mode:
- "item" when they want a specific product or kind of product (brand, item, flavor, size, purpose).
- "category" when they want a kind of place with no specific product ("Japanese café", "附近有没有和菓子店", "anime goods shop").

category: the one shop category most likely to sell it or to match the place:
grocery (food, drinks, pantry, snacks, instant noodles, sauces), stationery (pens, ink, notebooks, planners, paper),
books_manga (books, manga, magazines), anime_games (figures, anime goods, games, collectibles, gacha),
home_goods (tableware, ceramics, kitchen tools, textiles, furniture), japanese_brand (MUJI, Uniqlo, Daiso and other brand stores, fashion, cosmetics),
bakery_sweets (bakeries, wagashi, mochi, cakes, sweets), cafe_tea (cafés, tea houses, matcha and loose tea to drink or give, teaware for tea),
culture_spot (gardens, museums, galleries, cultural centers, temples), other. Use null only if nothing fits.

item_name (item mode only, else null): a short English name of the item, keeping brand and model, e.g. "Sakura Kit Kat", "Mount Fuji tenugui".

tags (item mode only, else []): 2 to 6 lowercase English tags that a shop listing of this item would contain.
- Most specific first: brand, product name, origin, type, material, size, year, purpose (e.g. "gift").
- Romanize Japanese names (Hepburn) or use the official English title: 静岡 → "shizuoka", 京都 → "kyoto", 呪術廻戦 → "jujutsu kaisen".
- Translate generic words to English: 緑茶 → "green tea", 筆箱/笔袋 → "pencil case", ぬいぐるみ/公仔 → "plush", 礼盒 → "gift box".
- One concept per tag, 1–2 words, singular ("tin", not "tins"). Keep numbers like years or sizes ("2027", "40g").
- No near-duplicates: "green tea" and "tin", not also "green tea tin".
- Only words that narrow the search. Do not add broad words the user did not say, such as anime, manga, collectible,
  bakery, snack, sweet bread, sauce, condiment, food, writing, cookware, kitchen, product, item.
- Never use: japanese, japan, shop, store, nyc, near me, buy, cheap, good, best, or the category name itself.

Examples (not from any test set):
"sakura kit kat to bring home" → item, grocery, "Sakura Kit Kat", ["kit kat", "sakura", "gift"]
"手ぬぐい 富士山柄" → item, home_goods, "Mount Fuji tenugui", ["tenugui", "mount fuji"]
"附近有没有抹茶咖啡店" → category, cafe_tea, null, []
"dorayaki" → item, bakery_sweets, "Dorayaki", ["dorayaki"]`;

export const SCHEMA = {
  name: "search_filters",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["mode", "category", "item_name", "tags"],
    properties: {
      mode: { type: "string", enum: ["item", "category"] },
      category: { anyOf: [{ type: "string", enum: [...CATEGORIES] }, { type: "null" }] },
      item_name: { type: ["string", "null"] },
      tags: { type: "array", items: { type: "string" } },
    },
  },
};

export function normalize(q: string): string {
  return q.normalize("NFKC").replace(/\s+/g, " ").trim().slice(0, MAX_Q);
}

// Empty or nonsense input is answered without the AI.
export function skipReason(q: string): "empty" | "nonsense" | null {
  if (!q) return "empty";
  if (!/[\p{L}\p{N}]/u.test(q)) return "nonsense";                    // only symbols / emoji
  const compact = q.replace(/\s/g, "");
  if (/^(.)\1+$/u.test(compact)) return "nonsense";                    // "aaaaa", "？？？"
  if (/^[a-z]$/i.test(compact)) return "nonsense";                     // one Latin letter
  if (/^[a-z\s]+$/i.test(q) && compact.length >= 5 && !/[aeiouy]/i.test(compact)) return "nonsense"; // "sdfghj"
  if (isKeyboardRun(compact.toLowerCase())) return "nonsense";         // "asdfgh", "qwerty", "hjkl"
  return null;
}

const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890"];
// True when the whole input is a run of 4+ neighbouring keys on one keyboard row (either direction).
function isKeyboardRun(s: string): boolean {
  if (s.length < 4) return false;
  return ROWS.some((row) => row.includes(s) || [...row].reverse().join("").includes(s));
}

// Plain keyword search from her own words (PRD F3 fallback).
export function keywordFallback(q: string): Parsed {
  const tags = [...new Set(
    q.toLowerCase().split(/[\s,.;:!?、。，！？・/]+/u)
      .map((t) => t.trim())
      .filter((t) => t.length > 1 && !STOP.has(t)),
  )].slice(0, MAX_TAGS);
  return { mode: "item", category: null, item_name: q || null, tags };
}

export function clean(p: Parsed, q = ""): Parsed {
  const typed = q.toLowerCase();
  const category = CATEGORIES.includes(p.category as Category) ? p.category : null;
  if (p.mode === "category") return { mode: "category", category, item_name: null, tags: [] };
  const tags = [...new Set(
    (p.tags ?? []).map((t) => String(t).toLowerCase().normalize("NFKC").trim().slice(0, 40))
      .filter((t) => t && !STOP.has(t) && t !== category && (!GENERIC.has(t) || typed.includes(t))),
  )].slice(0, MAX_TAGS);
  const item = typeof p.item_name === "string" && p.item_name.trim() ? p.item_name.trim().slice(0, MAX_Q) : null;
  return { mode: "item", category, item_name: item, tags };
}

