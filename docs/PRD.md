# PRD: Finding Japan in NYC

| | |
|---|---|
| Owner | Aya Luo |
| Status | Draft v1 (Dec 9, 2026) |
| Build plan | `docs/PLAN.md` |
| Research and design | Submission 1 (research, persona, journey map, pain point), Submission 2 (solution, user flow, wireframes) |

Items marked **[Confirm]** are defaults proposed by Claude that Aya still needs to approve.

---

## 1. Summary

A guide to **Japanese attractions in NYC** (shops, cafés, cultural spots and events with a real Japanese feel) on a 3D map. Fans **browse** what's happening nearby and go. When they need one specific item, they can also **find** which shop had it recently. At each place they collect a **goshuin-style stamp**, then answer a few one-tap questions that keep the guide fresh for the next person.

## 2. Problem

Research (one interview, one self-ethnography, secondary research) found two kinds of trips:

- **Browsing trips** go fine. A missing item doesn't matter much.
- **Specific-item trips** fail. When the usual shop (e.g. Kinokuniya) doesn't have the item, the shopper searches RED / Instagram and walks from shop to shop without knowing which one has it.

**Pain point:** when a familiar NYC shop doesn't have a specific Japanese item, the shopper can't tell which other shop does, so the trip ends in a long search or a substitute.

The product is first a guide for going out to Japanese places and events, because that is how most trips start and what Japan fans enjoy. The specific-item problem is solved inside it, as the Find mode.

## 3. Goals and non-goals

**Goals**
1. Help Japan fans discover Japanese attractions in NYC worth a visit (shops, cafés, cultural spots, events), and actually go.
2. When they need a specific item, help them pick one shop worth the trip, with a source and date for every lead.
3. Keep the guide fresh through visits (stamps) and claimed shops, not through editors alone.

**Non-goals (v1)**
In-app shopping · live stock from store systems · restock alerts · neighborhood walking routes · star ratings and long reviews.

## 4. Users

| User | Need |
|---|---|
| **Hana** (primary persona): NYC resident, big fan of Japanese culture | Browse on free afternoons; find one exact item when her usual shop is out |
| **Shop owner** (secondary) | Keep their page accurate, answer "do you have X?", get visits |
| **Admin** (Aya) | Approve shops, leads and events before they go public |

## 5. Scope

| Tier | Features | Screens |
|---|---|---|
| Must | 3D map home with event icons · Search by category or exact item with AI detail tags · Map results · List with last-seen date and source · Shop page · Goshuin stamp and book | S1–S5, S8, book |
| Should (built for real in this version) | Find card / Ask the shop · Shop claim + shop inbox · Compare two shops | S6, S7, inbox |
| Could | Saved / "on my way" list · Photo search · JAN barcode scan · Seasonal calendar · Seasonal map layer (sakura first) · AI motif per shop · Stamps grouped by neighborhood in the book | — |
| Won't | See non-goals · Neighborhood stamp sets | — |

**Places in v1:** Japanese shops (groceries, stationery, books and manga, anime and games, home goods), Japanese-brand chains (Muji, Daiso, Uniqlo), tea, sweets and bakeries, cultural spots (cultural centers, museums, gardens, galleries), and events. Ordinary restaurants are out for v1 (too many to review; Google and Yelp cover them; the guide is about culture and experiences, not meals). **Area:** Manhattan, Brooklyn, Queens.

## 6. Key flows

1. **Browse:** open app → map of NYC zooms to her → tap an event icon → event card → Go / Save / See nearby shops.
2. **Find:** search "uji matcha tin for a gift" → AI tags (Uji, Tin, Gift) → matching shops light up → list with source + date → shop page → Go.
3. **Not sure:** from the list or shop page → find card → send to claimed shops → reply → go or try the next shop.
4. **Visit:** arrive within 500 m → collect → stamp pressed and saved in goshuin book → optional one-tap questions → lead updated.
5. **Shop owner:** claim page → verified → update info / stamp design → answer find cards.
6. **Admin:** run discovery → review AI suggestions → approve shops, leads, events.

## 7. Requirements and acceptance criteria

