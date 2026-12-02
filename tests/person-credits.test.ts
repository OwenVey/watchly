import { deepStrictEqual } from 'node:assert/strict';
import { test } from 'node:test';
import { groupPersonCredits } from '../src/lib/person-credits.ts';

void test('keeps movie and TV credits with the same ID in separate groups', () => {
  const movie = { id: 42, media_type: 'movie', character: 'Detective' };
  const series = { id: 42, media_type: 'tv', character: 'Doctor' };
  const uncredited = { id: 7, media_type: 'movie', character: '' };
  const credits = [movie, series, { ...movie, character: 'Narrator' }, { ...series, character: '' }, uncredited];

  deepStrictEqual(
    groupPersonCredits(credits, (credit) => credit.character),
    [
      ['movie-42', { credit: movie, roles: ['Detective', 'Narrator'] }],
      ['tv-42', { credit: series, roles: ['Doctor'] }],
      ['movie-7', { credit: uncredited, roles: [] }],
    ],
  );
});
