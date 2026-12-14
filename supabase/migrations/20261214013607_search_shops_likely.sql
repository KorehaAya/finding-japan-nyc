-- Item search also returns "likely" places (DECISIONS 2026-12-13, Aya approved).
-- While item leads are few (sightings empty at launch), item mode adds approved shops whose name or why-go text
-- contains a tag (or the item words), or whose category matches the parsed category. They rank below every real
-- lead and carry match_kind = 'likely' so the app can label them "No recent sighting · Places likely to carry it".
-- Changes from the previous version:
--   - new output column match_kind: 'lead' | 'likely' (item mode); null in category / browse mode
--   - item mode: p_category is a ranking hint, no longer a filter (category mode still filters by it)
-- The return type changes, so the function is dropped and created again (grants re-applied below).

-- Escape a string for use inside a POSIX regex (tags come from users / AI).
create function private.regex_escape(p text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select regexp_replace(p, '([!$()*+.:<=>?[\\\]^{|}-])', '\\\1', 'g')
$$;
grant execute on function private.regex_escape(text) to anon, authenticated, service_role;

drop function public.search_shops(text[], public.shop_category, text, double precision, double precision, double precision, integer);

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
  best_sighting  jsonb,
  match_kind     text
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
         lower(s.name) as name_l,
         lower(array_to_string(s.why_go, ' ')) as why_l,
         case when p_lat is not null and p_lng is not null
              then private.haversine_m(p_lat, p_lng, s.lat, s.lng) end as dist
  from public.shops s
  cross join m
  where s.status = 'approved'
    and (m.is_item or p_category is null or s.category = p_category)  -- item mode: category is only a hint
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
         exists (select 1 from matched n
                 where n.shop_id = b.shop_id and not n.found
                   and n.source_level = 'claimed_shop' and n.seen_at > b.seen_at) as out_of_stock,
         (select count(*) from matched n
          where n.shop_id = b.shop_id and not n.found
            and n.source_level = 'user_report' and n.seen_at > b.seen_at) >= 2 as reported_missing
  from best b
),
-- Places likely to carry it: no matching lead, but the name / why-go text / category points to the item.
likely as (
  select sb.id as shop_id,
         (2 * (select count(*) from unnest(m.tags) t
               where sb.name_l ~ ('\m' || private.regex_escape(t) || '\M'))
          + (select count(*) from unnest(m.tags) t
               where sb.why_l ~ ('\m' || private.regex_escape(t) || '\M'))
          + case when m.item is not null and position(m.item in sb.name_l) > 0 then 2 else 0 end
          + case when p_category is not null and sb.category = p_category then 1 else 0 end)::real as score
  from shop_base sb
  cross join m
  where m.is_item
    and not exists (select 1 from leads l where l.shop_id = sb.id)
)
select sb.id, sb.place_id, sb.name, sb.category, sb.lat, sb.lng, sb.dist,
       sb.tradition, sb.popularity_30d, sb.why_go, sb.verified, (sb.claimed_by is not null and sb.verified),
       coalesce(l.score, lk.score, 0)::real,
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
       ) end,
       case when not m.is_item then null when l.id is not null then 'lead' else 'likely' end
from shop_base sb
cross join m
left join leads l on l.shop_id = sb.id
left join likely lk on lk.shop_id = sb.id and lk.score > 0
where (not m.is_item or l.id is not null or lk.shop_id is not null)
  and (p_radius_m is null or sb.dist is null or sb.dist <= p_radius_m)
order by (l.id is null),                                   -- every real lead before any likely place
         round(coalesce(l.score, 0)::numeric, 1) desc,
         (l.age_days > 90) nulls last,
         l.src_rank nulls last,
         l.seen_at desc nulls last,
         lk.score desc nulls last,                         -- likely: name hits > why-go hits > category
         sb.dist nulls last,
         sb.popularity_30d desc,
         sb.name
limit least(greatest(coalesce(p_limit, 50), 1), 200)
$$;

grant execute on function public.search_shops(text[], public.shop_category, text, double precision, double precision, double precision, integer)
  to anon, authenticated, service_role;
revoke execute on function public.search_shops(text[], public.shop_category, text, double precision, double precision, double precision, integer)
  from public;
