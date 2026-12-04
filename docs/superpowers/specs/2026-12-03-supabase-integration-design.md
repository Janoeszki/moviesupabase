# Supabase integration (Favie Zone) — design

## Intent
Teaching app. Students see how an Angular (signals-only) app adds auth and a
cloud database with Supabase. Code must be extremely simple and commented.

## Goals
- Register (name, email, password) and log in / log out (Supabase Auth).
- `authGuard` shields `/favies` (the Favie Zone).
- Add a movie to favourites from the detail modal; list + remove in the Favie Zone.
- Favourites live in Supabase Postgres, protected by Row Level Security.
- SQL schema in the repo + ER diagram in the course.
- Dutch course (Markdown + interactive HTML), no "crash course" wording.

## Non-goals
Password reset, OAuth, profile editing, offline sync, tests suite.

## Approaches
1. **supabase-js SDK in one service (chosen)** — SDK handles session storage,
   token refresh and query building; students see tiny calls.
2. Raw `fetch` to Supabase REST/Auth — matches the existing fetch style but
   needs hand-written token storage/refresh; too much non-lesson code.
Chosen: 1, because "extremely simple code" is the top constraint. The course
shows what the SDK does over HTTP.

## Decisions
- Schema: `profiles(id uuid pk → auth.users, name, created_at)`,
  `favorites(id identity, user_id uuid default auth.uid() → auth.users,
  imdb_id, title, year, poster, created_at, unique(user_id, imdb_id))`.
- RLS: owner-only select/insert/delete; profiles select/update own.
- Trigger `handle_new_user` creates the profile from `raw_user_meta_data.name`
  (works even when email confirmation is on).
- Angular: `provideRouter` with `/`, `/login`, `/favies`; functional
  `CanActivateFn` guard (async, awaits the session).
- Keys in `src/environments/environment.ts` (publishable key is public by design).
- New Supabase project created via MCP after cost confirmation.

## Left to the builder
Styling details (reuse existing dark theme), exact commit split.
