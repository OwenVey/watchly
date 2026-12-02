import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { createFileRoute, retainSearchParams, stripSearchParams } from '@tanstack/react-router';
import { DiscoveryResults } from '@/components/discovery-results';
import { MovieCard } from '@/components/movie-card';
import { DiscoveryGridPending } from '@/components/route-pending';
import { routeCacheHeaders } from '@/lib/cache';
import { DEFAULT_CARD_VIEW, DEFAULT_MOVIE_SEARCH } from '@/lib/constants';
import { movieQueryOptions } from '@/query-options';
import { MovieSearchSchema } from '@/schemas';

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
  loaderDeps: ({
    search: { cardSize: _cardSize, showNames: _showNames, showRatings: _showRatings, showYears: _showYears, ...params },
  }) => params,
  loader: ({ context, deps }) => context.queryClient.ensureInfiniteQueryData(movieQueryOptions(deps)),
  headers: routeCacheHeaders('discovery'),
  pendingMs: 0,
  pendingComponent: DiscoveryGridPending,
  component: MovieCards,
});

function MovieCards() {
  const deps = Route.useLoaderDeps();
  const { showNames, showRatings, showYears } = Route.useSearch();

  const resultsQuery = useSuspenseInfiniteQuery(movieQueryOptions(deps));

  return (
    <DiscoveryResults
      query={resultsQuery}
      renderCard={(movie, eager) => (
        <MovieCard movie={movie} eager={eager} showName={showNames} showRating={showRatings} showYear={showYears} />
      )}
    />
  );
}
