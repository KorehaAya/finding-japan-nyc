-- Fix: hours_checked_at is the check date at midnight New York time (was midnight UTC, which reads as the day before).
create or replace function public.approve_shop_candidates()
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid      uuid := auth.uid();
  r          public.ingest_queue;
  v_shop     public.shops;
  v_shop_id  uuid;
  v_problem  text;
  n_approved int := 0;
  n_linked   int := 0;
  n_rejected int := 0;
  n_hours    int := 0;
  n_hours_waiting int := 0;
  n_events   int := 0;
  v_skipped  jsonb := '[]';
begin
  if not ((select private.is_admin()) or session_user in ('postgres', 'supabase_admin')) then
    raise exception 'admin only' using errcode = '42501';
  end if;

  -- 1. Shop candidates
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

    select id into v_shop_id from public.shops where source = r.source and source_id = r.source_id;
    if v_shop_id is null then
      insert into public.shops (source, source_id, name, category, borough, address, lat, lng,
                                website, instagram, why_go, status)
      values (r.source, r.source_id, btrim(r.name), r.category, r.borough, r.address, r.lat, r.lng,
              nullif(r.website, ''), nullif(r.instagram, ''),
              case when coalesce(btrim(r.why_go_draft), '') = '' then '{}' else array[btrim(r.why_go_draft)] end,
              'approved')
      returning id into v_shop_id;
      n_approved := n_approved + 1;
    else
      n_linked := n_linked + 1;
    end if;

    update public.ingest_queue
       set status = 'approved', result_id = v_shop_id, reviewed_by = v_uid, reviewed_at = now()
     where id = r.id;
  end loop;

  -- 2. Hours: rejected shop candidate → reject its hours; approved → publish if the shop isn't claimed.
  update public.ingest_queue h
     set status = 'rejected', reviewed_by = v_uid, reviewed_at = now()
   where h.kind = 'hours' and h.status = 'pending'
     and exists (select 1 from public.ingest_queue s
                 where s.kind = 'shop' and s.source = h.source and s.source_id = h.source_id and s.status = 'rejected');

  for r in
    select * from public.ingest_queue
    where kind = 'hours' and status = 'pending'
    for update
  loop
    select * into v_shop from public.shops
     where source = r.source and source_id = r.source_id and status = 'approved';
    if v_shop.id is null then
      if r.decision = 'approve' then n_hours_waiting := n_hours_waiting + 1; end if;
      continue;
    end if;
    if r.decision = 'reject' then
      update public.ingest_queue set status = 'rejected', result_id = v_shop.id, reviewed_by = v_uid, reviewed_at = now()
       where id = r.id;
    elsif r.decision = 'approve' then
      if v_shop.verified then
        v_skipped := v_skipped || jsonb_build_array(jsonb_build_object(
          'id', r.id, 'name', r.name, 'problem', 'claimed shop: owner manages hours'));
        continue;
      end if;
      update public.shops
         set hours_text = r.hours_text, hours_weekly = r.hours_weekly,
             hours_source_url = r.source_url,
             hours_checked_at = (r.checked_at::timestamp at time zone 'America/New_York')
       where id = v_shop.id;
      update public.ingest_queue set status = 'approved', result_id = v_shop.id, reviewed_by = v_uid, reviewed_at = now()
       where id = r.id;
      n_hours := n_hours + 1;
    end if;
    v_shop := null;
  end loop;

  -- 3. Events: link to the venue's shop once it exists.
  update public.events e
     set shop_id = s.id
    from public.shops s
   where e.shop_id is null and e.venue_source_id is not null
     and s.source = e.venue_source and s.source_id = e.venue_source_id;
  get diagnostics n_events = row_count;

  return jsonb_build_object(
    'approved_new_shops', n_approved,
    'linked_existing_shops', n_linked,
    'rejected', n_rejected,
    'hours_published', n_hours,
    'hours_waiting_for_shop_approval', n_hours_waiting,
    'events_linked_to_shops', n_events,
    'still_pending_with_problems', v_skipped);
end $$;
