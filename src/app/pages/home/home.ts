import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MovieSearch } from '../../components/movie-search/movie-search';

// The start page ("/"): the hero text + the search.
// It used to live directly in app.html; now the router shows it.
@Component({
  selector: 'app-home',
  imports: [MovieSearch],
  templateUrl: './home.html',
  styleUrl: './home.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {}
