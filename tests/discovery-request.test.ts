import { expect, test } from 'vite-plus/test';
import { normalizeDiscoveryRequest } from '../src/lib/discovery-request';

test('removes only route defaults while preserving selected filters and headers', () => {
  const request = new Request(
    'https://example.com/movies?adult=false&cardSize=medium&genres=%5B%5D&runtimeMax=300&voteCountMax=1000&watchProviders=%5B8%5D',
    { headers: { Accept: 'text/html' } },
  );
  const result = normalizeDiscoveryRequest(request);
  expect(result.url).toBe('https://example.com/movies?voteCountMax=1000&watchProviders=%5B8%5D');
  expect(result.headers.get('Accept')).toBe('text/html');
  expect(normalizeDiscoveryRequest(result)).toBe(result);
  expect(
    normalizeDiscoveryRequest(new Request('https://example.com/series?networks=%5B%5D&status=&adult=false')).url,
  ).toBe('https://example.com/series');
});

test('leaves other routes, repeated keys and non-GET requests alone', () => {
  for (const request of [
    new Request('https://example.com/movies/42?adult=false'),
    new Request('https://example.com/movies?adult=false&adult=true'),
    new Request('https://example.com/series?adult=false', { method: 'POST' }),
  ])
    expect(normalizeDiscoveryRequest(request)).toBe(request);
});
