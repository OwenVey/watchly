import { defaultStringifySearch } from '@tanstack/react-router';
import { DEFAULT_CARD_VIEW, DEFAULT_MOVIE_SEARCH, DEFAULT_SERIES_SEARCH } from './constants';

const defaults = new Map([
  ['/movies', new URLSearchParams(defaultStringifySearch({ ...DEFAULT_MOVIE_SEARCH, ...DEFAULT_CARD_VIEW }))],
  ['/series', new URLSearchParams(defaultStringifySearch({ ...DEFAULT_SERIES_SEARCH, ...DEFAULT_CARD_VIEW }))],
]);

// Match the routes' stripSearchParams before SSR so expanded links don't need a second Worker invocation.
export function normalizeDiscoveryRequest(request: Request): Request {
  if (request.method !== 'GET' || !request.url.includes('?')) return request;
  const url = new URL(request.url);
  const params = defaults.get(url.pathname);
  if (!params) return request;

  let changed = false;
  for (const [key, value] of params) {
    const values = url.searchParams.getAll(key);
    if (values.length === 1 && values[0] === value) {
      url.searchParams.delete(key);
      changed = true;
    }
  }
  return changed ? new Request(url, request) : request;
}
