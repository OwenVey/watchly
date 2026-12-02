import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { createFileRoute, retainSearchParams, stripSearchParams } from '@tanstack/react-router';
import { DiscoveryResults } from '@/components/discovery-results';
import { DiscoveryGridPending } from '@/components/route-pending';
import { SeriesCard } from '@/components/series-card';
import { routeCacheHeaders } from '@/lib/cache';
import { DEFAULT_CARD_VIEW, DEFAULT_SERIES_SEARCH } from '@/lib/constants';
import { seriesQueryOptions } from '@/query-options';
import { SeriesSearchSchema } from '@/schemas';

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

  loaderDeps: ({
    search: { cardSize: _cardSize, showNames: _showNames, showRatings: _showRatings, showYears: _showYears, ...params },
  }) => params,
  loader: ({ context, deps }) => context.queryClient.ensureInfiniteQueryData(seriesQueryOptions(deps)),
  headers: routeCacheHeaders('discovery'),
  pendingMs: 0,
  pendingComponent: DiscoveryGridPending,
  component: SeriesCards,
});

function SeriesCards() {
  const deps = Route.useLoaderDeps();
  const { showNames, showRatings, showYears } = Route.useSearch();

  const resultsQuery = useSuspenseInfiniteQuery(seriesQueryOptions(deps));

  return (
    <DiscoveryResults
      query={resultsQuery}
      renderCard={(series, eager) => (
        <SeriesCard series={series} eager={eager} showName={showNames} showRating={showRatings} showYear={showYears} />
      )}
    />
  );
}
