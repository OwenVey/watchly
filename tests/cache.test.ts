import { expect, test } from 'vite-plus/test';
import { applyResponseCachePolicy, OG_IMAGE_CACHE_HEADERS, routeCacheHeaders } from '../src/lib/cache';

const discoveryHeaders = routeCacheHeaders('discovery')({ match: { status: 'success' } });

test('sets separate browser and edge policies for successful page matches', () => {
  expect(discoveryHeaders).toStrictEqual({
    'Cache-Control': 'public, max-age=0',
    'Cloudflare-CDN-Cache-Control': 'public, max-age=600, stale-while-revalidate=3600, stale-if-error=0',
  });
  expect(routeCacheHeaders('entityDetails')({ match: { status: 'success' } })['Cloudflare-CDN-Cache-Control']).toBe(
    'public, max-age=3600, stale-while-revalidate=86400, stale-if-error=0',
  );
  expect(routeCacheHeaders('entityDetails')({ match: { status: 'error' } })).toStrictEqual({
    'Cache-Control': 'no-store',
  });
  expect(routeCacheHeaders('discovery')({ match: { status: 'notFound' } })).toStrictEqual({
    'Cache-Control': 'no-store',
  });
});

test('passes through explicitly cacheable successful HTML and image responses', () => {
  const htmlResponse = new Response('<html></html>', {
    headers: { 'Content-Type': 'text/html; charset=utf-8', ...discoveryHeaders },
  });
  expect(applyResponseCachePolicy(htmlResponse)).toBe(htmlResponse);

  const imageResponse = new Response(new Uint8Array([137, 80, 78, 71]), {
    headers: { 'Content-Type': 'image/png', ...OG_IMAGE_CACHE_HEADERS },
  });
  expect(applyResponseCachePolicy(imageResponse)).toBe(imageResponse);
});

test('opts RPC, unmarked HTML/images, cookie-setting HTML, redirects and errors out of heuristic caching', () => {
  const responses = [
    Response.json({ result: [] }, { headers: discoveryHeaders }),
    new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } }),
    new Response(new Uint8Array([137, 80, 78, 71]), { headers: { 'Content-Type': 'image/png' } }),
    new Response('<html></html>', {
      headers: { 'Content-Type': 'text/html', 'Set-Cookie': 'session=1', ...discoveryHeaders },
    }),
    Response.redirect('https://example.com/movies', 301),
    new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/html', ...discoveryHeaders } }),
    new Response('Server error', { status: 500, headers: { 'Content-Type': 'text/html', ...discoveryHeaders } }),
  ];

  for (const response of responses) {
    const uncached = applyResponseCachePolicy(response);
    expect(uncached.status).toBe(response.status);
    expect(uncached.body).toBe(response.body);
    expect(uncached.headers.get('Location')).toBe(response.headers.get('Location'));
    expect(uncached.headers.get('Cache-Control')).toBe('no-store');
    expect(uncached.headers.has('Cloudflare-CDN-Cache-Control')).toBe(false);
  }
});
