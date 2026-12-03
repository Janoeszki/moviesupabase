# CineSearch — movie database 🎬

A small, modern **Angular 22** movie search app powered by the
[OMDb API](https://www.omdbapi.com/). Search for movies, series and episodes,
browse posters, and open a detail view with plot, cast and ratings.

Built with **signals only** — no RxJS, no `*ngFor`, no `*ngIf`.

## Run it

```bash
npm install
npm start          # http://localhost:4200
npm run build      # production build in dist/movie-db
```

## API key

The free key lives in one place:

```ts
// src/app/services/omdb.service.ts
private readonly apiKey = 'd10619f6';
```

Get your own free key at <https://www.omdbapi.com/apikey.aspx> if this one stops
working (the free tier allows about 1,000 requests per day). Keys are limited to
1,000 requests per day and the app makes a request per search, so keep that in
mind during a demo.

## Features

- **Async search** with a 400 ms debounce (waits until you stop typing)
- **Filters** for movies / series / episodes
- **Poster grid** with a graceful fallback when a poster is `N/A`
- **Detail modal** with plot, genre chips, director, cast and ratings
  (close with the ✕ button, `Escape`, or by clicking the backdrop)
- **Load more** pagination (20 results at a time)
- Loading skeletons, empty state, error state and "no matches" state
- Responsive down to a 390 px phone; sticky search bar on desktop

## How it is built

```
src/app/
├── app.ts / app.html / app.css          # header + hero + <app-movie-search>
├── models/movie.ts                      # plain TypeScript interfaces
├── services/omdb.service.ts             # fetch calls + all signal state
└── components/
    ├── movie-search/                    # search box, filters, grid, states
    ├── movie-card/                      # one poster card (signal input/output)
    └── movie-details/                   # modal, reads the service directly
```

Key ideas (all beginner-friendly):

- **`signal()`** holds state (`results`, `loading`, `error`, `details`, …).
  Reading a signal in a template keeps the view in sync automatically.
- **`computed()`** derives values, e.g. `canLoadMore` or the genre chips.
- **`inject(OmdbService)`** shares one instance of the service with every
  component (`providedIn: 'root'`).
- **`input.required<T>()` / `output<string>()`** connect the card to its parent.
- **`@if` / `@for`** replace `*ngIf` / `*ngFor`. `@for` always uses `track`.
- **`fetch` + `async/await`** talks to the API, so there is no `HttpClient` or
  RxJS in the app at all.
- A **request counter** in the service ignores slow responses that arrive after
  a newer search, so the grid never shows the wrong query's results.

## Good to know

- The OMDb `Type` field can also be `game` for search results, so the model
  includes it even though the filter only asks for movie/series/episode.
- Poster images are hosted by IMDb's CDN (`m.media-amazon.com`).
- The detail modal locks page scrolling while it is open.
