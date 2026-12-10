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

A guide to Japanese NYC built around a 3D map and a list. People can **browse** what's happening nearby, or **find** the shop that has the exact item they want. When they visit a shop, they collect its **goshuin stamp** by answering three quick questions, and their answers keep the information fresh for the next person.

## 2. Problem

Research (one interview, one self-ethnography, secondary research) found two kinds of trips:

- **Browsing trips** go fine. A missing item doesn't matter much.
- **Specific-item trips** fail. When the usual shop (e.g. Kinokuniya) doesn't have the item, the shopper searches RED / Instagram and walks from shop to shop without knowing which one has it.

**Pain point:** when a familiar NYC shop doesn't have a specific Japanese item, the shopper can't tell which other shop does, so the trip ends in a long search or a substitute.

## 3. Goals and non-goals

**Goals**
1. Help someone pick one shop worth the trip for a specific item, with a clear source and date for every lead.
2. Make browsing Japanese NYC fun enough that people open the app without a goal.
3. Keep data fresh through visits (goshuin stamps) and claimed shops, not through editors alone.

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
| Must | 3D map home with event icons · Search by category or exact item with AI detail tags · Map results · List with last-seen date and source · Shop page | S1–S5 |
| Should (built for real in this version) | Goshuin stamp + goshuin book · Find card / Ask the shop · Shop claim + shop inbox · Compare two shops | S6–S8, book, inbox |
| Could | Saved / "on my way" list · Photo search · JAN barcode scan · Seasonal calendar | — |
| Won't | See non-goals | — |

## 6. Key flows

1. **Browse:** open app → map of NYC zooms to her → tap an event icon → event card → Go / Save / See nearby shops.
2. **Find:** search "uji matcha tin for a gift" → AI tags (Uji, Tin, Gift) → matching shops light up → list with source + date → shop page → Go.
3. **Not sure:** from the list or shop page → find card → send to claimed shops → reply → go or try the next shop.
4. **Visit:** arrive within 500 m → collect stamp → 3 questions → stamp saved in goshuin book → lead updated.
5. **Shop owner:** claim page → verified → update info / stamp design → answer find cards.
6. **Admin:** run discovery → review AI suggestions → approve shops, leads, events.

## 7. Requirements and acceptance criteria

### F1 Map home (S1)
- Opens on all of NYC, then zooms to her location if allowed.
- Shows event icons only at first. Shop pins appear after a category tap or a search.
- Bottom sheet: category chips + search bar, in thumb reach.

Acceptance:
- [ ] Location allowed → map centers on her within 3 s.
- [ ] Location denied or unavailable → map centers on Midtown Manhattan, no error wall; distances are hidden; a small "Use my location" button stays available.
- [ ] No events in view → a short line "No events nearby this week" with a "Show all NYC" action.
- [ ] Google attribution visible at all times.

### F2 Events (S2)
- Event card: photo, title, date and time, place, distance, why go, source and "updated X days ago".
- Actions: Go (opens Google Maps directions), Save, See nearby shops.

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
- Live from Places: name, address, hours, open now. Ours: why go tags, tradition spectrum, popularity, verified badge, item status (if she came from a search), shop events.
- Actions: Go, Save, Ask the shop (claimed shops only).

Acceptance:
- [ ] Places details load within 2 s or show a skeleton; if Places fails, show our own fields and a "Details unavailable" line.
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
- [ ] Only claimed shops can receive cards.
- [ ] Hana gets an in-app notice (and email if signed in with email) when a shop replies.
- [ ] **No reply rules [Confirm]:** after 24 h show "No reply yet" and suggest the next shop; after 72 h mark "No reply" and close the card for that shop.
- [ ] A reply "Yes, we have it" creates a `claimed_shop` lead dated today.
- [ ] Rate limit: max 5 cards per user per day.

### F8 Goshuin stamp (S8)
Modeled on real goshuin and their secular cousins (eki stamps at train stations, gojoin at castles). A real goshuin is proof of a visit: worship first, make a small offering, then receive the name in calligraphy, the date and vermilion seals. The app keeps that order and look.

| Real goshuin | In the app |
|---|---|
| Worship first, then receive | Arrive first: the stamp unlocks only at the shop |
| Offering (¥300–500) | The 3-tap answers are the "offering" |
| 奉拝 + name in brush + date + red seals | "来店 Visited", shop name in brush style, visit date (America/New_York), the shop's red seal + a small neighborhood seal |
| Jikagaki (live) vs kakioki (pre-written slip) | **Live stamp** when the shop confirms the visit (QR); **slip stamp** when GPS alone confirms it |
| Desk hours ~9:00–16:00 | Only while the shop is open (+30 min grace; unknown hours allowed) |
| Limited seasonal / festival editions | Shops and events can issue limited stamps with start/end dates |
| In person only, no proxy | No remote collecting, no trading |
| No two alike | Render with slight random tilt, ink density and offset (seeded per stamp) |

Verification:
1. **Live stamp (claimed shops):** scan the shop's QR card at the counter. Code rotates daily (shown in the shop dashboard). Works indoors/underground.
2. **Slip stamp (any approved shop):** pass if `distance_m - accuracy_m <= 500` and `accuracy_m <= 1000`. Distance is computed server-side from fresh shop coordinates.

