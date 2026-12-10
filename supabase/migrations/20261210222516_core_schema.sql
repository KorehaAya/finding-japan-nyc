-- M1: core schema (docs/PLAN.md §5).
-- Tables, enums, triggers. RLS lives in the next migration, functions after that.

create extension if not exists pg_trgm with schema extensions;

-- Helpers that RLS policies and functions use. Not exposed through the API.
create schema if not exists private;

-- ---------------------------------------------------------------- enums

create type public.user_role      as enum ('user', 'shop_owner', 'admin');
create type public.shop_category  as enum (
  'grocery', 'stationery', 'books_manga', 'anime_games', 'home_goods',
  'japanese_brand', 'bakery_sweets', 'cafe_tea', 'culture_spot', 'other'
);
create type public.review_status  as enum ('pending', 'approved', 'rejected');
create type public.source_level   as enum ('claimed_shop', 'official', 'user_report', 'social');
create type public.event_icon     as enum ('fireworks', 'torii', 'market', 'other');
create type public.save_target    as enum ('shop', 'event');
create type public.open_status    as enum ('open', 'closed', 'moved');
create type public.found_answer   as enum ('yes', 'no', 'browsing');
create type public.send_status    as enum ('sent', 'read', 'replied');
create type public.ingest_kind    as enum ('shop', 'sighting', 'event');

-- ---------------------------------------------------------------- shared triggers

create function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Lowercase, trim and dedupe tag arrays so matching is simple.
create function private.normalize_tags(p text[]) returns text[]
language sql immutable set search_path = '' as $$
  select coalesce(array_agg(distinct t order by t), '{}')
  from (select lower(btrim(x)) as t from unnest(coalesce(p, '{}')) x) s
  where t <> ''
$$;

-- ---------------------------------------------------------------- profiles

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  role         public.user_role not null default 'user',
  created_at   timestamptz not null default now()
);

-- Every new auth user gets a profile row.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------- stamp motifs (one per category)

create table public.stamp_motifs (
  category   public.shop_category primary key,
  motif_key  text not null unique,
  label_en   text not null,
  label_ja   text not null,
  motif_path text  -- path in the `stamp-art` bucket; null until the art exists
);

-- ---------------------------------------------------------------- shops

create table public.shops (
  id                 uuid primary key default gen_random_uuid(),
  place_id           text not null unique,
  -- Our own curated name, typed at approval from the shop's sign or website.
  -- Not a copy of Places content: live Places name/address/hours come from `place-details`.
  name               text not null check (char_length(name) between 1 and 120),
  -- Places coordinates: may be kept 30 days max (refresh-coords / collect-stamp refresh them).
  lat                double precision not null check (lat between 40.4 and 41.0),
  lng                double precision not null check (lng between -74.3 and -73.6),
  coords_fetched_at  timestamptz not null default now(),
  borough            text check (borough in ('manhattan', 'brooklyn', 'queens')),
  category           public.shop_category not null,
  -- Tradition spectrum: 0 = traditional, 1 = modern/fusion.
  tradition_admin    real check (tradition_admin between 0 and 1),
  tradition_vote_sum real not null default 0,
  tradition_votes    integer not null default 0,
  -- Shown only with 3+ votes, else the admin value, else hidden (PRD F5).
  tradition          real generated always as (
                       case when tradition_votes >= 3 then tradition_vote_sum / tradition_votes
                            else tradition_admin end) stored,
  popularity_30d     integer not null default 0,  -- distinct stamp collectors, last 30 days
  why_go             text[] not null default '{}',
  status             public.review_status not null default 'pending',
  stamp_motif_path   text,   -- overrides the category motif
  stamp_design_path  text,   -- claimed shop's own design (used only when verified)
  claimed_by         uuid references public.profiles (id) on delete set null,
  verified           boolean not null default false,
  -- Visitor "Closed" / "Moved" answers flag the shop for admin review; never hide it.
  flag_count         integer not null default 0,
  flagged_at         timestamptz,
  flag_reason        text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index shops_status_category_idx on public.shops (status, category);
create index shops_claimed_by_idx on public.shops (claimed_by) where claimed_by is not null;
create index shops_flagged_idx on public.shops (flagged_at) where flagged_at is not null;

create trigger shops_updated_at before update on public.shops
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------- stamps

create table public.stamps (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  shop_id         uuid not null references public.shops (id) on delete cascade,
  collected_at    timestamptz not null default now(),
  -- NYC calendar day of the visit: one stamp per user per shop per day.
  visit_date      date not null default ((now() at time zone 'America/New_York')::date),
  -- Only a band is stored, never her coordinates (PRD §9).
  distance_band   text not null check (distance_band in ('under_100m', '100_250m', '250_500m', 'gps_margin')),
  design_snapshot jsonb not null,  -- the design she collected, kept even if the shop changes it
  find_item       text check (char_length(find_item) <= 200),  -- set only when she came from Find
  find_tags       text[] not null default '{}',
  -- Optional answers, given once after the stamp.
  open_status     public.open_status,
  like_level      smallint check (like_level between 1 and 5),       -- private
  tradition_vote  smallint check (tradition_vote between 1 and 5),   -- 1 = traditional … 5 = modern/fusion
  found           public.found_answer,
  answered_at     timestamptz,
  unique (user_id, shop_id, visit_date)
);

create index stamps_user_idx on public.stamps (user_id, collected_at desc);
create index stamps_shop_idx on public.stamps (shop_id, collected_at desc);

-- ---------------------------------------------------------------- sightings (item leads)

create table public.sightings (
  id           uuid primary key default gen_random_uuid(),
  shop_id      uuid not null references public.shops (id) on delete cascade,
  item_name    text not null check (char_length(item_name) between 1 and 200),
  tags         text[] not null default '{}',
  -- false = claimed shop "out of stock" or visitor "not found"
  found        boolean not null default true,
  source_level public.source_level not null,
  source_url   text,
  seen_at      timestamptz not null default now(),
  confidence   real not null default 0.5 check (confidence between 0 and 1),
  status       public.review_status not null default 'pending',
  is_sample    boolean not null default false,  -- demo data, labeled "Sample data" in the UI
  stamp_id     uuid references public.stamps (id) on delete set null,
  created_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now()
);

create index sightings_shop_idx on public.sightings (shop_id, seen_at desc);
create index sightings_tags_idx on public.sightings using gin (tags);
create index sightings_item_trgm_idx on public.sightings using gin (lower(item_name) extensions.gin_trgm_ops);
create index sightings_stamp_idx on public.sightings (stamp_id) where stamp_id is not null;
create index sightings_created_by_idx on public.sightings (created_by) where created_by is not null;

create function private.sightings_normalize() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.tags := private.normalize_tags(new.tags);
  new.item_name := btrim(new.item_name);
  return new;
end $$;

create trigger sightings_normalize before insert or update of tags, item_name on public.sightings
  for each row execute function private.sightings_normalize();

-- ---------------------------------------------------------------- events

create table public.events (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(title) between 1 and 160),
  summary      text,
  why_go       text,
  starts_at    timestamptz not null,
  ends_at      timestamptz,
  shop_id      uuid references public.shops (id) on delete set null,
  place_id     text,
  venue_name   text,
  lat          double precision not null check (lat between 40.4 and 41.0),
  lng          double precision not null check (lng between -74.3 and -73.6),
  icon         public.event_icon not null default 'other',
  photo_url    text,
  source_url   text not null,  -- every event shows a source (PRD F2)
  source_level public.source_level not null default 'official',
  status       public.review_status not null default 'pending',
  is_sample    boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at)
);

