-- =========================================================
-- PROFILES + THE UNSURE PILE (listing discussion threads)
-- =========================================================
-- Profiles need no schema change: display_name and avatar_url already
-- exist. Avatars are stored as "preset:<slug>" strings, no file uploads.
--
-- listing_comments is the per-listing discussion thread for a couple.
-- Posting a comment is a deliberate share: it never leaks a swipe, but
-- the act of commenting IS the reveal, and the UI says so.

create table if not exists public.listing_comments (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists listing_comments_couple_listing_idx
  on public.listing_comments(couple_id, listing_id, created_at);

-- =========================================================
-- ROW LEVEL SECURITY
-- =========================================================
alter table public.listing_comments enable row level security;

-- Both partners can read the couple's threads. Only you can post as you.
create policy "listing_comments read couple" on public.listing_comments
  for select using (is_couple_member(couple_id));
create policy "listing_comments insert own" on public.listing_comments
  for insert with check (is_couple_member(couple_id) and user_id = auth.uid());

-- =========================================================
-- REALTIME: broadcast comments like match_notes
-- =========================================================
alter publication supabase_realtime add table public.listing_comments;
