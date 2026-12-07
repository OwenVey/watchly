import { MovieReleaseTypeLabel, type LanguageISO6391, type MovieReleaseType } from '@lorenzopant/tmdb';
import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useToggle } from '@uidotdev/usehooks';
import {
  ClapperboardIcon,
  ClockIcon,
  CloudIcon,
  Disc3Icon,
  FilmIcon,
  TicketIcon,
  TicketSlashIcon,
  TvIcon,
  type LucideIcon,
} from 'lucide-react';
import { Fragment } from 'react';
import {
  CertificationBadge,
  DetailBackdrop,
  DetailCredits,
  DetailFacts,
  DetailHeader,
  DetailKeyPeople,
  DetailKeywords,
  DetailMeta,
  DetailMetaItem,
  DetailOverview,
  DetailRelatedTitles,
  DetailTitle,
  DetailWatchAvailability,
  FilterLink,
  FilterLinkList,
  GenreBadges,
  TrailerButton,
  ViewCastLink,
} from '@/components/detail-page';
import { MovieCard } from '@/components/movie-card';
import { PaddedLayout } from '@/components/padded-layout';
import { RatingsBar } from '@/components/ratings-bar';
import { ShowMoreButton } from '@/components/show-more-button';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { routeCacheHeaders } from '@/lib/cache';
import { LANGUAGES_MAP } from '@/lib/constants';
import { compareIsoDates, formatCalendarDate } from '@/lib/date';
import { buildExternalLinks } from '@/lib/external-links';
import { pageHead } from '@/lib/head';
import { cn, formatCurrency, formatMinutesToHHMM } from '@/lib/utils';
import { movieIdQueryOptions, omdbQueryOptions } from '@/query-options';
import { Route as CollectionIdRoute } from '@/routes/collections/$collectionId';
import { movieIdParams } from '@/schemas';

const RELEASE_DATE_PREVIEW_COUNT = 3;

const RELEASE_TYPE_ICON_MAP = {
  1: ClapperboardIcon,
  2: TicketSlashIcon,
  3: TicketIcon,
  4: CloudIcon,
  5: Disc3Icon,
  6: TvIcon,
} satisfies Record<MovieReleaseType, LucideIcon>;

export const Route = createFileRoute('/(movies)/movies_/$movieId')({
  params: movieIdParams,
  ssr: false,
  loader: async ({ context, params }) => {
    const movie = await context.queryClient.query(movieIdQueryOptions(params.movieId));
    if (movie.imdb_id) {
      // Not awaited: the ratings row suspends on this query and is streamed in when it resolves.
      void context.queryClient.query(omdbQueryOptions(movie.imdb_id)).catch(() => undefined);
    }
    return { title: movie.title, overview: movie.overview };
  },
  headers: routeCacheHeaders('entityDetails'),
  head: ({ loaderData, params }) =>
    pageHead(loaderData?.title, loaderData?.overview, {
      ogImage: `/og/movie/${params.movieId}`,
      ogType: 'video.movie',
    }),
  component: Movie,
});

type ReleaseDate = { type: number; release_date: string };

function ReleaseDates({ releaseDates }: { releaseDates: ReleaseDate[] }) {
  const [showAll, toggleShowAll] = useToggle(false);
  const sortedDates = [...releaseDates].sort((a, b) => compareIsoDates(a.release_date, b.release_date));
  const visibleDates = showAll ? sortedDates : sortedDates.slice(0, RELEASE_DATE_PREVIEW_COUNT);

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="grid grid-cols-[max-content_max-content] items-center justify-items-end gap-x-2">
        {visibleDates.map(({ type, release_date }) => {
          const ReleaseTypeIcon = RELEASE_TYPE_ICON_MAP[type as MovieReleaseType];
          return (
            <Fragment key={`${type}-${release_date}`}>
              <Tooltip>
                <TooltipTrigger render={<ReleaseTypeIcon className="size-4" />} />
                <TooltipContent side="left" sideOffset={8}>
                  {MovieReleaseTypeLabel[type as MovieReleaseType]}
                </TooltipContent>
              </Tooltip>
              {formatCalendarDate(release_date)}
            </Fragment>
          );
        })}
      </div>
      {releaseDates.length > RELEASE_DATE_PREVIEW_COUNT && (
        <ShowMoreButton onClick={() => toggleShowAll()} showAll={showAll} />
      )}
    </div>
  );
}

