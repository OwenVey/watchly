import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { createFileRoute, retainSearchParams, stripSearchParams } from '@tanstack/react-router';
import { DiscoveryEmptyState } from '@/components/discovery-empty-state';
import { DiscoveryResults } from '@/components/discovery-results';
import { DiscoveryGridPending } from '@/components/route-pending';
import { SeriesCard } from '@/components/series-card';
import { routeCacheHeaders } from '@/lib/cache';
import { DEFAULT_CARD_VIEW, DEFAULT_SERIES_SEARCH, SERIES_FILTER_DEFAULTS } from '@/lib/constants';
import { ogCard, pageHead } from '@/lib/head';
import { DISCOVERY_POSTER_SIZES } from '@/lib/poster-sizes';
import { seriesQueryOptions } from '@/query-options';
import { SeriesSearchSchema, omitCardView } from '@/schemas';

export const Route = createFileRoute('/(series)/_sidebar/series')({
  validateSearch: SeriesSearchSchema,
  search: {
    middlewares: [
      retainSearchParams([
        ...(Object.keys(DEFAULT_SERIES_SEARCH) as Array<keyof typeof DEFAULT_SERIES_SEARCH>),
        ...(Object.keys(DEFAULT_CARD_VIEW) as Array<keyof typeof DEFAULT_CARD_VIEW>),
      ]),
      stripSearchParams({ ...DEFAULT_SERIES_SEARCH, ...DEFAULT_CARD_VIEW }),
    ],
  },
  loaderDeps: ({ search }) => omitCardView(search),
  loader: ({ context, deps }) => context.queryClient.infiniteQuery(seriesQueryOptions(deps)),
  headers: routeCacheHeaders('discovery'),
  head: () => pageHead('Series', 'Discover and filter TV series on Watchly.', { ogImage: ogCard('series') }),
  pendingMs: 200,
  pendingMinMs: 150,
  pendingComponent: DiscoveryGridPending,
  component: SeriesCards,
});

function SeriesCards() {
  const deps = Route.useLoaderDeps();
  const { cardSize, showNames, showRatings, showYears } = Route.useSearch();
  const sizes = DISCOVERY_POSTER_SIZES[cardSize];

  const resultsQuery = useSuspenseInfiniteQuery(seriesQueryOptions(deps));

  return (
    <DiscoveryResults
      query={resultsQuery}
      emptyMessage={<DiscoveryEmptyState to="/series" noun="shows" resetSearch={SERIES_FILTER_DEFAULTS} />}
      renderCard={(series, eager) => (
        <SeriesCard
          series={series}
          sizes={sizes}
          eager={eager}
          showName={showNames}
          showRating={showRatings}
          showYear={showYears}
        />
      )}
    />
  );
}
