# Supabase integration (Favie Zone) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Register/login with Supabase Auth, a guarded Favie Zone, favourites stored in Supabase.
**Architecture:** One `SupabaseService` (client + session signal + auth calls), one `FavoritesService` (CRUD on `favorites`), functional `authGuard`, router with 3 routes.
**Tech Stack:** Angular 22 signals, `@supabase/supabase-js` v2, Supabase Postgres + RLS.
**Spec:** docs/superpowers/specs/2026-12-03-supabase-integration-design.md

## Global Constraints
- Signals only, no RxJS in app code; `@if`/`@for`; OnPush; standalone components.
- Extremely simple code, English comments explaining every concept.
- One atomic commit per task (or smaller).
- Course in Dutch, never the words "crash course".

## Review Focus
- Logged-out user opens `/favies` directly (page reload) → guard must await the restored session, then redirect to `/login`.
- Adding the same movie twice → unique constraint error shown as friendly message / button shows "saved".
- Signup with email confirmation on → no session; show "check your mail".
- User B must never see user A's favourites → RLS policies (verify via SQL as anon).
- Logout while on `/favies` → navigate away to `/`.

No unit-test suite exists in this app; each task is verified with `npx ng build` and the final task with a real browser run.

---

### Task 1: Schema migration
**Files:** Create `supabase/migrations/001_favie_zone.sql`
- [ ] tables `profiles`, `favorites` (per spec), RLS enabled, policies, trigger `handle_new_user`.
- [ ] Commit `feat(db): add favie zone schema with RLS`.

### Task 2: Supabase project (MCP)
- [ ] Confirm cost, create project, apply migration, get URL + publishable key, run advisors.

### Task 3: SDK + environment
**Files:** `package.json`, Create `src/environments/environment.ts`
- [ ] `npm i @supabase/supabase-js`; `environment = { supabaseUrl, supabaseKey }`. Commit.

### Task 4: SupabaseService
**Files:** Create `src/app/services/supabase.service.ts`
**Produces:** `client: SupabaseClient`, `user = signal<User|null>`, `ready: Promise<void>`, `isLoggedIn = computed`, `register(name,email,password): Promise<string>` (returns '' or message), `login(email,password): Promise<string>`, `logout(): Promise<void>`.
- [ ] Build, commit.

### Task 5: Router + guard
**Files:** Create `src/app/app.routes.ts`, `src/app/guards/auth.guard.ts`, Modify `app.config.ts`, `app.html`, `app.ts`
**Produces:** routes `''`→MovieSearch, `login`→Login, `favies`→FavieZone (canActivate authGuard).
- [ ] Guard awaits `ready`, returns true or `router.createUrlTree(['/login'])`. Build, commit (may split router/guard).

### Task 6: Login/register page
**Files:** Create `src/app/pages/login/login.{ts,html,css}`
- [ ] Tabs login/register, form fields bound with signals, error/info message, navigate to `/favies` on success. Commit.

### Task 7: FavoritesService
**Files:** Create `src/app/services/favorites.service.ts`, Modify `models/movie.ts` (`Favorite` interface)
**Produces:** `favorites = signal<Favorite[]>`, `load()`, `add(movie: MovieSummary)`, `remove(imdbId)`, `isFavorite(imdbId): boolean`, `error` signal. Commit.

### Task 8: Heart button in modal
**Files:** Modify `movie-details.{ts,html,css}` — not logged in → `/login`. Commit.

### Task 9: Favie Zone page
**Files:** Create `src/app/pages/favie-zone/favie-zone.{ts,html,css}` — grid of favourites, remove button, empty state. Commit.

### Task 10: Header auth UI + README
- [ ] Header links (Search, Favie Zone, Login/Logout + name). README Supabase section. Commit.

### Task 11: Course
**Files:** `docs/angular-supabase-favie-zone.md`, `docs/angular-supabase-favie-zone.html` — two commits.

### Task 12: Verify in browser end-to-end, final review.
