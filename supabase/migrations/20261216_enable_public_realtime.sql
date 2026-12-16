-- ==============================================================================
-- Enable Supabase Realtime for the public CMS tables
-- ==============================================================================
-- Lets open public pages (/projects, /people, /blog, /careers) refresh themselves
-- when an admin saves in the CMS (components/realtime/LiveRefresh.tsx).
--
-- This only adds tables to the `supabase_realtime` publication. It does NOT
-- change any table, column, policy or grant. Realtime still enforces each
-- table's existing RLS SELECT policy, so visitors only receive change events
-- for rows they are already allowed to read.
--
-- Safe to run more than once.
-- ==============================================================================

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['projects', 'project_images', 'people', 'media_items', 'award_groups', 'vacancies']
  LOOP
    IF EXISTS (
      SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = t
    ) AND NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END $$;

-- Verify (should list all six tables):
-- SELECT tablename FROM pg_publication_tables
-- WHERE pubname = 'supabase_realtime' AND schemaname = 'public'
--   AND tablename IN ('projects', 'project_images', 'people', 'media_items', 'award_groups', 'vacancies');
