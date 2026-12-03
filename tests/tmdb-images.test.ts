import { strictEqual } from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildTmdbPosterSrcSet,
  DETAIL_POSTER_SRCSET_WIDTHS,
  extractTmdbPosterPath,
  POSTER_CARD_SIZES,
  SEASON_POSTER_SRCSET_WIDTHS,
} from '../src/lib/tmdb-images.ts';

void test('extractTmdbPosterPath extracts file paths from TMDB poster URLs and raw paths', () => {
  strictEqual(extractTmdbPosterPath('https://image.tmdb.org/t/p/w342/abc123.jpg'), '/abc123.jpg');
  strictEqual(extractTmdbPosterPath('http://image.tmdb.org/t/p/w500/abc123.jpg'), '/abc123.jpg');
  strictEqual(extractTmdbPosterPath('https://image.tmdb.org/t/p/original/abc123.png'), '/abc123.png');
  strictEqual(extractTmdbPosterPath('/abc123.jpg'), '/abc123.jpg');
});

void test('extractTmdbPosterPath returns undefined for non-poster sizes, non-TMDB URLs, and invalid paths', () => {
  strictEqual(extractTmdbPosterPath(undefined), undefined);
  strictEqual(extractTmdbPosterPath(null), undefined);
  strictEqual(extractTmdbPosterPath(''), undefined);
  strictEqual(extractTmdbPosterPath('https://image.tmdb.org/t/p/h632/profile.jpg'), undefined);
  strictEqual(extractTmdbPosterPath('https://image.tmdb.org/t/p/w1280/backdrop.jpg'), undefined);
  strictEqual(extractTmdbPosterPath('https://example.com/t/p/w342/abc123.jpg'), undefined);
  strictEqual(extractTmdbPosterPath('https://image.tmdb.org/t/p/w342/'), undefined);
  strictEqual(extractTmdbPosterPath('https://image.tmdb.org/t/p/w342/nested/abc123.jpg'), undefined);
  strictEqual(extractTmdbPosterPath('https://image.tmdb.org/t/p/w342/abc123.jpg?foo=1'), undefined);
  strictEqual(extractTmdbPosterPath('/assets/fallback.png'), undefined);
  strictEqual(extractTmdbPosterPath('abc123.jpg'), undefined);
});

void test('buildTmdbPosterSrcSet generates default w185/w342/w500 candidates from TMDB poster URLs', () => {
  strictEqual(
    buildTmdbPosterSrcSet('https://image.tmdb.org/t/p/w342/poster.jpg'),
    [
      'https://image.tmdb.org/t/p/w185/poster.jpg 185w',
      'https://image.tmdb.org/t/p/w342/poster.jpg 342w',
      'https://image.tmdb.org/t/p/w500/poster.jpg 500w',
    ].join(', '),
  );
});

void test('buildTmdbPosterSrcSet normalizes raw paths and HTTP TMDB URLs to HTTPS', () => {
  const expected = [
    'https://image.tmdb.org/t/p/w185/poster.jpg 185w',
    'https://image.tmdb.org/t/p/w342/poster.jpg 342w',
    'https://image.tmdb.org/t/p/w500/poster.jpg 500w',
  ].join(', ');

  strictEqual(buildTmdbPosterSrcSet('/poster.jpg'), expected);
  strictEqual(buildTmdbPosterSrcSet('http://image.tmdb.org/t/p/w342/poster.jpg'), expected);
});

void test('buildTmdbPosterSrcSet supports custom poster width sets for detail pages and season thumbnails', () => {
  strictEqual(
    buildTmdbPosterSrcSet('https://image.tmdb.org/t/p/w342/detail.jpg', DETAIL_POSTER_SRCSET_WIDTHS),
    [
      'https://image.tmdb.org/t/p/w342/detail.jpg 342w',
      'https://image.tmdb.org/t/p/w500/detail.jpg 500w',
      'https://image.tmdb.org/t/p/w780/detail.jpg 780w',
    ].join(', '),
  );

  strictEqual(
    buildTmdbPosterSrcSet('https://image.tmdb.org/t/p/w342/season.jpg', SEASON_POSTER_SRCSET_WIDTHS),
    [
      'https://image.tmdb.org/t/p/w92/season.jpg 92w',
      'https://image.tmdb.org/t/p/w154/season.jpg 154w',
      'https://image.tmdb.org/t/p/w185/season.jpg 185w',
    ].join(', '),
  );
});

void test('buildTmdbPosterSrcSet falls back cleanly to undefined when input or widths are unusable', () => {
  strictEqual(buildTmdbPosterSrcSet(undefined), undefined);
  strictEqual(buildTmdbPosterSrcSet('https://example.com/poster.jpg'), undefined);
  strictEqual(
    buildTmdbPosterSrcSet('https://image.tmdb.org/t/p/h632/profile.jpg', DETAIL_POSTER_SRCSET_WIDTHS),
    undefined,
  );
  strictEqual(buildTmdbPosterSrcSet('https://image.tmdb.org/t/p/w342/poster.jpg', []), undefined);
});

void test('POSTER_CARD_SIZES defines responsive hints for all three card sizes', () => {
  strictEqual(typeof POSTER_CARD_SIZES.small, 'string');
  strictEqual(typeof POSTER_CARD_SIZES.medium, 'string');
  strictEqual(typeof POSTER_CARD_SIZES.large, 'string');
});
