import { useSuspenseQuery } from '@tanstack/react-query';
import React from 'react';
import { ImdbLogo } from '@/components/logos/imdb-logo';
import { MetacriticLogo } from '@/components/logos/metacritic-logo';
import { RottenTomatoesLogo } from '@/components/logos/rotten-tomatoes-logo';
import { TmdbLogo } from '@/components/logos/tmdb-logo';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn, formatTmdbScoreLabel, getScoreToneClass, voteAverageToPercentage } from '@/lib/utils';
import { omdbQueryOptions, type OmdbRatings } from '@/query-options';

type Rating = {
  id: string;
  score: string | false | null | undefined;
  logo: React.ComponentType<{ className?: string }>;
  tooltip: string;
  logoClass: string;
};

type RatingsBarProps = {
  imdbId: string | null | undefined;
  /** TMDb's 0–10 vote average, which is part of the page's own data. */
  voteAverage: number;
  /** TMDb vote count; when 0, the TMDb rating is omitted rather than shown as 0%. */
  voteCount?: number;
  /** Metacritic rarely scores TV, so only movies show it. */
  includeMetacritic?: boolean;
  className?: string;
};

const findOmdbRating = (omdb: OmdbRatings | null, source: string) =>
  omdb?.Ratings.find((rating) => rating.Source === source)?.Value;

/** Builds the ratings row; called with `null` before (or without) OMDb data. */
function buildRatings(
  voteAverage: number,
  voteCount: number | undefined,
  omdb: OmdbRatings | null,
  includeMetacritic: boolean,
): Rating[] {
  const ratings: Rating[] = [
    {
      id: 'tmdb',
      score: voteCount === 0 ? false : voteAverageToPercentage(voteAverage),
      logo: TmdbLogo,
      tooltip: formatTmdbScoreLabel(voteCount),
      logoClass: 'w-7',
    },
    {
      id: 'rotten-tomatoes',
      score: findOmdbRating(omdb, 'Rotten Tomatoes'),
      logo: RottenTomatoesLogo,
      tooltip: 'Rotten Tomatoes Tomatometer',
      logoClass: 'w-5',
    },
    {
      id: 'imdb',
      score: omdb?.imdbRating !== 'N/A' && omdb?.imdbRating,
      logo: ImdbLogo,
      tooltip: omdb?.imdbVotes && omdb.imdbVotes !== 'N/A' ? `IMDb Rating (${omdb.imdbVotes} votes)` : 'IMDb Rating',
      logoClass: 'w-7',
    },
  ];

  if (includeMetacritic) {
    ratings.push({
      id: 'metacritic',
      score: findOmdbRating(omdb, 'Metacritic')?.replace('/100', '%'),
      logo: MetacriticLogo,
      tooltip: 'Metacritic Score',
      logoClass: 'size-5',
    });
  }

  return ratings;
}

/**
 * Ratings row for detail pages. OMDb scores are streamed into a Suspense boundary so the server never waits on OMDb
 * before sending the page. While OMDb is pending, the fallback renders skeleton placeholders rather than showing the
 * TMDb score early so it doesn't jump horizontally when fewer OMDb ratings arrive than expected.
 */
export function RatingsBar({ imdbId, voteAverage, voteCount, includeMetacritic = false, className }: RatingsBarProps) {
  if (!imdbId) {
    return <RatingsRow ratings={buildRatings(voteAverage, voteCount, null, includeMetacritic)} className={className} />;
  }

  const slotCount = includeMetacritic ? 4 : 3;

  return (
    <React.Suspense fallback={<RatingsRow ratings={[]} pendingSlots={slotCount} className={className} />}>
      <StreamedRatingsRow
        imdbId={imdbId}
        voteAverage={voteAverage}
        voteCount={voteCount}
        includeMetacritic={includeMetacritic}
        className={className}
      />
    </React.Suspense>
  );
}

function StreamedRatingsRow({
  imdbId,
  voteAverage,
  voteCount,
  includeMetacritic,
  className,
}: Required<Pick<RatingsBarProps, 'voteAverage' | 'includeMetacritic'>> & {
  imdbId: string;
  voteCount?: number;
  className?: string;
}) {
  const {
    data: { ratings },
  } = useSuspenseQuery(omdbQueryOptions(imdbId));
  return (
    <RatingsRow ratings={buildRatings(voteAverage, voteCount, ratings, includeMetacritic)} className={className} />
  );
}

function RatingsRow({
  ratings,
  pendingSlots = 0,
  className,
}: {
  ratings: Rating[];
  pendingSlots?: number;
  className?: string;
}) {
  const visibleRatings = ratings.filter((rating) => rating.score);
  if (visibleRatings.length === 0 && pendingSlots === 0) {
    return null;
  }

  return (
    <div className={cn('flex flex-wrap justify-center border-b py-3', className)}>
      {visibleRatings.map((rating) => (
        <Tooltip key={rating.id}>
          <TooltipTrigger className="-m-1 flex min-h-7 shrink-0 items-center gap-1.5 rounded-md p-1">
            <rating.logo className={cn('shrink-0', rating.logoClass)} />
            <span
              className={cn(
                'font-mono text-xs font-bold whitespace-nowrap tabular-nums',
                rating.score ? getScoreToneClass(rating.score) : 'text-foreground',
              )}
            >
              {rating.score}
            </span>
          </TooltipTrigger>
          <TooltipContent>{rating.tooltip}</TooltipContent>
        </Tooltip>
      ))}
      {Array.from({ length: pendingSlots }, (_, index) => (
        <Skeleton key={index} aria-hidden="true" className="h-5 w-14" />
      ))}
    </div>
  );
}
