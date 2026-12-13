-- Cleanup: coordinates are open data we own; the Google refresh that used this column was removed on 2026-12-12.
-- Checked 2026-12-13: no function, view or app code references it.
alter table public.shops drop column coords_fetched_at;
