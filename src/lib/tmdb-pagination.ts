export const TMDB_MAX_PAGE = 500;

const DEFAULT_PAGE_BATCH_SIZE = 3;

type TmdbPage<T> = {
  results: T[];
  total_pages: number;
  total_results: number;
};

export type TmdbPageBatch<T> = {
  page: number;
  nextPage: number | undefined;
  results: T[];
  totalResults: number;
};

type ResultKey = number | string;

export const getTmdbIdKey = ({ id }: { id: number }): ResultKey => id;

// Multi-type endpoints (trending/search) can return a movie and a series with the same id.
export const getTmdbMediaKey = ({ id, media_type }: { id: number; media_type: string }): ResultKey =>
  `${media_type}-${id}`;

const ignoreRejection = () => undefined;

export async function fetchTmdbPageBatch<T>(
  startPage: number,
  fetchPage: (page: number) => Promise<TmdbPage<T>>,
  getResultKey: (result: T) => ResultKey,
  batchSize = DEFAULT_PAGE_BATCH_SIZE,
): Promise<TmdbPageBatch<T>> {
  const lastRequestPage = Math.min(startPage + batchSize - 1, TMDB_MAX_PAGE);
  // Start the whole batch at once, but only use pages the first response says exist.
  const firstPageRequest = fetchPage(startPage);
  const extraPageRequests = Array.from({ length: lastRequestPage - startPage }, (_, index) =>
    fetchPage(startPage + index + 1),
  );
  // Out-of-range pages are discarded, so their rejections must not go unhandled.
  for (const request of extraPageRequests) {
    void request.catch(ignoreRejection);
  }

  const firstPage = await firstPageRequest;
  const totalPages = Math.min(firstPage.total_pages, TMDB_MAX_PAGE);
  const endPage = Math.max(startPage, Math.min(lastRequestPage, totalPages));
  const extraPages = await Promise.all(extraPageRequests.slice(0, endPage - startPage));

  const seenKeys = new Set<ResultKey>();
  const results: T[] = [];
  for (const page of [firstPage, ...extraPages]) {
    for (const result of page.results) {
      const key = getResultKey(result);
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        results.push(result);
      }
    }
  }

  return {
    page: endPage,
    nextPage: endPage < totalPages ? endPage + 1 : undefined,
    results,
    totalResults: firstPage.total_results,
  };
}
