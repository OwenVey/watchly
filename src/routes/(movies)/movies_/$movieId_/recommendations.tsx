import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import * as v from 'valibot';
import { DetailGrid } from '@/components/detail-grid';
import { MovieCard } from '@/components/movie-card';
import { GridPending } from '@/components/route-pending';
import { routeCacheHeaders } from '@/lib/cache';
import { movieIdQueryOptions } from '@/query-options';
import { MovieIdParamsSchema } from '@/schemas';

export const Route = createFileRoute('/(movies)/movies_/$movieId_/recommendations')({
  params: {
    parse: (params) => v.parse(MovieIdParamsSchema, params),
    stringify: (params) => ({ movieId: params.movieId.toString() }),
  },

  loader: ({ context, params }) => context.queryClient.ensureQueryData(movieIdQueryOptions(params.movieId)),
  headers: routeCacheHeaders('entityDetails'),
  pendingMs: 0,
  pendingComponent: GridPending,
  component: Recommendations,
});

function Recommendations() {
  const { movieId } = Route.useParams();
  const { data: movie } = useSuspenseQuery(movieIdQueryOptions(movieId));

  return (
    <DetailGrid title="Recommendations" subtitle={movie.title}>
      {movie.recommendations.results.map((movie) => (
        <MovieCard key={movie.id} movie={movie} />
      ))}
    </DetailGrid>
  );
}
