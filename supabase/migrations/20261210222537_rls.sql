-- M1: Row Level Security (docs/PLAN.md §5 "RLS").
-- Public reads approved content. Users read and write only their own rows.
-- Stamps, sightings from stamps, find card sends: written only through functions (server checks).

grant usage on schema private to anon, authenticated, service_role;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  )
$$;

-- Verified owner of this shop?
create function private.owns_shop(p_shop uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.shops
    where id = p_shop and claimed_by = (select auth.uid()) and verified
  )
$$;

revoke all on function private.is_admin(), private.owns_shop(uuid) from public;
grant execute on function private.is_admin(), private.owns_shop(uuid) to anon, authenticated, service_role;

alter table public.profiles        enable row level security;
alter table public.stamp_motifs    enable row level security;
alter table public.shops           enable row level security;
alter table public.stamps          enable row level security;
alter table public.sightings       enable row level security;
alter table public.events          enable row level security;
alter table public.saves           enable row level security;
alter table public.find_cards      enable row level security;
alter table public.find_card_sends enable row level security;
alter table public.shop_claims     enable row level security;
alter table public.ingest_queue    enable row level security;

-- ---------------------------------------------------------------- profiles
create policy "profiles: read own, admin reads all" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Users may change only their display name; roles are set by Aya in the dashboard.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (display_name) on public.profiles to authenticated;

-- ---------------------------------------------------------------- stamp motifs
create policy "motifs: public read" on public.stamp_motifs
  for select to anon, authenticated using (true);
create policy "motifs: admin write" on public.stamp_motifs
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------------------------------------------------------------- shops
create policy "shops: public reads approved" on public.shops
  for select to anon, authenticated
  using (status = 'approved' or (select private.is_admin()));
create policy "shops: admin insert" on public.shops
  for insert to authenticated with check ((select private.is_admin()));
create policy "shops: admin update" on public.shops
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "shops: admin delete" on public.shops
  for delete to authenticated using ((select private.is_admin()));
-- Owner edits (why go, stamp design) come in M4 through a function.

-- ---------------------------------------------------------------- stamps
create policy "stamps: read own, admin reads all" on public.stamps
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
-- No insert/update/delete for clients: collect-stamp and answer_stamp do the writes.
revoke insert, update, delete on public.stamps from anon, authenticated;

-- ---------------------------------------------------------------- sightings
create policy "sightings: public reads approved" on public.sightings
  for select to anon, authenticated
  using (status = 'approved' or (select private.is_admin()));
create policy "sightings: admin insert" on public.sightings
  for insert to authenticated with check ((select private.is_admin()));
create policy "sightings: admin update" on public.sightings
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "sightings: admin delete" on public.sightings
  for delete to authenticated using ((select private.is_admin()));

-- ---------------------------------------------------------------- events
create policy "events: public reads approved" on public.events
  for select to anon, authenticated
  using (status = 'approved' or (select private.is_admin()));
create policy "events: admin insert" on public.events
  for insert to authenticated with check ((select private.is_admin()));
create policy "events: admin update" on public.events
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "events: admin delete" on public.events
  for delete to authenticated using ((select private.is_admin()));

-- ---------------------------------------------------------------- saves
create policy "saves: own rows" on public.saves
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- find cards (writes via send-find-card in M4)
create policy "find_cards: read own" on public.find_cards
  for select to authenticated using (user_id = (select auth.uid()));
revoke insert, update, delete on public.find_cards from anon, authenticated;

create policy "find_card_sends: card owner or shop owner reads" on public.find_card_sends
  for select to authenticated
  using (
    exists (select 1 from public.find_cards c where c.id = card_id and c.user_id = (select auth.uid()))
    or (select private.owns_shop(shop_id))
  );
revoke insert, update, delete on public.find_card_sends from anon, authenticated;

-- ---------------------------------------------------------------- shop claims
create policy "shop_claims: read own, admin reads all" on public.shop_claims
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "shop_claims: submit own pending claim" on public.shop_claims
  for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending' and reviewed_by is null);
create policy "shop_claims: admin update" on public.shop_claims
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------------------------------------------------------------- ingest queue
create policy "ingest_queue: admin only" on public.ingest_queue
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------------------------------------------------------------- storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('stamp-art', 'stamp-art', true, 1048576, array['image/png', 'image/svg+xml']),
  ('find-card-photos', 'find-card-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

-- stamp-art: public read via public URL; only admin uploads (owner uploads reviewed in M4).
create policy "stamp-art: admin write" on storage.objects
  for all to authenticated
  using (bucket_id = 'stamp-art' and (select private.is_admin()))
  with check (bucket_id = 'stamp-art' and (select private.is_admin()));

-- find-card-photos: each user writes and reads under a folder named by their user id.
create policy "find-card-photos: own folder read" on storage.objects
  for select to authenticated
  using (bucket_id = 'find-card-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "find-card-photos: own folder upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'find-card-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
