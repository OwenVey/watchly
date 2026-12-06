import { useQuery } from '@tanstack/react-query';
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon, ClockIcon, ImageIcon, RotateCwIcon } from 'lucide-react';
import { type ReactNode, type Ref, useEffect, useRef, useState } from 'react';
import { SectionTitle } from '@/components/headings';
import { TmdbLogo } from '@/components/logos/tmdb-logo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { getSeasonDetails, getSeriesDetails } from '@/lib/api.functions';
import {
  EPISODE_PREVIEW_COUNT,
  MAX_SKELETON_EPISODES,
  SEASON_TAB_SCROLL_FRACTION,
  SPECIALS_SEASON_NUMBER,
} from '@/lib/constants';
import { formatCalendarDate, formatCalendarYear, getTodayCalendarDate } from '@/lib/date';
import {
  buildTmdbPosterSrcSet,
  buildTmdbStillSrcSet,
  buildTmdbStillUrl,
  SEASON_POSTER_SRCSET_WIDTHS,
} from '@/lib/tmdb-images';
import { cn, formatMinutesToHHMM, formatTmdbScoreLabel, getScoreToneClass, voteAverageToPercentage } from '@/lib/utils';
import { seasonDetailsQueryOptions } from '@/query-options';

type SeriesSeason = NonNullable<Awaited<ReturnType<typeof getSeriesDetails>>['seasons']>[number];
type SeasonEpisode = Awaited<ReturnType<typeof getSeasonDetails>>['episodes'][number];

/** Regular seasons in order, with the Specials pseudo-season moved to the end. */
function orderSeasons(seasons: SeriesSeason[]) {
  const regular = seasons.filter((season) => season.season_number !== SPECIALS_SEASON_NUMBER);
  const specials = seasons.filter((season) => season.season_number === SPECIALS_SEASON_NUMBER);
  return [...regular, ...specials];
}

/** The season with the next episode, otherwise the latest regular season that has aired episodes. */
function pickDefaultSeason(seasons: SeriesSeason[], nextEpisodeSeason: number | undefined) {
  if (nextEpisodeSeason !== undefined && seasons.some((season) => season.season_number === nextEpisodeSeason)) {
    return nextEpisodeSeason;
  }
  const regular = seasons.filter(
    (season) => season.season_number !== SPECIALS_SEASON_NUMBER && season.episode_count > 0,
  );
  const today = getTodayCalendarDate();
  const latest =
    regular.filter((season) => season.air_date && season.air_date <= today).at(-1) ??
    regular.filter((season) => !season.air_date).at(-1) ??
    regular[0] ??
    seasons[0];
  return latest?.season_number;
}

function seasonTabLabel(season: SeriesSeason) {
  return season.season_number === SPECIALS_SEASON_NUMBER ? season.name : `Season ${season.season_number}`;
}

function pluralizeEpisodes(count: number) {
  return `${count} ${count === 1 ? 'episode' : 'episodes'}`;
}

type SeriesSeasonsProps = {
  seriesId: number;
  seasons: SeriesSeason[];
  nextEpisodeSeason?: number;
  className?: string;
};