function Movie() {
  const { movieId } = Route.useParams();
  const { data: movie } = useSuspenseQuery(movieIdQueryOptions(movieId));

  const certification = movie.us_release_dates
    .map(({ certification }) => certification)
    .filter(Boolean)
    .pop();
  const language = movie.original_language as LanguageISO6391;

  const facts = [
    { label: 'Status', value: movie.status },
    {
      label: 'Release Dates',
      value: movie.us_release_dates.length > 0 && <ReleaseDates releaseDates={movie.us_release_dates} />,
    },
    { label: 'Revenue', value: movie.revenue > 0 && formatCurrency(movie.revenue) },
    { label: 'Budget', value: movie.budget > 0 && formatCurrency(movie.budget) },
    {
      label: 'Original Language',
      value: language && (
        <FilterLink to="/movies" search={{ originalLanguage: language }}>
          {LANGUAGES_MAP[language] ?? language}
        </FilterLink>
      ),
    },
    { label: 'Production Country', value: movie.production_countries.at(0)?.name },
    {
      label: movie.production_companies.length > 1 ? 'Studios' : 'Studio',
      value: movie.production_companies.length > 0 && (
        <FilterLinkList to="/movies" items={movie.production_companies} param="studios" />
      ),
    },
  ];

  return (
    <PaddedLayout>
      {movie.backdrop_path && <DetailBackdrop src={movie.backdrop_path} alt={`backdrop for ${movie.title}`} />}

      <div className="grid grid-cols-1 gap-y-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-10">
        <DetailHeader
          poster={movie.poster_path}
          posterAlt={`movie poster for ${movie.title}`}
          fallbackIcon={FilmIcon}
          transitionName={`movie-poster-${movie.id}`}
          posterAccessory={<TrailerButton trailer={movie.trailer} />}
        >
          <DetailTitle title={movie.title} date={movie.release_date} />
          <DetailMeta>
            {certification && <CertificationBadge>{certification}</CertificationBadge>}
            {movie.runtime != null && movie.runtime > 0 && (
              <DetailMetaItem icon={ClockIcon} tooltip="Runtime">
                {formatMinutesToHHMM(movie.runtime)}
              </DetailMetaItem>
            )}
            <GenreBadges to="/movies" genres={movie.genres} />
          </DetailMeta>
          {movie.tagline && (
            <p className="mt-4 text-center text-muted-foreground italic md:text-left">&quot;{movie.tagline}&quot;</p>
          )}
          {movie.overview && <DetailOverview>{movie.overview}</DetailOverview>}
          <DetailKeyPeople
            rows={[
              { label: movie.directors.length > 1 ? 'Directors' : 'Director', people: movie.directors },
              { label: movie.writers.length > 1 ? 'Writers' : 'Writer', people: movie.writers },
            ]}
          />
          <ViewCastLink hasCast={movie.credits.cast.length > 0} />
          <DetailKeywords key={movie.id} to="/movies" keywords={movie.keywords.keywords} />
        </DetailHeader>

        <aside aria-label="Movie details" className="flex min-w-0 flex-col gap-2">
          {movie.belongs_to_collection && (
            <Card className="relative flex items-center justify-between gap-3 overflow-hidden px-4 py-3">
              {movie.belongs_to_collection.backdrop_path && (
                <img
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 -z-10 size-full object-cover opacity-20"
                  src={movie.belongs_to_collection.backdrop_path}
                  alt={`backdrop for ${movie.title}`}
                />
              )}
              <div className="min-w-0 flex-1 font-medium text-pretty wrap-anywhere text-foreground">
                {movie.belongs_to_collection.name}
              </div>
              <Link
                to={CollectionIdRoute.fullPath}
                params={{ collectionId: movie.belongs_to_collection.id }}
                className={cn('shrink-0', buttonVariants({ variant: 'link', size: 'sm' }))}
              >
                View collection
              </Link>
            </Card>
          )}
          <DetailWatchAvailability availability={movie.watchAvailability} />
          <DetailFacts
            header={
              <RatingsBar
                imdbId={movie.imdb_id}
                voteAverage={movie.vote_average}
                voteCount={movie.vote_count}
                includeMetacritic
                className="gap-4 px-4"
              />
            }
            facts={facts}
            links={buildExternalLinks(movie.external_ids, 'title', movie.homepage)}
          />
        </aside>
      </div>

      <DetailCredits credits={movie.credits} />
      <DetailRelatedTitles
        recommendations={movie.recommendations.results}
        similar={movie.similar.results}
        renderCard={(item, sizes) => <MovieCard movie={item} sizes={sizes} />}
      />
    </PaddedLayout>
  );
}
