import { deepStrictEqual, strictEqual } from 'node:assert/strict';
import { test } from 'node:test';
import { applyResponseCachePolicy, routeCacheHeaders } from '../src/lib/cache.ts';

const discoveryHeaders = routeCacheHeaders('discovery')({ match: { status: 'success' } });

void test('sets separate browser and edge policies for successful page matches', () => {
  deepStrictEqual(discoveryHeaders, {
    'Cache-Control': 'public, max-age=0',
    'Cloudflare-CDN-Cache-Control': 'public, max-age=600, stale-while-revalidate=3600, stale-if-error=0',
  });
  strictEqual(
    routeCacheHeaders('entityDetails')({ match: { status: 'success' } })['Cloudflare-CDN-Cache-Control'],
    'public, max-age=3600, stale-while-revalidate=86400, stale-if-error=0',
  );
  deepStrictEqual(routeCacheHeaders('entityDetails')({ match: { status: 'error' } }), {
    'Cache-Control': 'no-store',
  });
  deepStrictEqual(routeCacheHeaders('discovery')({ match: { status: 'notFound' } }), {
    'Cache-Control': 'no-store',
  });
});

void test('passes through explicitly cacheable successful HTML responses', () => {
  const response = new Response('<html></html>', {
    headers: { 'Content-Type': 'text/html; charset=utf-8', ...discoveryHeaders },
  });
  strictEqual(applyResponseCachePolicy(response), response);
});

void test('opts RPC, unmarked HTML, cookie-setting HTML, redirects and errors out of heuristic caching', () => {
  const responses = [
    Response.json({ result: [] }, { headers: discoveryHeaders }),
    new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } }),
    new Response('<html></html>', {
      headers: { 'Content-Type': 'text/html', 'Set-Cookie': 'session=1', ...discoveryHeaders },
    }),
    Response.redirect('https://example.com/movies', 301),
    new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/html', ...discoveryHeaders } }),
    new Response('Server error', { status: 500, headers: { 'Content-Type': 'text/html', ...discoveryHeaders } }),
  ];

  for (const response of responses) {
    const uncached = applyResponseCachePolicy(response);
    strictEqual(uncached.status, response.status);
    strictEqual(uncached.body, response.body);
    strictEqual(uncached.headers.get('Location'), response.headers.get('Location'));
    strictEqual(uncached.headers.get('Cache-Control'), 'no-store');
    strictEqual(uncached.headers.has('Cloudflare-CDN-Cache-Control'), false);
  }
});
