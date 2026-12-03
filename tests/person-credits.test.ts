import { deepStrictEqual } from 'node:assert/strict';
import { test } from 'node:test';
import { getActiveYears, groupPersonCredits, isIncidentalRole, rankPersonCredits } from '../src/lib/person-credits.ts';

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

void test('flags talk-show, voice and archive roles as incidental', () => {
  deepStrictEqual(
    ['Self', 'Herself - Guest', 'Skye (voice)', 'Jane (archive footage)', 'Selfridge', 'Jasmine'].map(isIncidentalRole),
    [true, true, true, true, false, false],
  );
});

void test('ranks credits by vote count and skips groups with only incidental roles', () => {
  const big = { id: 1, media_type: 'movie', vote_count: 9000 };
  const small = { id: 2, media_type: 'movie', vote_count: 40 };
  const talkShow = { id: 3, media_type: 'tv', vote_count: 20_000 };
  const groups = groupPersonCredits(
    [
      { ...small, role: 'Lead' },
      { ...talkShow, role: 'Self' },
      { ...big, role: 'Sidekick' },
    ],
    (credit) => credit.role,
  );

  deepStrictEqual(
    rankPersonCredits(groups).map(({ id }) => id),
    [1, 2],
  );
});

void test('falls back to every credit when all roles are incidental', () => {
  const groups = groupPersonCredits(
    [
      { id: 1, media_type: 'tv', vote_count: 5, role: 'Self' },
      { id: 2, media_type: 'tv', vote_count: 50, role: 'Himself - Host' },
    ],
    (credit) => credit.role,
  );

  deepStrictEqual(
    rankPersonCredits(groups).map(({ id }) => id),
    [2, 1],
  );
});

void test('finds the first and last credit years across movie and TV dates', () => {
  deepStrictEqual(
    getActiveYears([
      { id: 1, media_type: 'movie', release_date: '2017-04-07' },
      { id: 2, media_type: 'tv', first_air_date: '2012-10-14' },
      { id: 5, media_type: 'tv', first_air_date: '1975-03-04', first_credit_air_date: '2019-01-01' },
      { id: 3, media_type: 'movie', release_date: '' },
      { id: 4, media_type: 'movie', release_date: '2026-03-01' },
    ]),
    { first: 2012, last: 2026 },
  );
  deepStrictEqual(getActiveYears([{ id: 1, media_type: 'movie', release_date: '' }]), null);
});
