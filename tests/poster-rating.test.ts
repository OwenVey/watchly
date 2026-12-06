import { expect, test } from 'vite-plus/test';
import { formatPosterRating } from '../src/lib/utils.ts';

test('formatPosterRating formats score with localized singular and plural vote counts', () => {
  expect(formatPosterRating(8.2, 1)).toStrictEqual({ score: '82%', votes: '1 vote' });
  expect(formatPosterRating(8.2, 14)).toStrictEqual({ score: '82%', votes: '14 votes' });
  expect(formatPosterRating(8.2, 12483)).toStrictEqual({ score: '82%', votes: '12,483 votes' });
});

test('formatPosterRating displays Not yet rated for a known zero vote count', () => {
  expect(formatPosterRating(0, 0)).toStrictEqual({ score: 'Not yet rated' });
  expect(formatPosterRating(8.2, 0)).toStrictEqual({ score: 'Not yet rated' });
});

test('formatPosterRating preserves score-only display when vote count is missing or invalid', () => {
  expect(formatPosterRating(8.2)).toStrictEqual({ score: '82%' });
  expect(formatPosterRating(8.2, undefined)).toStrictEqual({ score: '82%' });
  expect(formatPosterRating(8.2, -1)).toStrictEqual({ score: '82%' });
  expect(formatPosterRating(8.2, Number.NaN)).toStrictEqual({ score: '82%' });
});