create index events_status_time_idx on public.events (status, starts_at);
create index events_shop_idx on public.events (shop_id) where shop_id is not null;

create trigger events_updated_at before update on public.events
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------- saves

create table public.saves (
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  target_type public.save_target not null,
  target_id   uuid not null,
  created_at  timestamptz not null default now(),
  primary key (user_id, target_type, target_id)
);

-- ---------------------------------------------------------------- find cards (Should, M4)

create table public.find_cards (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  item_name  text not null check (char_length(item_name) between 1 and 200),
  tags       text[] not null default '{}',
  message    text check (char_length(message) <= 1000),
  photo_path text,
  created_at timestamptz not null default now()
);

create index find_cards_user_idx on public.find_cards (user_id, created_at desc);

create table public.find_card_sends (
  card_id    uuid not null references public.find_cards (id) on delete cascade,
  shop_id    uuid not null references public.shops (id) on delete cascade,
  status     public.send_status not null default 'sent',
  read_at    timestamptz,
  reply      text check (char_length(reply) <= 1000),
  replied_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (card_id, shop_id)
);

create index find_card_sends_shop_idx on public.find_card_sends (shop_id, created_at desc);

-- ---------------------------------------------------------------- shop claims (Should, M4)

create table public.shop_claims (
  id          uuid primary key default gen_random_uuid(),
  shop_id     uuid not null references public.shops (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  status      public.review_status not null default 'pending',
  evidence    text check (char_length(evidence) <= 2000),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at  timestamptz not null default now()
);

create index shop_claims_shop_idx on public.shop_claims (shop_id);
create index shop_claims_user_idx on public.shop_claims (user_id);
create index shop_claims_reviewed_by_idx on public.shop_claims (reviewed_by) where reviewed_by is not null;
-- One verified owner per shop in v1.
create unique index shop_claims_one_approved on public.shop_claims (shop_id) where status = 'approved';

-- ---------------------------------------------------------------- ingest queue (admin review)

create table public.ingest_queue (
  id          uuid primary key default gen_random_uuid(),
  kind        public.ingest_kind not null,
  place_id    text,            -- shop candidates: dedupe key
  raw         jsonb not null,  -- what discovery / extraction found
  ai          jsonb,           -- AI classification or extraction
  confidence  real check (confidence between 0 and 1),
  status      public.review_status not null default 'pending',
  result_id   uuid,            -- the shop / sighting / event row created on approval
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at  timestamptz not null default now()
);

create unique index ingest_queue_place_uniq on public.ingest_queue (kind, place_id) where place_id is not null;
create index ingest_queue_status_idx on public.ingest_queue (status, kind, confidence desc);
create index ingest_queue_reviewed_by_idx on public.ingest_queue (reviewed_by) where reviewed_by is not null;
