-- FlatWhiteHunt — initial schema
-- One migration, end-to-end. Run with `supabase db push` or paste into the SQL editor.
-- Conventions: snake_case, plural table names, all FKs cascade on couple delete.

create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- =========================================================
-- USERS (mirror of auth.users with profile fields)
-- =========================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, split_part(new.email, '@', 1))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================================
-- COUPLES + MEMBERS
-- =========================================================
create table if not exists public.couples (
  id uuid primary key default gen_random_uuid(),
  name text,
  invite_code text not null unique,
  status text not null default 'open' check (status in ('open', 'paired', 'archived')),
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  paired_at timestamptz
);

create table if not exists public.couple_members (
  couple_id uuid not null references public.couples(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('initiator', 'partner')),
  joined_at timestamptz not null default now(),
  primary key (couple_id, user_id)
);

create index if not exists couple_members_user_idx on public.couple_members(user_id);

-- One active couple per user. Enforced by partial unique index.
create unique index if not exists couple_members_one_active
  on public.couple_members(user_id)
  where joined_at is not null;

-- =========================================================
-- PINS (locations couples care about)
-- =========================================================
create table if not exists public.pins (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  owner_user_id uuid references public.profiles(id) on delete set null,
  label text not null,
  address text,
  lat double precision not null,
  lng double precision not null,
  mode text not null default 'transit' check (mode in ('transit', 'walk', 'cycle', 'driving')),
  max_minutes int not null default 30,
  color text not null default '#FFB347',
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists pins_couple_idx on public.pins(couple_id) where deleted_at is null;

-- =========================================================
-- CRITERIA (one row per couple)
-- =========================================================
create table if not exists public.criteria (
  couple_id uuid primary key references public.couples(id) on delete cascade,
  min_bedrooms int not null default 1,
  max_bedrooms int,
  min_rent_pcm int,
  max_rent_pcm int not null default 3000,
  property_types text[] not null default array['flat'],
  extras jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- =========================================================
-- LISTINGS (deduplicated across platforms)
-- =========================================================
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  dedup_key text not null unique,
  title text,
  description text,
  price_pcm int not null,
  bedrooms int,
  bathrooms int,
  property_type text,
  address text,
  postcode text,
  lat double precision,
  lng double precision,
  photos text[] not null default '{}',
  floorplan_url text,
  agent_name text,
  status text not null default 'live' check (status in ('live', 'let', 'removed')),
  raw jsonb not null default '{}'::jsonb,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create index if not exists listings_postcode_idx on public.listings(postcode);
create index if not exists listings_geo_idx on public.listings(lat, lng);
create index if not exists listings_price_idx on public.listings(price_pcm);

create table if not exists public.listing_sources (
  listing_id uuid not null references public.listings(id) on delete cascade,
  source text not null check (source in ('rightmove', 'zoopla', 'openrent', 'manual')),
  source_id text not null,
  source_url text not null,
  primary key (listing_id, source, source_id)
);

create index if not exists listing_sources_source_idx on public.listing_sources(source, source_id);

-- =========================================================
-- LISTING ↔ PIN TRAVEL TIMES (lazy cache)
-- =========================================================
create table if not exists public.listing_pin_times (
  listing_id uuid not null references public.listings(id) on delete cascade,
  pin_id uuid not null references public.pins(id) on delete cascade,
  minutes int not null,
  mode text not null,
  computed_at timestamptz not null default now(),
  primary key (listing_id, pin_id)
);

-- =========================================================
-- SWIPES + MATCHES
-- =========================================================
create table if not exists public.swipes (
  couple_id uuid not null references public.couples(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  direction text not null check (direction in ('left', 'right', 'super')),
  created_at timestamptz not null default now(),
  primary key (couple_id, user_id, listing_id)
);

create index if not exists swipes_couple_listing_idx on public.swipes(couple_id, listing_id);

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  matched_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new', 'viewed', 'shortlisted', 'booked', 'dead')),
  unique (couple_id, listing_id)
);

create index if not exists matches_couple_idx on public.matches(couple_id, status);

create table if not exists public.match_notes (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists match_notes_match_idx on public.match_notes(match_id, created_at);

-- =========================================================
-- THE TRIGGER THAT MAKES THE TINDER MAGIC HAPPEN
-- When both partners have a 'right' (or 'super') swipe on the same
-- listing, INSERT INTO matches. Realtime broadcasts the row.
-- =========================================================
create or replace function public.try_create_match()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  partner_count int;
  member_count int;
begin
  if new.direction = 'left' then
    return new;
  end if;

  select count(*) into member_count
    from couple_members
    where couple_id = new.couple_id;

  if member_count < 2 then
    return new;
  end if;

  select count(*) into partner_count
    from swipes
    where couple_id = new.couple_id
      and listing_id = new.listing_id
      and user_id <> new.user_id
      and direction in ('right', 'super');

  if partner_count >= 1 then
    insert into matches (couple_id, listing_id)
    values (new.couple_id, new.listing_id)
    on conflict (couple_id, listing_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists swipes_match_trigger on public.swipes;
create trigger swipes_match_trigger
  after insert on public.swipes
  for each row execute function public.try_create_match();

-- =========================================================
-- SCRAPE RUNS (observability for the Apify pipeline)
-- =========================================================
create table if not exists public.scrape_runs (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  apify_run_id text,
  status text not null default 'queued' check (status in ('queued', 'running', 'succeeded', 'failed')),
  area_label text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  items_seen int not null default 0,
  items_inserted int not null default 0,
  error text
);

-- =========================================================
-- ROW LEVEL SECURITY
-- =========================================================
alter table public.profiles          enable row level security;
alter table public.couples           enable row level security;
alter table public.couple_members    enable row level security;
alter table public.pins              enable row level security;
alter table public.criteria          enable row level security;
alter table public.listings          enable row level security;
alter table public.listing_sources   enable row level security;
alter table public.listing_pin_times enable row level security;
alter table public.swipes            enable row level security;
alter table public.matches           enable row level security;
alter table public.match_notes       enable row level security;
alter table public.scrape_runs       enable row level security;

-- Helper: is user X in couple Y?
create or replace function public.is_couple_member(c_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from couple_members
    where couple_id = c_id and user_id = auth.uid()
  );
$$;

-- profiles: users see their own + their partner's
create policy "profiles self" on public.profiles
  for select using (id = auth.uid() or id in (
    select cm2.user_id from couple_members cm1
    join couple_members cm2 on cm1.couple_id = cm2.couple_id
    where cm1.user_id = auth.uid()
  ));
create policy "profiles update self" on public.profiles
  for update using (id = auth.uid());

-- couples: members can see; anyone authenticated can read by invite_code
create policy "couples read members" on public.couples
  for select using (is_couple_member(id) or created_by = auth.uid());
create policy "couples read by code" on public.couples
  for select using (auth.role() = 'authenticated');
create policy "couples create own" on public.couples
  for insert with check (created_by = auth.uid());
create policy "couples update members" on public.couples
  for update using (is_couple_member(id));

-- couple_members: members of a couple see all rows for that couple
create policy "members read couple" on public.couple_members
  for select using (is_couple_member(couple_id));
create policy "members insert self" on public.couple_members
  for insert with check (user_id = auth.uid());
create policy "members delete self" on public.couple_members
  for delete using (user_id = auth.uid());

-- pins / criteria / swipes / matches / match_notes / listing_pin_times: couple-bound
create policy "pins couple" on public.pins
  for all using (is_couple_member(couple_id)) with check (is_couple_member(couple_id));
create policy "criteria couple" on public.criteria
  for all using (is_couple_member(couple_id)) with check (is_couple_member(couple_id));
create policy "swipes couple" on public.swipes
  for all using (is_couple_member(couple_id)) with check (is_couple_member(couple_id));
create policy "matches couple" on public.matches
  for all using (is_couple_member(couple_id)) with check (is_couple_member(couple_id));
create policy "match_notes couple" on public.match_notes
  for all using (
    exists (select 1 from matches m where m.id = match_id and is_couple_member(m.couple_id))
  ) with check (
    exists (select 1 from matches m where m.id = match_id and is_couple_member(m.couple_id))
  );
create policy "listing_pin_times couple" on public.listing_pin_times
  for select using (
    exists (select 1 from pins p where p.id = pin_id and is_couple_member(p.couple_id))
  );

-- listings + listing_sources: globally readable to authed users (it's a database
-- of public rental listings; the privacy boundary is the swipes/matches above)
create policy "listings read auth" on public.listings
  for select using (auth.role() = 'authenticated');
create policy "listing_sources read auth" on public.listing_sources
  for select using (auth.role() = 'authenticated');

-- scrape_runs: read-only for any authed user (operational transparency)
create policy "scrape_runs read auth" on public.scrape_runs
  for select using (auth.role() = 'authenticated');

-- =========================================================
-- REALTIME — broadcast matches and (optionally) swipes
-- =========================================================
alter publication supabase_realtime add table public.matches;
alter publication supabase_realtime add table public.couple_members;
alter publication supabase_realtime add table public.match_notes;
