import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { OmdbService } from '../../services/omdb.service';

@Component({
  selector: 'app-movie-details',
  templateUrl: './movie-details.html',
  styleUrl: './movie-details.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'omdb.closeDetails()',
  },
})
export class MovieDetails {
  protected readonly omdb = inject(OmdbService);

  // Turn "Action, Crime, Drama" into an array for nice chips.
  protected readonly genres = computed(() =>
    (this.omdb.details()?.Genre ?? '')
      .split(',')
      .map((genre) => genre.trim())
      .filter(Boolean),
  );

  constructor() {
    // Stop the page behind the modal from scrolling while it is open.
    effect((onCleanup) => {
      if (!this.omdb.detailsId()) return;

      document.body.style.overflow = 'hidden';
      onCleanup(() => {
        document.body.style.overflow = '';
      });
    });
  }
}