Acceptance:
- [ ] One stamp per user per shop per design per NYC calendar day. Same day again → "Already in your book today"; another day → new page. A limited stamp can be collected the same day as the regular one. (Replaces the 1-hour cooldown.)
- [ ] Flow: verify visit → 3 questions (skippable) → seal press → saved.
- [ ] Location read once with `enableHighAccuracy: true`, `maximumAge: 0`, `timeout: 10000` when she taps Collect. No background tracking.
- [ ] Location denied → explain, offer QR if available, else retry.
- [ ] Accuracy > 1 km (e.g. iOS Precise Location off) → explain how to enable it, or use QR.
- [ ] Shop closed → "The stamp desk opens at HH:MM".
- [ ] Two stamps > 3 km apart within 5 min → second held for review.
- [ ] "Yes, found it" + item → new `user_report` sighting dated today.
- [ ] Seal-press animation + sound; `navigator.vibrate` where supported (not iOS Safari).
- [ ] Export the page as an image for sharing.
- [ ] Naming [Confirm]: English copy "goshuin-style stamps"; Japanese copy never calls shop stamps 御朱印.

### F9 Goshuin book
Accordion-fold book like a real goshuincho: pages side by side, horizontal scroll, one stamp per page, date order.

- [ ] First open: one screen on real goshuin etiquette and why these are shop stamps, not religious seals.
- [ ] Tap a page → shop, visits, answers, notes.
- [ ] Collected pages available offline.
- [ ] Private by default; share one page at a time.
- [ ] Totals: stamps, shops, limited editions.
- [ ] "You're near a shop" banner only while the app is open (web has no background location).

### F10 Shop claim and shop inbox
- Owner signs up, searches their shop, submits a claim.
- Verified owners can edit why go, events, item updates, stamp design, and reply to find cards.

Claim verification **[Confirm]**:
1. **Auto:** sign-up email domain matches the shop's website domain from Places → verified after the email link is clicked.
2. **Manual:** otherwise, admin calls the phone number listed on the shop's public Google listing and confirms a 6-digit code the owner sees in the app. (For the beta, Aya approves manually.)

Acceptance:
- [ ] Unverified claims change nothing public.
- [ ] Uploaded stamp designs: square PNG/SVG, ≤ 1 MB, reviewed by admin before going live.
- [ ] One verified owner account per shop in v1.

### F11 Admin and content pipeline
- Discovery: Places Text Search by category × borough → AI classification → review queue.
- Extract: paste a URL's text or a post → AI extracts a lead or event → review queue.
- Approve / edit / reject; every record keeps source URL, level, date.

Acceptance:
- [ ] Nothing reaches the public map without approval (except shop owner updates and stamp reports, which follow §8).
- [ ] Admin pages require the admin role.

### F12 Accounts
- Browse and search without an account. Saving, stamps, find cards need sign-in.
- Sign-in: email magic link **[Confirm: also anonymous first, upgrade later?]**.

## 8. Data rules (lenient)

**Source levels**, strongest first:

| Level | Example | Badge |
|---|---|---|
| Claimed shop | Owner updated stock, or replied "yes" to a find card | Shop confirmed |
| Official | Shop's own website or official online store page | Official |
| User report | Goshuin stamp answer "Yes, found it" | Visitor report |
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
- Google Places content: shown only on the Google map, with attribution; only `place_id` stored long term; coordinates refreshed within 30 days.
- Cost guards: OpenAI monthly cap, Google budget alert, per-user rate limits on AI search (30/min) and find cards (5/day).

## 10. Non-functional

- Mobile first (402 × 874), works on desktop. Installable as a PWA.
- First map view under 3 s on 4G.
- Tap targets ≥ 44 pt; text contrast meets WCAG AA; all icons have labels.
- Errors are short and say what to do next.

## 11. Analytics events

`search_submitted`, `tags_edited`, `results_viewed`, `shop_opened`, `go_tapped`, `compare_used`, `find_card_sent`, `find_card_replied`, `stamp_collected` (found value), `event_opened`. No personal data in events.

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
| Task 2 success (find a shop for a specific item) | ≥ 80% without help |
| Time to choose a shop in task 2 | ≤ 60 s |
| Search tags correct (10 test queries) | ≥ 8 / 10 need no edits |
| Ease rating, tasks 1–5 | average ≥ 5 / 7 |
| Testers who say they'd collect another stamp | ≥ 2 of 3 |

## 13. Timeline

Dates depend on the submission deadline **[Confirm deadline]**. Order of work:

| Milestone | Contents |
|---|---|
| M0 Setup | Accounts, keys, repo, Supabase (mostly done) |
| M1 Backend core | Schema, RLS, auth, discovery + admin review, search functions, place details, stamp function |
| M2 Frontend core | S1–S5, shop page, goshuin stamp + book |
| M3 Alpha | Dot script, fix P0/P1 |
| M4 Should features | Find card, shop claim + inbox, compare, events pipeline |
| M5 Beta | 2–3 real testers, fixes, final demo video |
| M6 Submit | Hi-fi screens, prototype link, write-up |

## 14. Risks and open questions

| Risk | Mitigation |
|---|---|
| Not enough real item leads at launch | Seed from official online stores; label everything with source and date; lean on stamps |
| Shops don't claim pages | Find card still useful as a record; Aya plays one or two shop owners for the demo |
| AI tags wrong for Japanese product names | Editable tags; keyword fallback; test set of 10 queries |
| Costs | Caps and rate limits (§9) |
| Places terms | Google map only, attribution, store place_id only |

Open: deadline · anonymous sign-in · stamp naming · claim verification method · visual direction (after Figma hi-fi).
