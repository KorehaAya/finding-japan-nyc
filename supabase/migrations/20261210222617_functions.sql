-- M1: database functions for stamps and search.
--   collect_stamp  : service_role only, called by the `collect-stamp` edge function.
--   answer_stamp   : signed-in users, via supabase.rpc('answer_stamp').
--   search_shops   : anyone, via supabase.rpc('search_shops'). No secrets needed, so no edge function.

-- Great-circle distance in meters.
create function private.haversine_m(lat1 double precision, lng1 double precision,
                                    lat2 double precision, lng2 double precision)
returns double precision language sql immutable parallel safe set search_path = '' as $$
  select 2 * 6371008.8 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ))
$$;
revoke all on function private.haversine_m(double precision, double precision, double precision, double precision) from public;
grant execute on function private.haversine_m(double precision, double precision, double precision, double precision)
  to anon, authenticated, service_role;

-- ---------------------------------------------------------------- collect_stamp (PRD F8)
-- Pass if distance_m - accuracy_m <= 500. Accuracy worse than 500 m is "too rough".
-- One stamp per user per shop per NYC day; a repeat call returns the existing stamp.
create function public.collect_stamp(
  p_user       uuid,
  p_shop       uuid,
  p_lat        double precision,
  p_lng        double precision,
  p_accuracy_m double precision,
  p_find_item  text default null,
  p_find_tags  text[] default '{}'
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_shop  public.shops;
  v_motif public.stamp_motifs;
  v_stamp public.stamps;
  v_dist  double precision;
  v_band  text;
  v_today date := (now() at time zone 'America/New_York')::date;
  v_item  text := nullif(btrim(coalesce(p_find_item, '')), '');
begin
  if p_user is null then
    return jsonb_build_object('ok', false, 'error', 'not_signed_in');
  end if;

  select * into v_shop from public.shops where id = p_shop and status = 'approved';
  if not found then
    return jsonb_build_object('ok', false, 'error', 'shop_not_found');
  end if;

  if p_lat is null or p_lng is null or p_accuracy_m is null or p_accuracy_m < 0 then
    return jsonb_build_object('ok', false, 'error', 'bad_location');
  end if;
  if p_accuracy_m > 500 then
    return jsonb_build_object('ok', false, 'error', 'location_too_rough', 'accuracy_m', round(p_accuracy_m));
  end if;

  v_dist := private.haversine_m(p_lat, p_lng, v_shop.lat, v_shop.lng);
  if v_dist - p_accuracy_m > 500 then
    return jsonb_build_object('ok', false, 'error', 'too_far',
                              'distance_m', round(v_dist), 'need_within_m', 500);
  end if;

  v_band := case when v_dist <= 100 then 'under_100m'
                 when v_dist <= 250 then '100_250m'
                 when v_dist <= 500 then '250_500m'
                 else 'gps_margin' end;

  select * into v_motif from public.stamp_motifs where category = v_shop.category;

  insert into public.stamps (user_id, shop_id, visit_date, distance_band, design_snapshot, find_item, find_tags)
  values (
    p_user, p_shop, v_today, v_band,
    jsonb_build_object(
      'series',      case when v_shop.verified and v_shop.stamp_design_path is not null then 'shop' else 'community' end,
      'shop_name',   v_shop.name,
      'category',    v_shop.category,
      'motif_key',   v_motif.motif_key,
      'motif_path',  coalesce(v_shop.stamp_motif_path, v_motif.motif_path),
      'design_path', case when v_shop.verified then v_shop.stamp_design_path end,
      'seed',        floor(random() * 2147483647)::bigint  -- tilt + ink texture seed
    ),
    v_item,
    case when v_item is null then '{}' else private.normalize_tags(p_find_tags) end
  )
  on conflict (user_id, shop_id, visit_date) do nothing
  returning * into v_stamp;

  if v_stamp.id is null then
    select * into v_stamp from public.stamps
    where user_id = p_user and shop_id = p_shop and visit_date = v_today;
    return jsonb_build_object(
      'ok', true, 'already_collected', true, 'stamp', to_jsonb(v_stamp),
      'ask_questions', v_stamp.answered_at is null,
      'ask_found', v_stamp.answered_at is null and v_stamp.find_item is not null);
  end if;

  update public.shops
     set popularity_30d = (select count(distinct s.user_id) from public.stamps s
                           where s.shop_id = p_shop and s.collected_at > now() - interval '30 days')
   where id = p_shop;

  return jsonb_build_object(
    'ok', true, 'already_collected', false, 'stamp', to_jsonb(v_stamp),
    'ask_questions', true,
    'ask_found', v_stamp.find_item is not null);
end $$;

revoke all on function public.collect_stamp(uuid, uuid, double precision, double precision, double precision, text, text[])
  from public, anon, authenticated;
grant execute on function public.collect_stamp(uuid, uuid, double precision, double precision, double precision, text, text[])
  to service_role;

-- ---------------------------------------------------------------- answer_stamp (PRD F8 questions)
-- Owner only, once, within 7 days. Every answer optional (null = skipped).
create function public.answer_stamp(
  p_stamp_id       uuid,
  p_open_status    public.open_status default null,
  p_like_level     smallint default null,
  p_tradition_vote smallint default null,
  p_found          public.found_answer default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_stamp public.stamps;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_signed_in');
  end if;
  if (p_like_level is not null and p_like_level not between 1 and 5)
     or (p_tradition_vote is not null and p_tradition_vote not between 1 and 5) then
    return jsonb_build_object('ok', false, 'error', 'bad_input');
  end if;

  select * into v_stamp from public.stamps
  where id = p_stamp_id and user_id = v_uid
  for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'stamp_not_found');
  end if;
  if v_stamp.answered_at is not null then
    return jsonb_build_object('ok', false, 'error', 'already_answered');
  end if;
  if v_stamp.collected_at < now() - interval '7 days' then
    return jsonb_build_object('ok', false, 'error', 'too_late');
  end if;

  -- Question 4 exists only when she came from Find.
  if v_stamp.find_item is null then
    p_found := null;
  end if;

  update public.stamps
     set open_status = p_open_status, like_level = p_like_level,
         tradition_vote = p_tradition_vote, found = p_found, answered_at = now()
   where id = p_stamp_id
  returning * into v_stamp;

  -- "Found [item]?" yes/no becomes a visitor report (public right away, PRD §8).
  if p_found in ('yes', 'no') then
    insert into public.sightings (shop_id, item_name, tags, found, source_level, seen_at,
                                  confidence, status, stamp_id, created_by)
    values (v_stamp.shop_id, v_stamp.find_item, v_stamp.find_tags, p_found = 'yes', 'user_report', now(),
            0.6, 'approved', v_stamp.id, v_uid);
  end if;

  -- Closed / Moved: flag for admin review, never hide.
  if p_open_status in ('closed', 'moved') then
    update public.shops
       set flag_count = flag_count + 1, flagged_at = now(), flag_reason = p_open_status::text
     where id = v_stamp.shop_id;
  end if;

  -- Tradition vote 1..5 maps to 0..1 on the spectrum.
  if p_tradition_vote is not null then
    update public.shops
       set tradition_vote_sum = tradition_vote_sum + (p_tradition_vote - 1) / 4.0,
           tradition_votes = tradition_votes + 1
     where id = v_stamp.shop_id;
  end if;

  return jsonb_build_object('ok', true, 'stamp', to_jsonb(v_stamp));
end $$;

revoke all on function public.answer_stamp(uuid, public.open_status, smallint, smallint, public.found_answer)
  from public, anon;
grant execute on function public.answer_stamp(uuid, public.open_status, smallint, smallint, public.found_answer)
  to authenticated;

-- ---------------------------------------------------------------- search_shops (PRD F3, F4, §8)
-- Item mode (tags or item given): shops with a matching lead from the last 180 days.
--   Order: match quality, old leads (>90 d) last, source level, newest, distance.
-- Category / browse mode (no tags, no item): approved shops, nearest first.
-- Runs with the caller's rights, so RLS limits it to approved rows.
create function public.search_shops(
  p_tags     text[] default '{}',
  p_category public.shop_category default null,
  p_item     text default null,
  p_lat      double precision default null,
  p_lng      double precision default null,
  p_radius_m double precision default null,
  p_limit    integer default 50
) returns table (
  shop_id        uuid,
  place_id       text,
  name           text,
  category       public.shop_category,
  lat            double precision,
  lng            double precision,
  distance_m     double precision,
  tradition      real,
  popularity_30d integer,
  why_go         text[],
  verified       boolean,
  claimed        boolean,
  match_score    real,
  best_sighting  jsonb
)
language sql stable security invoker set search_path = '' as $$
with q as (
  select private.normalize_tags(p_tags) as tags,
         nullif(lower(btrim(coalesce(p_item, ''))), '') as item
),
m as (
  select tags, item, (cardinality(tags) > 0 or item is not null) as is_item from q
),
shop_base as (
  select s.*,
         case when p_lat is not null and p_lng is not null
              then private.haversine_m(p_lat, p_lng, s.lat, s.lng) end as dist
  from public.shops s
  where s.status = 'approved'
    and (p_category is null or s.category = p_category)
),
scored as (
  select si.id, si.shop_id, si.item_name, si.tags, si.found, si.source_level, si.source_url,
         si.seen_at, si.is_sample,
         ((select count(*) from unnest(si.tags) t where t = any (m.tags))
          + case when m.item is not null
                 then 2 * extensions.word_similarity(m.item, lower(si.item_name)) else 0 end)::real as score,
         extract(epoch from now() - si.seen_at) / 86400.0 as age_days,
         case si.source_level when 'claimed_shop' then 1 when 'official' then 2
                              when 'user_report' then 3 else 4 end as src_rank
  from public.sightings si
  cross join m
  where m.is_item
    and si.status = 'approved'
    and si.seen_at > now() - interval '180 days'
    and si.shop_id in (select id from shop_base)
),
matched as (
  select * from scored where score >= 0.8
),
best as (
  select distinct on (p.shop_id) p.*
  from matched p
  where p.found
  order by p.shop_id, round(p.score::numeric, 1) desc, (p.age_days > 90), p.src_rank, p.seen_at desc
),
leads as (
  select b.*,
         -- A claimed shop's newer "out of stock" overrides other leads.
         exists (select 1 from matched n
                 where n.shop_id = b.shop_id and not n.found
                   and n.source_level = 'claimed_shop' and n.seen_at > b.seen_at) as out_of_stock,
         -- 2+ newer "not found" visitor reports mark it "Reported missing".
         (select count(*) from matched n
          where n.shop_id = b.shop_id and not n.found
            and n.source_level = 'user_report' and n.seen_at > b.seen_at) >= 2 as reported_missing
  from best b
)
select sb.id, sb.place_id, sb.name, sb.category, sb.lat, sb.lng, sb.dist,
       sb.tradition, sb.popularity_30d, sb.why_go, sb.verified, (sb.claimed_by is not null and sb.verified),
       coalesce(l.score, 0)::real,
       case when l.id is null then null else jsonb_build_object(
         'id', l.id,
         'item_name', l.item_name,
         'tags', l.tags,
         'source_level', l.source_level,
         'source_url', l.source_url,
         'seen_at', l.seen_at,
         'age_days', floor(l.age_days)::int,
         'freshness', case when l.age_days <= 30 then 'fresh'
                           when l.age_days <= 90 then 'may_have_changed'
                           else 'old' end,
         'item_status', case when l.out_of_stock then 'out_of_stock'
                             when l.reported_missing then 'reported_missing'
                             else 'seen' end,
         'unverified', l.source_level = 'social',
         'is_sample', l.is_sample
       ) end
from shop_base sb
cross join m
left join leads l on l.shop_id = sb.id
where (not m.is_item or l.id is not null)
  and (p_radius_m is null or sb.dist is null or sb.dist <= p_radius_m)
order by round(coalesce(l.score, 0)::numeric, 1) desc,
         (l.age_days > 90) nulls last,
         l.src_rank nulls last,
         l.seen_at desc nulls last,
         sb.dist nulls last,
         sb.popularity_30d desc,
         sb.name
limit least(greatest(coalesce(p_limit, 50), 1), 200)
$$;

grant execute on function public.search_shops(text[], public.shop_category, text, double precision, double precision, double precision, integer)
  to anon, authenticated, service_role;
