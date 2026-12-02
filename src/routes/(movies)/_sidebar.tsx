import { MovieReleaseTypeLabel, type MovieReleaseType } from '@lorenzopant/tmdb';
import { createFileRoute, getRouteApi, Outlet, useNavigate } from '@tanstack/react-router';
import { DiscoveryDateRange, DiscoveryLayout, DiscoverySidebar } from '@/components/discovery-sidebar';
import { FilterRangeSlider } from '@/components/filter-range-slider';
import MultiCombobox from '@/components/multi-combobox';
import { DEFAULT_CARD_VIEW, DEFAULT_MOVIE_SEARCH, MOVIE_GENRES_MAP } from '@/lib/constants';
import { countActiveFilters, formatMinutesToHHMM } from '@/lib/utils';
import { movieWatchProvidersQueryOptions } from '@/query-options';
import type { MovieSearchParams } from '@/schemas';

const MoviesRoute = getRouteApi('/(movies)/_sidebar/movies');
const SORT_ITEMS = [
  { value: null, label: 'Select sort' },
  { value: 'vote_average', label: 'Rating' },
  { value: 'primary_release_date', label: 'Release Date' },
  { value: 'revenue', label: 'Revenue' },
  { value: 'popularity', label: 'Popularity' },
  { value: 'title', label: 'Title' },
  { value: 'vote_count', label: 'Vote Count' },
] satisfies { value: MovieSearchParams['sort'] | null; label: string }[];
const RELEASE_TYPES = Object.entries(MovieReleaseTypeLabel).map(([value, label]) => ({ value, label }));
const RESET_SEARCH = { ...DEFAULT_MOVIE_SEARCH, ...DEFAULT_CARD_VIEW };

export const Route = createFileRoute('/(movies)/_sidebar')({
  loader: ({ context }) => context.queryClient.prefetchQuery(movieWatchProvidersQueryOptions),
  component: MoviesLayout,
});

function MoviesLayout() {
  const cardSize = MoviesRoute.useSearch({ select: (search) => search.cardSize });
  return (
    <DiscoveryLayout cardSize={cardSize} sidebar={<MovieFilters />}>
      <Outlet />
    </DiscoveryLayout>
  );
}

function MovieFilters() {
  const search = MoviesRoute.useSearch();
  const navigate = useNavigate({ from: '/movies' });
  const updateSearch = (patch: Partial<MovieSearchParams>) => void navigate({ to: '/movies', search: patch });

  return (
    <DiscoverySidebar
      to="/movies"
      search={search}
      updateSearch={updateSearch}
      sortItems={SORT_ITEMS}
      genreLabels={MOVIE_GENRES_MAP}
      providerOptions={movieWatchProvidersQueryOptions}
      studioLabel="Studio"
      activeFilterCount={countActiveFilters(search, DEFAULT_MOVIE_SEARCH)}
      resetSearch={RESET_SEARCH}
      dateRange={
        <DiscoveryDateRange
          label="Release Date"
          accessiblePrefix="Released"
          after={search.releasedAfter}
          before={search.releasedBefore}
          onAfterChange={(releasedAfter) => updateSearch({ releasedAfter })}
          onBeforeChange={(releasedBefore) => updateSearch({ releasedBefore })}
        />
      }
      runtime={
        <FilterRangeSlider
          label="Runtime"
          value={[search.runtimeMin, search.runtimeMax]}
          min={DEFAULT_MOVIE_SEARCH.runtimeMin}
          max={DEFAULT_MOVIE_SEARCH.runtimeMax}
          formatLabel={(value) => formatMinutesToHHMM(value ?? 0)}
          onCommit={([runtimeMin, runtimeMax]) => updateSearch({ runtimeMin, runtimeMax })}
        />
      }
      mediaFilters={
        <MultiCombobox
          label="Release Type"
          placeholder="Select release types"
          items={RELEASE_TYPES}
          value={search.releaseTypes.map((value) => ({ value: String(value), label: MovieReleaseTypeLabel[value] }))}
          onValueChange={(options) =>
            updateSearch({ releaseTypes: options.map(({ value }) => Number(value) as MovieReleaseType) })
          }
        />
      }
    />
  );
}
