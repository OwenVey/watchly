import { TMDBError } from '@lorenzopant/tmdb';
import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import * as v from 'valibot';
import { getOmdbApi, getTmdbApi } from '@/lib/api.server';
import { DEFAULT_DISCOVERY_SEARCH, DEFAULT_MOVIE_SEARCH } from '@/lib/constants';
import { SearchQuerySchema } from '@/lib/search-query';
import { fetchTmdbPageBatch, getTmdbIdKey, getTmdbMediaKey, TMDB_MAX_PAGE } from '@/lib/tmdb-pagination';
import {
  trimCredits,
  trimMovieDetails,
  trimPersonDetails,
  trimSeriesDetails,
  trimWatchProviders,
} from '@/lib/tmdb-payloads';
import { MovieSearchSchema, SeriesSearchSchema, TrendingMediaTypeSchema, type MovieSearchParams } from '@/schemas';

const PageSchema = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(TMDB_MAX_PAGE));
const IdSchema = v.pipe(v.number(), v.integer(), v.minValue(1));
// Search is driven by an explicit "Load More" button, so fetch one page at a time.
const SEARCH_PAGE_BATCH_SIZE = 1;
const OMDB_TIMEOUT_MS = 2500;
const HTTP_NOT_FOUND = 404;

async function withNotFoundOn404<T>(request: Promise<T>): Promise<T> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof TMDBError && error.http_status_code === HTTP_NOT_FOUND) {
      throw notFound();
    }
    throw error;
  }
}

const joinOptionValues = (options: MovieSearchParams['keywords']) =>
  options.length > 0 ? options.map(({ value }) => value).join(',') : undefined;

const commonDiscoverParams = (
  params: Omit<MovieSearchParams, 'sort' | 'releaseTypes' | 'runtimeMin' | 'runtimeMax'>,
) => ({
  include_adult: params.adult !== DEFAULT_DISCOVERY_SEARCH.adult ? params.adult : undefined,
  'vote_average.gte': params.ratingMin !== DEFAULT_DISCOVERY_SEARCH.ratingMin ? params.ratingMin : undefined,
  'vote_average.lte': params.ratingMax !== DEFAULT_DISCOVERY_SEARCH.ratingMax ? params.ratingMax : undefined,
  'vote_count.gte': params.voteCountMin !== DEFAULT_DISCOVERY_SEARCH.voteCountMin ? params.voteCountMin : undefined,
  'vote_count.lte': params.voteCountMax !== DEFAULT_DISCOVERY_SEARCH.voteCountMax ? params.voteCountMax : undefined,
  // TMDB treats `,` as AND and `|` as OR.
  with_genres: params.genres.join(params.genresMatch === 'all' ? ',' : '|') || undefined,
  with_keywords: joinOptionValues(params.keywords),
  with_companies: joinOptionValues(params.studios),
  with_original_language: params.originalLanguage,
  ...(params.watchProviders.length > 0 && {
    watch_region: 'US' as const,
    with_watch_providers: params.watchProviders.join('|'),
  }),
});

const discoverSort = <Sort extends string>(sort: Sort, direction: MovieSearchParams['sortDir']) =>
  sort === DEFAULT_DISCOVERY_SEARCH.sort && direction === DEFAULT_DISCOVERY_SEARCH.sortDir
    ? undefined
    : (`${sort}.${direction}` as const);

export const getMovies = createServerFn({ method: 'GET' })
  .validator(v.object({ page: PageSchema, params: MovieSearchSchema }))
  .handler(async ({ data: { page, params } }) => {
    const tmdbApi = getTmdbApi();
    const filters = {
      ...commonDiscoverParams(params),
      'primary_release_date.gte': params.releasedAfter,
      'primary_release_date.lte': params.releasedBefore,
      'with_runtime.gte': params.runtimeMin !== DEFAULT_MOVIE_SEARCH.runtimeMin ? params.runtimeMin : undefined,
      'with_runtime.lte': params.runtimeMax !== DEFAULT_MOVIE_SEARCH.runtimeMax ? params.runtimeMax : undefined,
      sort_by: discoverSort(params.sort, params.sortDir),
      with_release_type: params.releaseTypes.join('|') || undefined,
    };
    return fetchTmdbPageBatch(
      page,
      (pageToFetch) => tmdbApi.discover.movie({ ...filters, page: pageToFetch }),
      getTmdbIdKey,
    );
  });

export const getSeries = createServerFn({ method: 'GET' })
  .validator(v.object({ page: PageSchema, params: SeriesSearchSchema }))
  .handler(async ({ data: { page, params } }) => {
    const tmdbApi = getTmdbApi();
    const filters = {
      ...commonDiscoverParams(params),
      'first_air_date.gte': params.firstAirDateAfter,
      'first_air_date.lte': params.firstAirDateBefore,
      sort_by: discoverSort(params.sort, params.sortDir),
      with_status: params.status || undefined,
      with_type: params.types.join('|') || undefined,
      with_networks: joinOptionValues(params.networks),
    };
    return fetchTmdbPageBatch(
      page,
      (pageToFetch) => tmdbApi.discover.tv({ ...filters, page: pageToFetch }),
      getTmdbIdKey,
    );
  });

export const getSeriesDetails = createServerFn({ method: 'GET' })
  .validator(v.object({ seriesId: IdSchema }))
  .handler(async ({ data: { seriesId } }) =>
    trimSeriesDetails(
      await withNotFoundOn404(
        getTmdbApi().tv_series.details({
          series_id: seriesId,
          append_to_response: [
            'recommendations',
            'similar',
            'credits',
            'external_ids',
            'keywords',
            'content_ratings',
            'videos',
            'watch/providers',
          ],
        }),
      ),
    ),
  );

