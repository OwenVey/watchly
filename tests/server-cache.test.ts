import { deepStrictEqual, notStrictEqual, rejects, strictEqual } from 'node:assert';
import { test } from 'node:test';
import { cacheControl, cacheKey, withEdgeCache } from '../src/lib/server-cache.ts';

const origin = 'https://watchly.example';
const options = { origin, name: 'getMovieDetails', tier: 'entityDetails', data: { movieId: 27205 } } as const;

const stubCaches = (caches: unknown): (() => void) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'caches');
  Object.defineProperty(globalThis, 'caches', { configurable: true, value: caches });
  return () => {
    if (original) {
      Object.defineProperty(globalThis, 'caches', original);
    } else {
      Reflect.deleteProperty(globalThis, 'caches');
    }
  };
};

void test('cache keys normalize object order while preserving function, origin, and array distinctions', async () => {
  const data = { page: 1, params: { genres: [28, 12], adult: false } };
  const key = await cacheKey(origin, 'getMovies', data);

  strictEqual(key, await cacheKey(origin, 'getMovies', { params: { adult: false, genres: [28, 12] }, page: 1 }));
  notStrictEqual(key, await cacheKey(origin, 'getMovies', { page: 1, params: { genres: [12, 28], adult: false } }));
  notStrictEqual(key, await cacheKey(origin, 'getSeries', data));
  notStrictEqual(key, await cacheKey('https://preview.watchly.example', 'getMovies', data));
});

void test('formats public Cache-Control directives for every tier', () => {
  strictEqual(cacheControl('watchProviders'), 'public, s-maxage=86400, stale-while-revalidate=604800');
  strictEqual(cacheControl('entityDetails'), 'public, s-maxage=3600, stale-while-revalidate=86400');
  strictEqual(cacheControl('discovery'), 'public, s-maxage=600, stale-while-revalidate=3600');
});

void test('returns a cache miss before its write completes and serves subsequent hits from JSON', async (t) => {
  const entries = new Map<string, Response>();
  let finishWrite: () => void = () => undefined;
  const writeGate = new Promise<void>((resolve) => {
    finishWrite = resolve;
  });
  t.after(
    stubCaches({
      default: {
        match: (key: string) => Promise.resolve(entries.get(key)?.clone()),
        put: async (key: string, response: Response) => {
          await writeGate;
          entries.set(key, response);
        },
      },
    }),
  );
  const writes: Promise<void>[] = [];
  let loads = 0;
  const data = { id: 27205, title: 'Inception' };
  const load = () => {
    loads += 1;
    return Promise.resolve(data);
  };
  const runtimeOptions = {
    ...options,
    waitUntil: (write: Promise<void>) => {
      writes.push(write);
    },
  };

  strictEqual(await withEdgeCache(runtimeOptions, load), data);
  strictEqual(writes.length, 1);
  strictEqual(entries.size, 0);
  finishWrite();
  await Promise.all(writes);
  const stored = entries.get(await cacheKey(origin, options.name, options.data));
  strictEqual(stored?.headers.get('cache-control'), cacheControl(options.tier));
  deepStrictEqual(await withEdgeCache(runtimeOptions, load), data);
  strictEqual(loads, 1);
});

void test('passes through null results and upstream errors without writing to the cache', async (t) => {
  let writes = 0;
  t.after(
    stubCaches({
      default: {
        match: () => Promise.resolve(undefined),
        put: () => {
          writes += 1;
          return Promise.resolve();
        },
      },
    }),
  );

  strictEqual(await withEdgeCache(options, () => Promise.resolve(null)), null);
  await rejects(
    withEdgeCache(options, () => Promise.reject(new Error('Upstream failed'))),
    /Upstream failed/,
  );
  strictEqual(writes, 0);
});

void test('loads directly when caches is unavailable', async (t) => {
  t.after(stubCaches(undefined));
  strictEqual(await withEdgeCache(options, () => Promise.resolve('from upstream')), 'from upstream');
});
