import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { TmdbLogo } from '@/components/logos/tmdb-logo';
import { formatCalendarYear } from '@/lib/date';
import { cn, formatPosterRating, formatVoteCount, voteAverageToPercentage } from '@/lib/utils';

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
  movie: { label: 'MOVIE', className: 'border-blue-400 bg-blue-600 text-white', alt: 'Movie poster for' },
  series: { label: 'SERIES', className: 'border-purple-400 bg-purple-600 text-white', alt: 'Series poster for' },
};

const revealOnInteraction =
  'opacity-0 transition-opacity duration-200 ease-[var(--ease-out)] group-hover:opacity-100 group-focus-visible:opacity-100';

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
  const [failedImageSrc, setFailedImageSrc] = useState<string>();

  const hasPoster = Boolean(poster) && failedImageSrc !== poster;
  const badge = BADGES[media];
  const year = date ? formatCalendarYear(date) : undefined;
  const ratingLabel = formatPosterRating(rating, voteCount);
  const isUnrated = voteCount === 0;
  const score = voteAverageToPercentage(rating);
  const voteCountLabel = isUnrated ? undefined : formatVoteCount(voteCount);

  const card = (
    <Link
      {...link}
      className={cn(
        'group relative isolate grid aspect-2/3 place-items-center overflow-hidden rounded-lg border bg-card transition-[scale,border-color] duration-200 ease-[var(--ease-out)] hover:scale-[1.03] hover:border-accent active:scale-[0.98] motion-reduce:transition-colors motion-reduce:hover:scale-100 motion-reduce:active:scale-100',
        className,
      )}
      preloadDelay={500}
      viewTransition
      onClick={() => {
        setIsTransitionTarget(true);
      }}
    >
      {hasPoster && poster && (
        <img
          loading={eager ? undefined : 'lazy'}
          decoding="async"
          width={342}
          height={513}
          src={poster}
          alt={`${badge.alt} ${title}`}
          onError={() => setFailedImageSrc(poster)}
          className="h-full w-full object-cover"
          style={{
            viewTransitionName: isTransitionTarget ? transitionName : 'none',
          }}
        />
      )}
      <div className="absolute inset-0 isolate flex flex-col gap-2 p-2">
        {hasPoster && <div className={cn('absolute inset-0 -z-10 bg-black/50 backdrop-blur', revealOnInteraction)} />}
        <div className="flex shrink-0 items-start justify-between gap-1.5">
          <div
            title={ratingLabel}
            aria-label={ratingLabel}
            className={cn(
              'flex min-w-0 flex-col rounded-md bg-black/75 px-1.5 py-1',
              hasPoster && !showRating && revealOnInteraction,
            )}
          >
            <div className="flex items-center gap-1">
              <TmdbLogo aria-hidden="true" className="size-4 shrink-0" />
              <span className="truncate text-xs leading-tight font-medium text-white tabular-nums">
                {isUnrated ? 'Not yet rated' : score}
              </span>
            </div>
            {voteCountLabel && (
              <span className="mt-0.5 truncate text-[10px] leading-tight font-medium text-white/75 tabular-nums">
                {voteCountLabel}
              </span>
            )}
          </div>
          {showBadge && (
            <span
              className={cn(
                'shrink-0 rounded-full border px-2 py-0.5 text-[11px] leading-tight font-semibold tracking-wide whitespace-nowrap',
                badge.className,
              )}
            >
              {badge.label}
            </span>
          )}
        </div>
        <div className={cn('mt-auto min-h-0 overflow-hidden', hasPoster && revealOnInteraction)}>
          {!showYear && year && <div className="text-sm font-medium text-white tabular-nums">{year}</div>}
          <div className="line-clamp-3 text-lg leading-6 font-bold text-balance wrap-anywhere text-white">{title}</div>
          <div className="line-clamp-3 text-sm text-balance text-white/70">{overview}</div>
        </div>
      </div>
    </Link>
  );

  if (!showName && !showYear) {
    return card;
  }

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {card}
      <div className="flex min-w-0 flex-col gap-0.5">
        {showYear && year && <div className="text-xs text-muted-foreground tabular-nums">{year}</div>}
        {showName && (
          <div title={title} className="line-clamp-2 text-sm leading-snug font-medium wrap-anywhere text-foreground">
            {title}
          </div>
        )}
      </div>
    </div>
  );
}
