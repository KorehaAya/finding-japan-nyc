-- Event type for map pins and cards: the 13 event keys of docs/design/icon-taxonomy.md, plus 'other'
-- (no dedicated sprite; the app uses its generic event glyph). Sprite IDs: event-<type>, pin-event-<type>.
-- events.icon (fireworks | torii | market | other) stays for now; the app should switch to event_type.
alter table public.events
  add column event_type text not null default 'other'
    check (event_type in ('tea_ceremony', 'workshop', 'class', 'exhibition', 'matsuri', 'market', 'performance',
                          'film', 'talk', 'food_tasting', 'seasonal', 'family', 'fireworks', 'other'));

comment on column public.events.event_type is
  'Main activity, keys from docs/design/icon-taxonomy.md (Events). workshop = makes an object; class = teaches a skill; talk = a speaker. other = no specific icon.';
