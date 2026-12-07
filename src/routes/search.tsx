import { useInfiniteQuery, useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { createFileRoute, stripSearchParams } from '@tanstack/react-router';
import { CardCarousel, CAROUSEL_POSTER_SIZES } from '@/components/card-carousel';
import { DiscoveryResults } from '@/components/discovery-results';
import { PageHeader } from '@/components/headings';
import { MixedMediaCard } from '@/components/mixed-media-card';
import { FullPageGridPending } from '@/components/route-pending';
import { SearchEmptyState, TRENDING_PREVIEW_TITLE, TrendingPreviewPending } from '@/components/search-empty-state';
import { CarouselItem } from '@/components/ui/carousel';
import { routeCacheHeaders } from '@/lib/cache';
import { CARD_GRID_SIZE_CLASSES, MAX_CAROUSEL_ITEMS } from '@/lib/constants';
import { ogCard, pageHead } from '@/lib/head';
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
  ssr: false,
  loaderDeps: ({ search: { query } }) => ({ query }),
  loader: async ({ context, deps }) => {
    if (deps.query.length > 0) {
      await context.queryClient.infiniteQuery(searchQueryOptions(deps.query));
      return;
    }

    // The trending preview is optional, so prefetchInfiniteQuery swallows errors instead of failing the page.
    const prefetch = context.queryClient.prefetchInfiniteQuery(trendingQueryOptions(TRENDING_PREVIEW));
    // Resolve on the server so the cached HTML includes the preview.
    if (typeof window === 'undefined') await prefetch;
  },
  headers: routeCacheHeaders('discovery'),
  head: ({ match }) =>
    pageHead(
      match.search.query ? `Search: ${match.search.query}` : 'Search',
      'Search movies, TV series, and people on Watchly.',
      { ogImage: ogCard('search') },
    ),
  pendingMs: 0,
  pendingComponent: () => <FullPageGridPending title={PAGE_TITLE} />,
  component: Search,
});

function Search() {
  const { query } = Route.useSearch();

  if (query.length > 0) return <SearchResults query={query} />;

  return <SearchEmptyState trending={<TrendingPreview />} />;
}

function TrendingPreview() {
  const { data, isPending } = useInfiniteQuery(trendingQueryOptions(TRENDING_PREVIEW));
  if (isPending) return <TrendingPreviewPending />;
  if (!data) return null;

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
