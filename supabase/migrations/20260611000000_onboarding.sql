-- =========================================================
-- ONBOARDING (SETUP.EXE first-run wizard)
-- =========================================================
-- Tracks whether a couple has finished the first-run wizard.
-- NULL = never finished; /desk redirects them into /welcome.

alter table public.criteria
  add column if not exists onboarded_at timestamptz;

-- Couples that existed before the wizard shipped count as already
-- onboarded. Don't bounce live users into a setup screen.
update public.criteria
  set onboarded_at = now()
  where onboarded_at is null;
