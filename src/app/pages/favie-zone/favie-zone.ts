import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FavoritesService } from '../../services/favorites.service';
import { SupabaseService } from '../../services/supabase.service';

// The shielded page ("/favies"). The authGuard in app.routes.ts makes sure
// only logged-in users ever get here.
@Component({
  selector: 'app-favie-zone',
  imports: [RouterLink],
  templateUrl: './favie-zone.html',
  styleUrl: './favie-zone.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FavieZone {
  protected readonly favorites = inject(FavoritesService);
  protected readonly supabase = inject(SupabaseService);

  constructor() {
    // Always show fresh data from the database when the page opens.
    void this.favorites.load();
  }
}
