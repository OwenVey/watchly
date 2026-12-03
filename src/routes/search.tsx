import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { createFileRoute, stripSearchParams } from '@tanstack/react-router';
import { DiscoveryResults } from '@/components/discovery-results';
import { MixedMediaCard } from '@/components/mixed-media-card';
import { FullPageGridPending } from '@/components/route-pending';
import { routeCacheHeaders } from '@/lib/cache';
import { CARD_GRID_SIZE_CLASSES } from '@/lib/constants';
import { pageHead } from '@/lib/head';
import { getGridPosterSizes } from '@/lib/poster-sizes';
import { SearchParamsSchema } from '@/lib/search-query';
import { getTmdbMediaKey } from '@/lib/tmdb-pagination';
import { cn } from '@/lib/utils';
import { searchQueryOptions } from '@/query-options';

const SEARCH_POSTER_SIZES = getGridPosterSizes('medium');

export const Route = createFileRoute('/search')({
  validateSearch: SearchParamsSchema,
  search: {
    middlewares: [stripSearchParams({ query: '' })],
  },
  loaderDeps: ({ search: { query } }) => ({ query }),
  loader: ({ context, deps }) => context.queryClient.infiniteQuery(searchQueryOptions(deps.query)),
  headers: routeCacheHeaders('discovery'),
  head: ({ match }) => pageHead(match.search.query ? `Search: ${match.search.query}` : 'Search'),
  pendingMs: 0,
  pendingComponent: () => <FullPageGridPending title="Search Results" />,
  component: Search,
});

function Search() {
  const { query } = Route.useSearch();

  const resultsQuery = useSuspenseInfiniteQuery(searchQueryOptions(query));

  if (query.length === 0) {
    return <div className="mt-48 grid w-full place-items-center text-muted-foreground">Search in the input above</div>;
  }

  return (
    <div className="w-full">
      <h1 className="mt-4 px-4 text-2xl font-semibold text-foreground">Search Results</h1>
      <ul className={cn('grid auto-rows-min gap-4 p-4', CARD_GRID_SIZE_CLASSES.medium)}>
        <DiscoveryResults
          query={resultsQuery}
          getKey={getTmdbMediaKey}
          emptyMessage={
            <span className="max-w-full px-4 text-center wrap-anywhere">No results for &ldquo;{query}&rdquo;</span>
          }
          // Search loads one page per request, so it waits for an explicit "Load More".
          autoLoad={false}
          renderCard={(result, eager) => (
            <MixedMediaCard media={result} eager={eager} sizes={SEARCH_POSTER_SIZES} showBadge />
          )}
        />
      </ul>
    </div>
  );
}