### F1 Map home (S1)
- Opens on all of NYC, then zooms to her location if allowed.
- Shows event icons only at first. Shop pins appear after a category tap or a search.
- **Adaptive time window per event type:** each type starts with the next 7 days; if a type has no event in view within 7 days, widen that type to 30 days, then 90 days. Common types (e.g. tea classes) stay at 7 days; rare ones (e.g. a New Year mochitsuki or a matsuri) still appear weeks ahead. Pins beyond 7 days carry a small date chip ("Dec 31") and a lighter style; at most 3 widened pins per type and about 20 event pins in view.
- **Grouped pins instead of offset pins:** pins whose icons would overlap at the current zoom (or that share a venue) merge into one group marker anchored at their centre: up to 3 icons side by side in a single pill (⚪⚪⚪); with 4 or more, the first 2 icons + a "+N" circle. Earliest date chip under the group. Tap a group → zoom in if that separates them, otherwise (same venue or max zoom) a small list sheet of those events. No leader lines.
- Bottom sheet: category chips + search bar, in thumb reach.

Acceptance:
- [ ] Location allowed → map centers on her within 3 s.
- [ ] Location denied or unavailable → map centers on Midtown Manhattan, no error wall; distances are hidden; a small "Use my location" button stays available.
- [ ] No events in view even after widening to 90 days → a short line "No events nearby in the next 3 months" with a "Show all NYC" action.
- [ ] A rare type with its only event 6 weeks away still shows a pin with its date chip; a type with 5 events this week shows only this week's.
- [ ] Map attribution ("© OpenStreetMap contributors · OpenFreeMap") visible at all times.

### F2 Events (S2)
- Event card: photo, title, date and time, place, distance, why go, source and "updated X days ago".
- Actions: Go (opens Google Maps directions by URL), Save, See nearby shops.

Acceptance:
- [ ] Past events never show on the map.
- [ ] Every event shows a source link and an updated date.
- [ ] "See nearby shops" lights up approved shops within ~1 km.

### F3 Search with detail tags (S4)
- Free text in English, Japanese or Chinese. AI returns: mode (item or category), item name, category, tags.
- Tags are removable (×) and addable (+ Add detail). Results update as tags change.

Acceptance:
- [ ] Tags appear within 2 s for a typical query.
- [ ] **Wrong tag:** user removes it with one tap; results update without a new AI call.
- [ ] **AI fails or times out (5 s):** fall back to plain keyword search using her words; show a quiet note "Showing simple matches."
- [ ] **No results:** say so plainly, then offer (1) remove a tag, suggesting the one that would add the most results, (2) show shops in the same category nearby, (3) send a find card.
- [ ] Empty or nonsense input never calls the AI.

### F4 Results and list (S5)
- Matching shops lit on the map; others faded.
- List rows: shop, distance, source level badge, "seen X days ago", freshness label.
- Sorted by match quality, then source level, then freshness, then distance.

Acceptance:
- [ ] Map and list always show the same shops.
- [ ] Every row shows source level and date. No row without a source.
- [ ] Stale leads are visibly marked (see §8).

### F5 Shop page (S3)
- From our data: name, address, hours ("per official site · checked <date>", or set by the claimed shop), open now computed from those hours, official site / Instagram links. Ours: why go tags, tradition spectrum, popularity, verified badge, item status (if she came from a search), shop events.
- Actions: Go, Save, Ask the shop (claimed shops only).

Acceptance:
- [ ] Hours older than 90 days show "Hours may have changed"; no hours → "Hours not listed · Official site · Google Maps".
- [ ] "View on Google Maps" link on the shop page and event card (Maps URL search by name + address, no key, opens Google Maps; nothing from Google is shown in our app). Go opens directions with the place name + address as destination, so Google lands on the place, not a bare pin. 2+ recent visitor "Closed" answers show a warning until Aya reviews.
- [ ] Tradition spectrum shows a position, never a numeric score; hidden until a shop has 3+ votes or an admin value.
- [ ] Ask the shop is hidden (not disabled) for unclaimed shops.

### F6 Compare two shops (S6)
- Check two rows → "Compare 2 shops" → side by side: distance, open now, source, freshness, tradition.

Acceptance:
- [ ] Button appears only when exactly two are checked; a third check replaces the oldest.

### F7 Find card and Ask the shop (S7)
- Card: item, tags, optional photo, message. Send to one or more claimed shops.
- Status per shop: Sent → Read → Replied, or No reply.

Acceptance:
- [ ] Only claimed shops can receive cards. Find card / Ask the shop entry points show only when a claimed shop is in view.
- [ ] Hana gets an in-app notice (and email if signed in with email) when a shop replies.
- [ ] **No reply rules [Confirm]:** after 24 h show "No reply yet" and suggest the next shop; after 72 h mark "No reply" and close the card for that shop.
- [ ] A reply "Yes, we have it" creates a `claimed_shop` lead dated today.
- [ ] Rate limit: max 5 cards per user per day.

