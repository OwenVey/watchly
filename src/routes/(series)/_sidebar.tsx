import { DiscoverTVStatusLabel, DiscoverTVTypeLabel, type DiscoverTVType } from '@lorenzopant/tmdb';
import { createFileRoute, getRouteApi, Outlet, useNavigate } from '@tanstack/react-router';
import { DiscoveryDateRange, DiscoveryLayout, DiscoverySidebar } from '@/components/discovery-sidebar';
import { LabeledSelect } from '@/components/labeled-select';
import MultiCombobox from '@/components/multi-combobox';
import { DEFAULT_CARD_VIEW, DEFAULT_SERIES_SEARCH, SERIES_GENRES_MAP } from '@/lib/constants';
import { countActiveFilters } from '@/lib/utils';
import { seriesWatchProvidersQueryOptions } from '@/query-options';
import type { SeriesSearchParams } from '@/schemas';

const SeriesRoute = getRouteApi('/(series)/_sidebar/series');
const SORT_ITEMS = [
  { value: null, label: 'Select sort' },
  { value: 'first_air_date', label: 'First Air Date' },
  { value: 'name', label: 'Name' },
  { value: 'vote_average', label: 'Rating' },
  { value: 'popularity', label: 'Popularity' },
  { value: 'vote_count', label: 'Vote Count' },
] satisfies { value: SeriesSearchParams['sort'] | null; label: string }[];
const STATUS_ITEMS = [
  { value: null, label: 'Select status' },
  ...Object.entries(DiscoverTVStatusLabel).map(([value, label]) => ({ value, label })),
];
const TV_TYPES = Object.entries(DiscoverTVTypeLabel).map(([value, label]) => ({ value, label }));
const RESET_SEARCH = { ...DEFAULT_SERIES_SEARCH, ...DEFAULT_CARD_VIEW };

export const Route = createFileRoute('/(series)/_sidebar')({
  loader: ({ context }) => context.queryClient.prefetchQuery(seriesWatchProvidersQueryOptions),
  component: SeriesLayout,
});

function SeriesLayout() {
  const cardSize = SeriesRoute.useSearch({ select: (search) => search.cardSize });
  return (
    <DiscoveryLayout cardSize={cardSize} sidebar={<SeriesFilters />}>
      <Outlet />
    </DiscoveryLayout>
  );
}

function SeriesFilters() {
  const search = SeriesRoute.useSearch();
  const navigate = useNavigate({ from: '/series' });
  const updateSearch = (patch: Partial<SeriesSearchParams>) => void navigate({ to: '/series', search: patch });

  return (
    <DiscoverySidebar
      to="/series"
      search={search}
      updateSearch={updateSearch}
      sortItems={SORT_ITEMS}
      genreLabels={SERIES_GENRES_MAP}
      providerOptions={seriesWatchProvidersQueryOptions}
      studioLabel="Studios"
      activeFilterCount={countActiveFilters(search, DEFAULT_SERIES_SEARCH)}
      resetSearch={RESET_SEARCH}
      dateRange={
        <DiscoveryDateRange
          label="First Air Date"
          accessiblePrefix="First aired"
          after={search.firstAirDateAfter}
          before={search.firstAirDateBefore}
          onAfterChange={(firstAirDateAfter) => updateSearch({ firstAirDateAfter })}
          onBeforeChange={(firstAirDateBefore) => updateSearch({ firstAirDateBefore })}
        />
      }
      mediaFilters={
        <>
          <LabeledSelect
            key={search.status}
            label="Status"
            items={STATUS_ITEMS}
            value={search.status || null}
            placeholder="Select status"
            onChange={(status) => updateSearch({ status: status ?? DEFAULT_SERIES_SEARCH.status })}
          />
          <MultiCombobox
            label="Types"
            placeholder="Select show types"
            items={TV_TYPES}
            value={search.types.map((value) => ({ value: String(value), label: DiscoverTVTypeLabel[value] }))}
            onValueChange={(options) =>
              updateSearch({ types: options.map(({ value }) => Number(value) as DiscoverTVType) })
            }
          />
        </>
      }
      networks={
        <MultiCombobox
          label="Networks"
          placeholder="Select networks"
          value={search.networks}
          onValueChange={(networks) => updateSearch({ networks })}
          lookup="company"
        />
      }
    />
  );
}
