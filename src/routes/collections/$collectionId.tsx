import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { FilmIcon } from 'lucide-react';
import { DetailBackdrop, DetailHeader, DetailMeta, GenreBadges } from '@/components/detail-page';
import { MovieCard } from '@/components/movie-card';
import { PaddedLayout } from '@/components/padded-layout';
import { routeCacheHeaders } from '@/lib/cache';
import { CARD_GRID_SIZE_CLASSES, MOVIE_GENRES_MAP } from '@/lib/constants';
import { compareIsoDates } from '@/lib/date';
import { pageHead } from '@/lib/head';
import { cn } from '@/lib/utils';
import { collectionIdQueryOptions } from '@/query-options';
import { collectionIdParams } from '@/schemas';

export const Route = createFileRoute('/collections/$collectionId')({
  params: collectionIdParams,
  loader: async ({ context, params }) => {
    const collection = await context.queryClient.query(collectionIdQueryOptions(params.collectionId));
    return { name: collection.name, overview: collection.overview };
  },
  headers: routeCacheHeaders('entityDetails'),
  head: ({ loaderData }) => pageHead(loaderData?.name, loaderData?.overview),
  component: Collection,
});

function Collection() {
  const { collectionId } = Route.useParams();
  const { data: collection } = useSuspenseQuery(collectionIdQueryOptions(collectionId));
  const genres = (collection.parts.at(0)?.genre_ids ?? []).map((id) => ({
    id,
    name: MOVIE_GENRES_MAP[id as keyof typeof MOVIE_GENRES_MAP],
  }));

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
        <h1 className="text-center text-3xl font-bold text-foreground md:text-left">{collection.name}</h1>
        <DetailMeta>
          <div>{collection.parts.length} Movies</div>
          <GenreBadges to="/movies" genres={genres} />
        </DetailMeta>
        <p className="mt-4 text-balance text-muted-foreground md:text-left">{collection.overview}</p>
      </DetailHeader>

      <div className="mt-12">
        <h2 className="text-2xl font-semibold text-foreground">Movies</h2>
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
