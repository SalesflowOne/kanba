/*
  Phase 0 — OneID projection on Kanba profiles.

  Canonical OneID handle lives on One OS (OWeb). Satellites may cache
  `one_id` for display/search. See docs/ONEID_ECOSYSTEM_MASTER_PLAN.md.
*/

ALTER TABLE public.kb_profiles
  ADD COLUMN IF NOT EXISTS one_id text;

CREATE UNIQUE INDEX IF NOT EXISTS kb_profiles_one_id_key
  ON public.kb_profiles (one_id)
  WHERE one_id IS NOT NULL;

COMMENT ON COLUMN public.kb_profiles.one_id IS
  'Projection of constellation OneID handle (@username). Canonical source is One OS.';
