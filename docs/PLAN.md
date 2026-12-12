# Finding Japan in NYC: build plan

Handoff doc. Read this first in any new session. It holds the decisions made so far, the architecture, the data model and the task list.

Owner: Aya (KorehaAya). UX final project "UXing in the Wild", steps 9 (hi-fi, Figma) and 10 (prototype). Goal: a working web app at beta-test quality, not a click-through mockup.

Deadline: **TBD (ask Aya)**.

## 1. Division of work

| Who | Does |
|---|---|
| Claude | Plan, specs, Supabase backend (schema, RLS, auth, edge functions, seed and discovery pipeline), debugging, review |
| Codex | Frontend code (Next.js pages, map, half sheets, stamp animation), following `AGENTS.md` and the task prompts in `docs/codex/` |
| Aya | Accounts and keys, Figma hi-fi (2–3 screens), reviewing the shop list, testing on her phone |

Claude usage is limited (Pro plan). Start each work session in a **new chat**, point it at this file, and batch work.

## 2. Product in one paragraph

A guide to Japanese attractions in NYC (shops, cafés, cultural spots, events) on a 3D map with a list. Browsing is the main use; Find handles the specific-item pain point from the research:

- **Browse (main):** no goal yet. Event icons (fireworks, torii, market) on the map lead to events and nearby Japanese places worth a visit.
- **Find:** she knows the kind of place (category chip) or the exact item (search). AI turns her words into detail tags. Matching shops light up; the list shows the last time the item was seen there and the source level.

After a visit she collects the place's **goshuin-style stamp** first, then answers optional one-tap questions. The answers keep the data fresh. Goshuin is the main hook; it must work for real.

Persona: Hana, NYC resident, big fan of Japanese culture.

## 3. Screens (same numbers as the wireframes)

| # | Screen | Tier | Route (proposal) |
|---|---|---|---|
| S1 | Home: 3D map, event icons only, category chips + search in the bottom sheet | Must | `/` |
| S2 | Event card (half sheet): photo, time, place, why go, source + updated | Must | `/?event=<id>` |
| S3 | Shop page (half sheet, expands): name, open now, verified badge, hours, why go, item status, tradition spectrum, popularity; Go / Save / Ask the shop | Must | `/?shop=<id>` |
| S4 | Search with detail tags (AI), remove × / + add detail | Must | `/search` |
| S5 | Map results: matching pins lit, list sheet with source level + date | Must | `/results?…` |
| S6 | List and compare two shops | Should | same, sheet expanded |
| S7 | Find card: item, tags, message, send to claimed shops; notification on reply | Should (build for real) | `/find-card` |
| S8 | Goshuin stamp: location check, collect, stamp, optional questions | Must | `/stamp/<shopId>` |
| — | Goshuin book (collected stamps) | Must | `/book` |
| — | Shop inbox (claimed shops reply to find cards) | Should | `/shop-admin` |
| — | Admin review queue (approve shops, sightings, events) | Internal | `/admin` |

One interaction pattern everywhere: map on top, half sheet from the bottom, main actions in the thumb zone. Mobile first (402 × 874), works on desktop.

## 4. Architecture

- **Frontend:** Next.js (App Router, TypeScript, Tailwind) on Vercel. PWA manifest so it can be added to the home screen.
- **Map:** Google Maps JavaScript API, vector map with a Map ID (custom style, tilt ~45–60°, 3D buildings). React wrapper: `@vis.gl/react-google-maps`. Markers: AdvancedMarker with custom HTML for event icons and pins.
- **Backend:** Supabase: Postgres, Auth (email magic link; maybe anonymous sign-in for first use), Row Level Security, Storage (find card photos), Edge Functions (Deno) for anything that needs a secret key.
- **AI:** OpenAI API (structured outputs / JSON schema). Only called from edge functions.
- **Places:** Google Places API (New), only from edge functions with a server key.

### Google terms that shape the design (verified Dec 2026)

- Places content must not be shown on a non-Google map. → The map is Google Maps, not MapLibre.
- `place_id` may be stored long term. Lat/lng from Places may be cached for **30 days max**. → Store `place_id` + our own fields; refresh coordinates with a monthly job; fetch name, address, hours live (Place Details with a field mask) when a shop page opens.
- Keep Google attribution visible.

### Keys and secrets

