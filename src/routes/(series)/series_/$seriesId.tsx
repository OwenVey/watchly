import type { LanguageISO6391 } from '@lorenzopant/tmdb';
import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { CalendarRangeIcon, LayersIcon, TvIcon } from 'lucide-react';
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
import { PaddedLayout } from '@/components/padded-layout';
import { RatingsBar } from '@/components/ratings-bar';
import { SeriesCard } from '@/components/series-card';
import { SeriesSeasons } from '@/components/series-seasons';
import { Card } from '@/components/ui/card';
import { routeCacheHeaders } from '@/lib/cache';
import { LANGUAGES_MAP } from '@/lib/constants';
import { formatCalendarDate, formatYearRange, parseCalendarYear } from '@/lib/date';
import { buildExternalLinks } from '@/lib/external-links';
import { pageHead } from '@/lib/head';
import { omdbQueryOptions, seriesIdQueryOptions } from '@/query-options';
import { seriesIdParams } from '@/schemas';

export const Route = createFileRoute('/(series)/series_/$seriesId')({
  params: seriesIdParams,
  ssr: false,
  loader: async ({ context, params }) => {
    const series = await context.queryClient.query(seriesIdQueryOptions(params.seriesId));
    if (series.imdb_id) {
      // Not awaited: the ratings row suspends on this query and is streamed in when it resolves.
      void context.queryClient.query(omdbQueryOptions(series.imdb_id)).catch(() => undefined);
    }
    return { name: series.name, overview: series.overview };
  },
  headers: routeCacheHeaders('entityDetails'),
  head: ({ loaderData, params }) =>
    pageHead(loaderData?.name, loaderData?.overview, {
      ogImage: `/og/series/${params.seriesId}`,
      ogType: 'video.tv_show',
    }),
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
        {(nextEpisodeTitle || nextEpisodeNumber || nextEpisodeDate) && (
          <Card className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 self-start px-4 py-3 text-sm">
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

      {series.seasons && series.seasons.length > 0 && (
        <SeriesSeasons
          key={series.id}
          seriesId={series.id}
          seasons={series.seasons}
          nextEpisodeSeason={nextEpisode?.season_number}
          className="mt-8"
        />
      )}
      <DetailCredits credits={series.credits} />
      <DetailRelatedTitles
        recommendations={series.recommendations.results}
        similar={series.similar.results}
        renderCard={(item, sizes) => <SeriesCard series={item} sizes={sizes} />}
      />
    </PaddedLayout>
  );
}
