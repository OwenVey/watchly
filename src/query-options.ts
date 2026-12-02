import { infiniteQueryOptions, queryOptions, skipToken } from '@tanstack/react-query';
import {
  getCollectionDetails,
  getMovieCredits,
  getMovieDetails,
  getMovies,
  getMovieWatchProviders,
  getOmdbRatings,
  getPersonDetails,
  getPopularPeople,
  getSeasonDetails,
  getSeriesCredits,
  getSeries,
  getSeriesDetails,
  getSeriesWatchProviders,
  getTrending,
  searchCompanies,
  searchKeywords,
  searchMedia,
} from '@/lib/api.functions';
import { normalizeSearchQuery } from '@/lib/search-query';
import type { TmdbPageBatch } from '@/lib/tmdb-pagination';
import type { cardViewEntries, MovieSearchParams, SeriesSearchParams } from '@/schemas';
import type { TrendingMediaType } from '@/types';

type ViewParam = keyof typeof cardViewEntries;
type QueryOptionsParams<T> = Omit<T, ViewParam>;

const tmdbPaginationOptions = {
  initialPageParam: 1,
  getNextPageParam: (lastPage: Pick<TmdbPageBatch<unknown>, 'nextPage'>) => lastPage.nextPage,
};

export const movieQueryOptions = (params: QueryOptionsParams<MovieSearchParams>) =>
  infiniteQueryOptions({
    queryKey: ['movies', params],
    queryFn: ({ pageParam }) => getMovies({ data: { page: pageParam, params } }),
    ...tmdbPaginationOptions,
  });

export const seriesQueryOptions = (params: QueryOptionsParams<SeriesSearchParams>) =>
  infiniteQueryOptions({
    queryKey: ['series', params],
    queryFn: ({ pageParam }) => getSeries({ data: { page: pageParam, params } }),
    ...tmdbPaginationOptions,
  });

export const seriesIdQueryOptions = (seriesId: number) =>
  queryOptions({
    queryKey: ['series', seriesId],
    queryFn: () => getSeriesDetails({ data: { seriesId } }),
  });

export const seriesCreditsQueryOptions = (seriesId: number) =>
  queryOptions({
    queryKey: ['series', seriesId, 'credits'],
    queryFn: () => getSeriesCredits({ data: { seriesId } }),
  });

export const seasonDetailsQueryOptions = ({ seriesId, seasonNumber }: { seriesId: number; seasonNumber: number }) =>
  queryOptions({
    queryKey: ['series', seriesId, 'season', seasonNumber],
    queryFn: () => getSeasonDetails({ data: { seriesId, seasonNumber } }),
    retry: 1,
  });

export const movieIdQueryOptions = (movieId: number) =>
  queryOptions({
    queryKey: ['movie', movieId],
    queryFn: () => getMovieDetails({ data: { movieId } }),
  });

export const movieCreditsQueryOptions = (movieId: number) =>
  queryOptions({
    queryKey: ['movie', movieId, 'credits'],
    queryFn: () => getMovieCredits({ data: { movieId } }),
  });

export const collectionIdQueryOptions = (collectionId: number) =>
  queryOptions({
    queryKey: ['collection', collectionId],
    queryFn: () => getCollectionDetails({ data: { collectionId } }),
  });

export type OmdbRatings = NonNullable<Awaited<ReturnType<typeof getOmdbRatings>>>;

export const omdbQueryOptions = (imdbId: string) =>
  queryOptions({
    queryKey: ['omdb', imdbId],
    // Keep the ratings row usable on failure and let the next visit retry.
    queryFn: async () => {
      try {
        const ratings = await getOmdbRatings({ data: { imdbId } });
        return { ratings, retryable: false };
      } catch {
        return { ratings: null, retryable: true };
      }
    },
    staleTime: (query) => (query.state.data?.retryable ? 0 : Number.POSITIVE_INFINITY),
  });

export const movieWatchProvidersQueryOptions = queryOptions({
  queryKey: ['watch-providers', 'movie'],
  queryFn: () => getMovieWatchProviders(),
});

export const seriesWatchProvidersQueryOptions = queryOptions({
  queryKey: ['watch-providers', 'series'],
  queryFn: () => getSeriesWatchProviders(),
});

export const keywordLookupQueryOptions = (query: string) =>
  queryOptions({
    queryKey: ['keyword-lookup', query],
    queryFn: query ? () => searchKeywords({ data: { query } }) : skipToken,
  });

export const companyLookupQueryOptions = (query: string) =>
  queryOptions({
    queryKey: ['company-lookup', query],
    queryFn: query ? () => searchCompanies({ data: { query } }) : skipToken,
  });

export const searchQueryOptions = (input: string) => {
  const query = normalizeSearchQuery(input);
  return infiniteQueryOptions({
    queryKey: ['search', query],
    queryFn: ({ pageParam: page }) =>
      query.length === 0
        ? { page, nextPage: undefined, results: [], totalResults: 0 }
        : searchMedia({ data: { query, page } }),
    ...tmdbPaginationOptions,
  });
};

export const peopleQueryOptions = infiniteQueryOptions({
  queryKey: ['people'],
  queryFn: ({ pageParam }) => getPopularPeople({ data: { page: pageParam } }),
  ...tmdbPaginationOptions,
});

export const personIdQueryOptions = (personId: number) =>
  queryOptions({
    queryKey: ['person', personId],
    queryFn: () => getPersonDetails({ data: { personId } }),
  });

export const trendingQueryOptions = ({ media, timeWindow }: { media: TrendingMediaType; timeWindow: 'day' | 'week' }) =>
  infiniteQueryOptions({
    queryKey: ['trending', { media, timeWindow }],
    queryFn: ({ pageParam }) => getTrending({ data: { media, page: pageParam, timeWindow } }),
    ...tmdbPaginationOptions,
  });
