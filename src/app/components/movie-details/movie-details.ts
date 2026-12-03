import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { Router } from '@angular/router';
import type { MovieSummary } from '../../models/movie';
import { FavoritesService } from '../../services/favorites.service';
import { OmdbService } from '../../services/omdb.service';
import { SupabaseService } from '../../services/supabase.service';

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
  protected readonly favorites = inject(FavoritesService);
  private readonly supabase = inject(SupabaseService);
  private readonly router = inject(Router);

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

  // ❤️ button: add or remove the movie from the Favie Zone.
  async toggleFavorite(movie: MovieSummary): Promise<void> {
    // Not logged in? Close the modal and go to the login page first.
    if (!this.supabase.isLoggedIn()) {
      this.omdb.closeDetails();
      void this.router.navigate(['/login']);
      return;
    }

    if (this.favorites.isFavorite(movie.imdbID)) {
      await this.favorites.remove(movie.imdbID);
    } else {
      await this.favorites.add(movie);
    }
  }
}
