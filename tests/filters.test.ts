import { strictEqual } from 'node:assert';
import { test } from 'node:test';
import { DEFAULT_MOVIE_SEARCH, DEFAULT_SERIES_SEARCH } from '../src/lib/constants.ts';
import { areFilterValuesEqual, countActiveFilters } from '../src/lib/utils.ts';

void test('areFilterValuesEqual compares primitives and undefined accurately', () => {
  strictEqual(areFilterValuesEqual(0, 0), true);
  strictEqual(areFilterValuesEqual(0, 10), false);
  strictEqual(areFilterValuesEqual(false, false), true);
  strictEqual(areFilterValuesEqual(true, false), false);
  strictEqual(areFilterValuesEqual('popularity', 'popularity'), true);
  strictEqual(areFilterValuesEqual('rating', 'popularity'), false);
  strictEqual(areFilterValuesEqual(undefined, undefined), true);
  strictEqual(areFilterValuesEqual('en', undefined), false);
});

void test('areFilterValuesEqual compares primitive arrays by length and items', () => {
  strictEqual(areFilterValuesEqual([], []), true);
  strictEqual(areFilterValuesEqual([28, 35], [28, 35]), true);
  strictEqual(areFilterValuesEqual([28, 35], [35, 28]), false);
  strictEqual(areFilterValuesEqual([28], []), false);
  strictEqual(areFilterValuesEqual([28, 35], [28]), false);
});

void test('areFilterValuesEqual compares Option object arrays shallowly', () => {
  strictEqual(areFilterValuesEqual([{ value: '1', label: 'A24' }], [{ value: '1', label: 'A24' }]), true);
  strictEqual(areFilterValuesEqual([{ value: '1', label: 'A24' }], [{ value: '2', label: 'Warner Bros.' }]), false);
  strictEqual(areFilterValuesEqual([{ value: '1', label: 'A24' }], []), false);
  strictEqual(areFilterValuesEqual([], 'not-an-array'), false);
});

void test('countActiveFilters returns 0 for default movie and series search params', () => {
  strictEqual(countActiveFilters({ ...DEFAULT_MOVIE_SEARCH }, DEFAULT_MOVIE_SEARCH), 0);
  strictEqual(countActiveFilters({ ...DEFAULT_SERIES_SEARCH }, DEFAULT_SERIES_SEARCH), 0);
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
