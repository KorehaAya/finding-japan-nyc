-- M1: support for the search-parse edge function (PRD F3, §9 cost guards).
--   Rate limit: 30 AI searches per minute per user (anonymous callers by hashed IP).
--   Cache: identical queries reuse the AI result for 30 days, so repeats cost nothing.
-- Tables live in `private` (not exposed by the API); only service_role (edge functions) can call the RPCs.

create table private.rate_limits (
  key          text not null,          -- 'user:<uuid>' or 'ip:<sha256 prefix>'; never a raw IP
  bucket       text not null,          -- e.g. 'search-parse'
  window_start timestamptz not null,
  hits         integer not null default 0,
  primary key (bucket, key, window_start)
);

create table private.search_parse_cache (
  q_norm     text primary key,         -- normalized query (NFKC, lowercase, single spaces)
  result     jsonb not null,           -- { mode, category, item_name, tags }
  model      text,
  hits       integer not null default 0,
  created_at timestamptz not null default now()
);

-- Fixed-window counter. Returns true while the caller is within the limit.
create function public.hit_rate_limit(p_bucket text, p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits   integer;
begin
  insert into private.rate_limits (bucket, key, window_start, hits)
  values (p_bucket, p_key, v_window, 1)
  on conflict (bucket, key, window_start) do update set hits = private.rate_limits.hits + 1
  returning hits into v_hits;

  delete from private.rate_limits where window_start < now() - interval '1 hour';
  return v_hits <= p_limit;
end $$;

create function public.search_parse_cache_get(p_q_norm text)
returns jsonb
language sql security definer set search_path = '' as $$
  update private.search_parse_cache
     set hits = hits + 1
   where q_norm = p_q_norm and created_at > now() - interval '30 days'
  returning result
$$;

create function public.search_parse_cache_put(p_q_norm text, p_result jsonb, p_model text)
returns void
language sql security definer set search_path = '' as $$
  insert into private.search_parse_cache (q_norm, result, model)
  values (p_q_norm, p_result, p_model)
  on conflict (q_norm) do update set result = excluded.result, model = excluded.model, created_at = now(), hits = 0
$$;

revoke all on function public.hit_rate_limit(text, text, integer, integer),
                       public.search_parse_cache_get(text),
                       public.search_parse_cache_put(text, jsonb, text)
  from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, text, integer, integer),
                          public.search_parse_cache_get(text),
                          public.search_parse_cache_put(text, jsonb, text)
  to service_role;
