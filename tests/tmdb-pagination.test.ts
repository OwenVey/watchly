import { expect, test } from 'vite-plus/test';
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
  test(`fetches the available pages from ${startPage} of ${totalPages}`, async () => {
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
    expect(requestedPages).toStrictEqual(
      Array.from({ length: lastRequestPage - startPage + 1 }, (_, i) => startPage + i),
    );

    const batch = await batchRequest;
    expect(batch.results).toStrictEqual(totalPages > 0 ? expectedPages : []);
    expect(batch.page).toBe(expectedPages.at(-1));
    expect(batch.nextPage).toBe(nextPage);
    expect(batch.totalResults).toBe(totalPages);
  });
}

test('deduplicates results across pages while keeping the first occurrence', async () => {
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

  expect(batch.results).toStrictEqual([
    { id: 1, label: 'page-1-a' },
    { id: 2, label: 'page-1-b' },
    { id: 3, label: 'page-2-c' },
    { id: 4, label: 'page-3-d' },
  ]);
});

test('rejects the batch when a page within the result set fails', async () => {
  await expect(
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
  ).rejects.toThrow(/TMDB request failed/);
});

test('rejects with the first page error without unhandled rejections from extra pages', async () => {
  await expect(
    fetchTmdbPageBatch(
      1,
      async (page) => {
        throw new Error(`Page ${page} failed`);
      },
      getTmdbIdKey,
    ),
  ).rejects.toThrow(/Page 1 failed/);
});

test('rejects as soon as an in-range page fails without waiting for the rest of the batch', async () => {
  await expect(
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
  ).rejects.toThrow(/Page 2 failed/);
});
