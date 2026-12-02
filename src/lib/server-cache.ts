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

export async function cacheKey(origin: string, name: string, data: unknown): Promise<string> {
  const params = JSON.stringify([data], (_key, value: unknown) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return value;
    }
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, Reflect.get(value, key) as unknown]),
    );
  });
  // Use a versioned path so query-string cache rules cannot collapse distinct keys.
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(params));
  const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  return new URL(`/__watchly-api-cache/v1/${encodeURIComponent(name)}/${hash}`, origin).href;
}

type CacheOptions = {
  origin: string;
  name: string;
  data: unknown;
  tier: CacheTier;
  waitUntil?: (promise: Promise<void>) => void;
};

const ignoreCacheError = () => undefined;

export async function withEdgeCache<T>(
  { origin, name, data, tier, waitUntil }: CacheOptions,
  load: () => Promise<T>,
): Promise<T> {
  const cacheStorage: (CacheStorage & { default?: Cache }) | undefined = globalThis.caches;
  const cache = cacheStorage?.default;
  if (!cache) {
    return load();
  }

  const key = await cacheKey(origin, name, data);
  try {
    const cached = await cache.match(key);
    if (cached?.ok) {
      return (await cached.json()) as T;
    }
  } catch {
    // A cache read failure is treated as a miss.
  }

  const result = await load();
  if (result !== null && result !== undefined) {
    // The Worker Cache API uses the fresh TTL. HTTP caches can also use the stale window.
    const write = async () => {
      await cache.put(key, Response.json(result, { headers: { 'Cache-Control': cacheControl(tier) } }));
    };
    const pendingWrite = write().catch(ignoreCacheError);
    waitUntil?.(pendingWrite);
  }
  return result;
}
