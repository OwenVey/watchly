import { deepStrictEqual, strictEqual } from 'node:assert';
import { test } from 'node:test';
import * as v from 'valibot';
import { DEFAULT_CARD_VIEW, DEFAULT_MOVIE_SEARCH, DEFAULT_SERIES_SEARCH } from '../src/lib/constants.ts';
import { MovieSearchSchema, SeriesSearchSchema } from '../src/schemas.ts';

void test('normalizes legacy timestamp search parameters to calendar dates', () => {
  const movieSearch = v.parse(MovieSearchSchema, { releasedAfter: '2026-08-09T05:00:00.000Z' });
  const seriesSearch = v.parse(SeriesSearchSchema, { firstAirDateBefore: '2026-08-10T05:00:00.000Z' });

  strictEqual(movieSearch.releasedAfter, '2026-08-09');
  strictEqual(seriesSearch.firstAirDateBefore, '2026-08-10');
});

void test('discovery search defaults missing and invalid fields while keeping valid filters', () => {
  const invalid = { cardSize: 'wide', ratingMin: -2, watchProviders: ['12'], showNames: null, sort: 'unknown' };
  const valid = { genres: [12], showRatings: true, sortDir: 'asc' };

  const {
    releasedAfter: _releasedAfter,
    releasedBefore: _releasedBefore,
    originalLanguage: _movieLanguage,
    ...movieDefaults
  } = DEFAULT_MOVIE_SEARCH;
  const {
    firstAirDateAfter: _firstAirDateAfter,
    firstAirDateBefore: _firstAirDateBefore,
    originalLanguage: _seriesLanguage,
    ...seriesDefaults
  } = DEFAULT_SERIES_SEARCH;

  deepStrictEqual(v.parse(MovieSearchSchema, { ...invalid, ...valid, runtimeMax: 120 }), {
    ...movieDefaults,
    ...DEFAULT_CARD_VIEW,
    ...valid,
    runtimeMax: 120,
  });

  deepStrictEqual(v.parse(SeriesSearchSchema, { ...invalid, ...valid, status: '0' }), {
    ...seriesDefaults,
    ...DEFAULT_CARD_VIEW,
    ...valid,
    status: '0',
  });
});
