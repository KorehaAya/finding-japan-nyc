# search-parse: 10-query tag test (M1 gate)

Run 2026-12-13 against the deployed edge function (`search-parse` v2, model `gpt-4.1-mini`), from a browser with the public anon key. Target: **≥ 8 of 10 need no edits.**

"Needs no edits" = right mode, a sensible category, and every tag is one Hana would keep (no wrong or junk tag she'd have to remove with ×). A missing nice-to-have tag doesn't fail a query.

## Result: 9 / 10 (pass)

| # | Query | Mode | Category | Tags (v2) | No edits? | ms |
|---|---|---|---|---|---|---|
| 1 | uji matcha tin for a gift | item | grocery | uji · matcha · green tea · tin · gift | ✅ ("green tea" is extra but correct) | 1485 |
| 2 | ほぼ日手帳 2027 | item | stationery | hobonichi · techo · 2027 · planner | ✅ | 1020 |
| 3 | 附近的日本文具店 | category | stationery | — | ✅ | 873 |
| 4 | japanese bakery near me | category | bakery_sweets | — | ✅ | 863 |
| 5 | melon pan | item | bakery_sweets | melon pan | ✅ | 812 |
| 6 | Pilot Iroshizuku fountain pen ink | item | stationery | pilot · iroshizuku · fountain pen ink | ✅ | 961 |
| 7 | 抹茶のお菓子 おみやげ | item | bakery_sweets | matcha · sweets · gift | ✅ | 867 |
| 8 | Kewpie mayo | item | grocery | kewpie · mayonnaise | ✅ | 822 |
| 9 | 想买鬼灭之刃的手办 | item | anime_games | demon slayer · kimetsu no yaiba · figure | ✅ | 1001 |
| 10 | donabe clay pot for rice | item | home_goods | donabe · clay pot · rice cooker · earthenware | ❌ "rice cooker" suggests an electric appliance | 854 |

Latency: 0.8–1.5 s per query (PRD target: tags within 2 s). The first call after a deploy took 3.2 s (cold start).

Skipped without the AI (≈ 60 ms): empty input → `reason: "empty"`; `asdfgh`, `???` → `reason: "nonsense"`.

## Round 1 (v1 prompt): 6 / 10

Same queries. Mode and category were right on all 10, but four had broad tags Hana would delete: melon pan (+ bakery, snack), Iroshizuku (+ writing), Kewpie (+ condiment, sauce), Demon Slayer (+ anime, manga, collectible). `asdfgh` reached the AI.

Changes for v2:
- Prompt: "only words that narrow the search", no near-duplicates, examples.
- Code: broad words are dropped unless the user typed them (`GENERIC` in `lib.ts`); keyboard runs like `asdfgh` count as nonsense.
- The prompt's examples were checked to contain none of the test queries or their answers, so the score isn't inflated.

## What the tags find today

`search_shops` matches tags against item leads (`sightings`), and there are **no leads yet**. So every item-mode search currently returns 0 shops, and the app falls back to the category (PRD F3 "no results": show shops in the same category nearby). Example: the Hobonichi query finds 0 shops by tags; category `stationery` returns 2 shops; `bakery_sweets` returns 48.

Tags will start matching once leads exist (official pages, visitor "Found it" reports, claimed shops).

### Update 2026-12-13 evening: likely places (migration `search_shops_likely`)

Item mode now also returns places likely to carry it (`match_kind: "likely"`). Same 10 queries, with the v2 tags, item and category, searched from Midtown (40.754, −73.984) as an anonymous user:

| # | Query | Rows | Kind | Top results |
|---|---|---|---|---|
| 1 | uji matcha tin for a gift | 50 (limit) | likely | Cha Cha Matcha Bryant Park, Moka Matcha Vanderbilt Market, Cha Cha Matcha Madison (name hits "matcha") |
| 2 | ほぼ日手帳 2027 | 2 | likely | Niconeco Zakkaya, Yoseka Land (category stationery) |
| 3 | 附近的日本文具店 | 2 | category mode (`null`) | unchanged |
| 4 | japanese bakery near me | 48 | category mode (`null`) | unchanged |
| 5 | melon pan | 48 | likely | Cafe Zaiya, Uncle Tetsu, Tomiz (category, nearest first) |
| 6 | Pilot Iroshizuku fountain pen ink | 2 | likely | Niconeco Zakkaya, Yoseka Land |
| 7 | 抹茶のお菓子 おみやげ | 50 (limit) | likely | Sweets Laboratory by Hanamizuki, Cha Cha Matcha, Moka Matcha |
| 8 | Kewpie mayo | 29 | likely | Sunrise Mart Midtown, Dainobu Gourmet Deli, Katagiri |
| 9 | 想买鬼灭之刃的手办 | 18 | likely | J & L Game, Sanrio Hello Kitty Store, Sanrio Times Square |
| 10 | donabe clay pot for rice | 8 | likely | Miya Shoji & Interiors, Sara Japanese Pottery, Kinka |

**All 8 item queries return likely places.** A temporary official lead for melon pan at a far-away bakery (J-Petal) ranked first as `lead`, above the nearer likely bakeries (rolled back).

Known gap: stationery items only reach the 2 shops filed as `stationery`. Kinokuniya (`books_manga`) and MUJI (`japanese_brand`) also sell pens and planners but have no stationery words in their why-go text. Possible follow-up: related categories per category (e.g. stationery → books_manga, japanese_brand) as a weaker hint.

## Not tested live

- Timeout (5 s) and OpenAI 429 / spend-limit fallback: the code returns the keyword fallback without retrying (`reason: "timeout"` / `"ai_unavailable"`). Not forced live.
- Rate limit (30/min): tested in the database on 2026-12-13 (30 calls allowed, the 31st refused; rolled back), not by firing 31 live AI calls.
- Cache: live on 2026-12-13. "yuzu ponzu sauce" took 3.4 s from the AI; "Yuzu  Ponzu sauce" then came from the cache in 0.28 s with the same tags.
