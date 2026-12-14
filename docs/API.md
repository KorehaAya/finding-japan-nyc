# API for the frontend

Backend: Supabase project `tnjxxxzwdtcyykrnnmdw`. Types: `lib/database.types.ts` (generated, don't edit).

```ts
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
export const supabase = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
```

Status of each endpoint: **live** = deployed and tested at the database level; **planned** = shape fixed, not built yet (needs API keys).

| What | How | Auth | Status |
|---|---|---|---|
| Search / category list | `rpc("search_shops")` | none | live |
| Collect a stamp | `functions.invoke("collect-stamp")` | signed in | live |
| Answer stamp questions | `rpc("answer_stamp")` | signed in | live |
| Goshuin book | `from("stamps")` | signed in | live |
| Shop page | `from("shops")` by id | none | live |
| Events on the map | `from("events")` | none | live (10 events imported 2026-12-12, pending review) |
| Category motifs | `from("stamp_motifs")` | none | live |
| Saves | `from("saves")` | signed in | live |
| Parse a search query (AI tags) | `functions.invoke("search-parse")` | none | live |
| ~~Live shop details (Places)~~ | — | — | dropped for v1: the shop page reads `shops` (hours from official sites) |

Expected outcomes (too far, already collected…) come back as `{ ok: false, error }` with HTTP 200 so the UI can show a message. HTTP 4xx/5xx means a bug or missing sign-in.

---

## Auth (F12)

Email magic link: `supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin } })`.
Browse and search work signed out. Stamps, saves (and later find cards) need a session. A `profiles` row is created automatically on first sign-in (`role` = `user`).

Anonymous sign-in is **off** until Aya decides (open question).

---

## search_shops (F3, F4)

```ts
const { data, error } = await supabase.rpc("search_shops", {
  p_tags: ["uji", "tin"],        // detail tags; lowercase not required
  p_item: "matcha tin",          // optional item words
  p_category: "cafe_tea",        // optional, shop_category enum
  p_lat: 40.75, p_lng: -73.98,   // optional; omit when location is denied (no distances)
  p_radius_m: 1000,              // optional, e.g. "See nearby shops" = 1000
  p_limit: 50,                   // 1..200
});
```

**Modes**
- **Item mode** (any tag or `p_item`): first every shop with a matching lead from the last 180 days (`match_kind: "lead"`; order: match quality → leads over 90 days last → source level → newest → distance). Then **places likely to carry it** (`match_kind: "likely"`): approved shops without a lead whose name or why-go text contains a tag or the item words, or whose category equals `p_category`. Likely rows are ordered by name hits, then why-go hits, then category, then distance. In item mode `p_category` is a ranking hint, not a filter, so pass the parsed category from `search-parse`.
- **Category / browse mode** (no tags, no item): approved shops, nearest first (then popularity, then name).

**Keyword fallback** (F3, AI failed or timed out): call it with `p_item` = her raw words and `p_tags` = her words split on spaces.

**Removing a tag** (F3): call again with fewer tags. No AI call.

**No results** (F3): call again with `p_category` only (same category nearby), or with one tag removed.

**Row**

| Field | Notes |
|---|---|
| `shop_id`, `place_id`, `name`, `category`, `lat`, `lng` | `name` is our curated name; `place_id` is always null in v1 (optional Google adapter). Address, links and hours: read the shop row (below) |
| `distance_m` | null when no location was sent |
| `tradition` | 0 = traditional … 1 = modern/fusion; **null = hide the spectrum** (fewer than 3 votes and no admin value) |
| `popularity_30d` | distinct stamp collectors in 30 days |
| `why_go` | short tags |
| `verified`, `claimed` | `claimed` = has a verified owner → show Ask the shop / Find card |
| `match_score` | 0 in category mode; for likely rows: 2 per tag in the name + 1 per tag in why-go + 2 if the item words are in the name + 1 for the category |
| `match_kind` | `lead` (has a matching lead, `best_sighting` set), `likely` (no lead: show **"No recent sighting · Places likely to carry it"**), `null` in category mode |
| `best_sighting` | null in category mode, else the object below |

`best_sighting`:

```jsonc
{
  "id": "…", "item_name": "Uji Matcha Tin 40g", "tags": ["matcha","tin","uji"],
  "source_level": "official",        // claimed_shop | official | user_report | social
  "source_url": "https://…",         // may be null for visitor reports
  "seen_at": "2026-11-30T22:27:27Z", "age_days": 10,
  "freshness": "fresh",              // fresh (0–30 d) | may_have_changed (31–90) | old (91–180)
  "item_status": "seen",             // seen | out_of_stock | reported_missing
  "unverified": false,               // true for social-only leads → show "Unverified"
  "is_sample": false                 // true → show "Sample data"
}
```

Badges (PRD §8): `claimed_shop` → "Shop confirmed", `official` → "Official", `user_report` → "Visitor report", `social` → "Social post".
Labels: `fresh` → "Seen X days ago"; `may_have_changed` → "Seen X weeks ago · may have changed"; `old` → "Old lead" (gray).

---

## collect-stamp (F8)

Read location once: `navigator.geolocation.getCurrentPosition(cb, err, { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 })`.

```ts
const { data } = await supabase.functions.invoke("collect-stamp", {
  body: {
    shop_id, lat: pos.coords.latitude, lng: pos.coords.longitude,
    accuracy_m: pos.coords.accuracy,
    // Only when the device holds a find intent for this shop from the last 24 h:
    find_item: "uji matcha tin", find_tags: ["uji", "tin"],
  },
});
```

Coordinates are used for the check only; the server stores a distance band, never her position.

**Responses** (HTTP 200)

| `data` | UI |
|---|---|
| `{ ok: true, already_collected: false, stamp, ask_questions: true, ask_found }` | seal-press animation → question sheet; show question 4 only if `ask_found` |
| `{ ok: true, already_collected: true, stamp, ask_questions, ask_found }` | "You already have today's stamp" → open that book page; show questions if `ask_questions` |
| `{ ok: false, error: "too_far", distance_m, need_within_m: 500 }` | "Get closer" + distance |
| `{ ok: false, error: "location_too_rough", accuracy_m }` | note on turning on Precise Location + retry (accuracy worse than 500 m) |
| `{ ok: false, error: "shop_not_found" }` | shop not approved / wrong id |
| `{ ok: false, error: "bad_input" }` (HTTP 400), `not_signed_in` (HTTP 401) | bug / sign-in prompt |

Rule: pass if `distance_m − accuracy_m ≤ 500`. One stamp per user per shop per NYC calendar day.

`stamp` is a `stamps` row. `stamp.design_snapshot`:

```jsonc
{
  "series": "community",          // community | shop (claimed shop's own design)
  "shop_name": "…",
  "category": "books_manga",
  "motif_key": "makimono",        // see stamp_motifs. The app uses its local category motif when motif_path is null.
  "motif_path": null,             // path in the public `stamp-art` bucket
  "design_path": null,            // claimed shop design, when series = shop
  "seed": 316917478               // use for the random tilt + ink texture, so a page always looks the same
}
```
Date on the stamp: `stamp.visit_date` (NYC day). Public URL of art: `supabase.storage.from("stamp-art").getPublicUrl(path)`.

---

## answer_stamp (F8 questions)

Once per stamp, within 7 days, owner only. Every argument optional: omit (or `null`) = skipped. Skipping the whole sheet: don't call it.

```ts
const { data } = await supabase.rpc("answer_stamp", {
  p_stamp_id: stamp.id,
  p_open_status: "open",       // open | closed | moved
  p_like_level: 4,             // 1..5 slider, no default; untouched = omit
  p_tradition_vote: 2,         // 1 = traditional … 5 = modern/fusion
  p_found: "yes",              // yes | no | browsing; ignored unless the stamp has find_item
});
// { ok: true, stamp } | { ok: false, error: "already_answered" | "too_late" | "stamp_not_found" | "bad_input" | "not_signed_in" }
```

Effects: `found = yes/no` adds a visitor report (shows in search right away); `closed`/`moved` flags the shop for admin review (never hides it); tradition vote updates the spectrum. `like_level` is private (shown only on her book page).

---

## Goshuin book (F9)

```ts
const { data } = await supabase.from("stamps")
  .select("id, shop_id, visit_date, collected_at, design_snapshot, like_level, open_status, tradition_vote, found, find_item")
  .order("collected_at", { ascending: true });
```
RLS returns only her own stamps. Cache them on the device for offline pages.

---

## search-parse (F3)

Turns what she typed (English, Japanese or Chinese) into filters for `search_shops`.

```ts
const { data, error } = await supabase.functions.invoke("search-parse", { body: { q: "uji matcha tin for a gift" } });
// data:
// { mode: "item", category: "grocery", item_name: "Uji Matcha Tin",
//   tags: ["uji", "matcha", "green tea", "tin", "gift"], source: "ai", fallback: false }
```

| Field | Meaning |
|---|---|
| `mode` | `item` (a product) or `category` (a kind of place) |
| `category` | one `shop_category`, or `null` |
| `item_name` | short English item name (item mode), else `null` |
| `tags` | 0–6 lowercase English tags (item mode); always `[]` in category mode |
| `source` | `ai`, `cache` (same query seen in the last 30 days), `fallback`, `skipped` |
| `fallback` | `true` → show the quiet note **"Showing simple matches."** |
| `reason` | only when not from the AI: `empty`, `nonsense`, `timeout`, `ai_unavailable`, `rate_limited` |

Then search:

```ts
if (data.mode === "category") {
  rpc("search_shops", { p_category: data.category, p_lat, p_lng });           // tags are []
} else {
  rpc("search_shops", { p_tags: data.tags, p_item: data.item_name, p_category: data.category, p_lat, p_lng });
}
```

Item results: rows with `match_kind: "lead"` show the lead (source + date); then a section headed **"No recent sighting · Places likely to carry it"** for `match_kind: "likely"` rows (no source or date to show). Until item leads exist, every item search returns only likely places. If an item search returns nothing at all, use the PRD F3 "no results" offers.

**UI rules (PRD F3)**
- Call it on submit (Enter / search button), not on every keystroke. Answers usually take about 1 s; show tags when they arrive.
- Show `tags` as chips. × removes a tag and re-runs `search_shops` with the remaining tags (no new parse). "+ Add detail" appends her words as a tag, also without a new parse.
- **Empty or nonsense input** (`source: "skipped"`): don't search; keep the search bar open. For `nonsense`, a short line like "Try a product or shop name."
- **Fallback** (`fallback: true`): the AI was slow (5 s), unavailable or rate-limited. The response still carries usable filters built from her own words (`tags` = her words, `item_name` = her text), so just run the search and show "Showing simple matches."
- **App-side timeout:** if the call itself hasn't answered after 6 s or errors (network), build the same fallback locally: `tags` = her words split on spaces, lowercased; `item_name` = her text.
- Errors: HTTP 400 `{ ok: false, error: "bad_input" }` (missing `q`), 405 for non-POST. No sign-in needed; signed-in users are rate-limited per account, others per network.

Limits: 30 AI parses per minute per user (or per network when signed out); over that she gets the fallback. Same query within 30 days comes from the cache. The OpenAI key has its own $30/month cap; when it's reached, every search uses the fallback until the next month.

---

## Shop page (F5)

No Google call: everything comes from our `shops` row (open data + official sites).

```ts
const { data: shop } = await supabase.from("shops")
  .select("id, name, category, address, borough, lat, lng, website, instagram, why_go, tradition, popularity_30d, verified, claimed_by, hours_text, hours_weekly, hours_source_url, hours_checked_at")
  .eq("id", shopId).single();
```

| Field | UI |
|---|---|
| `address` | open-data address; may be a short street address |
| `website`, `instagram` | "Official site" / "Instagram" links (source level Official). Never scrape Instagram |
| `hours_text` | the official wording, e.g. "Monday – Saturday: 10:00 a.m. – 8:00 p.m." Always show with "from [site] · checked [date]" using `hours_source_url` and `hours_checked_at`. null → "Hours: see official site" |
| `hours_weekly` | `{ mon: [["10:00","20:00"]], …, sun: [] }` in NYC time. `[]` = closed that day, missing key = not stated. Use it for "Open now"; if null or today's key is missing, don't show open/closed |
| Go | open Google Maps by URL: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name + " " + address)}` (no API key, no Google data stored) |

Attribution in the app credits: "Contains data from Overture Maps and Foursquare OS Places".

---

## Events on the map (F2)

An event can be a **series**: one row with every session in `occurrences` (e.g. a weekly tea ceremony). `starts_at` / `ends_at` are the first session; `last_ends_at` is the end of the last one.

```ts
const nowIso = new Date().toISOString();
const { data } = await supabase.from("events")
  .select("id, title, summary, why_go, event_type, starts_at, ends_at, last_ends_at, occurrences, schedule_text, venue_name, address, shop_id, lat, lng, price, photo_url, source_url, source_level, checked_at, updated_at, is_sample")
  .gte("last_ends_at", nowIso)
  .order("starts_at");
