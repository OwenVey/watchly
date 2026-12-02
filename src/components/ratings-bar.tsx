import { useSuspenseQuery } from '@tanstack/react-query';
import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { omdbQueryOptions, type OmdbRatings } from '@/query-options';

export type Rating = {
  id: string;
  score: string | false | null | undefined;
  logo: React.ComponentType<{ className?: string }>;
  tooltip: string;
  logoClass: string;
};

type RatingsBarProps = {
  imdbId: string | null | undefined;
  /** Builds the ratings to show; called with `null` before (or without) OMDb data. */
  getRatings: (omdb: OmdbRatings | null) => Rating[];
  /** How many OMDb ratings to reserve space for while they stream in. */
  pendingSlots: number;
  className?: string;
};

/**
 * Ratings row for detail pages. The TMDb score renders immediately (it's part of the page's own data); OMDb scores are
 * streamed into a Suspense boundary, so the server never waits on OMDb before sending the page. The fallback reserves
 * the row so nothing shifts when they arrive.
 */
export function RatingsBar({ imdbId, getRatings, pendingSlots, className }: RatingsBarProps) {
  if (!imdbId) {
    return <RatingsRow ratings={getRatings(null)} className={className} />;
  }

  return (
    <React.Suspense
      fallback={<RatingsRow ratings={getRatings(null)} pendingSlots={pendingSlots} className={className} />}
    >
      <StreamedRatingsRow imdbId={imdbId} getRatings={getRatings} className={className} />
    </React.Suspense>
  );
}

function StreamedRatingsRow({
  imdbId,
  getRatings,
  className,
}: Pick<RatingsBarProps, 'getRatings' | 'className'> & { imdbId: string }) {
  const {
    data: { ratings },
  } = useSuspenseQuery(omdbQueryOptions(imdbId));
  return <RatingsRow ratings={getRatings(ratings)} className={className} />;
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
    <div className={cn('flex justify-center border-b py-3', className)}>
      {visibleRatings.map((rating) => (
        <Tooltip key={rating.id}>
          <TooltipTrigger className="-m-1 flex items-center gap-1.5 rounded-md p-1">
            <rating.logo className={rating.logoClass} />
            <span className="text-sm font-medium text-muted-foreground">{rating.score}</span>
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
