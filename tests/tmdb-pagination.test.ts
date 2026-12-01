import { deepStrictEqual, rejects, strictEqual } from 'node:assert';
import { test } from 'node:test';
import { fetchTmdbPageBatch, getTmdbIdKey, TMDB_MAX_PAGE } from '../src/lib/tmdb-pagination.ts';

const paginationCases = [
  { startPage: 1, totalPages: 0, expectedPages: [1], nextPage: undefined },
  { startPage: 1, totalPages: 1, expectedPages: [1], nextPage: undefined },
  { startPage: 1, totalPages: 4, expectedPages: [1, 2, 3], nextPage: 4 },
  { startPage: 4, totalPages: 5, expectedPages: [4, 5], nextPage: undefined },
  { startPage: 499, totalPages: 800, expectedPages: [499, 500], nextPage: undefined },
  { startPage: TMDB_MAX_PAGE, totalPages: 800, expectedPages: [TMDB_MAX_PAGE], nextPage: undefined },
];

for (const { startPage, totalPages, expectedPages, nextPage } of paginationCases) {
  void test(`fetches the available pages from ${startPage} of ${totalPages}`, async () => {
    const requestedPages: number[] = [];
    const batchRequest = fetchTmdbPageBatch(
      startPage,
      async (page) => {
        requestedPages.push(page);
        if (page > Math.max(startPage, totalPages)) {
          throw new Error('Page is outside the result set');
        }
        return {
          results: totalPages > 0 ? [page] : [],
          total_pages: totalPages,
          total_results: totalPages,
        };
      },
      (result) => result,
    );

    const lastRequestPage = Math.min(startPage + 2, TMDB_MAX_PAGE);
    deepStrictEqual(
      requestedPages,
      Array.from({ length: lastRequestPage - startPage + 1 }, (_, i) => startPage + i),
    );

    const batch = await batchRequest;
    deepStrictEqual(batch.results, totalPages > 0 ? expectedPages : []);
    strictEqual(batch.page, expectedPages.at(-1));
    strictEqual(batch.nextPage, nextPage);
    strictEqual(batch.totalResults, totalPages);
  });
}

void test('deduplicates results across pages while keeping the first occurrence', async () => {
  const pages = new Map([
    [
      1,
      [
        { id: 1, label: 'page-1-a' },
        { id: 2, label: 'page-1-b' },
      ],
    ],
    [
      2,
      [
        { id: 2, label: 'page-2-duplicate' },
        { id: 3, label: 'page-2-c' },
      ],
    ],
    [
      3,
      [
        { id: 1, label: 'page-3-duplicate' },
        { id: 4, label: 'page-3-d' },
      ],
    ],
  ]);

  const batch = await fetchTmdbPageBatch(
    1,
    async (page) => ({
      results: pages.get(page) ?? [],
      total_pages: 3,
      total_results: 4,
    }),
    getTmdbIdKey,
  );

  deepStrictEqual(batch.results, [
    { id: 1, label: 'page-1-a' },
    { id: 2, label: 'page-1-b' },
    { id: 3, label: 'page-2-c' },
    { id: 4, label: 'page-3-d' },
  ]);
});

void test('rejects the batch when a page within the result set fails', async () => {
  await rejects(
    fetchTmdbPageBatch(
      1,
      async (page) => {
        if (page === 2) {
          throw new Error('TMDB request failed');
        }
        return { results: [page], total_pages: 3, total_results: 3 };
      },
      (result) => result,
    ),
    /TMDB request failed/,
  );
});

void test('rejects with the first page error without unhandled rejections from extra pages', async () => {
  await rejects(
    fetchTmdbPageBatch(
      1,
      async (page) => {
        throw new Error(`Page ${page} failed`);
      },
      getTmdbIdKey,
    ),
    /Page 1 failed/,
  );
});

void test('rejects as soon as an in-range page fails without waiting for the rest of the batch', async () => {
  await rejects(
    fetchTmdbPageBatch(
      1,
      async (page) => {
        if (page === 2) {
          throw new Error('Page 2 failed');
        }
        if (page === 3) {
          // Never settles: the batch must not wait on it once page 2 has failed.
          return new Promise<never>(() => undefined);
        }
        return { results: [page], total_pages: 3, total_results: 3 };
      },
      (result) => result,
    ),
    /Page 2 failed/,
  );
});
