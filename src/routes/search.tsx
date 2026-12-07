import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { Await, createFileRoute, stripSearchParams } from '@tanstack/react-router';
import { CardCarousel, CAROUSEL_POSTER_SIZES } from '@/components/card-carousel';
import { DiscoveryResults } from '@/components/discovery-results';
import { PageHeader } from '@/components/headings';
import { MixedMediaCard } from '@/components/mixed-media-card';
import { FullPageGridPending } from '@/components/route-pending';
import { SearchEmptyState, TRENDING_PREVIEW_TITLE, TrendingPreviewPending } from '@/components/search-empty-state';
import { CarouselItem } from '@/components/ui/carousel';
import { routeCacheHeaders } from '@/lib/cache';
import { CARD_GRID_SIZE_CLASSES, MAX_CAROUSEL_ITEMS } from '@/lib/constants';
import { pageHead } from '@/lib/head';
import { SearchParamsSchema } from '@/lib/search-query';
import { getTmdbMediaKey } from '@/lib/tmdb-pagination';
import { cn } from '@/lib/utils';
import { searchQueryOptions, trendingQueryOptions } from '@/query-options';

/** Shared by the pending and loaded states so the heading doesn't change once results arrive. */
const PAGE_TITLE = 'Search Results';

/** Trending feed previewed on the empty search page; matches the `/trending` defaults its "View all" link opens. */
const TRENDING_PREVIEW = { media: 'all', timeWindow: 'day' } as const;

export const Route = createFileRoute('/search')({
  validateSearch: SearchParamsSchema,
  search: {
    middlewares: [stripSearchParams({ query: '' })],
  },
  loaderDeps: ({ search: { query } }) => ({ query }),
  loader: async ({ context, deps }) => {
    if (deps.query.length > 0) {
      await context.queryClient.infiniteQuery(searchQueryOptions(deps.query));
      return { trendingReady: undefined };
    }

    // The trending preview is optional, so a failure hides it instead of failing the page.
    const trendingReady = context.queryClient
      .infiniteQuery(trendingQueryOptions(TRENDING_PREVIEW))
      .then(() => true)
      .catch(() => false);
    // Resolve on the server so the cached HTML includes the preview.
    if (typeof window === 'undefined') await trendingReady;
    return { trendingReady };
  },
  headers: routeCacheHeaders('discovery'),
  head: ({ match }) =>
    pageHead(
      match.search.query ? `Search: ${match.search.query}` : 'Search',
      'Search movies, TV series, and people on Watchly.',
    ),
  pendingMs: 0,
  pendingComponent: SearchPending,
  component: Search,
});

function SearchPending() {
  const { query } = Route.useSearch();
  if (query.length === 0) return <SearchEmptyState trending={<TrendingPreviewPending />} />;
  return <FullPageGridPending title={PAGE_TITLE} />;
}

function Search() {
  const { query } = Route.useSearch();
  const { trendingReady } = Route.useLoaderData();

  if (query.length > 0) return <SearchResults query={query} />;

  return (
    <SearchEmptyState
      trending={
        trendingReady && (
          <Await promise={trendingReady} fallback={<TrendingPreviewPending />}>
            {(ready) => (ready ? <TrendingPreview /> : null)}
          </Await>
        )
      }
    />
  );
}

function TrendingPreview() {
  // The loader only renders this once the feed is cached, so it never suspends or throws here.
  const { data } = useSuspenseInfiniteQuery(trendingQueryOptions(TRENDING_PREVIEW));
  const results = data.pages.flatMap((page) => page.results).slice(0, MAX_CAROUSEL_ITEMS);
  if (results.length === 0) return null;

  return (
    <CardCarousel title={TRENDING_PREVIEW_TITLE} link="/trending">
      {results.map((result) => (
        <CarouselItem key={getTmdbMediaKey(result)}>
          <MixedMediaCard media={result} sizes={CAROUSEL_POSTER_SIZES} showBadge />
        </CarouselItem>
      ))}
    </CardCarousel>
  );
}

function SearchResults({ query }: { query: string }) {
  const resultsQuery = useSuspenseInfiniteQuery(searchQueryOptions(query));

  return (
    <div className="w-full">
      <PageHeader className="mx-4 mt-4" title={PAGE_TITLE} />
      <ul className={cn('grid auto-rows-min gap-4 p-4', CARD_GRID_SIZE_CLASSES.medium)}>
        <DiscoveryResults
          query={resultsQuery}
          getKey={getTmdbMediaKey}
          emptyMessage={
            <span className="max-w-full px-4 text-center wrap-anywhere">No results for &ldquo;{query}&rdquo;</span>
          }
          // Search loads one page per request, so it waits for an explicit "Load More".
          autoLoad={false}
          renderCard={(result, eager) => <MixedMediaCard media={result} eager={eager} showBadge />}
        />
      </ul>
    </div>
  );
}
