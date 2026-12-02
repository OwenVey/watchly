import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { createFileRoute, stripSearchParams } from '@tanstack/react-router';
import React from 'react';
import { LoadMore } from '@/components/load-more';
import { MixedMediaCard } from '@/components/mixed-media-card';
import { FullPageGridPending } from '@/components/route-pending';
import { routeCacheHeaders } from '@/lib/cache';
import { CARD_GRID_SIZE_CLASSES, EAGER_LIST_ITEMS } from '@/lib/constants';
import { SearchParamsSchema } from '@/lib/search-query';
import { getTmdbMediaKey } from '@/lib/tmdb-pagination';
import { cn } from '@/lib/utils';
import { searchQueryOptions } from '@/query-options';

export const Route = createFileRoute('/search')({
  validateSearch: SearchParamsSchema,
  search: {
    middlewares: [stripSearchParams({ query: '' })],
  },
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureInfiniteQueryData(searchQueryOptions(deps.query)),
  headers: routeCacheHeaders('discovery'),
  pendingMs: 0,
  pendingComponent: () => <FullPageGridPending title="Search Results" />,
  component: Search,
});

function Search() {
  const { query } = Route.useSearch();

  const resultsQuery = useSuspenseInfiniteQuery(searchQueryOptions(query));
  const { data } = resultsQuery;

  if (query.length === 0) {
    return <div className="mt-48 grid w-full place-items-center text-muted-foreground">Search in the input above</div>;
  }

  if (data.pages[0]?.totalResults === 0) {
    return (
      <div className="mt-48 grid w-full place-items-center text-muted-foreground">
        No results for &quot;{query}&quot;
      </div>
    );
  }

  return (
    <div className="w-full">
      <h1 className="mt-4 px-4 text-2xl font-semibold text-foreground">Search Results</h1>
      <ul className={cn('grid auto-rows-min gap-4 p-4', CARD_GRID_SIZE_CLASSES.medium)}>
        {data.pages.map(({ page, results }, pageIndex) => (
          <React.Fragment key={page}>
            {results.map((result, index) => {
              const eager = pageIndex === 0 && index < EAGER_LIST_ITEMS;
              return (
                <li key={getTmdbMediaKey(result)}>
                  <MixedMediaCard media={result} eager={eager} showBadge />
                </li>
              );
            })}
          </React.Fragment>
        ))}
      </ul>
      <LoadMore query={resultsQuery} />
    </div>
  );
}
