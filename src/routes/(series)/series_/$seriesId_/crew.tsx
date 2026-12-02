import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import * as v from 'valibot';
import { DetailGrid } from '@/components/detail-grid';
import { PersonCard } from '@/components/person-card';
import { GridPending } from '@/components/route-pending';
import { routeCacheHeaders } from '@/lib/cache';
import { seriesCreditsQueryOptions } from '@/query-options';
import { SeriesIdParamsSchema } from '@/schemas';

export const Route = createFileRoute('/(series)/series_/$seriesId_/crew')({
  params: {
    parse: (params) => v.parse(SeriesIdParamsSchema, params),
    stringify: (params) => ({ seriesId: params.seriesId.toString() }),
  },

  loader: ({ context, params }) => context.queryClient.ensureQueryData(seriesCreditsQueryOptions(params.seriesId)),
  headers: routeCacheHeaders('entityDetails'),
  pendingMs: 0,
  pendingComponent: GridPending,
  component: Crew,
});

function Crew() {
  const { seriesId } = Route.useParams();
  const { data: series } = useSuspenseQuery(seriesCreditsQueryOptions(seriesId));

  return (
    <DetailGrid title="Crew" subtitle={series.name}>
      {series.credits.crew.map((person) => (
        <PersonCard key={person.credit_id} person={person} title={person.job} />
      ))}
    </DetailGrid>
  );
}
