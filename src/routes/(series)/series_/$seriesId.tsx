import { Accordion } from '@base-ui/react/accordion';
import type { LanguageISO6391 } from '@lorenzopant/tmdb';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import {
  CalendarRangeIcon,
  ChevronDownIcon,
  ImageIcon,
  LayersIcon,
  RotateCwIcon,
  StarIcon,
  TvIcon,
} from 'lucide-react';
import { useState } from 'react';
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
import { SectionTitle } from '@/components/headings';
import { PaddedLayout } from '@/components/padded-layout';
import { RatingsBar } from '@/components/ratings-bar';
import { SeriesCard } from '@/components/series-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import type { getSeriesDetails } from '@/lib/api.functions';
import { routeCacheHeaders } from '@/lib/cache';
import { LANGUAGES_MAP } from '@/lib/constants';
import { formatCalendarDate, formatCalendarYear, formatYearRange, parseCalendarYear } from '@/lib/date';
import { buildExternalLinks } from '@/lib/external-links';
import { pageHead } from '@/lib/head';
import { buildTmdbPosterSrcSet, SEASON_POSTER_SRCSET_WIDTHS } from '@/lib/tmdb-images';
import { formatMinutesToHHMM, voteAverageToPercentage } from '@/lib/utils';
import { omdbQueryOptions, seasonDetailsQueryOptions, seriesIdQueryOptions } from '@/query-options';
import { seriesIdParams } from '@/schemas';

export const Route = createFileRoute('/(series)/series_/$seriesId')({
  params: seriesIdParams,
  loader: async ({ context, params }) => {
    const series = await context.queryClient.query(seriesIdQueryOptions(params.seriesId));
    if (series.imdb_id) {
      // Not awaited: the ratings row suspends on this query and is streamed in when it resolves.
      void context.queryClient.query(omdbQueryOptions(series.imdb_id)).catch(() => undefined);
    }
    return { name: series.name, overview: series.overview };
  },
  headers: routeCacheHeaders('entityDetails'),
  head: ({ loaderData }) => pageHead(loaderData?.name, loaderData?.overview),
  component: Series,
});

