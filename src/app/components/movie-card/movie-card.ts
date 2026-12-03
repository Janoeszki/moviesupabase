import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import type { MovieSummary } from '../../models/movie';

@Component({
  selector: 'app-movie-card',
  templateUrl: './movie-card.html',
  styleUrl: './movie-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MovieCard {
  // "input()" is the modern signal way to receive data from the parent.
  readonly movie = input.required<MovieSummary>();

  // "output()" sends an event back up to the parent.
  readonly selected = output<string>();

  readonly imageFailed = signal(false);

  select(): void {
    this.selected.emit(this.movie().imdbID);
  }
}
