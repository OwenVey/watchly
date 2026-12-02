import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import * as v from 'valibot';
import { DetailGrid } from '@/components/detail-grid';
import { PersonCard } from '@/components/person-card';
import { GridPending } from '@/components/route-pending';
import { routeCacheHeaders } from '@/lib/cache';
import { movieCreditsQueryOptions } from '@/query-options';
import { MovieIdParamsSchema } from '@/schemas';

export const Route = createFileRoute('/(movies)/movies_/$movieId_/cast')({
  params: {
    parse: (params) => v.parse(MovieIdParamsSchema, params),
    stringify: (params) => ({ movieId: params.movieId.toString() }),
  },

  loader: ({ context, params }) => context.queryClient.ensureQueryData(movieCreditsQueryOptions(params.movieId)),
  headers: routeCacheHeaders('entityDetails'),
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
