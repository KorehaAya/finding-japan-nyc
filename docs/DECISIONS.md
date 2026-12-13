# Decisions log

Newest first. One line for what, one for why. Change a decision by adding a new row, not by editing an old one.

| Date | Decision | Why |
|---|---|---|
| 2026-12-12 | Event pins use an adaptive window per type: 7 → 30 → 90 days until the type has an event in view; widened pins show a date chip | Aya's idea: rare events (festivals, New Year) shouldn't vanish just because they're weeks away, while busy types don't flood the map |
| 2026-12-12 | Hours and events come from official sites via a monthly Codex run (`docs/codex/enrich.md`). Hours with confidence ≥ 0.8 publish automatically with source + checked date; events always need Aya's approval. Stock/items deferred until shops are reviewed | Low risk for hours (labelled with source and date), higher risk for events; even shops are often unsure about stock, so items stay "last seen" leads, never "in stock" claims |
| 2026-12-12 | **Replaces the 2026-12-09 map decision.** Map = MapLibre + OpenFreeMap (OpenStreetMap) tiles; places = open data judged by Codex; hours from official sites with a checked date; Go opens Google Maps by URL. Google kept only as an optional adapter (`lib/map/`, nullable `place_id`) | Places now come from open data, so Google's main reason (Places content) is gone; we own and can commercialize the data; costs stay flat as users grow; full style control for the hi-fi look; switching now costs little because no frontend exists yet |
| 2026-12-12 | First-wave discovery judged by Codex (batches, fixed rubric, calibration ≥90% each session, ID coverage check); Claude imports | Uses Aya's frequently-reset Codex quota instead of Claude usage or API credit; keywords only rank, so small or non-obvious Japanese shops aren't dropped |
| 2026-12-11 | Open data (Overture + Foursquare OS Places) is the first candidate source; Google IDs-only search fills gaps; website/Instagram stored as official links | Free, storable names and coords; two sources raise coverage; Google stays only for live details on the Google map |
| 2026-12-11 | No extra Google accounts for trial credits; use the $300 trial on the main account if it is eligible | Multiple Maps billing accounts violate the Maps terms; Places content can't be stored anyway |
| 2026-12-10 | Aya confirmed: own `shops.name` (typed at approval) and the 500 m GPS accuracy cap | Both [Confirm] rows below are now final |
| 2026-12-10 | `search_shops` and `answer_stamp` are Postgres RPCs; only `collect-stamp` is an edge function (it may refresh coordinates with the Places key) | No secrets needed, one less network hop, logic stays next to RLS |
| 2026-12-10 | `shops.name` = our own curated name typed at approval (from the shop's sign/website), not a Places cache **[Confirm]** | Stamps, the book (offline) and search rows need a name without a Places call each time; Places name/hours still shown live on the shop page |
| 2026-12-10 | Stamp: GPS accuracy worse than 500 m → "turn on Precise Location", no stamp **[Confirm]** | Without a cap, a 5 km Wi-Fi fix would pass the `distance − accuracy ≤ 500` rule from anywhere |
| 2026-12-10 | Stamp questions answerable once, within 7 days of the stamp | Keeps reports close to the visit; stops later edits gaming votes |
| 2026-12-10 | Visitor "Found?" reports go public at once (status approved, confidence 0.6); "not found" stored as a lead with found = false | PRD §8: stamp reports skip review; 2+ newer "not found" → "Reported missing" |
| 2026-12-10 | Tradition vote 1 = traditional … 5 = modern/fusion, mapped to 0..1; spectrum shown with 3+ votes, else admin value, else hidden | Same direction as the spectrum (0 = traditional) |
| 2026-12-10 | All table privileges granted explicitly; TRUNCATE revoked from API roles | This Supabase project grants nothing by default, and TRUNCATE would skip RLS |
| 2026-12-10 | M1 (backend core) approved | Pitch round 3 accepted with cost ceilings and coverage goal |
| 2026-12-10 | Cost limits: OpenAI hard limit $50/month (+ alert $30); Google ceiling $20/month enforced by daily API quotas, budgets only alert | Aya has $100/month OpenAI credit; Google has no hard spend cap, quotas are the real stop |
| 2026-12-10 | Coverage: as many places as possible; all obvious ones required (100% of Aya's known list, every chain branch); 30 is only the floor | A guide that misses famous places loses trust on first open |
| 2026-12-10 | Stamp first, questions after (all skippable) | Asking before the reward loses people at the gate; the stamp is the north star |
| 2026-12-10 | Stamp questions: Open today? · private like slider (5 steps, no default) · How Japanese? · "Found [item]?" only when she came from Find (find intent kept 24 h on device) | Most visits are browsing, so the item question only shows when it applies; like level stays private to keep "no star ratings" |
| 2026-12-10 | Seasonal map layer (sakura first): Could | Fits the attractions framing; cheap version later, no invented bloom status |
| 2026-12-10 | Pitch correction: BBG Sakura Matsuri has not run since 2019; don't cite it as a current event | Verified in search; events need a source and check date |
| 2026-12-10 | Product framing: a guide to Japanese attractions in NYC first (Browse = goal 1); finding a specific item is the Find mode (goal 2) | Aya's intent all along; most trips start as browsing; the item pain point lives inside Find |
| 2026-12-10 | v1 places: Japanese shops, Japanese-brand chains (Muji, Daiso, Uniqlo), tea/sweets/bakeries, cultural spots, events. No ordinary restaurants. Area: Manhattan, Brooklyn, Queens | Culture and experiences, not meals; restaurants are too many to review and already covered by Google/Yelp |
| 2026-12-10 | Goshuin stamp + book promoted from Should to Must; north star = stamps collected per week | It is the only v1 source of fresh visitor leads, which the Must list depends on; the only way to measure whether a recommended trip succeeded; works without shop owners; small scope after simplification |
| 2026-12-10 | KPIs added (search-to-Go, found rate, browse share, 7-day return, fresh-lead share, claimed shops) | Measure the three PRD goals after launch |
| 2026-12-10 | Unclaimed shops get a series "Community stamp": one style, motif from 8–10 category motifs, text drawn by code. Each shop has a motif slot for an AI-drawn motif later. Claimed shops can upload their own. | Few shops will be claimed at launch; text drawn by code never has typos and dates change per visit; AI per-shop motifs cost a few dollars and can come later |
| 2026-12-10 | Neighborhood stamp sets: Won't. Grouping stamps by neighborhood in the book: Could. | Too close to the "walking routes" Won't; no research support |
| 2026-12-10 | Find card and Ask the shop show only when a claimed shop is in view | Avoid a feature that looks broken while few shops are claimed |
| 2026-12-09 | Goshuin stamp: GPS within 500 m (accuracy counted in the user's favor), one per shop per day, location read once, no background tracking. QR, opening hours and limited stamps moved to Could. | Keep v1 simple; city GPS can be off by 50 m+ |
| 2026-12-09 | Lenient freshness: 0–30 days normal, 31–90 "may have changed", 91–180 "old lead", over 180 hidden | Few leads at launch; label age instead of hiding |
| 2026-12-09 | Source levels: claimed shop > official > visitor report > social post | Matches how much each source can be trusted |
| 2026-12-09 | Map is Google Maps JS, not MapLibre | Google terms forbid showing Places content on a non-Google map |
| 2026-12-09 | Store only `place_id` long term; refresh coordinates within 30 days; fetch name and hours live | Google Places caching terms |
| 2026-12-09 | Stack: Next.js on Vercel + Supabase + OpenAI via Edge Functions | Keys stay server side; free tiers fit a beta |
| 2026-12-09 | Claude builds backend and plans; Codex builds frontend | Claude usage is limited; Codex runs on Aya's OpenAI plan |
| 2026-12-09 | S7 find card and S8 goshuin built for real, not faked | Goshuin is the main hook |
| 2026-12-09 | Real data only; anything seeded for demos is labeled "Sample data" | Never show invented stock for real shops |
| Dec 2026 (Submission 2) | Star ratings Won't; tradition spectrum instead | Research: people judge "how Japanese", not stars |
