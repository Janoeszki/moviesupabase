import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import type { SearchType } from '../../models/movie';
import { OmdbService } from '../../services/omdb.service';
import { MovieCard } from '../movie-card/movie-card';
import { MovieDetails } from '../movie-details/movie-details';

type Filter = SearchType | '';

@Component({
  selector: 'app-movie-search',
  imports: [MovieCard, MovieDetails],
  templateUrl: './movie-search.html',
  styleUrl: './movie-search.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MovieSearch {
  protected readonly omdb = inject(OmdbService);

  readonly term = signal('');
  readonly type = signal<Filter>('');

  readonly filters: { label: string; value: Filter }[] = [
    { label: 'All', value: '' },
    { label: 'Movies', value: 'movie' },
    { label: 'Series', value: 'series' },
    { label: 'Episodes', value: 'episode' },
  ];

  readonly skeletons = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  readonly canLoadMore = computed(
    () => this.omdb.results().length > 0 && this.omdb.results().length < this.omdb.totalResults(),
  );

  // Small timer used to wait until the user stops typing (debounce).
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    // Show something nice when the app opens.
    this.term.set('batman');
    void this.omdb.search('batman');
  }

  onInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.term.set(value);

    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      void this.omdb.search(value, this.type());
    }, 400);
  }

  setType(type: Filter): void {
    if (this.type() === type) return;

    this.type.set(type);
    void this.omdb.search(this.term(), type);
  }

  clear(): void {
    this.term.set('');
    clearTimeout(this.timer);
    void this.omdb.search('');
  }
}
