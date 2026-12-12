# Reviewing candidates before /admin exists

Everything is reviewed in the Supabase dashboard (project "Aya's Project"). Nothing goes public until it is approved.

| What | Where | How to approve |
|---|---|---|
| Shops (451: 449 open data + 2 added by hand) | Table Editor → `ingest_queue`, `kind = shop` | set `decision` → run `select approve_shop_candidates();` |
| Hours (104 found on official sites) | Table Editor → `ingest_queue`, `kind = hours` | same; ≥ 0.8 confidence (48) are pre-approved and publish when their shop is approved |
| Events (10, from 17 listings) | Table Editor → `events`, `status = pending` | set `status` to `approved` or `rejected` |

Pre-approved shops (246): AI said yes with confidence ≥ 0.8 and no warning flag. You can still change any of them.

## Flags

| Flag | Meaning | What to do |
|---|---|---|
| `closed` | open data says permanently closed | usually reject |
| `closed_or_moved` | the official site says closed or relocated (see `review_note`) | reject, or fix the address and coordinates |
| `location_check` | ZIP code, borough and point disagree | fix `lat`, `lng`, `borough`, or reject a duplicate |
| `not_a_place` | listing named after an event (Sakura Matsuri) | reject |
| `needs_coordinates` | added by hand; no coordinates yet | add `lat`, `lng` from openstreetmap.org (right-click → "Show address") |
| `status_unknown` | open data has no open/closed status | approve if you know it's open |
| `website_error`, `website_removed` | website didn't load / an unrelated link was removed | check the name; fix `website` |
| `merged_records`, `no_address` | info only | — |
| `no_weekly_times` (hours) | the hours text has no day-by-day times | approve if the text reads well; "open now" won't show |

Coordinates: take them from openstreetmap.org, not Google Maps (Google's terms don't allow storing its data).

## SQL snippets (SQL Editor → New query → Run)

Overview:
```sql
select kind, ai_verdict, decision, count(*) from ingest_queue where status = 'pending' group by 1, 2, 3 order by 1, 2, 3;
```

Rows that need a look (warning flags, or AI yes without pre-approval):
```sql
select name, address, borough, flags, review_note
from ingest_queue
where kind = 'shop' and status = 'pending'
  and (flags && array['closed','closed_or_moved','location_check','not_a_place','needs_coordinates']
       or (ai_verdict = 'yes' and decision is null))
order by name;
```

Fix a location and approve (example: Midoriya Park Slope; replace the numbers with the point from openstreetmap.org):
```sql
update ingest_queue
set lat = 40.0000, lng = -73.0000, borough = 'brooklyn',
    flags = array_remove(flags, 'location_check'), decision = 'approve'
where kind = 'shop' and name = 'Midoriya' and address like '60 5th Ave%';
```

Reject every "possible" row you didn't mark (run only after going through them):
```sql
update ingest_queue set decision = 'reject'
where kind = 'shop' and status = 'pending' and ai_verdict = 'possible' and decision is null;
```

Apply all decisions (safe to run again any time; rows it can't apply are listed with the reason):
```sql
select approve_shop_candidates();
```

Hours waiting for review, with the page to compare against:
```sql
select name, hours_text, source_url, confidence from ingest_queue
where kind = 'hours' and status = 'pending' and decision is null order by name;
```

Approve events (or edit `status` in the Table Editor):
```sql
select id, title, schedule_text, venue_name, review_note from events where status = 'pending' order by starts_at;
update events set status = 'approved' where status = 'pending' and title in ('Cha-An Japanese Tea Ceremony');
```

Undo a shop that went live by mistake:
```sql
update shops set status = 'rejected' where name = 'NAME HERE';
```

## Table Editor tips

- Hide the columns you don't need (`raw`, `ai`, `place_id`, `result_id`, `reviewed_by`, `reviewed_at`, `created_at`): the "Columns" button above the grid.
- Filter: `kind` = `shop`, `status` = `pending`. Sort by `decision`, then `name`.
- `decision` is a dropdown (approve / reject / empty). Edits save when you leave the cell.
- You can correct `name` (it becomes the shop's public name), `category`, `borough`, `lat`, `lng`, `website`.
