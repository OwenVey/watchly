import { isNotFound } from '@tanstack/react-router';
import * as v from 'valibot';
import { expect, test } from 'vite-plus/test';
import { DEFAULT_CARD_VIEW, DEFAULT_MOVIE_SEARCH, DEFAULT_SERIES_SEARCH } from '../src/lib/constants.ts';
import { movieIdParams, MovieSearchSchema, SeriesSearchSchema } from '../src/schemas.ts';

test('normalizes legacy timestamp search parameters to calendar dates', () => {
  const movieSearch = v.parse(MovieSearchSchema, { releasedAfter: '2026-08-09T05:00:00.000Z' });
  const seriesSearch = v.parse(SeriesSearchSchema, { firstAirDateBefore: '2026-08-10T05:00:00.000Z' });

  expect(movieSearch.releasedAfter).toBe('2026-08-09');
  expect(seriesSearch.firstAirDateBefore).toBe('2026-08-10');
});

test('discovery search defaults missing and invalid fields while keeping valid filters', () => {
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

  expect(v.parse(MovieSearchSchema, { ...invalid, ...valid, runtimeMax: 120 })).toStrictEqual({
    ...movieDefaults,
    ...DEFAULT_CARD_VIEW,
    ...valid,
    runtimeMax: 120,
  });

  expect(v.parse(SeriesSearchSchema, { ...invalid, ...valid, status: '0' })).toStrictEqual({
    ...seriesDefaults,
    ...DEFAULT_CARD_VIEW,
    ...valid,
    status: '0',
  });
});

test('discovery search accepts half-point ratings, genre matching and open-ended vote counts', () => {
  const search = v.parse(MovieSearchSchema, {
    genres: [28, 35],
    ratingMin: 7.5,
    ratingMax: 9.5,
    genresMatch: 'any',
    voteCountMin: 2500,
  });

  expect(search.ratingMin).toBe(7.5);
  expect(search.ratingMax).toBe(9.5);
  expect(search.genresMatch).toBe('any');
  expect(search.voteCountMin).toBe(2500);
  expect(search.voteCountMax).toBe(DEFAULT_MOVIE_SEARCH.voteCountMax);
  expect(v.parse(MovieSearchSchema, { ratingMin: 10 }).ratingMin).toBe(DEFAULT_MOVIE_SEARCH.ratingMin);
  expect(v.parse(SeriesSearchSchema, { genresMatch: 'some' }).genresMatch).toBe(DEFAULT_SERIES_SEARCH.genresMatch);
  expect(v.parse(MovieSearchSchema, { genres: [28, 35] }).genresMatch).toBe('all');
  expect(v.parse(SeriesSearchSchema, { genres: [18, 35] }).genresMatch).toBe('all');
  // Stale match modes reset when fewer than two genres are selected.
  expect(v.parse(MovieSearchSchema, { genresMatch: 'any' }).genresMatch).toBe(DEFAULT_MOVIE_SEARCH.genresMatch);
  expect(v.parse(SeriesSearchSchema, { genres: [18], genresMatch: 'any' }).genresMatch).toBe(
    DEFAULT_SERIES_SEARCH.genresMatch,
  );
});

test('discovery search falls back on invalid optional dates, language, and series status', () => {
  const movieSearch = v.parse(MovieSearchSchema, {
    originalLanguage: 'zz',
    releasedAfter: 'not-a-date',
    releasedBefore: 123,
  });
  expect(movieSearch.originalLanguage).toBe(undefined);
  expect(movieSearch.releasedAfter).toBe(undefined);
  expect(movieSearch.releasedBefore).toBe(undefined);

  const seriesSearch = v.parse(SeriesSearchSchema, {
    originalLanguage: 'zz',
    firstAirDateAfter: 'invalid',
    firstAirDateBefore: null,
    status: 'invalid-status',
  });
  expect(seriesSearch.originalLanguage).toBe(undefined);
  expect(seriesSearch.firstAirDateAfter).toBe(undefined);
  expect(seriesSearch.firstAirDateBefore).toBe(undefined);
  expect(seriesSearch.status).toBe(DEFAULT_SERIES_SEARCH.status);
});

test('invalid entity route params throw notFound', () => {
  expect(() => movieIdParams.parse({ movieId: 'abc' })).toThrow(expect.toSatisfy(isNotFound));
  expect(() => movieIdParams.parse({ movieId: '0' })).toThrow(expect.toSatisfy(isNotFound));
  expect(movieIdParams.parse({ movieId: '550' })).toStrictEqual({ movieId: 550 });
});
