const CACHE_TIERS = {
  entityDetails: { maxAge: 3_600, staleWhileRevalidate: 86_400 },
  discovery: { maxAge: 600, staleWhileRevalidate: 3_600 },
  ogImage: { maxAge: 86_400, staleWhileRevalidate: 604_800 },
} as const;

const CACHEABLE_CONTENT_TYPES = new Set(['text/html', 'image/png', 'image/jpeg', 'image/webp']);

type CacheTier = keyof typeof CACHE_TIERS;

const edgeCacheControl = (tier: CacheTier): string => {
  const { maxAge, staleWhileRevalidate } = CACHE_TIERS[tier];
  return `public, max-age=${maxAge}, stale-while-revalidate=${staleWhileRevalidate}, stale-if-error=0`;
};

const EDGE_CACHE_HEADER = 'Cloudflare-CDN-Cache-Control';

export const routeCacheHeaders =
  (tier: CacheTier) =>
  ({ match }: { match: { status: string } }): Record<string, string> =>
    match.status === 'success'
      ? {
          'Cache-Control': 'public, max-age=0',
          [EDGE_CACHE_HEADER]: edgeCacheControl(tier),
        }
      : { 'Cache-Control': 'no-store' };

export const ogImageCacheHeaders = (): Record<string, string> => ({
  'Cache-Control': 'public, max-age=3600',
  [EDGE_CACHE_HEADER]: edgeCacheControl('ogImage'),
});

export function applyResponseCachePolicy(response: Response): Response {
  const contentType = response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
  const isCacheable =
    response.status === 200 &&
    contentType !== undefined &&
    CACHEABLE_CONTENT_TYPES.has(contentType) &&
    response.headers.has(EDGE_CACHE_HEADER) &&
    !response.headers.has('Set-Cookie');
  if (isCacheable) return response;

  // Workers Cache can store responses without cache headers, including redirects and 404s. Responses that set cookies
  // are per-visitor and must never be shared.
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-store');
  headers.delete(EDGE_CACHE_HEADER);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
