# Finding Japan in NYC

A guide to Japanese NYC built around a 3D map and a list.
Browse what's happening nearby, find the shop that has the exact item you want,
and collect a goshuin stamp when you visit.

UX final project (UXing in the Wild). Work in progress.

## Stack
- Next.js on Vercel
- Supabase (database, auth, edge functions)
- Google Maps JavaScript API + Places API (New)
- OpenAI API (turns a search into detail tags)

## Setup
1. `cp .env.example .env.local` and fill in the values.
2. Real keys go only in `.env.local`, Vercel env vars and Supabase secrets.
