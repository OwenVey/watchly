import { deepStrictEqual } from 'node:assert/strict';
import { test } from 'node:test';
import { formatPosterRating } from '../src/lib/utils.ts';

void test('formatPosterRating formats score with localized singular and plural vote counts', () => {
  deepStrictEqual(formatPosterRating(8.2, 1), { score: '82%', votes: '1 vote' });
  deepStrictEqual(formatPosterRating(8.2, 14), { score: '82%', votes: '14 votes' });
  deepStrictEqual(formatPosterRating(8.2, 12483), { score: '82%', votes: '12,483 votes' });
});

void test('formatPosterRating displays Not yet rated for a known zero vote count', () => {
  deepStrictEqual(formatPosterRating(0, 0), { score: 'Not yet rated' });
  deepStrictEqual(formatPosterRating(8.2, 0), { score: 'Not yet rated' });
});

void test('formatPosterRating preserves score-only display when vote count is missing or invalid', () => {
  deepStrictEqual(formatPosterRating(8.2), { score: '82%' });
  deepStrictEqual(formatPosterRating(8.2, undefined), { score: '82%' });
  deepStrictEqual(formatPosterRating(8.2, -1), { score: '82%' });
  deepStrictEqual(formatPosterRating(8.2, Number.NaN), { score: '82%' });
});
