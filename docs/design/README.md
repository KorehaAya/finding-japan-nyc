# Finding Japan in NYC · Design preview

Aya selected **A · Washi & Sumi**. The spring scene uses the sample Saturday of March 27, 2027. The [Brooklyn Botanic Garden](https://www.bbg.org/article/is_that_plant_blooming_early) places the usual start of weeping higan cherry bloom in late March. Actual dates vary.

## Open the preview

Run `npm ci` and `npm run dev` from the repository root, then open the [preview index](http://localhost:3000/design-preview). The preview has its own Next.js layout, is unlinked from the app and needs no API keys. Each phone is 402 × 874. The pairs stack on narrow screens.

| View | Browser | Figma | What to try |
| --- | --- | --- | --- |
| S1 · Home | [Washi](http://localhost:3000/design-preview?direction=A) · [Tokyo](http://localhost:3000/design-preview?direction=B) | [Directions](https://www.figma.com/design/8a2aWrNpgXrmc2RlBwUNf1/UX---FinalProject-WireFrame?node-id=61-871) | Switch to List, tap an event, or type “uji matcha tin for a gift” in A to open the sample search. |
| S1 · Empty | [Washi](http://localhost:3000/design-preview?direction=A&state=empty) · [Tokyo](http://localhost:3000/design-preview?direction=B&state=empty) | [No nearby events](https://www.figma.com/design/8a2aWrNpgXrmc2RlBwUNf1/UX---FinalProject-WireFrame?node-id=61-1265) | Tap Show all NYC. |
| S5 · Results | [Find](http://localhost:3000/design-preview?screen=results) | [Search and selection](https://www.figma.com/design/8a2aWrNpgXrmc2RlBwUNf1/UX---FinalProject-WireFrame?node-id=81-1190) | Edit a detail, compare two places, then open a result or pin. |
| S3 · Shops | [Details](http://localhost:3000/design-preview?screen=shops) | [Claimed and unclaimed](https://www.figma.com/design/8a2aWrNpgXrmc2RlBwUNf1/UX---FinalProject-WireFrame?node-id=81-870) | Expand the sheet, view hours and save a shop. Only a claimed shop offers Ask the shop. |
| S8 · Stamp | [Browse and Find](http://localhost:3000/design-preview?screen=stamps) | [Stamp collected](https://www.figma.com/design/8a2aWrNpgXrmc2RlBwUNf1/UX---FinalProject-WireFrame?node-id=81-1613) | Answer any questions or skip. Find adds the item question. Tap Done to see the visit in the book. |
| F9 · Book | [Book](http://localhost:3000/design-preview?screen=book) | [Stamp and visit details](https://www.figma.com/design/8a2aWrNpgXrmc2RlBwUNf1/UX---FinalProject-WireFrame?node-id=81-1910) | Swipe horizontally or use the arrows. Tap the page to view answers, including the private rating. |
| Components | [Samples](http://localhost:3000/design-preview?screen=kit) | [Washi & Sumi](https://www.figma.com/design/8a2aWrNpgXrmc2RlBwUNf1/UX---FinalProject-WireFrame?node-id=80-871) | Inspect the ten component families, variants and artwork. |

## Design files

- [Icon library](http://localhost:3000/design-preview/icons) shows the 38 original Washi & Sumi icons on paper and ink, with default and selected pins. The [bilingual taxonomy](icon-taxonomy.md) covers usage, sprite IDs and contrast checks.
- [Tokens](../../app/theme.css) define the shared CSS variables and Tailwind theme. The Figma collections are `Washi / Values` and `Washi / UI`.
- [Assets](assets/) contains 10 transparent vermilion stamp motifs, 3 event symbols and a garden illustration, each in PNG and SVG. The icon artwork adapts [Tabler Icons](assets/TABLER-LICENSE.txt). The illustrated maps are preview-only. Both routes use the same [paper grain](../../app/grain.png).
- [Screenshots](screenshots/) contains the 12 phone states shown in Figma. The original low-fidelity reference remains on [Page 1](https://www.figma.com/design/8a2aWrNpgXrmc2RlBwUNf1/UX---FinalProject-WireFrame?node-id=0-1).

## Preview boundaries

The illustrated maps, events, location, shops, leads, counts and visits are samples. Each map shows “© OpenStreetMap contributors · OpenFreeMap”. Go opens Google Maps directions in a new tab using the shop’s sample Midtown coordinates. Matching a search containing “matcha” in A opens a fixed example. Editing tags does not query inventory. Saving, comparing and answering questions use only local UI state. Refreshing clears changes. No live geolocation, messages, check-ins or writes to Supabase occur.
