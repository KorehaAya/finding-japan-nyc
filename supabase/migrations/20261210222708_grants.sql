-- M1: table privileges.
-- This project does not grant table access to API roles by default, so every grant is explicit.
-- RLS (previous migration) still decides which rows each role sees or writes.

-- TRUNCATE skips RLS: API roles never get it.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;

-- Server-side code (edge functions) uses service_role.
grant select, insert, update, delete on all tables in schema public to service_role;

-- Public content: anyone can read approved rows.
grant select on public.stamp_motifs, public.shops, public.sightings, public.events to anon;

-- Signed-in users: read everything RLS lets them see.
grant select on all tables in schema public to authenticated;

-- Admin writes (RLS checks private.is_admin()).
grant insert, update, delete on public.shops, public.sightings, public.events,
                                public.stamp_motifs, public.ingest_queue to authenticated;

-- Own rows.
grant insert, delete on public.saves to authenticated;
grant insert, update on public.shop_claims to authenticated;  -- update: admin only (RLS)
-- profiles: update (display_name) only, granted in the RLS migration.
-- stamps, find_cards, find_card_sends: read only; writes go through functions.
