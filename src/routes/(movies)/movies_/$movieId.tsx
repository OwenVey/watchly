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
  DetailCarousels,
  DetailFacts,
  DetailHeader,
  DetailMeta,
  DetailTitle,
  FilterLink,
  FilterLinkList,
  GenreBadges,
  KeywordBadges,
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
  loader: async ({ context, params }) => {
    const movie = await context.queryClient.query(movieIdQueryOptions(params.movieId));
    if (movie.imdb_id) {
      // Not awaited: the ratings row suspends on this query and is streamed in when it resolves.
      void context.queryClient.query(omdbQueryOptions(movie.imdb_id)).catch(() => undefined);
    }
    return { title: movie.title, overview: movie.overview };
  },
  headers: routeCacheHeaders('entityDetails'),
  head: ({ loaderData }) => pageHead(loaderData?.title, loaderData?.overview),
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
    { label: 'Revenue', value: formatCurrency(movie.revenue) },
    { label: 'Budget', value: formatCurrency(movie.budget) },
    {
      label: 'Original Language',
      value: (
        <FilterLink to="/movies" search={{ originalLanguage: language }}>
          {LANGUAGES_MAP[language]}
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

      <div className="flex flex-col justify-between gap-16 md:flex-row">
        <DetailHeader
          poster={movie.poster_path}
          posterAlt={`movie poster for ${movie.title}`}
          fallbackIcon={FilmIcon}
          transitionName={`movie-poster-${movie.id}`}
        >
          <DetailTitle title={movie.title} date={movie.release_date} />
          <DetailMeta>
            {certification && <CertificationBadge>{certification}</CertificationBadge>}
            {movie.runtime && (
              <div className="flex items-center gap-1">
                <ClockIcon className="size-4 text-muted-foreground" />
                <span className="text-sm font-medium whitespace-nowrap text-foreground">
                  {formatMinutesToHHMM(movie.runtime)}
                </span>
              </div>
            )}
            <GenreBadges to="/movies" genres={movie.genres} />
          </DetailMeta>
          {movie.tagline && (
            <p className="mt-4 text-center text-muted-foreground italic md:text-left">&quot;{movie.tagline}&quot;</p>
          )}
          <p className="mt-4 text-balance text-muted-foreground md:text-left">{movie.overview}</p>
          <KeywordBadges to="/movies" keywords={movie.keywords.keywords} />
        </DetailHeader>

        <div className="flex min-w-80 flex-col gap-2 md:w-80">
          {movie.belongs_to_collection && (
            <Card className="relative flex items-center justify-between overflow-hidden px-4 py-3">
              {movie.belongs_to_collection.backdrop_path && (
                <img
                  loading="lazy"
                  decoding="async"
                  className="absolute right-0 left-0 -z-10 w-full object-cover opacity-20"
                  src={movie.belongs_to_collection.backdrop_path}
                  alt={`backdrop for ${movie.title}`}
                />
              )}
              <div className="font-medium text-pretty text-foreground">{movie.belongs_to_collection.name}</div>
              <Link
                to={CollectionIdRoute.fullPath}
                params={{ collectionId: movie.belongs_to_collection.id }}
                className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
              >
                View
              </Link>
            </Card>
          )}
          <DetailFacts
            ratings={
              <RatingsBar
                imdbId={movie.imdb_id}
                voteAverage={movie.vote_average}
                includeMetacritic
                className="gap-4 px-4"
              />
            }
            facts={facts}
          />
        </div>
      </div>

      <DetailCarousels
        credits={movie.credits}
        recommendations={movie.recommendations.results}
        similar={movie.similar.results}
        renderCard={(item) => <MovieCard movie={item} />}
      />
    </PaddedLayout>
  );
}
