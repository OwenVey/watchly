import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { DetailGrid } from '@/components/detail-grid';
import { PersonCard } from '@/components/person-card';
import { GridPending } from '@/components/route-pending';
import { routeCacheHeaders } from '@/lib/cache';
import { entityOg, pageHead } from '@/lib/head';
import { seriesCreditsQueryOptions } from '@/query-options';
import { seriesIdParams } from '@/schemas';

export const Route = createFileRoute('/(series)/series_/$seriesId_/cast')({
  params: seriesIdParams,
  ssr: 'data-only',
  loader: async ({ context, params }) => {
    const series = await context.queryClient.query(seriesCreditsQueryOptions(params.seriesId));
    return { name: series.name, backdrop: series.backdrop_path };
  },
  headers: routeCacheHeaders('entityDetails'),
  head: ({ loaderData }) =>
    pageHead(loaderData ? `${loaderData.name} Cast` : 'Cast', undefined, entityOg('series', loaderData?.backdrop)),
  pendingMs: 0,
  pendingComponent: GridPending,
  component: Cast,
});

function Cast() {
  const { seriesId } = Route.useParams();
  const { data: series } = useSuspenseQuery(seriesCreditsQueryOptions(seriesId));

  return (
    <DetailGrid title="Cast" subtitle={series.name}>
      {series.credits.cast.map((person) => (
        <PersonCard key={person.credit_id} person={person} title={person.character} />
      ))}
    </DetailGrid>
  );
}
