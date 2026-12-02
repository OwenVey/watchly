import { strictEqual } from 'node:assert';
import { test } from 'node:test';
import * as v from 'valibot';
import { DEFAULT_MOVIE_SEARCH, DEFAULT_SERIES_SEARCH } from '../src/lib/constants.ts';
import { countActiveFilters } from '../src/lib/utils.ts';
import { MovieSearchSchema, SeriesSearchSchema } from '../src/schemas.ts';

void test('countActiveFilters compares arrays by length and items', () => {
  const defaults = { genres: [28, 35], keywords: [] };

  strictEqual(countActiveFilters({ genres: [28, 35], keywords: [] }, defaults), 0);
  strictEqual(countActiveFilters({ genres: [35, 28], keywords: [] }, defaults), 1);
  strictEqual(countActiveFilters({ genres: [28], keywords: [] }, defaults), 1);
});

void test('countActiveFilters returns 0 for default movie and series search params', () => {
  strictEqual(countActiveFilters(v.parse(MovieSearchSchema, {}), DEFAULT_MOVIE_SEARCH), 0);
  strictEqual(countActiveFilters(v.parse(SeriesSearchSchema, {}), DEFAULT_SERIES_SEARCH), 0);
});

void test('countActiveFilters counts modified primitive and array filter fields', () => {
  const activeMovieSearch = {
    ...DEFAULT_MOVIE_SEARCH,
    ratingMin: 7,
    genres: [28, 878],
    keywords: [{ value: '4565', label: 'dystopia' }],
    originalLanguage: 'en',
    adult: true,
    // Extra non-filter view params should be ignored
    cardSize: 'large',
    showNames: true,
  };

  strictEqual(countActiveFilters(activeMovieSearch, DEFAULT_MOVIE_SEARCH), 5);

  const activeSeriesSearch = {
    ...DEFAULT_SERIES_SEARCH,
    status: '0',
    networks: [{ value: '213', label: 'Netflix' }],
    voteCountMin: 100,
  };

  strictEqual(countActiveFilters(activeSeriesSearch, DEFAULT_SERIES_SEARCH), 3);
});
