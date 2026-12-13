-- One-off data import: official-site hours (Codex enrich run, PR codex/enrich-202612) → ingest_queue kind 'hours'.
-- Source: data/enrich/hours_20261212.jsonl at commit 063cea1, checked by SHA-256.
-- Only status = found becomes an hours row (104). closed_notice (2) flags the shop candidate instead.
-- Confidence ≥ 0.8 → decision pre-set to approve (publishes when its shop is approved); the rest wait for Aya.
-- Run after 20261212_candidates.sql. Safe to re-run.

do $$
declare
  v_url text := 'https://raw.githubusercontent.com/KorehaAya/finding-japan-nyc/063cea13b07b4ee1483d1d9748d019d9a3b0ad6a/data/enrich/hours_20261212.jsonl';
  v_sha text := 'cc0ff9642a9fea29844a974ad8419257fdf296b7e9aa8334054903900fd456f4';
  v_res extensions.http_response;
begin
  select * into v_res from extensions.http_get(v_url);
  if v_res.status <> 200 then raise exception 'download failed: HTTP %', v_res.status; end if;
  if encode(extensions.digest(convert_to(v_res.content, 'UTF8'), 'sha256'), 'hex') <> v_sha then
    raise exception 'checksum mismatch: file changed since review';
  end if;

  create temp table _hours on commit drop as
  select line::jsonb as j
  from regexp_split_to_table(v_res.content, E'\n') as line
  where btrim(line) <> '';

  if (select count(*) from _hours) <> 380 then
    raise exception 'expected 380 rows, got %', (select count(*) from _hours);
  end if;

  -- Hours found on the official site.
  insert into public.ingest_queue
    (kind, source, source_id, name, borough, address, hours_text, hours_weekly, source_url, checked_at,
     confidence, reason, flags, decision, raw, ai, status)
  select
    'hours', h.j->>'source', h.j->>'source_id',
    s.name, s.borough, s.address,
    h.j->>'hours_text',
    h.j->'weekly',
    h.j->>'source_url',
    (h.j->>'checked_at')::date,
    (h.j->>'confidence')::real,
    h.j->>'notes',
    array_remove(array[case when h.j->'weekly' = 'null'::jsonb then 'no_weekly_times' end]::text[], null),
    case when (h.j->>'confidence')::real >= 0.8 then 'approve'::public.review_decision end,
    h.j,
    jsonb_build_object('reviewer', 'Codex, docs/codex/enrich.md', 'confidence', (h.j->>'confidence')::real),
    'pending'
  from _hours h
  left join public.ingest_queue s
    on s.kind = 'shop' and s.source = h.j->>'source' and s.source_id = h.j->>'source_id'
  where h.j->>'status' = 'found'
  on conflict (kind, source, source_id) where source_id is not null do nothing;

  -- Closure / relocation notices on the official site: warn on the shop candidate and drop the pre-approval.
  update public.ingest_queue s
     set flags = array_append(array_remove(s.flags, 'closed_or_moved'), 'closed_or_moved'),
         decision = null,
         review_note = concat_ws(' ', s.review_note, 'Official site:', h.j->>'notes', '(' || (h.j->>'source_url') || ')')
    from _hours h
   where h.j->>'status' = 'closed_notice'
     and s.kind = 'shop' and s.source = h.j->>'source' and s.source_id = h.j->>'source_id'
     and s.status = 'pending';
end $$;
