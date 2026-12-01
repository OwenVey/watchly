import { strictEqual } from 'node:assert';
import { test } from 'node:test';
import * as v from 'valibot';
import {
  isSearchPathname,
  normalizeSearchQuery,
  SEARCH_QUERY_MAX_LENGTH,
  SearchParamsSchema,
  SearchQuerySchema,
} from '../src/lib/search-query.ts';

void test('trims search terms before enforcing the 200-character limit', () => {
  const maxLengthTerm = 'a'.repeat(200);
  for (const term of ['Star Wars', maxLengthTerm]) {
    const paddedTerm = ` \t${term}\n `;
    strictEqual(normalizeSearchQuery(paddedTerm), normalizeSearchQuery(term));
    strictEqual(v.parse(SearchParamsSchema, { query: paddedTerm }).query, term);
    strictEqual(v.parse(SearchQuerySchema, paddedTerm), term);
  }
});

void test('falls back to empty search on the client and rejects invalid server input', () => {
  for (const query of [undefined, '', ' \t\n ', 'a'.repeat(201), 42, ['Star Wars']]) {
    strictEqual(normalizeSearchQuery(query), '');
    strictEqual(v.parse(SearchParamsSchema, { query }).query, '');
    strictEqual(v.safeParse(SearchQuerySchema, query).success, false);
  }
  strictEqual(v.parse(SearchParamsSchema, {}).query, '');
});

void test('caps search terms at the shared maximum length', () => {
  strictEqual(SEARCH_QUERY_MAX_LENGTH, 200);
  strictEqual(normalizeSearchQuery('a'.repeat(SEARCH_QUERY_MAX_LENGTH)).length, SEARCH_QUERY_MAX_LENGTH);
  strictEqual(normalizeSearchQuery('a'.repeat(SEARCH_QUERY_MAX_LENGTH + 1)), '');
});

void test('recognizes the search page with or without a trailing slash', () => {
  for (const pathname of ['/search', '/search/', '/search//']) {
    strictEqual(isSearchPathname(pathname), true);
  }
  for (const pathname of ['/', '/searches', '/movies', '/search/extra']) {
    strictEqual(isSearchPathname(pathname), false);
  }
});
