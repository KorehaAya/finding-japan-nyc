# Codex task: hi-fi screens in Figma (course step 9)

Branch: `codex/hifi` · one PR · reviewer: Claude · approver: Aya
Figma file: given by Aya in the prompt. Tools needed: Figma MCP `use_figma` and `generate_figma_design` (remote server `https://mcp.figma.com/mcp`). If either is missing, stop and say so.

## 1. Context you need

**Product.** Finding Japan in NYC is a guide to Japanese attractions in New York (shops, cafés, tea and sweets, cultural spots, events) on a 3D map. Browsing and going out is the main use. **Find** mode helps when you need one specific item: it shows which shop had it recently, with the source and date. At each place you collect a **goshuin-style stamp** (a red seal with the place name and date, like the stamps Japanese temples give visitors) into a fold-out **goshuin book**. The stamp is the north-star action.

**Persona — Hana.** Lives in NYC, big fan of Japanese culture. Free Saturday afternoon: opens the app to see what's on nearby and goes. Sometimes her usual shop is out of a specific item and she needs to know which other shop probably has it.

**Research findings that shape the UI.**
- People judge a place by **how Japanese it feels**, not by stars → no star ratings anywhere; use the **tradition spectrum** (a position on a line from Traditional to Modern/fusion, never a number).
- Trust comes from **source + date** → every lead shows a source badge (Shop confirmed / Official / Visitor report / Social post) and "seen X days ago". Old leads are greyed, not hidden.
- Browsing trips go well; specific-item trips fail → the home screen is for browsing (events first), search is one tap away.

**Interaction pattern (same everywhere).** Map on top, half sheet from the bottom, main actions in the thumb zone. Mobile first, frame size **402 × 874**. Map attribution "© OpenStreetMap contributors · OpenFreeMap" visible on every map view. Go opens Google Maps by URL.

**Scope of v1 places.** Manhattan, Brooklyn, Queens. Japanese shops, Japanese-brand chains, tea/sweets/bakeries, cultural spots, events. No ordinary restaurants.

**Data honesty rule.** Never show invented stock or claims about real shops. In these mockups use **fictional shops** (e.g. "Hoshi Stationery", "Kumo Tea House", "Sakura Market") and mark sample content with a small "Sample data" tag. No AI images that look like photos of real NYC storefronts or real events; use grey placeholders or clearly illustrated images.

## 2. Screens (read the matching PRD sections and the wireframes in `docs/design/wireframes/`)

| Screen | What it must show | PRD |
|---|---|---|
| **S1 Map home** | 3D-tilted NYC map (static image placeholder is fine), only **event icons** at first (fireworks, torii, market) floating on the map; bottom sheet with category chips (Grocery, Stationery, Books & manga, Tea & sweets, Culture…) and a search bar; "Use my location" button; a small "No events nearby this week · Show all NYC" empty state variant | F1, F2 |
| **S5 Results** | Search "uji matcha tin for a gift" → removable AI tags (Uji × · Tin × · Gift × · + Add detail); matching pins lit, others faded; list sheet rows: shop, distance, source badge, "Seen 3 days ago", freshness label (normal / "may have changed" / grey "Old lead"); checkbox for Compare 2 | F3, F4 |
| **S3 Shop page** | Half sheet that can expand: name, Open now + hours, verified badge (if claimed), why-go tags, **tradition spectrum**, popularity, item status if she came from search ("Uji matcha tin · Seen 3 days ago · Visitor report"), shop events; actions **Go**, **Save**, "Ask the shop" (only for claimed shops; show one claimed and one unclaimed variant) | F5 |
| **S8 Stamp collected** | Seal-press result: round vermilion seal with category motif, shop name, "来店 Visited", date, slight random tilt and ink texture; then the one-tap question sheet: Open today? (Open / Closed / Moved) · How much did you like it? (5-step slider, nothing selected) · How Japanese does it feel? (spectrum) · "Found [item]?" only in the Find variant; Skip always visible | F8 |
| **Goshuin book** | Fold-out book, one stamp per page, horizontal swipe, date order; tap a page → shop + her answers (her like level is private) | F9 |

## 3. Visual directions (S1 first, then pick)

- **A "Washi & Sumi":** off-white paper background with subtle texture, sumi-ink text, **vermilion** accent that matches the goshuin seal, indigo secondary. Serif display (Shippori Mincho or Noto Serif JP) for titles and the seal; Inter + Noto Sans JP for body.
- **B "Modern Tokyo":** white / light grey base, one bold accent, rounded cards, sans only, denser and more app-like.

All colors, type sizes, radii, spacing and shadows live in **design tokens** (CSS variables + Tailwind theme) so the chosen direction is changed in one place. The stamp seal stays vermilion in both.

## 4. Steps

1. On branch `codex/hifi`, build `/design-preview` (not linked from the app, sample data only, no API keys needed).
2. Build S1 in **A and B**. Capture both into the Figma file with `generate_figma_design` on a page **"S1 directions"**. **Stop and wait for Aya's pick.**
3. After the pick, build S5, S3 (claimed + unclaimed), S8 (browse + Find variants) and one goshuin book spread in that direction. Capture each into Figma, one page per screen.
4. With `use_figma`: turn tokens into **Figma variables** (color, type, radius, spacing) and make a **"Components"** page: button (primary/secondary), chip, removable tag, source badge, freshness label, list row, tradition spectrum, bottom sheet, stamp seal, question row.
5. **Images** → `docs/design/assets/` and placed in Figma:
   - 10 text-free stamp motifs, one per category: grocery, stationery, books_manga, anime_games, home_goods, japanese_brand, bakery_sweets, cafe_tea, culture_spot, other. Brush / woodblock style, single vermilion color, transparent PNG (and SVG if possible), readable at 64 px.
   - 3 event icons: fireworks, torii, market. 1 empty-state illustration.
6. Open a PR: code, tokens, assets, screenshots of every screen, the Figma link. No large binaries over 2 MB each.

## 5. Quality bar

- WCAG AA contrast; tap targets ≥ 44 pt; every icon has a label.
- Real copy, short and specific (no lorem ipsum). English UI; Japanese only where it is part of the culture (来店, seal text).
- Map attribution visible; "Sample data" tag on sample content.
- `npm run build` passes. Don't change app routes outside `/design-preview` except the shared tokens file.