### F8 Goshuin stamp (S8, Must)
Works like a real goshuin: visit first, receive a stamp with the place's name, the date and a red seal. The reward comes first; questions come after and never block the stamp.

- [ ] Within 500 m → Collect works; farther → "Get closer" + distance. Pass if `distance_m - accuracy_m <= 500` (city GPS can be off by 50 m+). Distance computed server-side.
- [ ] One stamp per user per shop per NYC calendar day. Another day → new page.
- [ ] Flow: Collect → seal-press animation → stamp saved → question sheet (every question skippable, whole sheet ≤ 10 s).
- [ ] Questions, one tap each:
  1. **Open today?** Open / Closed / Moved. "Closed" or "Moved" flags the shop for admin review; it never hides the shop by itself.
  2. **How much did you like it?** 5-step slider ("Meh" → "Loved it"), **no default position**; untouched = skipped. Private: shown only on her book page, never as a public score (keeps the "no star ratings" decision). Used internally as trip satisfaction.
  3. **How Japanese does it feel?** Tradition spectrum vote (feeds the tradition filter).
  4. **Only if she came from Find:** "Found [item]?" Yes / No / Just browsing.
- [ ] Find intent: when she taps Go or Save on a shop from Find results, the app keeps `{shop_id, item_name, at}` on the device. Collect at that same shop within 24 h sends `find_item` and shows question 4. Other entry paths (map, event, direct link) never see question 4.
- [ ] Answering ties back to the stamp: the higher the like level, the fuller the vermilion; top level adds a small sakura mark in the corner.
- [ ] Stamp shows shop name, visit date, the shop's red seal (design rules below).
- [ ] Location denied or too rough → short note on turning on (Precise) Location + retry.
- [ ] Location read once on Collect (`enableHighAccuracy: true`, `maximumAge: 0`, `timeout: 10000`). No background tracking.
- [ ] "Found [item]? Yes" → new `user_report` sighting dated today.

Later (Could): counter QR for shops with weak GPS, limited seasonal stamps, share a page as an image.

**Stamp design**
- Unclaimed shops (v1 default): one series style (same round frame, vermilion, brush font). Motif from 8–10 category motifs (tea whisk, brush, scroll…). Small "Community stamp" line.
- Every stamp: shop name, "来店 Visited", date drawn by code at collect time (SVG), seeded random tilt + ink texture.
- Per-shop motif slot: `shops.stamp_motif_path` overrides the category default. Later (Could): AI draws one text-free motif per shop at approval; admin approves.
- Claimed shops: upload own design or keep default (`shops.stamp_design_path`). Collected stamps keep the design they were collected with (`stamps.design_snapshot`).

### F9 Goshuin book
Fold-out book like a real goshuincho: horizontal swipe, one stamp per page, date order. Tap a page → shop + her answers (including her private like level). Private by default; collected pages work offline.

### F10 Shop claim and shop inbox
- Owner signs up, searches their shop, submits a claim.
- Verified owners can edit why go, events, item updates, stamp design, and reply to find cards.

Claim verification **[Confirm]**:
1. **Auto:** sign-up email domain matches the shop's website domain in our data → verified after the email link is clicked.
2. **Manual:** otherwise, admin calls the phone number listed on the shop's official website or public listing and confirms a 6-digit code the owner sees in the app. (For the beta, Aya approves manually.)

Acceptance:
- [ ] Unverified claims change nothing public.
- [ ] Uploaded stamp designs: square PNG/SVG, ≤ 1 MB, reviewed by admin before going live.
- [ ] One verified owner account per shop in v1.

### F11 Admin and content pipeline
- Discovery: open data (Overture, Foursquare OS Places) → Codex judges with a fixed rubric → review queue. Gaps: manual add, "Suggest a place", extraction from pasted lists/posts.
- Extract: paste a URL's text or a post → AI extracts a lead or event → review queue.
- Approve / edit / reject; every record keeps source URL, level, date.

Acceptance:
- [ ] Nothing reaches the public map without approval (except shop owner updates, stamp reports, and hours read from the official site with confidence ≥ 0.8, shown as "Hours per official site · checked <date>").
- [ ] Admin pages require the admin role.

### F12 Accounts
- Browse and search without an account. Saving, stamps, find cards need sign-in.
- Sign-in: email magic link **[Confirm: also anonymous first, upgrade later?]**.

