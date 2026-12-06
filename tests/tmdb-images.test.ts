import { expect, test } from 'vite-plus/test';
import {
  buildTmdbPosterSrcSet,
  buildTmdbStillSrcSet,
  buildTmdbStillUrl,
  DETAIL_POSTER_SRCSET_WIDTHS,
  extractTmdbPosterPath,
  SEASON_POSTER_SRCSET_WIDTHS,
} from '../src/lib/tmdb-images';

test('extractTmdbPosterPath extracts file paths from TMDB poster URLs and raw paths', () => {
  expect(extractTmdbPosterPath('https://image.tmdb.org/t/p/w342/abc123.jpg')).toBe('/abc123.jpg');
  expect(extractTmdbPosterPath('http://image.tmdb.org/t/p/w500/abc123.jpg')).toBe('/abc123.jpg');
  expect(extractTmdbPosterPath('https://image.tmdb.org/t/p/original/abc123.png')).toBe('/abc123.png');
  expect(extractTmdbPosterPath('/abc123.jpg')).toBe('/abc123.jpg');
});

test('extractTmdbPosterPath returns undefined for non-poster sizes, non-TMDB URLs, and invalid paths', () => {
  expect(extractTmdbPosterPath(undefined)).toBe(undefined);
  expect(extractTmdbPosterPath(null)).toBe(undefined);
  expect(extractTmdbPosterPath('')).toBe(undefined);
  expect(extractTmdbPosterPath('https://image.tmdb.org/t/p/h632/profile.jpg')).toBe(undefined);
  expect(extractTmdbPosterPath('https://image.tmdb.org/t/p/w1280/backdrop.jpg')).toBe(undefined);
  expect(extractTmdbPosterPath('https://example.com/t/p/w342/abc123.jpg')).toBe(undefined);
  expect(extractTmdbPosterPath('https://image.tmdb.org/t/p/w342/')).toBe(undefined);
  expect(extractTmdbPosterPath('https://image.tmdb.org/t/p/w342/nested/abc123.jpg')).toBe(undefined);
  expect(extractTmdbPosterPath('https://image.tmdb.org/t/p/w342/abc123.jpg?foo=1')).toBe(undefined);
  expect(extractTmdbPosterPath('/assets/fallback.png')).toBe(undefined);
  expect(extractTmdbPosterPath('abc123.jpg')).toBe(undefined);
});

test('buildTmdbPosterSrcSet generates default w185/w342/w500 candidates from TMDB poster URLs', () => {
  expect(buildTmdbPosterSrcSet('https://image.tmdb.org/t/p/w342/poster.jpg')).toBe(
    [
      'https://image.tmdb.org/t/p/w185/poster.jpg 185w',
      'https://image.tmdb.org/t/p/w342/poster.jpg 342w',
      'https://image.tmdb.org/t/p/w500/poster.jpg 500w',
    ].join(', '),
  );
});

test('buildTmdbPosterSrcSet normalizes raw paths and HTTP TMDB URLs to HTTPS', () => {
  const expected = [
    'https://image.tmdb.org/t/p/w185/poster.jpg 185w',
    'https://image.tmdb.org/t/p/w342/poster.jpg 342w',
    'https://image.tmdb.org/t/p/w500/poster.jpg 500w',
  ].join(', ');

  expect(buildTmdbPosterSrcSet('/poster.jpg')).toBe(expected);
  expect(buildTmdbPosterSrcSet('http://image.tmdb.org/t/p/w342/poster.jpg')).toBe(expected);
});

test('buildTmdbPosterSrcSet supports custom poster width sets for detail pages and season thumbnails', () => {
  expect(buildTmdbPosterSrcSet('https://image.tmdb.org/t/p/w342/detail.jpg', DETAIL_POSTER_SRCSET_WIDTHS)).toBe(
    [
      'https://image.tmdb.org/t/p/w342/detail.jpg 342w',
      'https://image.tmdb.org/t/p/w500/detail.jpg 500w',
      'https://image.tmdb.org/t/p/w780/detail.jpg 780w',
    ].join(', '),
  );

  expect(buildTmdbPosterSrcSet('https://image.tmdb.org/t/p/w342/season.jpg', SEASON_POSTER_SRCSET_WIDTHS)).toBe(
    [
      'https://image.tmdb.org/t/p/w154/season.jpg 154w',
      'https://image.tmdb.org/t/p/w185/season.jpg 185w',
      'https://image.tmdb.org/t/p/w342/season.jpg 342w',
    ].join(', '),
  );
});

test('buildTmdbPosterSrcSet falls back cleanly to undefined when input or widths are unusable', () => {
  expect(buildTmdbPosterSrcSet(undefined)).toBe(undefined);
  expect(buildTmdbPosterSrcSet('https://example.com/poster.jpg')).toBe(undefined);
  expect(buildTmdbPosterSrcSet('https://image.tmdb.org/t/p/h632/profile.jpg', DETAIL_POSTER_SRCSET_WIDTHS)).toBe(
    undefined,
  );
  expect(buildTmdbPosterSrcSet('https://image.tmdb.org/t/p/w342/poster.jpg', [])).toBe(undefined);
});

test('buildTmdbStillSrcSet generates w185/w300 candidates from TMDB still URLs', () => {
  expect(buildTmdbStillSrcSet('https://image.tmdb.org/t/p/w300/still.jpg')).toBe(
    ['https://image.tmdb.org/t/p/w185/still.jpg 185w', 'https://image.tmdb.org/t/p/w300/still.jpg 300w'].join(', '),
  );
  expect(buildTmdbStillSrcSet('/still.jpg', ['w92'])).toBe('https://image.tmdb.org/t/p/w92/still.jpg 92w');
});

test('buildTmdbStillSrcSet returns undefined for missing, non-still, or non-TMDB images', () => {
  expect(buildTmdbStillSrcSet(undefined)).toBe(undefined);
  expect(buildTmdbStillSrcSet('https://image.tmdb.org/t/p/w342/poster.jpg')).toBe(undefined);
  expect(buildTmdbStillSrcSet('https://example.com/t/p/w300/still.jpg')).toBe(undefined);
  expect(buildTmdbStillSrcSet('/still.jpg', [])).toBe(undefined);
});

test('buildTmdbStillUrl re-sizes TMDB still URLs and paths', () => {
  expect(buildTmdbStillUrl('https://image.tmdb.org/t/p/w300/still.jpg', 'original')).toBe(
    'https://image.tmdb.org/t/p/original/still.jpg',
  );
  expect(buildTmdbStillUrl('/still.jpg', 'w185')).toBe('https://image.tmdb.org/t/p/w185/still.jpg');
  expect(buildTmdbStillUrl(null, 'original')).toBe(undefined);
  expect(buildTmdbStillUrl('https://example.com/t/p/w300/still.jpg', 'original')).toBe(undefined);
});
