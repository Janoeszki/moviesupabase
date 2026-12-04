import { Injectable, effect, inject, signal } from '@angular/core';
import type { Favorite, MovieSummary } from '../models/movie';
import { SupabaseService } from './supabase.service';

// Reads and writes the "favorites" table.
// Notice: we never send a user id! The database fills in user_id with
// auth.uid() and Row Level Security only returns the rows of this user.
@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private readonly supabase = inject(SupabaseService);

  readonly favorites = signal<Favorite[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');

  constructor() {
    // An effect re-runs whenever a signal it reads changes.
    // Here: every time somebody logs in or out, (re)load or forget the list.
    effect(() => {
      if (this.supabase.userId()) {
        void this.load();
      } else {
        this.clear();
      }
    });
  }

  // SELECT * FROM favorites ORDER BY created_at DESC
  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');

    const { data, error } = await this.supabase.client
      .from('favorites')
      .select('*')
      .order('created_at', { ascending: false });

    this.loading.set(false);

    if (error) {
      this.error.set(error.message);
      return;
    }
    this.favorites.set(data ?? []);
  }

  // INSERT INTO favorites (imdb_id, title, year, poster) VALUES (...)
  async add(movie: MovieSummary): Promise<void> {
    this.error.set('');

    const { data, error } = await this.supabase.client
      .from('favorites')
      .insert({
        imdb_id: movie.imdbID,
        title: movie.Title,
        year: movie.Year,
        poster: movie.Poster,
      })
      .select() // give the new row back, so we can show it right away
      .single();

    if (error) {
      // 23505 = Postgres code for "unique violation": already a favourite.
      this.error.set(error.code === '23505' ? 'Already in your Favie Zone.' : error.message);
      return;
    }
    this.favorites.update((list) => [data, ...list]);
  }

  // DELETE FROM favorites WHERE imdb_id = ...
  async remove(imdbId: string): Promise<void> {
    this.error.set('');

    const { error } = await this.supabase.client.from('favorites').delete().eq('imdb_id', imdbId);

    if (error) {
      this.error.set(error.message);
      return;
    }
    this.favorites.update((list) => list.filter((fav) => fav.imdb_id !== imdbId));
  }

  // Is this movie already a favourite? (reads the signal, so it stays reactive)
  isFavorite(imdbId: string): boolean {
    return this.favorites().some((fav) => fav.imdb_id === imdbId);
  }

  // Forget everything (used on logout).
  clear(): void {
    this.favorites.set([]);
    this.error.set('');
  }
}
