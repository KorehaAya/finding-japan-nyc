-- Lets one-off imports (supabase/imports/*.sql) download reviewed data files from GitHub inside the database.
-- Lives in the `extensions` schema, which the API does not expose.
create extension if not exists http with schema extensions;