export const getMovieDetails = createServerFn({ method: 'GET' })
  .validator(v.object({ movieId: IdSchema }))
  .handler(async ({ data: { movieId } }) =>
    trimMovieDetails(
      await withNotFoundOn404(
        getTmdbApi().movies.details({
          movie_id: movieId,
          append_to_response: [
            'recommendations',
            'similar',
            'credits',
            'release_dates',
            'keywords',
            'external_ids',
            'videos',
            'watch/providers',
          ],
        }),
      ),
    ),
  );

export const getMovieCredits = createServerFn({ method: 'GET' })
  .validator(v.object({ movieId: IdSchema }))
  .handler(async ({ data: { movieId } }) => {
    const { title, backdrop_path, credits } = await withNotFoundOn404(
      getTmdbApi().movies.details({
        movie_id: movieId,
        append_to_response: ['credits'],
      }),
    );
    return { title, backdrop_path, credits: trimCredits(credits) };
  });

export const getSeriesCredits = createServerFn({ method: 'GET' })
  .validator(v.object({ seriesId: IdSchema }))
  .handler(async ({ data: { seriesId } }) => {
    const { name, backdrop_path, credits } = await withNotFoundOn404(
      getTmdbApi().tv_series.details({
        series_id: seriesId,
        append_to_response: ['credits'],
      }),
    );
    return { name, backdrop_path, credits: trimCredits(credits) };
  });

export const getCollectionDetails = createServerFn({ method: 'GET' })
  .validator(v.object({ collectionId: IdSchema }))
  .handler(async ({ data: { collectionId } }) =>
    withNotFoundOn404(getTmdbApi().collections.details({ collection_id: collectionId })),
  );

export const getOmdbRatings = createServerFn({ method: 'GET' })
  .validator(v.object({ imdbId: v.pipe(v.string(), v.regex(/^tt\d+$/)) }))
  .handler(async ({ data: { imdbId } }) => {
    const omdbApi = getOmdbApi();
    if (!omdbApi) {
      return null;
    }

    const omdbResponse = await omdbApi('/', {
      query: { i: imdbId },
      signal: AbortSignal.timeout(OMDB_TIMEOUT_MS),
    });
    return omdbResponse.Response === 'True' ? omdbResponse : null;
  });

export const getMovieWatchProviders = createServerFn({ method: 'GET' }).handler(async () =>
  trimWatchProviders(await getTmdbApi().watch_providers.movie_providers()),
);

export const getSeriesWatchProviders = createServerFn({ method: 'GET' }).handler(async () =>
  trimWatchProviders(await getTmdbApi().watch_providers.tv_providers()),
);

export const searchMedia = createServerFn({ method: 'GET' })
  .validator(v.object({ page: PageSchema, query: SearchQuerySchema }))
  .handler(async ({ data: { page, query } }) => {
    const tmdbApi = getTmdbApi();
    const batch = await fetchTmdbPageBatch(
      page,
      (pageToFetch) => tmdbApi.search.multi({ query, page: pageToFetch }),
      getTmdbMediaKey,
      SEARCH_PAGE_BATCH_SIZE,
    );
    return { ...batch, results: batch.results.sort((a, b) => b.popularity - a.popularity) };
  });

export const getPopularPeople = createServerFn({ method: 'GET' })
  .validator(v.object({ page: PageSchema }))
  .handler(async ({ data: { page } }) => {
    const tmdbApi = getTmdbApi();
    return fetchTmdbPageBatch(page, (pageToFetch) => tmdbApi.people_lists.popular({ page: pageToFetch }), getTmdbIdKey);
  });

export const getPersonDetails = createServerFn({ method: 'GET' })
  .validator(v.object({ personId: IdSchema }))
  .handler(async ({ data: { personId } }) =>
    trimPersonDetails(
      await withNotFoundOn404(
        getTmdbApi().people.details({
          person_id: personId,
          append_to_response: ['combined_credits', 'external_ids', 'images'],
        }),
      ),
    ),
  );

export const getTrending = createServerFn({ method: 'GET' })
  .validator(
    v.object({
      media: TrendingMediaTypeSchema,
      page: PageSchema,
      timeWindow: v.picklist(['day', 'week']),
    }),
  )
  .handler(async ({ data: { media, page, timeWindow } }) => {
    const tmdbApi = getTmdbApi();
    return fetchTmdbPageBatch(
      page,
      (pageToFetch) => tmdbApi.trending[media]({ page: pageToFetch, time_window: timeWindow }),
      getTmdbMediaKey,
    );
  });

const mapSearchResultsToOptions = (results: Array<{ id: number; name: string }>) =>
  results.map(({ id, name }) => ({ value: id.toString(), label: name }));

export const searchKeywords = createServerFn({ method: 'GET' })
  .validator(v.object({ query: SearchQuerySchema }))
  .handler(async ({ data: { query } }) => {
    const { results } = await getTmdbApi().search.keyword({ query });
    return mapSearchResultsToOptions(results);
  });

export const searchCompanies = createServerFn({ method: 'GET' })
  .validator(v.object({ query: SearchQuerySchema }))
  .handler(async ({ data: { query } }) => {
    const { results } = await getTmdbApi().search.company({ query });
    return mapSearchResultsToOptions(results);
  });

export const getSeasonDetails = createServerFn({ method: 'GET' })
  .validator(v.object({ seasonNumber: v.pipe(v.number(), v.integer(), v.minValue(0)), seriesId: IdSchema }))
  .handler(async ({ data: { seasonNumber, seriesId } }) =>
    withNotFoundOn404(getTmdbApi().tv_seasons.details({ season_number: seasonNumber, series_id: seriesId })),
  );
