import { strictEqual } from 'node:assert';
import { test } from 'node:test';
import * as v from 'valibot';
import { normalizeSearchQuery, SearchParamsSchema, SearchQuerySchema } from '../src/lib/search-query.ts';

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
