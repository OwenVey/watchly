import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { DetailGrid } from '@/components/detail-grid';
import { GridPending } from '@/components/route-pending';
import { SeriesCard } from '@/components/series-card';
import { routeCacheHeaders } from '@/lib/cache';
import { entityOg, pageHead } from '@/lib/head';
import { seriesIdQueryOptions } from '@/query-options';
import { seriesIdParams } from '@/schemas';

export const Route = createFileRoute('/(series)/series_/$seriesId_/similar')({
  params: seriesIdParams,
  ssr: 'data-only',
  loader: async ({ context, params }) => {
    const series = await context.queryClient.query(seriesIdQueryOptions(params.seriesId));
    return { name: series.name, backdrop: series.backdrop_path };
  },
  headers: routeCacheHeaders('entityDetails'),
  head: ({ loaderData }) =>
    pageHead(
      loaderData ? `Similar to ${loaderData.name}` : 'Similar Titles',
      undefined,
      entityOg('series', loaderData?.backdrop),
    ),
  pendingMs: 0,
  pendingComponent: GridPending,
  component: Similar,
});
function Similar() {
  const { seriesId } = Route.useParams();
  const { data: series } = useSuspenseQuery(seriesIdQueryOptions(seriesId));

  return (
    <DetailGrid title="Similar Titles" subtitle={series.name}>
      {series.similar.results.map((s) => (
        <SeriesCard key={s.id} series={s} />
      ))}
    </DetailGrid>
  );
}