| Secret | Where |
|---|---|
| `OPENAI_API_KEY` | Supabase Edge Function secrets |
| `GOOGLE_PLACES_API_KEY` (server key, restricted to Places API New) | Supabase Edge Function secrets |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` (browser key, restricted by HTTP referrer) | Vercel env + `.env.local` |
| `NEXT_PUBLIC_GOOGLE_MAP_ID` | Vercel env + `.env.local` |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel env + `.env.local` |

Never commit real values. Never paste keys into chat; Aya sets them in the dashboards.

Supabase project: **"Aya's Project"**, ref `tnjxxxzwdtcyykrnnmdw`, region us-east-2.

## 5. Data model (built in M1: `supabase/migrations/`; this is the summary)

```
profiles        id (= auth.users.id), display_name, role: user | shop_owner | admin
shops           id, place_id UNIQUE, name (own curated name)*, lat, lng, coords_fetched_at, borough,
                category (grocery, stationery, books_manga, anime_games, home_goods,
                          japanese_brand, bakery_sweets, cafe_tea, culture_spot, other),
                -- v1 scope: no ordinary restaurants; area Manhattan + Brooklyn + Queens
                tradition (0..1, 0 = traditional, 1 = modern/fusion), tradition_votes,
                popularity_30d, why_go text[], status: pending | approved | rejected,
                stamp_motif_path? (overrides category motif), stamp_design_path? (claimed shop's own),
                claimed_by → profiles, verified bool, created_at
sightings       id, shop_id, item_name, tags text[], source_level:
                official | claimed_shop | user_report | social,
                source_url, seen_at, confidence, status: pending | verified | unverified,
                created_by, created_at
events          id, title, summary, why_go, starts_at, ends_at, shop_id? / place_id?,
                lat, lng, icon: fireworks | torii | market | other, source_url,
                source_level, updated_at, status
saves           user_id, target_type: shop | event, target_id, created_at
stamps          id, user_id, shop_id, collected_at, distance_band, design_snapshot,
                open_status?: open | closed | moved, like_level? 1..5 (private),
                tradition_vote? 1..5, find_item?, found?: yes | no | browsing, answered_at?
                (one stamp per user per shop per day)
find_cards      id, user_id, item_name, tags text[], message, photo_path?, created_at
find_card_sends card_id, shop_id, status: sent | read | replied, reply, replied_at
shop_claims     id, shop_id, user_id, status: pending | approved | rejected, evidence
ingest_queue    id, kind: shop | sighting | event, raw jsonb, ai jsonb,
                status: pending | approved | rejected, reviewed_by, created_at
```
\* `name` is typed at approval from the shop's sign or website, not copied from Places; live Places name/address/hours still come from `place-details`. Sightings use review status pending | approved | rejected ("Unverified" is derived from `social` source). Full column list: `lib/database.types.ts`.

RLS: public read for approved shops/sightings/events; users write only their own saves, stamps, find cards; shop owners read/reply to sends for shops they claimed; admin role for ingest_queue.

## 6. Edge functions and RPCs (Claude builds them; shapes in `docs/API.md`)

| Function | Input → output |
|---|---|
| `search-parse` | `{ q }` → `{ mode: item | category, category?, item_name?, tags[] }` via OpenAI |
| `search_shops` (Postgres RPC, not an edge function) | `{ p_tags, p_item?, p_category?, p_lat?, p_lng?, p_radius_m? }` → shops with best sighting, ranked by match, age, source level, recency, distance |
| `place-details` | `{ place_id }` → live name, address, hours, open now, Google Maps link (field mask, short cache) |
| `collect-stamp` | `{ shop_id, lat, lng, accuracy_m, find_item? }` → checks `distance_m - accuracy_m <= 500` against fresh shop coords, writes the stamp (one per shop per NYC day), returns stamp + whether to ask question 4 |
| `answer_stamp` (Postgres RPC) | `{ stamp_id, open_status?, like_level?, tradition_vote?, found? }` → owner only, once; adds a `user_report` sighting if found = yes; flags shop for review if closed/moved; updates tradition |
| `send-find-card` | card + shop ids → rows in `find_card_sends` (+ notification later) |
| `discover-shops` (admin) | second source after the open-data import (step 0 in §7): runs Places Text Search (IDs only) by category × neighborhood for places the open data missed → `ingest_queue`, then OpenAI classifies: Japanese-related?, category, tradition, why_go tags |
| `extract` (admin) | pasted URL text or post text → sighting or event JSON → `ingest_queue` |
| `refresh-coords` (cron, monthly) | re-fetch lat/lng for all shops (30-day rule) |

## 7. Content pipeline (the DFD "content side", made real)

0. **Open-data candidates (first source, $0, storable).** First wave is run by Codex: task `docs/codex/discovery-import.md` (keywords only rank, never drop; Codex judges in batches with a fixed rubric; Claude imports the result). Overture Places (includes part of Foursquare OS Places; CDLA-Permissive-2.0 / Apache-2.0) and Foursquare OS Places (Apache-2.0) give names, coordinates, categories, `website`, `instagram`, `date_refreshed`, `date_closed`. These may be stored permanently (unlike Places content). Run offline once (DuckDB over the GeoParquet files), not in an edge function. Funnel:
   1. **Area:** polygon of Manhattan + Brooklyn + Queens.
   2. **Drop dead rows:** `date_closed` set → drop; `date_refreshed` older than 2 years → keep but low priority.
   3. **Candidate if any signal hits:**
      - Brand list (Muji, Daiso, Uniqlo, Kinokuniya, …; Overture `brand` field).
      - Name keywords list (Japan, Nippon, Tokyo, Kyoto, Osaka, matcha, mochi, wagashi, …) or Japanese script (kana/kanji regex) in the name.
      - Website on a `.jp` domain or with a Japanese keyword in the domain; Instagram handle with a keyword.
      - Category is Japanese-specific (e.g. Japanese restaurant) → only kept if it also looks like tea, sweets, bakery or a shop, because ordinary restaurants are out of v1.
   4. **Dedupe** Overture vs Foursquare: same normalized name within 50 m.
   5. **AI classifies** each candidate from name, categories, website, Instagram handle, address → Japanese attraction yes/no, our category, confidence, why-go draft. Optional for 0.5–0.8 confidence: fetch the official homepage title/description once.
   6. **Match to Google:** Text Search IDs only with "name + address" (free) → `place_id`, used only for live details on the Google map. No match → keep the shop, live details hidden.
   7. **Review:** sorted by confidence; Aya bulk-approves the high ones.
   - Website and Instagram are stored as **official links** on the shop (source level "Official") and shown as "Official site / Instagram" on the shop page. Instagram is never scraped; posts only enter through the paste-and-extract step (3 below).
   - Keyword and brand lists grow from misses in the recall check below.
   - Attribution: show "Contains data from Foursquare OS Places and Overture Maps" in the app's credits; keep the Apache-2.0 notice in the repo.
1. Discover places with Places Text Search, field mask `places.id` only (Text Search Essentials IDs Only = free, unlimited), queries = category × neighborhood across Manhattan, Brooklyn, Queens (e.g. "Japanese grocery East Village", "Japanese garden Brooklyn", "Japanese cultural center Manhattan"). Dedupe by place_id, then Place Details for candidates only.
   Coverage goal: as many real places as possible, and **all the obvious ones**:
   - Aya lists 20–30 places she knows → 100% must end up approved (anything discovery misses is added by hand, and the miss is used to add queries).
   - Brand queries for Japanese chains (Muji, Daiso, Uniqlo, …) return every branch in the three boroughs.
   - Category × neighborhood grid for the rest. Queries are free (IDs only), so the limit is Aya's review time: AI pre-sorts, high-confidence candidates are bulk-approved.
2. AI classifies each candidate. Aya approves in `/admin`. Only approved shops show on the map.
3. Sightings and events come from official pages or posts pasted into `/admin` → AI extracts → Aya approves. Every record keeps its source URL, level and date.
4. After launch, goshuin answers add `user_report` sightings and update tradition and popularity.

No invented stock claims about real shops. Anything seeded by hand for demos is marked as sample data in the UI.

## 8. Phases

**Phase 1 (core, must ship):** schema + RLS, discover-shops + admin approval, place-details, search-parse + search, S1–S5, S3, goshuin stamp (S8) + goshuin book, auth.

**Phase 2:** extract pipeline for sightings/events, S2 events with real data, S7 find card + shop claim + shop inbox, S6 compare.

**Phase 3 (if time):** saves / "on my way" list, refresh-coords cron, push notifications, polish.

## 9. Aya's checklist

- [x] GitHub repo `KorehaAya/finding-japan-nyc`, connected to Claude
- [x] Supabase project, connected (MCP)
- [x] Vercel account, connected (MCP)
- [ ] Vercel ↔ GitHub link (Account Settings → Authentication)
- [ ] Google Cloud: billing on; enable Maps JavaScript API + Places API (New); browser key (HTTP referrer limits) + server key (Places only); Map ID (vector, tilt on); **daily request quotas** per API (Claude gives the numbers in M1) so the month can't pass the $20 ceiling; budget alerts at 50/90/100%
- [ ] OpenAI: project for this app, project key, **hard spend limit $50/month** (Enforce) + alert at $30
- [ ] Put server keys in Supabase → Edge Functions → Secrets; public keys in Vercel env and `.env.local`
- [ ] Figma hi-fi for S1, S5, S3 (sets colors and type for the app)
- [ ] 2–3 beta testers lined up

## 10. Open questions

- Deadline?
- Visual direction for hi-fi (colors, type) before Codex styles the UI.
- Sign-in: email magic link only, or anonymous first and email later?
- Stamp art: claimed shops set their own design; unclaimed shops get a generated seal (name + category icon). Stamp radius 500 m, every visit counts (see PRD F8).
