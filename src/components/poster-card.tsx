import { Link } from '@tanstack/react-router';
import { useRef, useState } from 'react';
import { cardInteractionClass, cardRevealClass } from '@/components/card-interaction';
import { TmdbLogo } from '@/components/logos/tmdb-logo';
import { formatCalendarYear } from '@/lib/date';
import { getGridPosterSizes } from '@/lib/poster-sizes';
import { buildTmdbPosterSrcSet } from '@/lib/tmdb-images';
import { cn, formatPosterRating } from '@/lib/utils';

export type PosterCardOptions = {
  className?: string;
  eager?: boolean;
  sizes?: string;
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

const MEDIUM_GRID_POSTER_SIZES = getGridPosterSizes('medium', 'padded');

const BADGES = {
  movie: { label: 'MOVIE', dotClassName: 'bg-sky-400', alt: 'Movie poster for' },
  series: { label: 'SERIES', dotClassName: 'bg-purple-400', alt: 'Series poster for' },
};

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
  sizes = MEDIUM_GRID_POSTER_SIZES,
  showBadge = false,
  showName = false,
  showRating = false,
  showYear = false,
}: PosterCardProps) {
  const posterRef = useRef<HTMLImageElement>(null);
  const [failedImageSrc, setFailedImageSrc] = useState<string>();

  const hasPoster = Boolean(poster) && failedImageSrc !== poster;
  const posterSrcSet = hasPoster ? buildTmdbPosterSrcSet(poster) : undefined;
  const posterSizes = posterSrcSet && (eager ? sizes : `auto, ${sizes}`);
  const badge = BADGES[media];
  const year = date ? formatCalendarYear(date) : undefined;
  const { score, votes } = formatPosterRating(rating, voteCount);
  const isRated = voteCount !== 0;
  const ratingLabel = votes ? `${score} · ${votes}` : score;

  const card = (
    <Link
      {...link}
      className={cn(
        'group @container relative isolate grid aspect-2/3 place-items-center overflow-hidden rounded-xl bg-card',
        cardInteractionClass,
        className,
      )}
      preloadDelay={500}
      viewTransition={{
        types: () => {
          posterRef.current?.style.setProperty('view-transition-name', transitionName);
          return [];
        },
      }}
    >
      {hasPoster && poster && (
        <img
          ref={posterRef}
          loading={eager ? undefined : 'lazy'}
          fetchPriority={eager ? 'high' : undefined}
          decoding="async"
          width={342}
          height={513}
          src={poster}
          srcSet={posterSrcSet}
          sizes={posterSizes}
          alt={`${badge.alt} ${title}`}
          onError={() => setFailedImageSrc(poster)}
          className="h-full w-full object-cover"
        />
      )}
      <div className="absolute inset-0 isolate flex flex-col gap-2 p-2">
        {hasPoster && (
          <div
            className={cn(
              'absolute inset-0 -z-10 bg-linear-to-t from-black/90 via-black/55 to-black/15',
              cardRevealClass,
            )}
          />
        )}
        <div className="flex shrink-0 items-start justify-between gap-1.5">
          <div
            title={ratingLabel}
            aria-label={ratingLabel}
            className={cn(
              'flex min-w-0 flex-col rounded-md bg-black/75 px-1.5 py-1',
              hasPoster && !showRating && cardRevealClass,
            )}
          >
            <div className="flex items-center gap-1">
              <TmdbLogo aria-hidden="true" className="size-4 shrink-0" />
              <span
                className={cn(
                  'truncate text-xs leading-tight',
                  isRated ? 'font-mono font-bold text-white tabular-nums' : 'font-medium text-white/80',
                )}
              >
                {score}
              </span>
            </div>
            {votes && (
              <span className="mt-0.5 truncate font-mono text-[10px] leading-tight text-white/75 tabular-nums">
                {votes}
              </span>
            )}
          </div>
          {showBadge && (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-black/75 px-2 py-0.5 font-mono text-[10px] leading-tight font-bold tracking-wider whitespace-nowrap text-white backdrop-blur-md">
              <span aria-hidden="true" className={cn('size-1.5 rounded-full', badge.dotClassName)} />
              {badge.label}
            </span>
          )}
        </div>
        <div className={cn('mt-auto min-h-0 overflow-hidden', hasPoster && cardRevealClass)}>
          {!showYear && year && (
            <div className="font-mono text-[11px] text-white/70 tabular-nums @[10rem]:text-xs">{year}</div>
          )}
          <div className="line-clamp-3 font-heading text-sm leading-4.5 font-bold tracking-tight text-balance wrap-anywhere text-white @[10rem]:text-base @[10rem]:leading-5 @[12rem]:text-lg @[12rem]:leading-6">
            {title}
          </div>
          <div className="mt-1 line-clamp-3 text-[11px] leading-snug text-white/70 @[10rem]:text-xs @[12rem]:line-clamp-5">
            {overview}
          </div>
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
        {showYear && year && <div className="font-mono text-xs text-muted-foreground tabular-nums">{year}</div>}
        {showName && (
          <div title={title} className="line-clamp-2 text-sm leading-snug font-medium wrap-anywhere text-foreground">
            {title}
          </div>
        )}
      </div>
    </div>
  );
}
