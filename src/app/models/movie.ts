// Shapes of the data we get back from the OMDb API.
// The API uses PascalCase keys (Title, Year, ...) so we keep them the same.

// What the search filter can ask the API for.
export type SearchType = 'movie' | 'series' | 'episode';

// What a result can actually be: search results sometimes include games too.
export type MovieType = SearchType | 'game';

// One item in the search results grid (search endpoint).
export interface MovieSummary {
  Title: string;
  Year: string;
  imdbID: string;
  Type: MovieType;
  Poster: string;
}

export interface MovieRating {
  Source: string;
  Value: string;
}

// Everything we get from the details endpoint (by IMDb id).
export interface MovieDetails extends MovieSummary {
  Rated: string;
  Released: string;
  Runtime: string;
  Genre: string;
  Director: string;
  Writer: string;
  Actors: string;
  Plot: string;
  Language: string;
  Country: string;
  Awards: string;
  Ratings: MovieRating[];
  Metascore: string;
  imdbRating: string;
  imdbVotes: string;
  BoxOffice?: string;
  totalSeasons?: string;
}

// The search endpoint answers like this.
export interface SearchResponse {
  Search?: MovieSummary[];
  totalResults?: string;
  Response: 'True' | 'False';
  Error?: string;
}

// One row of the "favorites" table in Supabase.
// Database columns use snake_case (imdb_id), so this interface does too.
export interface Favorite {
  id: number;
  user_id: string;
  imdb_id: string;
  title: string;
  year: string;
  poster: string;
  created_at: string;
}