function Series() {
  const { seriesId } = Route.useParams();
  const { data: series } = useSuspenseQuery(seriesIdQueryOptions(seriesId));

  const language = series.original_language as LanguageISO6391;
  const studios = series.production_companies ?? [];
  const networks = series.networks ?? [];

  const seasonCount = series.seasons?.length ?? 0;
  const firstYear = parseCalendarYear(series.first_air_date);
  const lastYear = series.in_production ? undefined : parseCalendarYear(series.last_air_date);
  const yearsOnAir = firstYear === undefined ? undefined : formatYearRange(firstYear, lastYear);

  const nextEpisode = series.next_episode_to_air;
  const nextEpisodeTitle = nextEpisode?.name?.trim();
  const nextEpisodeNumber = [
    typeof nextEpisode?.season_number === 'number' && `Season ${nextEpisode.season_number}`,
    typeof nextEpisode?.episode_number === 'number' && `Episode ${nextEpisode.episode_number}`,
  ]
    .filter(Boolean)
    .join(', ');
  const nextEpisodeDate = nextEpisode?.air_date?.trim();

  const facts = [
    { label: 'Status', value: series.status },
    { label: 'First Air Date', value: series.first_air_date && formatCalendarDate(series.first_air_date) },
    {
      label: 'Episode Runtime',
      value:
        series.episode_run_time && series.episode_run_time > 0
          ? `${series.episode_run_time} ${series.episode_run_time === 1 ? 'Minute' : 'Minutes'}`
          : false,
    },
    {
      label: 'Original Language',
      value: language && (
        <FilterLink to="/series" search={{ originalLanguage: language }}>
          {LANGUAGES_MAP[language] ?? language}
        </FilterLink>
      ),
    },
    { label: 'Production Country', value: series.production_countries?.at(0)?.name },
    {
      label: studios.length > 1 ? 'Studios' : 'Studio',
      value: studios.length > 0 && <FilterLinkList to="/series" items={studios} param="studios" />,
    },
    {
      label: networks.length > 1 ? 'Networks' : 'Network',
      value: networks.length > 0 && <FilterLinkList to="/series" items={networks} param="networks" />,
    },
  ];

  return (
    <PaddedLayout>
      {series.backdrop_path && <DetailBackdrop src={series.backdrop_path} alt={`backdrop for ${series.name}`} />}

      <div className="grid grid-cols-1 gap-y-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:gap-x-10">
        <DetailHeader
          poster={series.poster_path}
          posterAlt={`series poster for ${series.name}`}
          fallbackIcon={TvIcon}
          transitionName={`series-poster-${series.id}`}
          posterAccessory={<TrailerButton trailer={series.trailer} />}
        >
          <DetailTitle title={series.name} date={series.first_air_date} />
          <DetailMeta>
            {series.content_rating && <CertificationBadge>{series.content_rating}</CertificationBadge>}
            {seasonCount > 0 && (
              <DetailMetaItem
                icon={LayersIcon}
                tooltip={
                  series.number_of_episodes > 0
                    ? `${series.number_of_episodes} ${series.number_of_episodes === 1 ? 'episode' : 'episodes'}`
                    : undefined
                }
              >
                {seasonCount} {seasonCount === 1 ? 'Season' : 'Seasons'}
              </DetailMetaItem>
            )}
            {yearsOnAir && (
              <DetailMetaItem icon={CalendarRangeIcon} tooltip="Years on air">
                {yearsOnAir}
              </DetailMetaItem>
            )}
            <GenreBadges to="/series" genres={series.genres} />
          </DetailMeta>
          {series.overview && <DetailOverview>{series.overview}</DetailOverview>}
          <DetailKeyPeople rows={[{ label: 'Created by', people: series.created_by }]} />
          <ViewCastLink hasCast={series.credits.cast.length > 0} />
          <DetailKeywords key={series.id} to="/series" keywords={series.keywords.results} />
        </DetailHeader>
        <div className="flex min-w-0 flex-col gap-8">
          {(nextEpisodeTitle || nextEpisodeNumber || nextEpisodeDate) && (
            <Card className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
              <div className="min-w-0">
                <h2 className="font-semibold text-foreground">Next episode</h2>
                {nextEpisodeTitle && <p className="wrap-anywhere text-muted-foreground">{nextEpisodeTitle}</p>}
              </div>
              <div className="flex flex-wrap items-baseline gap-x-2 text-muted-foreground tabular-nums">
                {nextEpisodeNumber && <span>{nextEpisodeNumber}</span>}
                {nextEpisodeDate && (
                  <time dateTime={nextEpisodeDate} className="font-medium text-foreground">
                    {formatCalendarDate(nextEpisodeDate)}
                  </time>
                )}
              </div>
            </Card>
          )}
          {series.seasons && series.seasons.length > 0 && (
            <SeriesSeasons key={series.id} seriesId={series.id} seasons={series.seasons} />
          )}
        </div>
        <aside
          aria-label="Series details"
          className="flex min-w-0 flex-col gap-2 lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          <DetailWatchAvailability availability={series.watchAvailability} />
          <DetailFacts
            header={
              <RatingsBar
                imdbId={series.imdb_id}
                voteAverage={series.vote_average}
                voteCount={series.vote_count}
                className="gap-6"
              />
            }
            facts={facts}
            links={buildExternalLinks(series.external_ids, 'title', series.homepage)}
          />
        </aside>
      </div>

      <DetailCredits credits={series.credits} />
      <DetailRelatedTitles
        recommendations={series.recommendations.results}
        similar={series.similar.results}
        renderCard={(item, sizes) => <SeriesCard series={item} sizes={sizes} />}
      />
    </PaddedLayout>
  );
}

