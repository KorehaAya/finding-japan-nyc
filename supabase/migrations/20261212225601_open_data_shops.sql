-- M1: open-map stack (DECISIONS 2026-12-12). Places come from open data, not Google.
--   shops: place_id optional (future Google adapter), open-data source + official links + hours from official sites.
--   ingest_queue: flat review columns for shop candidates, so Aya can review in the Table Editor.
--   approve_shop_candidates(): turns reviewed candidates into shops in one call.

-- ---------------------------------------------------------------- shops

alter table public.shops alter column place_id drop not null;
-- Open-data coordinates are ours; nothing refreshes them. Column kept (unused) so this migration stays non-destructive;
-- drop it in a later cleanup.
alter table public.shops alter column coords_fetched_at drop not null;
comment on column public.shops.coords_fetched_at is 'Deprecated (Google refresh, removed 2026-12-12). Unused; drop in a cleanup migration.';

alter table public.shops
  add column source text not null default 'manual'
    check (source in ('overture', 'foursquare', 'manual', 'claimed')),
  add column source_id text,
  add column address text check (char_length(address) <= 300),
  add column website text check (website ~ '^https?://'),
  add column instagram text check (instagram ~ '^https?://'),
  -- Hours from the shop's official site (Codex monthly run); shown with source and checked date.
  add column hours_text text check (char_length(hours_text) <= 500),
  add column hours_source_url text check (hours_source_url ~ '^https?://'),
  add column hours_checked_at timestamptz;

create unique index shops_source_uniq on public.shops (source, source_id) where source_id is not null;

comment on column public.shops.place_id is 'Optional Google place ID for a future adapter; not used in v1.';
comment on column public.shops.name is 'Our curated name: starts from the open-data name, Aya corrects it at approval.';

-- ---------------------------------------------------------------- ingest_queue review columns

create type public.review_decision as enum ('approve', 'reject');

alter table public.ingest_queue
  add column source       text,
  add column source_id    text,
  add column name         text,
  add column category     public.shop_category,
  add column borough      text check (borough in ('manhattan', 'brooklyn', 'queens')),
  add column address      text,
  add column lat          double precision,
  add column lng          double precision,
  add column website      text,
  add column instagram    text,
  add column ai_verdict   text check (ai_verdict in ('yes', 'possible')),
  add column flags        text[] not null default '{}',
  add column reason       text,
  add column why_go_draft text,
  -- Aya's call. Pre-filled 'approve' for clear yes rows without flags; everything else starts empty.
  add column decision     public.review_decision,
  add column review_note  text;

create unique index ingest_queue_source_uniq on public.ingest_queue (kind, source, source_id)
  where source_id is not null;

comment on column public.ingest_queue.decision is
  'Set to approve or reject, then run: select * from approve_shop_candidates();';

-- ---------------------------------------------------------------- approve_shop_candidates

-- Applies every pending shop candidate that has a decision.
-- approve → new approved shop (or links an existing one with the same source id); reject → rejected.
-- Rows that can't become a shop (missing coordinates, outside NYC, no category…) stay pending and are listed.
-- Callable by an admin (future /admin page) or from the SQL editor (postgres).
create function public.approve_shop_candidates()
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid      uuid := auth.uid();
  r          public.ingest_queue;
  v_shop     uuid;
  v_problem  text;
  n_approved int := 0;
  n_linked   int := 0;
  n_rejected int := 0;
  v_skipped  jsonb := '[]';
begin
  if not ((select private.is_admin()) or session_user in ('postgres', 'supabase_admin')) then
    raise exception 'admin only' using errcode = '42501';
  end if;

  for r in
    select * from public.ingest_queue
    where kind = 'shop' and status = 'pending' and decision is not null
    order by created_at
    for update
  loop
    if r.decision = 'reject' then
      update public.ingest_queue
         set status = 'rejected', reviewed_by = v_uid, reviewed_at = now()
       where id = r.id;
      n_rejected := n_rejected + 1;
      continue;
    end if;

    v_problem := case
      when coalesce(btrim(r.name), '') = '' then 'name missing'
      when r.category is null then 'category missing'
      when r.borough is null then 'borough missing'
      when r.lat is null or r.lng is null then 'coordinates missing'
      when r.lat not between 40.4 and 41.0 or r.lng not between -74.3 and -73.6 then 'coordinates outside NYC'
      when r.source is null or r.source_id is null then 'source missing'
    end;
    if v_problem is not null then
      v_skipped := v_skipped || jsonb_build_array(jsonb_build_object('id', r.id, 'name', r.name, 'problem', v_problem));
      continue;
    end if;

    select id into v_shop from public.shops where source = r.source and source_id = r.source_id;
    if v_shop is null then
      insert into public.shops (source, source_id, name, category, borough, address, lat, lng,
                                website, instagram, why_go, status)
      values (r.source, r.source_id, btrim(r.name), r.category, r.borough, r.address, r.lat, r.lng,
              nullif(r.website, ''), nullif(r.instagram, ''),
              case when coalesce(btrim(r.why_go_draft), '') = '' then '{}' else array[btrim(r.why_go_draft)] end,
              'approved')
      returning id into v_shop;
      n_approved := n_approved + 1;
    else
      n_linked := n_linked + 1;
    end if;

    update public.ingest_queue
       set status = 'approved', result_id = v_shop, reviewed_by = v_uid, reviewed_at = now()
     where id = r.id;
  end loop;

  return jsonb_build_object(
    'approved_new_shops', n_approved,
    'linked_existing_shops', n_linked,
    'rejected', n_rejected,
    'still_pending_with_problems', v_skipped);
end $$;

revoke all on function public.approve_shop_candidates() from public, anon;
grant execute on function public.approve_shop_candidates() to authenticated, service_role;
