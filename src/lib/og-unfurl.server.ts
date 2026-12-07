import '@tanstack/react-start/server-only';
import { TMDBError } from '@lorenzopant/tmdb';
import { getTmdbApi } from '@/lib/api.server';
import { isSocialUnfurler, matchUnfurlTarget, renderUnfurlHtml, type UnfurlTarget } from '@/lib/og-unfurl';

const HTTP_NOT_FOUND = 404;
const HTTP_SERVICE_UNAVAILABLE = 503;

async function fetchEntitySummary({ type, id }: UnfurlTarget): Promise<{ title: string; description?: string }> {
  const tmdb = getTmdbApi();
  switch (type) {
    case 'movie': {
      const movie = await tmdb.movies.details({ movie_id: id });
      return { title: movie.title, description: movie.overview };
    }
    case 'series': {
      const series = await tmdb.tv_series.details({ series_id: id });
      return { title: series.name, description: series.overview };
    }
    case 'person': {
      const person = await tmdb.people.details({ person_id: id });
      return { title: person.name, description: person.biography };
    }
    case 'collection': {
      const collection = await tmdb.collections.details({ collection_id: id });
      return { title: collection.name, description: collection.overview };
    }
  }
}

/**
 * Returns a meta-only HTML response for social link-preview bots hitting client-only (`ssr: false`) detail routes, or
 * `null` to fall through to the normal TanStack Start handler.
 *
 * Every response here is `no-store`: Cloudflare's edge cache keys on URL alone, so bot-only HTML must never be cached
 * under a URL that browsers also request.
 */
export async function maybeHandleSocialUnfurl(request: Request): Promise<Response | null> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return null;
  }
  if (!isSocialUnfurler(request.headers.get('User-Agent'))) {
    return null;
  }

  const { pathname } = new URL(request.url);
  const target = matchUnfurlTarget(pathname);
  if (!target) {
    return null;
  }

  const headers = { 'Cache-Control': 'no-store' };
  try {
    const summary = await fetchEntitySummary(target);
    const html = renderUnfurlHtml({ target, pathname, ...summary });
    return new Response(request.method === 'HEAD' ? null : html, {
      headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' },
    });
  } catch (error) {
    if (error instanceof TMDBError && error.http_status_code === HTTP_NOT_FOUND) {
      return new Response('Not found.', { status: HTTP_NOT_FOUND, headers });
    }
    // A 5xx tells link-preview services not to cache an empty card, so they retry on the next share.
    return new Response('Preview temporarily unavailable.', { status: HTTP_SERVICE_UNAVAILABLE, headers });
  }
}
