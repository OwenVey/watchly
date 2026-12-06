import * as v from 'valibot';
import { expect, test } from 'vite-plus/test';
import {
  normalizeSearchQuery,
  SEARCH_QUERY_MAX_LENGTH,
  SearchParamsSchema,
  SearchQuerySchema,
} from '../src/lib/search-query.ts';

test('trims search terms before enforcing the 200-character limit', () => {
  const maxLengthTerm = 'a'.repeat(200);
  for (const term of ['Star Wars', maxLengthTerm]) {
    const paddedTerm = ` \t${term}\n `;
    expect(normalizeSearchQuery(paddedTerm)).toBe(normalizeSearchQuery(term));
    expect(v.parse(SearchParamsSchema, { query: paddedTerm }).query).toBe(term);
    expect(v.parse(SearchQuerySchema, paddedTerm)).toBe(term);
  }
});

test('falls back to empty search on the client and rejects invalid server input', () => {
  for (const query of [undefined, '', ' \t\n ', 'a'.repeat(201), 42, ['Star Wars']]) {
    expect(normalizeSearchQuery(query)).toBe('');
    expect(v.parse(SearchParamsSchema, { query }).query).toBe('');
    expect(v.safeParse(SearchQuerySchema, query).success).toBe(false);
  }
  expect(v.parse(SearchParamsSchema, {}).query).toBe('');
});

test('caps search terms at the shared maximum length', () => {
  expect(SEARCH_QUERY_MAX_LENGTH).toBe(200);
  expect(normalizeSearchQuery('a'.repeat(SEARCH_QUERY_MAX_LENGTH)).length).toBe(SEARCH_QUERY_MAX_LENGTH);
  expect(normalizeSearchQuery('a'.repeat(SEARCH_QUERY_MAX_LENGTH + 1))).toBe('');
});
