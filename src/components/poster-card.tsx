import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { TmdbLogo } from '@/components/logos/tmdb-logo';
import { formatCalendarYear } from '@/lib/date';
import { cn, voteAverageToPercentage } from '@/lib/utils';

export type PosterCardOptions = {
  className?: string;
  eager?: boolean;
  showBadge?: boolean;
  showName?: boolean;
  showRating?: boolean;
  showYear?: boolean;
};

type PosterLink =
  | { to: '/movies/$movieId'; params: { movieId: number } }
  | { to: '/series/$seriesId'; params: { seriesId: number } };

type PosterCardProps = PosterCardOptions & {
  link: PosterLink;
  title: string;
  poster: string | undefined;
  date: string;
  rating: number;
  overview: string;
  transitionName: string;
  media: 'movie' | 'series';
};

const BADGES = {
  movie: { label: 'MOVIE', className: 'text-blue-1 border-blue-400 bg-blue-600', alt: 'Movie poster for' },
  series: { label: 'SERIES', className: 'text-purple-1 border-purple-400 bg-purple-600', alt: 'Series poster for' },
};

export function PosterCard({
  link,
  title,
  poster,
  date,
  rating,
  overview,
  transitionName,
  media,
  className,
  eager = false,
  showBadge = false,
  showName = false,
  showRating = false,
  showYear = false,
}: PosterCardProps) {
  const [isTransitionTarget, setIsTransitionTarget] = useState(false);

  const badge = BADGES[media];
  const year = date ? formatCalendarYear(date) : undefined;
  const ratingLabel = voteAverageToPercentage(rating);

  const card = (
    <Link
      {...link}
      className={cn(
        'group relative isolate grid aspect-2/3 place-items-center overflow-hidden rounded-lg border bg-card transition-all hover:scale-105 hover:border-accent',
        className,
      )}
      preloadDelay={500}
      viewTransition
      onClick={() => {
        setIsTransitionTarget(true);
      }}
    >
      {showBadge && (
        <span
          className={cn(
            'absolute top-0 right-0 z-10 m-2 rounded-full border px-2 py-0.5 text-xs font-semibold tracking-wide',
            badge.className,
          )}
        >
          {badge.label}
        </span>
      )}

      {showRating && (
        <RatingChip
          label={ratingLabel}
          className="top-1 left-1 z-10 rounded-md bg-black/50 px-1 backdrop-blur-sm transition-all group-hover:bg-transparent group-hover:backdrop-blur-none"
        />
      )}

      {poster && (
        <img
          loading={eager ? undefined : 'lazy'}
          decoding="async"
          src={poster}
          alt={`${badge.alt} ${title}`}
          className="h-full w-full object-cover"
          style={{
            viewTransitionName: isTransitionTarget ? transitionName : 'none',
          }}
        />
      )}
      <div
        className={cn(
          'absolute inset-0 flex flex-col justify-end p-2',
          poster &&
            'bg-black/50 opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100',
        )}
      >
        {!showRating && <RatingChip label={ratingLabel} className="top-2 left-2" />}

        {!showYear && year && <div className="text-sm font-medium text-white">{year}</div>}
        <div className="text-lg leading-6 font-bold text-balance text-white">{title}</div>
        <div className="line-clamp-3 text-sm text-balance text-white/70">{overview}</div>
      </div>
    </Link>
  );

  if (!showName && !showYear) {
    return card;
  }

  return (
    <div className="flex flex-col gap-1.5">
      {card}
      <div className="flex flex-col gap-0.5">
        {showYear && year && <div className="text-xs text-muted-foreground">{year}</div>}
        {showName && <div className="line-clamp-2 text-sm leading-snug font-medium text-foreground">{title}</div>}
      </div>
    </div>
  );
}

function RatingChip({ label, className }: { label: string; className: string }) {
  return (
    <div className={cn('absolute flex items-center gap-1', className)}>
      <TmdbLogo className="size-6" />
      <span className="text-xs font-medium text-white">{label}</span>
    </div>
  );
}