export function SeriesSeasons({ seriesId, seasons, nextEpisodeSeason, className }: SeriesSeasonsProps) {
  const orderedSeasons = orderSeasons(seasons);
  const [selectedSeason, setSelectedSeason] = useState(() => pickDefaultSeason(orderedSeasons, nextEpisodeSeason));
  const tabScrollerRef = useRef<HTMLDivElement>(null);
  const [tabOverflow, setTabOverflow] = useState({ start: false, end: false });

  useEffect(() => {
    const scroller = tabScrollerRef.current;
    if (!scroller) {
      return;
    }

    // Long-running shows overflow the tab row; bring the initially selected tab into view without moving the page.
    const activeTab = scroller.querySelector<HTMLElement>('[data-active]');
    if (activeTab) {
      scroller.scrollLeft = activeTab.offsetLeft - scroller.clientWidth / 2 + activeTab.offsetWidth / 2;
    }

    const updateOverflow = () => {
      const maxScroll = scroller.scrollWidth - scroller.clientWidth;
      setTabOverflow({ start: scroller.scrollLeft > 1, end: scroller.scrollLeft < maxScroll - 1 });
    };
    updateOverflow();
    scroller.addEventListener('scroll', updateOverflow, { passive: true });
    const resizeObserver = new ResizeObserver(updateOverflow);
    resizeObserver.observe(scroller);
    return () => {
      scroller.removeEventListener('scroll', updateOverflow);
      resizeObserver.disconnect();
    };
  }, []);

  const scrollTabs = (direction: 1 | -1) => {
    const scroller = tabScrollerRef.current;
    if (!scroller) {
      return;
    }
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    scroller.scrollBy({
      left: direction * scroller.clientWidth * SEASON_TAB_SCROLL_FRACTION,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  };

  const maskImage = tabFadeMask(tabOverflow);

  return (
    <section aria-labelledby="seasons-heading" className={className}>
      <SectionTitle id="seasons-heading">Seasons</SectionTitle>
      <Tabs value={selectedSeason} onValueChange={(value: number) => setSelectedSeason(value)} className="mt-3 gap-3">
        <div className="relative border-b">
          <div
            ref={tabScrollerRef}
            className="[scrollbar-width:none] overflow-x-auto overscroll-x-contain [&::-webkit-scrollbar]:hidden"
            style={maskImage ? { maskImage, WebkitMaskImage: maskImage } : undefined}
          >
            <TabsList variant="line" aria-label="Seasons" className="h-auto! gap-1 pb-1.5">
              {orderedSeasons.map((season) => (
                <TabsTrigger
                  key={season.id}
                  value={season.season_number}
                  className={cn(
                    'flex-none px-2.5 py-1.5',
                    season.season_number === SPECIALS_SEASON_NUMBER &&
                      'ml-3 before:absolute before:top-1/2 before:-left-2 before:h-4 before:w-px before:-translate-y-1/2 before:bg-border',
                  )}
                >
                  {seasonTabLabel(season)}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          <TabScrollButton side="start" visible={tabOverflow.start} onClick={() => scrollTabs(-1)} />
          <TabScrollButton side="end" visible={tabOverflow.end} onClick={() => scrollTabs(1)} />
        </div>
        {orderedSeasons.map((season) => (
          <TabsContent key={season.id} value={season.season_number}>
            <SeasonPanel seriesId={seriesId} season={season} />
          </TabsContent>
        ))}
      </Tabs>
    </section>
  );
}

/** Tabs are fully hidden under the arrow button (size-7), then fade back in over the fade width. */
const TAB_FADE_HIDDEN = '1.75rem';
const TAB_FADE_END = '5rem';

/** Fades whichever edge of the tab row has more tabs hidden past it. */
function tabFadeMask({ start, end }: { start: boolean; end: boolean }) {
  if (!start && !end) {
    return undefined;
  }
  const left = start ? `transparent ${TAB_FADE_HIDDEN}, black ${TAB_FADE_END}` : 'black 0';
  const right = end ? `black calc(100% - ${TAB_FADE_END}), transparent calc(100% - ${TAB_FADE_HIDDEN})` : 'black 100%';
  return `linear-gradient(to right, ${left}, ${right})`;
}

type TabScrollButtonProps = {
  side: 'start' | 'end';
  visible: boolean;
  onClick: () => void;
};

/** Mouse affordance for the overflowing tab row; keyboard users move between tabs with the arrow keys. */
function TabScrollButton({ side, visible, onClick }: TabScrollButtonProps) {
  const Icon = side === 'start' ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <div
      className={cn(
        'pointer-events-none absolute top-0 bottom-1.5 flex items-center transition-opacity duration-150',
        side === 'start' ? 'left-0' : 'right-0',
        visible ? 'opacity-100' : 'opacity-0',
      )}
    >
      <Button
        variant="outline"
        size="icon-sm"
        tabIndex={-1}
        aria-hidden
        className={cn(
          'rounded-full bg-background shadow-md hover:bg-muted dark:bg-background dark:hover:bg-muted',
          visible && 'pointer-events-auto',
        )}
        onClick={onClick}
      >
        <Icon />
      </Button>
    </div>
  );
}

function TmdbScore({ voteAverage, voteCount }: { voteAverage: number; voteCount?: number }) {
  const score = voteAverageToPercentage(voteAverage);
  const label = formatTmdbScoreLabel(voteCount);
  return (
    <Tooltip>
      <TooltipTrigger aria-label={`${label}: ${score}`} className="inline-flex items-center gap-1.5 rounded-md">
        <TmdbLogo aria-hidden className="w-8 shrink-0" />
        <span className={cn('font-mono text-sm font-bold tabular-nums', getScoreToneClass(score))}>{score}</span>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function SeasonPanel({ seriesId, season }: { seriesId: number; season: SeriesSeason }) {
  const posterSrcSet = buildTmdbPosterSrcSet(season.poster_path, SEASON_POSTER_SRCSET_WIDTHS);
  const { data, isPending, isError, isFetching, refetch } = useQuery({
    ...seasonDetailsQueryOptions({ seriesId, seasonNumber: season.season_number }),
    enabled: season.episode_count > 0,
  });
  const backdrop = buildTmdbStillUrl(data?.episodes.find((episode) => episode.still_path)?.still_path, 'original');
  const meta = [
    season.air_date && formatCalendarYear(season.air_date),
    pluralizeEpisodes(season.episode_count),
    season.vote_average > 0 && <TmdbScore voteAverage={season.vote_average} />,
  ].filter(Boolean);

  return (
    <Card className="overflow-hidden py-0">
      <div className="relative isolate">
        <div aria-hidden className="relative h-36 overflow-hidden bg-muted sm:h-56">
          {season.poster_path && (
            <img
              loading="lazy"
              decoding="async"
              className="absolute inset-0 size-full scale-125 object-cover opacity-70 blur-2xl saturate-150"
              src={season.poster_path}
              alt=""
            />
          )}
          {backdrop && (
            <img
              loading="lazy"
              decoding="async"
              className="absolute inset-0 size-full object-cover object-[50%_30%]"
              src={backdrop}
              alt=""
            />
          )}
          <div className="absolute inset-0 bg-linear-to-t from-card via-card/50 to-card/0" />
        </div>
        <div className="relative -mt-16 grid grid-cols-[5rem_minmax(0,1fr)] items-end gap-x-4 gap-y-3 px-4 pb-4 sm:-mt-24 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-x-6 sm:px-6 sm:pb-5">
          {season.poster_path ? (
            <img
              loading="lazy"
              decoding="async"
              className="aspect-2/3 w-full rounded-lg object-cover shadow-2xl ring-1 ring-foreground/10"
              width={120}
              height={180}
              src={season.poster_path}
              srcSet={posterSrcSet}
              sizes={posterSrcSet ? '(min-width: 640px) 7.5rem, 5rem' : undefined}
              alt=""
            />
          ) : (
            <div className="grid aspect-2/3 w-full place-items-center rounded-lg bg-muted shadow-2xl ring-1 ring-foreground/10">
              <ImageIcon className="size-6 text-muted-foreground" aria-hidden />
            </div>
          )}
          <div className="min-w-0 pb-1">
            <h3 className="text-xl leading-tight font-bold tracking-tight wrap-anywhere text-foreground sm:text-3xl">
              {season.name}
            </h3>
            <MetaList items={meta} className="mt-1" />
          </div>
          {season.overview && (
            <p className="col-span-2 max-w-[80ch] text-sm text-pretty text-muted-foreground sm:col-span-1 sm:col-start-2">
              {season.overview}
            </p>
          )}
        </div>
      </div>
      <div className="border-t">
        {season.episode_count > 0 ? (
          <SeasonEpisodes
            episodes={data?.episodes}
            episodeCount={season.episode_count}
            isPending={isPending}
            isError={isError}
            isFetching={isFetching}
            onRetry={() => void refetch()}
          />
        ) : (
          <p className="p-6 text-center text-sm text-muted-foreground">No episodes announced yet.</p>
        )}
      </div>
    </Card>
  );
}

type SeasonEpisodesProps = {
  episodes: SeasonEpisode[] | undefined;
  episodeCount: number;
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
  onRetry: () => void;
};

function SeasonEpisodes({ episodes, episodeCount, isPending, isError, isFetching, onRetry }: SeasonEpisodesProps) {
  const [showAll, setShowAll] = useState(false);
  const firstRevealedHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (showAll) {
      firstRevealedHeading.current?.focus();
    }
  }, [showAll]);

  if (isPending) {
    return (
      <ul className="divide-y" aria-busy="true" aria-label="Loading episodes">
        {Array.from({ length: Math.min(episodeCount, MAX_SKELETON_EPISODES) }, (_, index) => (
          <li key={index} className="flex gap-3 p-4 sm:gap-4 lg:gap-6">
            <Skeleton className="aspect-video w-28 shrink-0 self-start rounded-md sm:w-40 lg:w-48" />
            <div className="flex w-full flex-col gap-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-1/4" />
              <Skeleton className="mt-2 h-3 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  if (isError || !episodes) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 p-6 text-center">
        <p className="text-sm text-muted-foreground">Couldn&apos;t load episodes for this season.</p>
        <Button variant="outline" size="sm" disabled={isFetching} onClick={onRetry}>
          <RotateCwIcon className={isFetching ? 'animate-spin' : undefined} aria-hidden />
          <span className="inline-grid place-items-center">
            <span className={isFetching ? 'invisible col-start-1 row-start-1' : 'col-start-1 row-start-1'}>Retry</span>
            <span className={isFetching ? 'col-start-1 row-start-1' : 'invisible col-start-1 row-start-1'}>
              Retrying…
            </span>
          </span>
        </Button>
      </div>
    );
  }

  const today = getTodayCalendarDate();
  const firstAirDate = episodes[0]?.air_date;
  const sharedAirDate =
    episodes.length > 1 && firstAirDate && episodes.every((episode) => episode.air_date === firstAirDate)
      ? firstAirDate
      : undefined;
  const hiddenCount = showAll ? 0 : Math.max(episodes.length - EPISODE_PREVIEW_COUNT, 0);
  const visibleEpisodes = hiddenCount > 0 ? episodes.slice(0, EPISODE_PREVIEW_COUNT) : episodes;

  return (
    <>
      {sharedAirDate && (
        <p className="border-b px-4 py-2.5 text-sm text-muted-foreground">
          {sharedAirDate > today ? 'All episodes arrive ' : 'All episodes released '}
          <time dateTime={sharedAirDate} className="font-medium text-foreground tabular-nums">
            {formatCalendarDate(sharedAirDate)}
          </time>
        </p>
      )}
      <ul className="divide-y">
        {visibleEpisodes.map((episode, index) => (
          <EpisodeRow
            key={episode.id}
            episode={episode}
            today={today}
            showAirDate={!sharedAirDate}
            headingRef={showAll && index === EPISODE_PREVIEW_COUNT ? firstRevealedHeading : undefined}
          />
        ))}
      </ul>
      {hiddenCount > 0 && (
        <button
          type="button"
          className="w-full border-t px-4 py-3.5 text-sm font-medium text-foreground transition-colors duration-150 outline-none hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
          onClick={() => setShowAll(true)}
        >
          Show all {pluralizeEpisodes(episodes.length)}
        </button>
      )}
    </>
  );
}

type EpisodeRowProps = {
  episode: SeasonEpisode;
  today: string;
  showAirDate: boolean;
  headingRef?: Ref<HTMLHeadingElement>;
};

function EpisodeRow({ episode, today, showAirDate, headingRef }: EpisodeRowProps) {
  const isUpcoming = !episode.air_date || episode.air_date > today;
  const stillSrcSet = buildTmdbStillSrcSet(episode.still_path);
  const airDate = showAirDate && episode.air_date && (
    <span className="inline-flex items-center gap-1.5">
      <CalendarIcon aria-hidden className="size-3.5 opacity-70" />
      <time dateTime={episode.air_date}>
        {isUpcoming ? `Airs ${formatCalendarDate(episode.air_date)}` : formatCalendarDate(episode.air_date)}
      </time>
    </span>
  );
  const runtime = episode.runtime != null && episode.runtime > 0 && (
    <span className="inline-flex items-center gap-1.5">
      <ClockIcon aria-hidden className="size-3.5 opacity-70" />
      <span>
        <span className="sr-only">Runtime: </span>
        {formatMinutesToHHMM(episode.runtime)}
      </span>
    </span>
  );
  const meta = [
    isUpcoming && <Badge variant="outline">Upcoming</Badge>,
    airDate,
    runtime,
    !isUpcoming && episode.vote_count > 0 && (
      <TmdbScore voteAverage={episode.vote_average} voteCount={episode.vote_count} />
    ),
  ].filter(Boolean);

  return (
    <li className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 gap-y-3 p-4 sm:grid-cols-[10rem_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-x-4 sm:gap-y-2 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-x-6">
      {episode.still_path ? (
        <img
          loading="lazy"
          decoding="async"
          width={160}
          height={90}
          className={cn(
            'aspect-video w-full rounded-md object-cover shadow-lg sm:row-span-2',
            isUpcoming && 'opacity-60',
          )}
          src={episode.still_path}
          srcSet={stillSrcSet}
          sizes={stillSrcSet ? '(min-width: 1024px) 12rem, (min-width: 640px) 10rem, 7rem' : undefined}
          alt=""
        />
      ) : (
        <div className="grid aspect-video w-full place-items-center rounded-md bg-muted sm:row-span-2">
          <ImageIcon className="size-6 text-muted-foreground" aria-hidden />
        </div>
      )}
      <div className="min-w-0 self-center sm:self-start">
        <h4
          ref={headingRef}
          tabIndex={headingRef ? -1 : undefined}
          className="max-w-[70ch] leading-snug font-medium wrap-anywhere text-foreground lg:text-base"
        >
          <span className="text-muted-foreground tabular-nums">{episode.episode_number}.</span> {episode.name}
        </h4>
        <MetaList items={meta} className="mt-0.5" />
      </div>
      {episode.overview && (
        <p className="col-span-2 max-w-[70ch] text-sm text-pretty text-muted-foreground sm:col-span-1 sm:col-start-2">
          {episode.overview}
        </p>
      )}
    </li>
  );
}

type MetaListProps = {
  items: ReactNode[];
  className?: string;
};

/**
 * A wrapping "a ⋅ b ⋅ c" line. Every item carries a leading separator and the list is shifted left by one separator
 * width inside a clipped box, so the separator that starts each visual line is hidden and lines never begin or end on a
 * dot.
 */
function MetaList({ items, className }: MetaListProps) {
  if (items.length === 0) {
    return null;
  }
  return (
    <div className={cn('overflow-hidden', className)}>
      <p className="-ml-4 flex flex-wrap items-center text-sm font-medium text-muted-foreground tabular-nums">
        {items.map((item, index) => (
          <span
            key={index}
            className="inline-flex items-center whitespace-nowrap before:inline-block before:w-4 before:text-center before:content-['⋅'_/_'']"
          >
            {item}
          </span>
        ))}
      </p>
    </div>
  );
}
