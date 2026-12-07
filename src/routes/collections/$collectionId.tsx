import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { FilmIcon } from 'lucide-react';
import { DetailBackdrop, DetailHeader, DetailMeta, DetailTitle, GenreBadges } from '@/components/detail-page';
import { SectionTitle } from '@/components/headings';
import { MovieCard } from '@/components/movie-card';
import { PaddedLayout } from '@/components/padded-layout';
import { routeCacheHeaders } from '@/lib/cache';
import { CARD_GRID_SIZE_CLASSES, MOVIE_GENRES_MAP } from '@/lib/constants';
import { compareIsoDates } from '@/lib/date';
import { entityOg, pageHead } from '@/lib/head';
import { cn } from '@/lib/utils';
import { collectionIdQueryOptions } from '@/query-options';
import { collectionIdParams } from '@/schemas';

export const Route = createFileRoute('/collections/$collectionId')({
  params: collectionIdParams,
  ssr: 'data-only',
  loader: async ({ context, params }) => {
    const collection = await context.queryClient.query(collectionIdQueryOptions(params.collectionId));
    return { name: collection.name, overview: collection.overview, backdrop: collection.backdrop_path };
  },
  headers: routeCacheHeaders('entityDetails'),
  head: ({ loaderData }) =>
    pageHead(loaderData?.name, loaderData?.overview, entityOg('collection', loaderData?.backdrop)),
  component: Collection,
});

function Collection() {
  const { collectionId } = Route.useParams();
  const { data: collection } = useSuspenseQuery(collectionIdQueryOptions(collectionId));
  const genres = (collection.parts.at(0)?.genre_ids ?? [])
    .map((id) => ({
      id,
      name: MOVIE_GENRES_MAP[id as keyof typeof MOVIE_GENRES_MAP],
    }))
    .filter((genre): genre is { id: number; name: string } => Boolean(genre.name));

  return (
    <PaddedLayout>
      {collection.backdrop_path && (
        <DetailBackdrop src={collection.backdrop_path} alt={`backdrop for ${collection.name}`} />
      )}

      <DetailHeader
        poster={collection.poster_path}
        posterAlt={`collection poster for ${collection.name}`}
        fallbackIcon={FilmIcon}
        className="max-w-md"
      >
        <DetailTitle title={collection.name} />
        <DetailMeta>
          <div className="tabular-nums">
            {collection.parts.length} {collection.parts.length === 1 ? 'Movie' : 'Movies'}
          </div>
          <GenreBadges to="/movies" genres={genres} />
        </DetailMeta>
        {collection.overview && (
          <p className="mt-4 text-balance text-muted-foreground md:text-left">{collection.overview}</p>
        )}
      </DetailHeader>

      <div className="mt-12">
        <SectionTitle>Movies</SectionTitle>
        <ul className={cn('mt-2 grid auto-rows-min gap-4', CARD_GRID_SIZE_CLASSES.medium)}>
          {[...collection.parts]
            .sort((a, b) => compareIsoDates(a.release_date, b.release_date))
            .map((movie) => (
              <li key={movie.id}>
                <MovieCard movie={movie} />
              </li>
            ))}
        </ul>
      </div>
    </PaddedLayout>
  );
}