```

- Show the **next** session: the first item in `occurrences` whose `ends_at ?? starts_at` is after now. Each item is `{ starts_at, ends_at | null, url }`; use its `url` for "Details" when present.
- **Icon:** use `event_type` (not the old `icon` column, kept only for now). Keys = the 13 event keys of `docs/design/icon-taxonomy.md`: `tea_ceremony, workshop, class, exhibition, matsuri, market, performance, film, talk, food_tasting, seasonal, family, fireworks`, plus `other`. Map pin image: `pin-event-${event_type}` (`-selected` when active); list/card glyph: `eventIcons[event_type]`. `other` has no sprite: use the generic event glyph.
- `schedule_text` (e.g. "Weekly on Sundays, 10:30 · Dec 13, Dec 20, Dec 27") goes under the title for series; null for one-off events.
- `shop_id` is set once the venue's shop is approved; null for venues that aren't in our shop list.
- Only approved events are returned (RLS). Past events never show because of the `last_ends_at` filter.

---

## Saves

```ts
await supabase.from("saves").insert({ target_type: "shop", target_id: shopId }); // user_id is filled in
await supabase.from("saves").delete().match({ target_type: "shop", target_id: shopId });
```

---

## Planned / dropped

**place-details**: dropped for v1 (no Google). See `docs/DECISIONS.md` 2026-12-12.

## Admin review (for the future /admin page)

Candidates live in `ingest_queue` (admin only): `kind` = `shop` | `hours` (events go straight into `events` with `status = pending`).
Flat columns for the UI: `name, category, borough, address, lat, lng, website, instagram, ai_verdict (yes | possible), confidence, reason, why_go_draft, flags[], review_note, hours_text, source_url, checked_at, decision (approve | reject | null)`.
Set `decision`, then `rpc("approve_shop_candidates")`: creates approved shops, publishes approved hours for approved shops (not for claimed shops), links events to their shop, and returns counts plus rows it couldn't apply.
Events: set `events.status` to `approved` or `rejected`.
