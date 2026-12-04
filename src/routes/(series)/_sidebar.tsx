import { DiscoverTVStatusLabel, DiscoverTVTypeLabel, type DiscoverTVType } from '@lorenzopant/tmdb';
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { createFileRoute, getRouteApi, Outlet, useNavigate } from '@tanstack/react-router';
import { DiscoveryDateRange, DiscoveryLayout, DiscoverySidebar, type ResultNoun } from '@/components/discovery-sidebar';
import { LabeledSelect } from '@/components/labeled-select';
import MultiCombobox from '@/components/multi-combobox';
import { DEFAULT_SERIES_SEARCH, SERIES_FILTER_DEFAULTS, SERIES_GENRES_MAP } from '@/lib/constants';
import { countActiveFilters } from '@/lib/utils';
import { seriesQueryOptions, seriesWatchProvidersQueryOptions } from '@/query-options';
import { omitCardView, type SeriesSearchParams } from '@/schemas';

const SeriesRoute = getRouteApi('/(series)/_sidebar/series');
const SORT_ITEMS = [
  { value: 'popularity', label: 'Popularity' },
  { value: 'vote_average', label: 'Rating' },
  { value: 'vote_count', label: 'Vote count' },
  { value: 'first_air_date', label: 'First air date' },
  { value: 'name', label: 'Name' },
] satisfies { value: SeriesSearchParams['sort']; label: string }[];
const STATUS_ITEMS = [
  { value: null, label: 'Any status' },
  ...Object.entries(DiscoverTVStatusLabel).map(([value, label]) => ({ value, label })),
];
const TV_TYPES = Object.entries(DiscoverTVTypeLabel).map(([value, label]) => ({ value, label }));
const RESULT_NOUN: ResultNoun = { one: 'show', other: 'shows' };
const RELEASE_FILTER_DEFAULTS = {
  firstAirDateAfter: DEFAULT_SERIES_SEARCH.firstAirDateAfter,
  firstAirDateBefore: DEFAULT_SERIES_SEARCH.firstAirDateBefore,
  status: DEFAULT_SERIES_SEARCH.status,
  types: DEFAULT_SERIES_SEARCH.types,
};
const PRODUCTION_FILTER_DEFAULTS = { networks: DEFAULT_SERIES_SEARCH.networks };

/** Total matches for the current filters, read from the same query the results grid loads. */
function useSeriesResultCount(search: SeriesSearchParams) {
  const { data } = useInfiniteQuery({ ...seriesQueryOptions(omitCardView(search)), placeholderData: keepPreviousData });
  return data?.pages[0]?.totalResults;
}

export const Route = createFileRoute('/(series)/_sidebar')({
  loader: async ({ context }) => {
    await context.queryClient.query(seriesWatchProvidersQueryOptions).catch(() => undefined);
  },
  component: SeriesLayout,
});

function SeriesLayout() {
  const search = SeriesRoute.useSearch();
  const activeFilterCount = countActiveFilters(search, SERIES_FILTER_DEFAULTS);
  const resultCount = useSeriesResultCount(search);

  return (
    <DiscoveryLayout
      title="Series"
      cardSize={search.cardSize}
      activeFilterCount={activeFilterCount}
      resultCount={resultCount}
      resultNoun={RESULT_NOUN}
      sidebar={<SeriesFilters search={search} activeFilterCount={activeFilterCount} resultCount={resultCount} />}
    >
      <Outlet />
    </DiscoveryLayout>
  );
}

function SeriesFilters({
  search,
  activeFilterCount,
  resultCount,
}: {
  search: SeriesSearchParams;
  activeFilterCount: number;
  resultCount: number | undefined;
}) {
  const navigate = useNavigate({ from: '/series' });
  const updateSearch = (patch: Partial<SeriesSearchParams>) =>
    void navigate({ to: '/series', search: (current) => ({ ...current, ...patch }) });

  return (
    <DiscoverySidebar
      to="/series"
      search={search}
      updateSearch={updateSearch}
      sortItems={SORT_ITEMS}
      genreLabels={SERIES_GENRES_MAP}
      providerOptions={seriesWatchProvidersQueryOptions}
      activeFilterCount={activeFilterCount}
      resetSearch={SERIES_FILTER_DEFAULTS}
      resultCount={resultCount}
      resultNoun={RESULT_NOUN}
      releaseDefaults={RELEASE_FILTER_DEFAULTS}
      productionDefaults={PRODUCTION_FILTER_DEFAULTS}
      releaseFilters={
        <>
          <DiscoveryDateRange
            label="First air date"
            accessiblePrefix="First aired"
            after={search.firstAirDateAfter}
            before={search.firstAirDateBefore}
            onAfterChange={(firstAirDateAfter) => updateSearch({ firstAirDateAfter })}
            onBeforeChange={(firstAirDateBefore) => updateSearch({ firstAirDateBefore })}
            onRangeChange={(firstAirDateAfter, firstAirDateBefore) =>
              updateSearch({ firstAirDateAfter, firstAirDateBefore })
            }
          />
          <LabeledSelect
            key={search.status}
            label="Status"
            items={STATUS_ITEMS}
            value={search.status || null}
            placeholder="Any status"
            positionMethod="fixed"
            onChange={(status) => updateSearch({ status: status ?? DEFAULT_SERIES_SEARCH.status })}
          />
          <MultiCombobox
            label="Show type"
            placeholder="Any show type"
            items={TV_TYPES}
            value={search.types.map((value) => ({ value: String(value), label: DiscoverTVTypeLabel[value] }))}
            onValueChange={(options) =>
              updateSearch({ types: options.map(({ value }) => Number(value) as DiscoverTVType) })
            }
          />
        </>
      }
      productionFilters={
        <MultiCombobox
          label="Networks"
          placeholder="Search networks"
          value={search.networks}
          onValueChange={(networks) => updateSearch({ networks })}
          lookup="company"
        />
      }
    />
  );
}
