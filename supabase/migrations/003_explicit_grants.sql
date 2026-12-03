-- =====================================================================
-- Explicit GRANTs for the Data API.
--
-- Since 2026, new Supabase projects no longer expose new tables in the
-- "public" schema to the Data API automatically. Without a GRANT the
-- browser gets:   42501  permission denied for table favorites
--
-- Two layers protect a table:
--   1. GRANT → may this ROLE touch the table at all?
--   2. RLS   → which ROWS may this user see or change? (see 001)
--
-- We only give logged-in users ("authenticated") what the app needs.
-- Visitors who are not logged in ("anon") get nothing.
-- On older projects these grants already exist; running this changes nothing.
-- =====================================================================

grant select, insert, delete on public.favorites to authenticated;
grant select, update         on public.profiles  to authenticated;
