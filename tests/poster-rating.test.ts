import { strictEqual } from 'node:assert/strict';
import { test } from 'node:test';
import { formatPosterRating } from '../src/lib/utils.ts';

void test('formatPosterRating formats score with localized singular and plural vote counts', () => {
  strictEqual(formatPosterRating(8.2, 1), '82% · 1 vote');
  strictEqual(formatPosterRating(8.2, 14), '82% · 14 votes');
  strictEqual(formatPosterRating(8.2, 12483), '82% · 12,483 votes');
});

void test('formatPosterRating displays Not yet rated for a known zero vote count', () => {
  strictEqual(formatPosterRating(0, 0), 'Not yet rated');
  strictEqual(formatPosterRating(8.2, 0), 'Not yet rated');
});

void test('formatPosterRating preserves score-only display when vote count is missing or invalid', () => {
  strictEqual(formatPosterRating(8.2), '82%');
  strictEqual(formatPosterRating(8.2, undefined), '82%');
  strictEqual(formatPosterRating(8.2, -1), '82%');
  strictEqual(formatPosterRating(8.2, Number.NaN), '82%');
});
