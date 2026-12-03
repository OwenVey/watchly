import { deepStrictEqual, strictEqual, throws } from 'node:assert';
import { test } from 'node:test';
import { isNotFound } from '@tanstack/react-router';
import * as v from 'valibot';
import { DEFAULT_CARD_VIEW, DEFAULT_MOVIE_SEARCH, DEFAULT_SERIES_SEARCH } from '../src/lib/constants.ts';
import { movieIdParams, MovieSearchSchema, SeriesSearchSchema } from '../src/schemas.ts';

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

void test('discovery search accepts half-point ratings, genre matching and open-ended vote counts', () => {
  const search = v.parse(MovieSearchSchema, {
    genres: [28, 35],
    ratingMin: 7.5,
    ratingMax: 9.5,
    genresMatch: 'any',
    voteCountMin: 2500,
  });

  strictEqual(search.ratingMin, 7.5);
  strictEqual(search.ratingMax, 9.5);
  strictEqual(search.genresMatch, 'any');
  strictEqual(search.voteCountMin, 2500);
  strictEqual(search.voteCountMax, DEFAULT_MOVIE_SEARCH.voteCountMax);
  strictEqual(v.parse(MovieSearchSchema, { ratingMin: 10 }).ratingMin, DEFAULT_MOVIE_SEARCH.ratingMin);
  strictEqual(v.parse(SeriesSearchSchema, { genresMatch: 'some' }).genresMatch, DEFAULT_SERIES_SEARCH.genresMatch);
  strictEqual(v.parse(MovieSearchSchema, { genres: [28, 35] }).genresMatch, 'all');
  strictEqual(v.parse(SeriesSearchSchema, { genres: [18, 35] }).genresMatch, 'all');
  // Stale match modes reset when fewer than two genres are selected.
  strictEqual(v.parse(MovieSearchSchema, { genresMatch: 'any' }).genresMatch, DEFAULT_MOVIE_SEARCH.genresMatch);
  strictEqual(
    v.parse(SeriesSearchSchema, { genres: [18], genresMatch: 'any' }).genresMatch,
    DEFAULT_SERIES_SEARCH.genresMatch,
  );
});

void test('discovery search falls back on invalid optional dates, language, and series status', () => {
  const movieSearch = v.parse(MovieSearchSchema, {
    originalLanguage: 'zz',
    releasedAfter: 'not-a-date',
    releasedBefore: 123,
  });
  strictEqual(movieSearch.originalLanguage, undefined);
  strictEqual(movieSearch.releasedAfter, undefined);
  strictEqual(movieSearch.releasedBefore, undefined);

  const seriesSearch = v.parse(SeriesSearchSchema, {
    originalLanguage: 'zz',
    firstAirDateAfter: 'invalid',
    firstAirDateBefore: null,
    status: 'invalid-status',
  });
  strictEqual(seriesSearch.originalLanguage, undefined);
  strictEqual(seriesSearch.firstAirDateAfter, undefined);
  strictEqual(seriesSearch.firstAirDateBefore, undefined);
  strictEqual(seriesSearch.status, DEFAULT_SERIES_SEARCH.status);
});

void test('invalid entity route params throw notFound', () => {
  throws(() => movieIdParams.parse({ movieId: 'abc' }), isNotFound);
  throws(() => movieIdParams.parse({ movieId: '0' }), isNotFound);
  deepStrictEqual(movieIdParams.parse({ movieId: '550' }), { movieId: 550 });
});
