import '@tanstack/react-start/server-only';
import { TMDBError } from '@lorenzopant/tmdb';
import { getTmdbApi } from '@/lib/api.server';
import { isSocialUnfurler, matchUnfurlTarget, renderUnfurlHtml, type UnfurlTarget } from '@/lib/og-unfurl';

const HTTP_NOT_FOUND = 404;

function formatSubpageTitle(name: string, subpage: 'cast' | 'crew' | 'similar' | 'recommendations'): string {
  switch (subpage) {
    case 'cast':
      return `${name} Cast`;
    case 'crew':
      return `${name} Crew`;
    case 'similar':
      return `Similar to ${name}`;
    case 'recommendations':
      return `${name} Recommendations`;
  }
}

async function resolveTargetMetadata(target: UnfurlTarget, pathname: string) {
  if (target.kind === 'search') {
    return {
      title: target.query ? `Search: ${target.query}` : 'Search',
      description: 'Search movies, TV series, and people on Watchly.',
      ogImage: '/og?page=search',
      ogType: 'website' as const,
      canonicalPath: pathname,
    };
  }

  const tmdb = getTmdbApi();

  if (target.type === 'movie') {
    const movie = await tmdb.movies.details({ movie_id: target.id });
    return {
      title: target.subpage ? formatSubpageTitle(movie.title, target.subpage) : movie.title,
      description: target.subpage ? undefined : movie.overview,
      ogImage: `/og/movie/${target.id}`,
      ogType: target.subpage ? ('website' as const) : ('video.movie' as const),
      canonicalPath: pathname,
    };
  }

  if (target.type === 'series') {
    const series = await tmdb.tv_series.details({ series_id: target.id });
    return {
      title: target.subpage ? formatSubpageTitle(series.name, target.subpage) : series.name,
      description: target.subpage ? undefined : series.overview,
      ogImage: `/og/series/${target.id}`,
      ogType: target.subpage ? ('website' as const) : ('video.tv_show' as const),
      canonicalPath: pathname,
    };
  }

  if (target.type === 'person') {
    const person = await tmdb.people.details({ person_id: target.id });
    return {
      title: person.name,
      description: person.biography,
      ogImage: `/og/person/${target.id}`,
      ogType: 'profile' as const,
      canonicalPath: pathname,
    };
  }

  const collection = await tmdb.collections.details({ collection_id: target.id });
  return {
    title: collection.name,
    description: collection.overview,
    ogImage: `/og/collection/${target.id}`,
    ogType: 'website' as const,
    canonicalPath: pathname,
  };
}

/**
 * Returns a lightweight meta-only HTML response for social link-preview bots hitting client-only (`ssr: false`) routes,
 * or `null` to fall through to the normal TanStack Start handler.
 */
export async function maybeHandleSocialUnfurl(request: Request): Promise<Response | null> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return null;
  }

  if (!isSocialUnfurler(request.headers.get('User-Agent'))) {
    return null;
  }

  const url = new URL(request.url);
  const target = matchUnfurlTarget(url);
  if (!target) {
    return null;
  }

  try {
    const metadata = await resolveTargetMetadata(target, url.pathname);
    const html = renderUnfurlHtml(metadata);
    return new Response(request.method === 'HEAD' ? null : html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        // Never edge-cache bot-only HTML under a user-facing URL; Cloudflare keys cache by URL, not User-Agent.
        'Cache-Control': 'no-store',
        Vary: 'User-Agent',
      },
    });
  } catch (error) {
    if (error instanceof TMDBError && error.http_status_code === HTTP_NOT_FOUND) {
      return new Response('Not found.', {
        status: HTTP_NOT_FOUND,
        headers: { 'Cache-Control': 'no-store' },
      });
    }
    // On transient upstream errors, fall through to the normal root shell rather than breaking the preview request.
    return null;
  }
}