### F14 First use and discoverability (Must)
Aya's phone test (2026-12-13): first use is hard; the goshuin has no visible entry (the book link is inside the account sheet) and search does nothing.
- **Onboarding, once:** 3 short cards on first open, skippable, never shown again: (1) Japanese places and events near you, (2) search any item or place, (3) collect a goshuin stamp at each place → your book. The last card primes location ("Used to show what's near you and to stamp; read only when you tap") before the browser prompt.
- **Always-visible goshuin entry:** a "Book" button in the header next to Sign in (shows the stamp count once signed in). Signed out → the book shows a sample page and "Sign in to start your book".
- **Stamp on the shop page:** "Collect stamp" is a primary button, with a one-line hint when too far ("Collect when you're within 500 m").
- **Near-a-place nudge:** while the app is open and location is already allowed, if she is within 500 m of an approved place she hasn't stamped today, a small banner "You're near KINKA — collect its stamp". Foreground only, at most once per place per day, dismissible. No background location.
- **Empty states teach:** empty book → how to get the first stamp; no results → what to try next.

Acceptance:
- [ ] A first-time tester (Dot task 5) finds the stamp flow without help.
- [ ] Onboarding takes ≤ 20 s and is skippable on every card.

### F13 Seasonal map layer (Could)
- Spring first: well-known sakura spots (Brooklyn Botanic Garden, Central Park, Roosevelt Island, Sakura Park, Flushing Meadows) get pink route lines and a petal effect on the 3D map.
- Shown only inside a set date window (about late March to early May) and only when zoomed into that area; off when the device asks for reduced motion.
- Never claims bloom status; links to the garden's own bloom tracker instead.
- Cheap version first (pink lines + sakura icons); the particle effect comes later. Later seasons: autumn leaves, summer matsuri.

## 8. Data rules (lenient)

**Source levels**, strongest first:

| Level | Example | Badge |
|---|---|---|
| Claimed shop | Owner updated stock, or replied "yes" to a find card | Shop confirmed |
| Official | Shop's own website or official online store page | Official |
| User report | Goshuin stamp answer "Found [item]? Yes" | Visitor report |
| Social post | RED / Instagram post (link kept) | Social post |

**Freshness** (lenient):

| Age of the newest lead | Label | Shown? |
|---|---|---|
| 0–30 days | "Seen X days ago" | Yes, normal |
| 31–90 days | "Seen X weeks ago · may have changed" | Yes |
| 91–180 days | "Old lead" (gray) | Yes, after fresher ones |
| > 180 days | — | Hidden from results, kept in the database |

- A claimed shop marking an item "out of stock" overrides other leads until a newer lead appears.
- "Not found" visitor reports don't delete a lead; 2+ "not found" reports newer than the lead mark it "Reported missing".
- Several visitor reports on the same item raise the lead's confidence.

**AI confidence** (for extraction and classification):
- ≥ 0.8 → review queue, pre-selected "approve".
- 0.5–0.8 → review queue, needs a look.
- < 0.5 → dropped (kept in the log).
- Approved social-only leads show "Unverified" until another source agrees.

## 9. Privacy and safety

