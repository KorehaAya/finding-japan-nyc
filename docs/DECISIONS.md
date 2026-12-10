# Decisions log

Newest first. One line for what, one for why. Change a decision by adding a new row, not by editing an old one.

| Date | Decision | Why |
|---|---|---|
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