const SEASON_PICKER_MIN_COUNT = 6;

type SeriesSeason = NonNullable<Awaited<ReturnType<typeof getSeriesDetails>>['seasons']>[number];

function SeriesSeasons({ seriesId, seasons }: { seriesId: number; seasons: SeriesSeason[] }) {
  const [selectedSeason, setSelectedSeason] = useState<string | null>(null);
  const [openSeasons, setOpenSeasons] = useState<string[]>([]);
  const showPicker = seasons.length >= SEASON_PICKER_MIN_COUNT;
  const visibleSeason = showPicker
    ? (seasons.find((season) => season.season_number.toString() === selectedSeason) ??
      seasons.find((season) => season.season_number > 0) ??
      seasons[0])
    : undefined;
  const visibleSeasons = visibleSeason ? [visibleSeason] : seasons;

  const handleSeasonSelect = (value: string | null) => {
    setSelectedSeason(value);
    const picked = seasons.find((season) => season.season_number.toString() === value);
    setOpenSeasons(value && picked && picked.episode_count > 0 ? [value] : []);
  };

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionTitle>Seasons</SectionTitle>
        {visibleSeason && (
          <Select value={visibleSeason.season_number.toString()} onValueChange={handleSeasonSelect}>
            <SelectTrigger aria-label="Choose a season" className="max-w-full">
              <SelectValue>{visibleSeason.name}</SelectValue>
            </SelectTrigger>
            <SelectContent align="end" alignItemWithTrigger={false}>
              <SelectGroup>
                {seasons.map((season) => (
                  <SelectItem key={season.id} value={season.season_number.toString()}>
                    {season.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        )}
      </div>
      <Accordion.Root value={openSeasons} onValueChange={setOpenSeasons} multiple className="mt-3 flex flex-col gap-2">
        {visibleSeasons.map((season) => {
          const seasonPosterSrcSet = buildTmdbPosterSrcSet(season.poster_path, SEASON_POSTER_SRCSET_WIDTHS);
          return (
            <Accordion.Item
              key={season.id}
              value={season.season_number.toString()}
              disabled={season.episode_count === 0}
            >
              <Accordion.Header>
                <Accordion.Trigger className="group flex w-full items-center justify-between gap-2 overflow-hidden rounded-lg border bg-card p-2 backdrop-blur-xl transition-[border-color,background-color] duration-150 hover:border-accent hover:bg-muted data-panel-open:rounded-b-none! data-disabled:pointer-events-none">
                  <div className="flex min-w-0 flex-1 gap-4">
                    {season.poster_path ? (
                      <img
                        loading="lazy"
                        decoding="async"
                        className="aspect-2/3 w-12 shrink-0 self-start rounded-md object-cover shadow-lg"
                        width={48}
                        height={72}
                        src={season.poster_path}
                        srcSet={seasonPosterSrcSet}
                        sizes={seasonPosterSrcSet ? '3rem' : undefined}
                        alt={`season poster of ${season.name}`}
                      />
                    ) : (
                      <div className="grid aspect-2/3 w-12 shrink-0 place-items-center self-start rounded-md bg-card shadow-lg">
                        <ImageIcon className="size-6 text-muted-foreground" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1 text-left">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-lg font-semibold wrap-anywhere text-foreground">{season.name}</div>
                        <Badge variant="secondary" className="font-mono tabular-nums">
                          <StarIcon className="mr-1 size-3 text-muted-foreground" fill="currentColor" />
                          {voteAverageToPercentage(season.vote_average)}
                        </Badge>
                      </div>
                      <div className="text-sm font-medium text-muted-foreground tabular-nums">
                        {season.air_date && `${formatCalendarYear(season.air_date)} ⋅ `}
                        {season.episode_count} {season.episode_count === 1 ? 'Episode' : 'Episodes'}
                      </div>
                      {season.overview && (
                        <p className="mt-2 line-clamp-1 text-sm text-muted-foreground italic">{season.overview}</p>
                      )}
                    </div>
                  </div>
                  <ChevronDownIcon
                    className="mr-2 shrink-0 text-muted-foreground transition-[rotate,color] duration-200 ease-out group-hover:text-foreground group-data-panel-open:rotate-180 in-data-disabled:hidden motion-reduce:transition-colors"
                    aria-hidden
                  />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Panel className="rounded-b-lg border-x border-b bg-card/50">
                <SeasonEpisodes
                  seriesId={seriesId}
                  seasonNumber={season.season_number}
                  episodeCount={season.episode_count}
                />
              </Accordion.Panel>
            </Accordion.Item>
          );
        })}
      </Accordion.Root>
    </section>
  );
}

const MAX_SKELETON_EPISODES = 4;

type SeasonEpisodesProps = {
  seriesId: number;
  seasonNumber: number;
  episodeCount: number;
};

function SeasonEpisodes({ seriesId, seasonNumber, episodeCount }: SeasonEpisodesProps) {
  const { data, isPending, isError, isFetching, refetch } = useQuery(
    seasonDetailsQueryOptions({ seriesId, seasonNumber }),
  );

  if (isPending) {
    return (
      <ul className="divide-y" aria-busy="true" aria-label="Loading episodes">
        {Array.from({ length: Math.min(episodeCount, MAX_SKELETON_EPISODES) }, (_, index) => (
          <li key={index} className="flex gap-4 p-4">
            <Skeleton className="h-20 w-35.5 shrink-0 rounded" />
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

  if (isError) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 p-6 text-center">
        <p className="text-sm text-muted-foreground">Couldn&apos;t load episodes for this season.</p>
        <Button variant="outline" size="sm" disabled={isFetching} onClick={() => void refetch()}>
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

  return (
    <ul className="divide-y">
      {data.episodes.map((episode) => (
        <li
          key={episode.id}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-4"
        >
          {episode.still_path ? (
            <img
              loading="lazy"
              decoding="async"
              width={142}
              height={80}
              className="h-20 w-35.5 max-w-full rounded-md object-cover shadow-lg"
              src={episode.still_path}
              alt={`episode still of ${episode.name}`}
            />
          ) : (
            <div className="grid h-20 w-35.5 max-w-full place-items-center rounded-md bg-card shadow-lg">
              <ImageIcon className="size-6 text-muted-foreground" />
            </div>
          )}
          <Badge variant="secondary" className="justify-self-end font-mono tabular-nums sm:col-start-3 sm:row-start-1">
            <StarIcon className="mr-1 size-3 text-muted-foreground" fill="currentColor" />
            {voteAverageToPercentage(episode.vote_average)}
          </Badge>
          <div className="col-span-2 min-w-0 sm:col-span-1 sm:col-start-2 sm:row-start-1">
            <div className="flex items-baseline gap-2">
              <div className="shrink-0 font-mono text-sm text-muted-foreground tabular-nums">
                {episode.episode_number}.
              </div>
              <div className="flex min-w-0 flex-col">
                <div className="leading-snug font-medium wrap-anywhere text-foreground">{episode.name}</div>
                {(episode.air_date || (episode.runtime != null && episode.runtime > 0)) && (
                  <div className="mt-0.5 text-sm font-medium text-muted-foreground tabular-nums">
                    {episode.air_date && formatCalendarDate(episode.air_date)}
                    {episode.air_date && episode.runtime != null && episode.runtime > 0 && ' ⋅ '}
                    {episode.runtime != null && episode.runtime > 0 && formatMinutesToHHMM(episode.runtime)}
                  </div>
                )}
              </div>
            </div>
            {episode.overview && <p className="mt-3 text-sm text-muted-foreground italic">{episode.overview}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
