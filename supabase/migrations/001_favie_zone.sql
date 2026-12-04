-- =====================================================================
-- CineSearch — Favie Zone schema
-- Run this once in the Supabase SQL editor (or via the Supabase MCP / CLI).
--
--   auth.users  (managed by Supabase Auth, we never create it ourselves)
--      │ 1
--      ├──── 1  public.profiles   (the user's display name)
--      │
--      └──── n  public.favorites  (the movies a user saved)
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. PROFILES: one row per registered user.
--    The primary key IS the auth user id, so it is a 1-to-1 relation.
-- ---------------------------------------------------------------------
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null,
  created_at timestamptz not null default now()
);


-- ---------------------------------------------------------------------
-- 2. FAVORITES: many rows per user (1-to-many).
--    We copy a few OMDb fields so the Favie Zone needs no extra API calls.
-- ---------------------------------------------------------------------
create table public.favorites (
  id         bigint generated always as identity primary key,
  -- default auth.uid(): the database fills in "who is logged in" for us,
  -- so the Angular app never has to send (or fake!) a user id.
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  imdb_id    text not null,
  title      text not null,
  year       text,
  poster     text,
  created_at timestamptz not null default now(),

  -- The same user cannot save the same movie twice.
  unique (user_id, imdb_id)
);

-- Speeds up "give me all favourites of this user".
-- (The unique constraint above already creates an index starting with user_id.)


-- ---------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS)
--    The publishable key is public (it lives in the frontend code).
--    RLS is what really protects the data: every query is filtered by
--    these rules INSIDE the database.
-- ---------------------------------------------------------------------
alter table public.profiles  enable row level security;
alter table public.favorites enable row level security;

-- Profiles: you may read and update only your own profile.
create policy "Read own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Update own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id);

-- Favorites: you may read, add and delete only your own rows.
create policy "Read own favorites"
  on public.favorites for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Add own favorites"
  on public.favorites for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Delete own favorites"
  on public.favorites for delete
  to authenticated
  using ((select auth.uid()) = user_id);


-- ---------------------------------------------------------------------
-- 4. TRIGGER: create the profile automatically after sign-up.
--    Angular sends the name as "metadata" with signUp(). This function
--    copies it into public.profiles. It also works when the user still
--    has to confirm their e-mail (and has no session yet).
-- ---------------------------------------------------------------------
create function public.handle_new_user()
returns trigger
language plpgsql
security definer          -- runs with the rights of the owner, not the user
set search_path = ''      -- safety: no surprises from other schemas
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', 'Movie fan'));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
