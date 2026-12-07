import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { DetailGrid } from '@/components/detail-grid';
import { MovieCard } from '@/components/movie-card';
import { GridPending } from '@/components/route-pending';
import { routeCacheHeaders } from '@/lib/cache';
import { entityOg, pageHead } from '@/lib/head';
import { movieIdQueryOptions } from '@/query-options';
import { movieIdParams } from '@/schemas';

export const Route = createFileRoute('/(movies)/movies_/$movieId_/recommendations')({
  params: movieIdParams,
  ssr: 'data-only',
  loader: async ({ context, params }) => {
    const movie = await context.queryClient.query(movieIdQueryOptions(params.movieId));
    return { title: movie.title, backdrop: movie.backdrop_path };
  },
  headers: routeCacheHeaders('entityDetails'),
  head: ({ loaderData }) =>
    pageHead(
      loaderData ? `${loaderData.title} Recommendations` : 'Recommendations',
      undefined,
      entityOg('movie', loaderData?.backdrop),
    ),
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
