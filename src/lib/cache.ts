const CACHE_TIERS = {
  watchProviders: { maxAge: 86_400, staleWhileRevalidate: 604_800 },
  entityDetails: { maxAge: 3_600, staleWhileRevalidate: 86_400 },
  discovery: { maxAge: 600, staleWhileRevalidate: 3_600 },
} as const;

export type CacheTier = keyof typeof CACHE_TIERS;

export const cacheControl = (tier: CacheTier): string => {
  const { maxAge, staleWhileRevalidate } = CACHE_TIERS[tier];
  return `public, s-maxage=${maxAge}, stale-while-revalidate=${staleWhileRevalidate}`;
};

export const routeCacheHeaders =
  (tier: CacheTier) =>
  ({ match }: { match: { status: string } }): Record<string, string> => ({
    'Cache-Control': match.status === 'success' ? cacheControl(tier) : 'no-store',
  });
