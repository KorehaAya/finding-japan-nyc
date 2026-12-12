# Finding Japan in NYC

A guide to Japanese attractions in NYC (shops, cafés, cultural spots, events) on a 3D map.
Browse what's happening nearby and go, find which shop had a specific item when you need one,
and collect a goshuin-style stamp at every place you visit.

UX final project (UXing in the Wild). Work in progress.

## Stack
- Next.js on Vercel
- Supabase (database, auth, edge functions)
- MapLibre GL + OpenFreeMap vector tiles (OpenStreetMap data); places from Overture Maps / Foursquare OS Places
- "Go" hands off to Google Maps by URL; a Google Maps adapter can be added later
- OpenAI API (turns a search into detail tags)

## Setup
1. `cp .env.example .env.local` and fill in the values.
2. Real keys go only in `.env.local`, Vercel env vars and Supabase secrets.
3. Run `npm ci`, then `npm run dev`. Open [the map](http://localhost:3000) or the [design preview](http://localhost:3000/design-preview).

The app reads `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for events, categories and email sign-in. Supabase must allow the app origin as a redirect URL. The map uses `NEXT_PUBLIC_MAP_STYLE_URL` and defaults to OpenFreeMap Liberty. The preview runs without these settings.

Before opening a PR, run `npm run build`, `npm run lint` and `npm run typecheck`.
