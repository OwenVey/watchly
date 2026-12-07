import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { DetailGrid } from '@/components/detail-grid';
import { PersonCard } from '@/components/person-card';
import { GridPending } from '@/components/route-pending';
import { routeCacheHeaders } from '@/lib/cache';
import { entityOg, pageHead } from '@/lib/head';
import { movieCreditsQueryOptions } from '@/query-options';
import { movieIdParams } from '@/schemas';

export const Route = createFileRoute('/(movies)/movies_/$movieId_/cast')({
  params: movieIdParams,
  ssr: 'data-only',
  loader: async ({ context, params }) => {
    const movie = await context.queryClient.query(movieCreditsQueryOptions(params.movieId));
    return { title: movie.title, backdrop: movie.backdrop_path };
  },
  headers: routeCacheHeaders('entityDetails'),
  head: ({ loaderData }) =>
    pageHead(loaderData ? `${loaderData.title} Cast` : 'Cast', undefined, entityOg('movie', loaderData?.backdrop)),
  pendingMs: 0,
  pendingComponent: GridPending,
  component: Cast,
});

function Cast() {
  const { movieId } = Route.useParams();
  const { data: movie } = useSuspenseQuery(movieCreditsQueryOptions(movieId));

  return (
    <DetailGrid title="Cast" subtitle={movie.title}>
      {movie.credits.cast.map((person) => (
        <PersonCard key={person.credit_id} person={person} title={person.character} />
      ))}
    </DetailGrid>
  );
}
