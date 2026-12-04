import { MovieReleaseTypeLabel, type MovieReleaseType } from '@lorenzopant/tmdb';
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { createFileRoute, getRouteApi, Outlet, useNavigate } from '@tanstack/react-router';
import { DiscoveryDateRange, DiscoveryLayout, DiscoverySidebar, type ResultNoun } from '@/components/discovery-sidebar';
import { FilterRangeSlider } from '@/components/filter-range-slider';
import MultiCombobox from '@/components/multi-combobox';
import { DEFAULT_MOVIE_SEARCH, MOVIE_FILTER_DEFAULTS, MOVIE_GENRES_MAP } from '@/lib/constants';
import { countActiveFilters, formatMinutesToHHMM } from '@/lib/utils';
import { movieQueryOptions, movieWatchProvidersQueryOptions } from '@/query-options';
import { omitCardView, type MovieSearchParams } from '@/schemas';

const MoviesRoute = getRouteApi('/(movies)/_sidebar/movies');
const SORT_ITEMS = [
  { value: 'popularity', label: 'Popularity' },
  { value: 'vote_average', label: 'Rating' },
  { value: 'vote_count', label: 'Vote count' },
  { value: 'primary_release_date', label: 'Release date' },
  { value: 'revenue', label: 'Revenue' },
  { value: 'title', label: 'Title' },
] satisfies { value: MovieSearchParams['sort']; label: string }[];
const RELEASE_TYPES = Object.entries(MovieReleaseTypeLabel).map(([value, label]) => ({ value, label }));
const RESULT_NOUN: ResultNoun = { one: 'movie', other: 'movies' };
const RELEASE_FILTER_DEFAULTS = {
  releasedAfter: DEFAULT_MOVIE_SEARCH.releasedAfter,
  releasedBefore: DEFAULT_MOVIE_SEARCH.releasedBefore,
  releaseTypes: DEFAULT_MOVIE_SEARCH.releaseTypes,
  runtimeMin: DEFAULT_MOVIE_SEARCH.runtimeMin,
  runtimeMax: DEFAULT_MOVIE_SEARCH.runtimeMax,
};

/** Total matches for the current filters, read from the same query the results grid loads. */
function useMovieResultCount(search: MovieSearchParams) {
  const { data } = useInfiniteQuery({ ...movieQueryOptions(omitCardView(search)), placeholderData: keepPreviousData });
  return data?.pages[0]?.totalResults;
}

export const Route = createFileRoute('/(movies)/_sidebar')({
  loader: async ({ context }) => {
    await context.queryClient.query(movieWatchProvidersQueryOptions).catch(() => undefined);
  },
  component: MoviesLayout,
});

function MoviesLayout() {
  const search = MoviesRoute.useSearch();
  const activeFilterCount = countActiveFilters(search, MOVIE_FILTER_DEFAULTS);
  const resultCount = useMovieResultCount(search);

  return (
    <DiscoveryLayout
      title="Movies"
      cardSize={search.cardSize}
      activeFilterCount={activeFilterCount}
      resultCount={resultCount}
      resultNoun={RESULT_NOUN}
      sidebar={<MovieFilters search={search} activeFilterCount={activeFilterCount} resultCount={resultCount} />}
    >
      <Outlet />
    </DiscoveryLayout>
  );
}

function MovieFilters({
  search,
  activeFilterCount,
  resultCount,
}: {
  search: MovieSearchParams;
  activeFilterCount: number;
  resultCount: number | undefined;
}) {
  const navigate = useNavigate({ from: '/movies' });
  const updateSearch = (patch: Partial<MovieSearchParams>) =>
    void navigate({ to: '/movies', search: (current) => ({ ...current, ...patch }) });

  return (
    <DiscoverySidebar
      to="/movies"
      search={search}
      updateSearch={updateSearch}
      sortItems={SORT_ITEMS}
      genreLabels={MOVIE_GENRES_MAP}
      providerOptions={movieWatchProvidersQueryOptions}
      activeFilterCount={activeFilterCount}
      resetSearch={MOVIE_FILTER_DEFAULTS}
      resultCount={resultCount}
      resultNoun={RESULT_NOUN}
      releaseDefaults={RELEASE_FILTER_DEFAULTS}
      releaseFilters={
        <>
          <DiscoveryDateRange
            label="Release date"
            accessiblePrefix="Released"
            after={search.releasedAfter}
            before={search.releasedBefore}
            onAfterChange={(releasedAfter) => updateSearch({ releasedAfter })}
            onBeforeChange={(releasedBefore) => updateSearch({ releasedBefore })}
            onRangeChange={(releasedAfter, releasedBefore) => updateSearch({ releasedAfter, releasedBefore })}
          />
          <MultiCombobox
            label="Release type"
            placeholder="Any release type"
            items={RELEASE_TYPES}
            value={search.releaseTypes.map((value) => ({ value: String(value), label: MovieReleaseTypeLabel[value] }))}
            onValueChange={(options) =>
              updateSearch({ releaseTypes: options.map(({ value }) => Number(value) as MovieReleaseType) })
            }
          />
          <FilterRangeSlider
            label="Runtime"
            value={[search.runtimeMin, search.runtimeMax]}
            min={DEFAULT_MOVIE_SEARCH.runtimeMin}
            max={DEFAULT_MOVIE_SEARCH.runtimeMax}
            formatValue={formatMinutesToHHMM}
            onCommit={([runtimeMin, runtimeMax]) => updateSearch({ runtimeMin, runtimeMax })}
          />
        </>
      }
    />
  );
}
