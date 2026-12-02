import { deepStrictEqual, strictEqual } from 'node:assert/strict';
import { test } from 'node:test';
import { cacheControl, routeCacheHeaders } from '../src/lib/cache.ts';

void test('formats public Cache-Control directives for every tier', () => {
  strictEqual(cacheControl('watchProviders'), 'public, s-maxage=86400, stale-while-revalidate=604800');
  strictEqual(cacheControl('entityDetails'), 'public, s-maxage=3600, stale-while-revalidate=86400');
  strictEqual(cacheControl('discovery'), 'public, s-maxage=600, stale-while-revalidate=3600');
});

void test('returns public Cache-Control only for successful route matches', () => {
  deepStrictEqual(routeCacheHeaders('discovery')({ match: { status: 'success' } }), {
    'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600',
  });
  deepStrictEqual(routeCacheHeaders('entityDetails')({ match: { status: 'success' } }), {
    'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
  });
  deepStrictEqual(routeCacheHeaders('entityDetails')({ match: { status: 'error' } }), {
    'Cache-Control': 'no-store',
  });
  deepStrictEqual(routeCacheHeaders('discovery')({ match: { status: 'notFound' } }), {
    'Cache-Control': 'no-store',
  });
});
