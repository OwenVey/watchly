import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { TmdbLogo } from '@/components/logos/tmdb-logo';
import { formatCalendarYear } from '@/lib/date';
import { cn, formatPosterRating } from '@/lib/utils';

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
  voteCount?: number;
  overview: string;
  transitionName: string;
  media: 'movie' | 'series';
};

const BADGES = {
  movie: { label: 'MOVIE', className: 'text-blue-1 border-blue-400 bg-blue-600', alt: 'Movie poster for' },
  series: { label: 'SERIES', className: 'text-purple-1 border-purple-400 bg-purple-600', alt: 'Series poster for' },
};

const revealOnInteraction = 'opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100';

export function PosterCard({
  link,
  title,
  poster,
  date,
  rating,
  voteCount,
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
  const ratingLabel = formatPosterRating(rating, voteCount);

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
      <div className="absolute inset-0 isolate flex flex-col gap-2 p-2">
        {poster && <div className={cn('absolute inset-0 -z-10 bg-black/50 backdrop-blur', revealOnInteraction)} />}
        {showBadge && (
          <span
            className={cn(
              'self-end rounded-full border px-2 py-0.5 text-xs font-semibold tracking-wide',
              badge.className,
            )}
          >
            {badge.label}
          </span>
        )}
        <div
          className={cn(
            'flex max-w-full shrink-0 items-center gap-1 self-start rounded-md bg-black/70 px-1 py-0.5',
            poster && !showRating && revealOnInteraction,
          )}
        >
          <TmdbLogo aria-hidden="true" className="size-5 shrink-0" />
          <span className="min-w-0 text-xs leading-tight font-medium wrap-anywhere text-white">{ratingLabel}</span>
        </div>
        <div className={cn('mt-auto min-h-0 overflow-hidden', poster && revealOnInteraction)}>
          {!showYear && year && <div className="text-sm font-medium text-white">{year}</div>}
          <div className="text-lg leading-6 font-bold text-balance text-white">{title}</div>
          <div className="line-clamp-3 text-sm text-balance text-white/70">{overview}</div>
        </div>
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
