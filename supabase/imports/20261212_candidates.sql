-- One-off data import (not a schema migration): first-wave discovery candidates → ingest_queue.
-- Source: data/discovery/candidates_20261212.jsonl at commit 5a3d2b0 (PR #3, Overture Places 2026-11-18.0).
-- The database downloads the file from GitHub (extension `http`) and checks its SHA-256 before importing.
-- Safe to re-run: rows already imported (same source id) are skipped.
-- Requires migrations open_data_shops and enable_http_for_imports.

do $$
declare
  v_url  text := 'https://raw.githubusercontent.com/KorehaAya/finding-japan-nyc/5a3d2b092c8b9ec26004bbfefaeb8d9046477d1f/data/discovery/candidates_20261212.jsonl';
  v_sha  text := '6997273c1c8ba5ddf197c81e0accb8f6bb73c4fa405a6847945f80e39cf7beba';
  v_res  extensions.http_response;
begin
  select * into v_res from extensions.http_get(v_url);
  if v_res.status <> 200 then
    raise exception 'download failed: HTTP %', v_res.status;
  end if;
  if encode(extensions.digest(convert_to(v_res.content, 'UTF8'), 'sha256'), 'hex') <> v_sha then
    raise exception 'checksum mismatch: file changed since review';
  end if;

  create temp table _cand on commit drop as
  select line::jsonb as j
  from regexp_split_to_table(v_res.content, E'\n') as line
  where btrim(line) <> '';

  if (select count(*) from _cand) <> 449 then
    raise exception 'expected 449 rows, got %', (select count(*) from _cand);
  end if;

  insert into public.ingest_queue
    (kind, source, source_id, name, category, borough, address, lat, lng, website, instagram,
     ai_verdict, confidence, reason, why_go_draft, flags, raw, ai, status)
  select
    'shop', 'overture', c.j->>'id',
    c.j->>'name',
    (c.j->>'category')::public.shop_category,
    lower(c.j->>'borough'),
    nullif(concat_ws(', ',
      nullif(c.j->'address'->>'freeform', ''),
      nullif(c.j->'address'->>'locality', ''),
      nullif(c.j->'address'->>'postcode', '')), ''),
    (c.j->>'lat')::double precision,
    (c.j->>'lng')::double precision,
    case when coalesce(c.j->>'website', '') = '' then null
         when c.j->>'website' ~ '^https?://' then c.j->>'website'
         else 'https://' || (c.j->>'website') end,
    case when coalesce(c.j->>'instagram', '') = '' then null
         when c.j->>'instagram' ~ '^https?://' then c.j->>'instagram'
         else 'https://www.instagram.com/' || ltrim(c.j->>'instagram', '@') || '/' end,
    case when (c.j->>'is_japanese_attraction')::boolean then 'yes' else 'possible' end,
    (c.j->>'confidence')::real,
    c.j->>'reason',
    c.j->>'why_go_draft',
    array_remove(array[
      case when c.j->>'operating_status' = 'permanently_closed'
             or (c.j->'flags'->>'closed_flag')::boolean then 'closed' end,
      case when c.j->>'operating_status' is null then 'status_unknown' end,
      case when c.j ? 'website_quarantined' then 'website_removed' end,
      case when c.j->>'homepage_status' in ('gaierror', 'SSLError', '404') then 'website_error' end,
      case when coalesce(c.j->'address'->>'freeform', '') = '' then 'no_address' end,
      case when jsonb_array_length(c.j->'source_ids') > 1 then 'merged_records' end,
      -- ZIP code and borough disagree (geocoding error)
      case when (case left(c.j->'address'->>'postcode', 3)
                   when '100' then 'Manhattan' when '101' then 'Manhattan' when '102' then 'Manhattan'
                   when '112' then 'Brooklyn'
                   when '110' then 'Queens' when '111' then 'Queens' when '113' then 'Queens'
                   when '114' then 'Queens' when '116' then 'Queens' end) <> c.j->>'borough'
                 then 'location_check' end,
      -- address says Brooklyn but the point is elsewhere
      case when c.j->'address'->>'locality' = 'Brooklyn' and c.j->>'borough' <> 'Brooklyn'
                 then 'location_check' end
    ]::text[], null),
    c.j,
    jsonb_build_object(
      'is_japanese_attraction', (c.j->>'is_japanese_attraction')::boolean,
      'category', c.j->>'category',
      'confidence', (c.j->>'confidence')::real,
      'reason', c.j->>'reason',
      'why_go_draft', c.j->>'why_go_draft',
      'review_mode', c.j->>'review_mode',
      'tier', (c.j->>'tier')::int,
      'source_confidence', (c.j->>'source_confidence')::real,
      'release', c.j->>'release',
      'reviewer', 'Codex, rubric data/discovery/rubric.md'),
    'pending'
  from _cand c
  on conflict (kind, source, source_id) where source_id is not null do nothing;
end $$;

-- Dedupe within the import: same name within 50 m.
update public.ingest_queue q
   set flags = array_append(array_remove(q.flags, 'possible_duplicate'), 'possible_duplicate')
 where q.kind = 'shop' and q.source = 'overture' and q.status = 'pending'
   and exists (
     select 1 from public.ingest_queue o
     where o.kind = 'shop' and o.source = 'overture' and o.id <> q.id
       and lower(regexp_replace(o.name, '[^[:alnum:]]', '', 'g')) = lower(regexp_replace(q.name, '[^[:alnum:]]', '', 'g'))
       and private.haversine_m(o.lat, o.lng, q.lat, q.lng) < 50);

-- Known issue from the discovery report: Midoriya Park Slope geocoded in Manhattan.
update public.ingest_queue
   set flags = array_append(array_remove(flags, 'location_check'), 'location_check'),
       review_note = 'Open data put this row at 60 5th Ave in Manhattan. The store is 60 5th Ave, Park Slope, Brooklyn: fix lat, lng and borough (openstreetmap.org) before approving.'
 where kind = 'shop' and source = 'overture' and name = 'Midoriya' and address like '60 5th Ave%';

-- Event-named listing: BBG's Sakura Matsuri has not run since 2019 (DECISIONS 2026-12-10). Not a place.
update public.ingest_queue
   set flags = array_append(array_remove(flags, 'not_a_place'), 'not_a_place'),
       review_note = 'Listing named after an event, not a place. BBG Sakura Matsuri has not run since 2019 (DECISIONS 2026-12-10). Suggest reject; the garden itself is a separate row.'
 where kind = 'shop' and source = 'overture' and name = 'Sakura Matsuri';

-- Known places missing from open data: added by hand, coordinates to be filled in at review.
insert into public.ingest_queue
  (kind, source, source_id, name, category, borough, address, flags, raw, review_note, status)
values
  ('shop', 'manual', 'manual:kettl-matcha-sen-mon-ten', 'Kettl Matcha Sen Mon Ten', 'cafe_tea', 'brooklyn',
   '38 Norman Ave, Brooklyn, NY 11222', array['manual_add', 'needs_coordinates'],
   '{"from": "data/discovery/known_places.csv", "why": "not in Overture (report 2026-12-12)"}',
   'Not in open data. Check it is open, add lat and lng (openstreetmap.org), then approve.', 'pending'),
  ('shop', 'manual', 'manual:fujisan-japanese-market', 'Fujisan Japanese Market', 'grocery', 'queens',
   '22-56 31st St, Astoria, NY', array['manual_add', 'needs_coordinates'],
   '{"from": "data/discovery/known_places.csv", "why": "not found in the Queens extract (report 2026-12-12)"}',
   'Not in open data. Check it is open, add lat and lng (openstreetmap.org), then approve.', 'pending')
on conflict (kind, source, source_id) where source_id is not null do nothing;

-- Pre-select "approve" for clear yes rows without warning flags (PRD §8: confidence ≥ 0.8 pre-selected).
update public.ingest_queue
   set decision = 'approve'
 where kind = 'shop' and status = 'pending' and decision is null
   and ai_verdict = 'yes' and confidence >= 0.8
   and not (flags && array['closed', 'location_check', 'possible_duplicate', 'website_removed', 'not_a_place']);
