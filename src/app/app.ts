import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MovieSearch } from './components/movie-search/movie-search';

@Component({
  selector: 'app-root',
  imports: [MovieSearch],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