- Location is used on the device to center the map and to check stamp distance. For stamps, only the shop ID, time and distance band are stored, never her exact coordinates.
- Notes and find cards are private between Hana and the shop.
- No public profiles or public reviews in v1.
- Real shops are never shown with invented stock data. Demo data is labeled "Sample data".
- Open data credit: map attribution always visible; "Contains data from Overture Maps and Foursquare OS Places" in About. No Google Places content in v1.
- Cost guards: OpenAI project hard limit $50/month (on `project_spend_limit_exceeded` don't retry; fall back to keyword search), Google not used in v1 (if the optional adapter is enabled later: $20/month ceiling via daily quotas), server-side caching where the terms allow, per-user rate limits on AI search (30/min) and find cards (5/day).

## 10. Non-functional

- Mobile first (402 × 874), works on desktop. Installable as a PWA.
- First map view under 3 s on 4G.
- Tap targets ≥ 44 pt; text contrast meets WCAG AA; all icons have labels.
- Errors are short and say what to do next.

## 11. Analytics events

`app_opened`, `search_submitted`, `tags_edited`, `results_viewed`, `shop_opened`, `go_tapped`, `compare_used`, `find_card_sent`, `find_card_replied`, `collect_tapped`, `stamp_collected`, `stamp_answers_submitted` (which questions answered, found value), `event_opened`. No personal data in events.

## 11b. Launch plan
Expect as many approved places as review allows (all the obvious ones, 30 at minimum), almost none claimed.
- Default Community stamps carry the experience; Aya reviews every shop's stamp before launch.
- Admin view shows stamp counts per shop; outreach uses them. Custom stamp, limited stamps and find card replies are the reasons to claim.
- Find card / Ask the shop appear only where a claimed shop exists.
- Demo: Aya runs 1–2 claimed test shops.

## 12. Testing and QA

### 12.1 Alpha: simulated users (Dot)
Run the persona-based script below with Dot (the AI digital twin used for the research), before real people see it.

- **Setup:** give Dot the Hana persona, the scenario, the app link or screenshots, and one task at a time. Ask it to think aloud.
- **Tasks:**
  1. It's Saturday afternoon. Find something Japanese happening near you and decide whether to go.
  2. Your Kinokuniya is out of Uji matcha in a tin. Find another shop that probably has it.
  3. Pick between the two best shops and explain why.
  4. You're not sure the shop still has it. Ask before going.
  5. You've arrived at the shop. Collect its stamp. *(simulate location)*
- **For each task record:** success (yes / with help / no), steps taken, where it hesitated, quotes, ease rating 1–7.
- **Limits:** a simulated user can't replace real people. Alpha findings are labeled "simulated" and used to fix obvious problems before beta.

### 12.2 QA process
1. **Definition of done** for each task: builds, lints and type-checks; acceptance criteria above pass; tested on a phone-size screen.
2. **Automated checks** on every push: `npm run build`, lint, type check; Playwright smoke tests for the 4 main flows (browse, find, find card, stamp with mocked location).
3. **Manual device pass** before each release: iPhone Safari + Android Chrome; location allowed / denied; slow network.
4. **Bugs** go in GitHub Issues with steps, expected, actual, screenshot.
   - P0: crash, data loss, key leak, wrong shop data shown as confirmed → fix before anything else.
   - P1: a main flow is blocked → fix before beta.
   - P2: wrong or confusing UI → fix if time.
   - P3: polish.
5. **Release gate for beta:** zero P0, zero P1, all Must criteria pass.

### 12.3 Beta: real people
2–3 testers who match the persona, same 5 tasks, in person or over video, plus one real stamp at a nearby shop.

### 12.4 Success metrics
| Metric | Target |
|---|---|
| Task 1 success (find something Japanese nearby and decide to go) | ≥ 80% without help |
| Task 2 success (find a shop for a specific item) | ≥ 80% without help |
| Time to choose a shop in task 2 | ≤ 60 s |
| Search tags correct (10 test queries) | ≥ 8 / 10 need no edits |
| Ease rating, tasks 1–5 | average ≥ 5 / 7 |
| Testers who say they'd collect another stamp | ≥ 2 of 3 |

## 12b. KPIs after launch
North star: **stamps collected per week** (someone went out, reached a shop, left a fresh lead). The goshuin stamp is Must because the Must list depends on it: it is the only v1 source of fresh visitor leads and the only way to measure whether a recommended trip succeeded.

| Goal | KPI | Formula | Beta target |
|---|---|---|---|
| North star | Stamps / week | `count(stamp_collected)` per week | Growing |
| 2 | Search-to-Go rate | `go_tapped` after search ÷ `search_submitted` | ≥ 30% |
| 2 | Found rate | stamps with found = yes ÷ stamps with a find intent | ≥ 60% |
| 1 | Browse share | sessions with event/category tap and no search ÷ sessions | ≥ 40% |
| 1 | 7-day return | users with `app_opened` within 7 days of first use | ≥ 25% |
| 3 | Fresh-lead share | shops in results with a lead < 30 days | Rising |
| 3 | Claimed shops | verified owners | 1–2 (test shops) |

Beta numbers show direction only; §12.4 success metrics decide the beta. Add event `app_opened`.

## 13. Roadmap

Milestones, estimates, cut line and post-submission plans: see `docs/ROADMAP.md`.

## 14. Risks and open questions

| Risk | Mitigation |
|---|---|
| Not enough real item leads at launch | Seed from official online stores; label everything with source and date; lean on stamps |
| Shops don't claim pages | Find card still useful as a record; Aya plays one or two shop owners for the demo |
| AI tags wrong for Japanese product names | Editable tags; keyword fallback; test set of 10 queries |
| Costs | Caps and rate limits (§9) |
| Open data gaps or errors | Aya fixes at review; manual add; "Suggest a place"; monthly Codex top-up runs |

Open: deadline · anonymous sign-in · stamp naming · claim verification method · visual direction (after Figma hi-fi).
