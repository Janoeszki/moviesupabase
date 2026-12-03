import { Injectable, signal } from '@angular/core';
import type {
  MovieDetails,
  MovieSummary,
  SearchResponse,
  SearchType,
} from '../models/movie';

// This service talks to the OMDb API and keeps the whole app state in signals.
// Because it is "providedIn: 'root'" every component shares the same instance.
@Injectable({ providedIn: 'root' })
export class OmdbService {
  // 🔑 Put your own free key from https://www.omdbapi.com/apikey.aspx here.
  private readonly apiKey = 'd10619f6';
  private readonly baseUrl = 'https://www.omdbapi.com/';

  // ---- Search state ----------------------------------------------------
  readonly results = signal<MovieSummary[]>([]);
  readonly loading = signal(false); // first page is loading
  readonly loadingMore = signal(false); // "load more" is loading
  readonly error = signal('');
  readonly totalResults = signal(0);
  readonly query = signal('');
  readonly type = signal<SearchType | ''>('');
  readonly page = signal(1);

  // ---- Details (modal) state -------------------------------------------
  readonly detailsId = signal<string | null>(null);
  readonly details = signal<MovieDetails | null>(null);
  readonly detailsLoading = signal(false);
  readonly detailsError = signal('');

  // Every search gets a number. When a slow, older request comes back after
  // a newer one, we throw its result away so it can't overwrite the grid.
  private requestNumber = 0;

  async search(term: string, type: SearchType | '' = '', page = 1): Promise<void> {
    const text = term.trim();

    // Empty search box: clear everything and stop.
    if (!text) {
      this.requestNumber++; // ignore any search that is still running
      this.results.set([]);
      this.totalResults.set(0);
      this.error.set('');
      this.query.set('');
      this.loading.set(false);
      this.loadingMore.set(false);
      return;
    }

    const requestId = ++this.requestNumber;

    this.query.set(text);
    this.type.set(type);
    this.page.set(page);
    this.error.set('');

    if (page === 1) {
      this.loading.set(true);
      this.loadingMore.set(false);
      this.results.set([]);
    } else {
      this.loadingMore.set(true);
    }

    try {
      const url = new URL(this.baseUrl);
      url.searchParams.set('apikey', this.apiKey);
      url.searchParams.set('s', text);
      url.searchParams.set('page', String(page));
      if (type) {
        url.searchParams.set('type', type);
      }

      const response = await fetch(url);
      const data: SearchResponse = await response.json();

      // A newer search was started while this one was still running.
      if (requestId !== this.requestNumber) return;

      if (data.Response === 'False') {
        this.results.set([]);
        this.totalResults.set(0);
        this.error.set(data.Error ?? 'Something went wrong.');
        return;
      }

      const found = data.Search ?? [];
      this.results.update((old) => (page === 1 ? found : [...old, ...found]));
      this.totalResults.set(Number(data.totalResults ?? 0));
    } catch {
      if (requestId === this.requestNumber) {
        this.error.set('Network error. Check your connection and try again.');
      }
    } finally {
      if (requestId === this.requestNumber) {
        this.loading.set(false);
        this.loadingMore.set(false);
      }
    }
  }

  // Load the next page of the current search and add it to the grid.
  loadMore(): void {
    void this.search(this.query(), this.type(), this.page() + 1);
  }

  // Load the full details of one movie (used by the modal).
  async openDetails(imdbID: string): Promise<void> {
    this.detailsId.set(imdbID);
    this.details.set(null);
    this.detailsError.set('');
    this.detailsLoading.set(true);

    try {
      const url = new URL(this.baseUrl);
      url.searchParams.set('apikey', this.apiKey);
      url.searchParams.set('i', imdbID);
      url.searchParams.set('plot', 'full');

      const response = await fetch(url);
      const data = await response.json();

      // The user closed the modal while we were loading.
      if (this.detailsId() !== imdbID) return;

      if (data.Response === 'True') {
        this.details.set(data as MovieDetails);
      } else {
        this.detailsError.set(data.Error ?? 'Could not load the movie details.');
      }
    } catch {
      if (this.detailsId() === imdbID) {
        this.detailsError.set('Could not load the movie details.');
      }
    } finally {
      if (this.detailsId() === imdbID) {
        this.detailsLoading.set(false);
      }
    }
  }

  closeDetails(): void {
    this.detailsId.set(null);
    this.details.set(null);
    this.detailsError.set('');
    this.detailsLoading.set(false);
  }
}
