import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { createFileRoute, retainSearchParams, stripSearchParams } from '@tanstack/react-router';
import { DiscoveryEmptyState } from '@/components/discovery-empty-state';
import { DiscoveryResults } from '@/components/discovery-results';
import { MovieCard } from '@/components/movie-card';
import { DiscoveryGridPending } from '@/components/route-pending';
import { routeCacheHeaders } from '@/lib/cache';
import { DEFAULT_CARD_VIEW, DEFAULT_MOVIE_SEARCH, MOVIE_FILTER_DEFAULTS } from '@/lib/constants';
import { ogCard, pageHead } from '@/lib/head';
import { DISCOVERY_POSTER_SIZES } from '@/lib/poster-sizes';
import { movieQueryOptions } from '@/query-options';
import { MovieSearchSchema, omitCardView } from '@/schemas';

export const Route = createFileRoute('/(movies)/_sidebar/movies')({
  validateSearch: MovieSearchSchema,
  search: {
    middlewares: [
      retainSearchParams([
        ...(Object.keys(DEFAULT_MOVIE_SEARCH) as Array<keyof typeof DEFAULT_MOVIE_SEARCH>),
        ...(Object.keys(DEFAULT_CARD_VIEW) as Array<keyof typeof DEFAULT_CARD_VIEW>),
      ]),
      stripSearchParams({ ...DEFAULT_MOVIE_SEARCH, ...DEFAULT_CARD_VIEW }),
    ],
  },
  loaderDeps: ({ search }) => omitCardView(search),
  loader: ({ context, deps }) => context.queryClient.infiniteQuery(movieQueryOptions(deps)),
  headers: routeCacheHeaders('discovery'),
  head: () => pageHead('Movies', 'Discover and filter movies on Watchly.', { ogImage: ogCard('movies') }),
  pendingMs: 200,
  pendingMinMs: 150,
  pendingComponent: DiscoveryGridPending,
  component: MovieCards,
});

function MovieCards() {
  const deps = Route.useLoaderDeps();
  const { cardSize, showNames, showRatings, showYears } = Route.useSearch();
  const sizes = DISCOVERY_POSTER_SIZES[cardSize];

  const resultsQuery = useSuspenseInfiniteQuery(movieQueryOptions(deps));

  return (
    <DiscoveryResults
      query={resultsQuery}
      emptyMessage={<DiscoveryEmptyState to="/movies" noun="movies" resetSearch={MOVIE_FILTER_DEFAULTS} />}
      renderCard={(movie, eager) => (
        <MovieCard
          movie={movie}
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
