import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { Await, createFileRoute, retainSearchParams, stripSearchParams, useNavigate } from '@tanstack/react-router';
import * as v from 'valibot';
import { DiscoveryResults } from '@/components/discovery-results';
import { PageTitle } from '@/components/headings';
import { LabeledSelect } from '@/components/labeled-select';
import { LabeledSwitch } from '@/components/labeled-switch';
import { MixedMediaCard } from '@/components/mixed-media-card';
import { DiscoveryGridPending } from '@/components/route-pending';
import { FieldGroup } from '@/components/ui/field';
import { routeCacheHeaders } from '@/lib/cache';
import { CARD_GRID_SIZE_CLASSES, DEFAULT_CARD_VIEW } from '@/lib/constants';
import { pageHead } from '@/lib/head';
import { GRID_POSTER_SIZES } from '@/lib/poster-sizes';
import { getTmdbMediaKey } from '@/lib/tmdb-pagination';
import { cn } from '@/lib/utils';
import { trendingQueryOptions } from '@/query-options';
import { cardViewEntries, searchField, TrendingMediaTypeSchema } from '@/schemas';
import type { TrendingMediaType } from '@/types';

const TimeWindowSchema = v.picklist(['day', 'week']);
type TimeWindow = v.InferOutput<typeof TimeWindowSchema>;

const MEDIA_ITEMS = [
  { label: 'All', value: 'all' },
  { label: 'Movies', value: 'movies' },
  { label: 'Series', value: 'tv' },
  { label: 'People', value: 'people' },
] satisfies { label: string; value: TrendingMediaType }[];

const TIME_WINDOW_ITEMS = [
  { label: 'Day', value: 'day' },
  { label: 'Week', value: 'week' },
] satisfies { label: string; value: TimeWindow }[];

const DEFAULT_TRENDING_SEARCH = {
  ...DEFAULT_CARD_VIEW,
  media: 'all' as TrendingMediaType,
  timeWindow: 'day' as TimeWindow,
};

const TrendingSearchSchema = v.object({
  ...cardViewEntries,
  media: searchField(TrendingMediaTypeSchema, DEFAULT_TRENDING_SEARCH.media),
  timeWindow: searchField(TimeWindowSchema, DEFAULT_TRENDING_SEARCH.timeWindow),
});

export const Route = createFileRoute('/trending')({
  validateSearch: TrendingSearchSchema,
  search: {
    middlewares: [
      retainSearchParams(Object.keys(DEFAULT_TRENDING_SEARCH) as Array<keyof typeof DEFAULT_TRENDING_SEARCH>),
      stripSearchParams(DEFAULT_TRENDING_SEARCH),
    ],
  },
  loaderDeps: ({ search: { media, timeWindow } }) => ({ media, timeWindow }),
  loader: async ({ context, deps }) => {
    const resultsReady = context.queryClient.infiniteQuery(trendingQueryOptions(deps)).then(() => undefined);
    // Resolve server errors before sending an HTML response that can be cached.
    if (typeof window === 'undefined') await resultsReady;
    return { resultsReady };
  },
  headers: routeCacheHeaders('discovery'),
  head: () => pageHead('Trending', 'See trending movies, TV series, and people on Watchly.'),
  component: Trending,
});

function Trending() {
  const { cardSize, media, timeWindow, showNames } = Route.useSearch();
  const { resultsReady } = Route.useLoaderData();
  const navigate = useNavigate({ from: Route.fullPath });

  return (
    <div className="flex w-full flex-1 flex-col gap-4 p-4">
      <PageTitle className="sr-only">Trending</PageTitle>
      <FieldGroup className="flex-row flex-wrap gap-4 sm:max-w-md">
        <LabeledSelect
          className="min-w-32 flex-1"
          label="Media"
          items={MEDIA_ITEMS}
          value={media}
          placeholder="Select media"
          onChange={(value) => void navigate({ search: { media: value ?? undefined } })}
        />
        <LabeledSelect
          className="min-w-32 flex-1"
          label="Time Window"
          items={TIME_WINDOW_ITEMS}
          value={timeWindow}
          placeholder="Select time window"
          onChange={(value) => void navigate({ search: { timeWindow: value ?? undefined } })}
        />
        <LabeledSwitch
          label="Show names"
          checked={showNames}
          className="self-end sm:h-8"
          onCheckedChange={(showNames) => void navigate({ search: { showNames } })}
        />
      </FieldGroup>

      <ul className={cn('grid auto-rows-min gap-4', CARD_GRID_SIZE_CLASSES[cardSize])}>
        <Await key={`${media}:${timeWindow}`} promise={resultsReady} fallback={<DiscoveryGridPending />}>
          {() => <TrendingResults />}
        </Await>
      </ul>
    </div>
  );
}

function TrendingResults() {
  const { cardSize, media, showNames, showRatings, showYears } = Route.useSearch();
  const sizes = GRID_POSTER_SIZES[cardSize];
  const resultsQuery = useSuspenseInfiniteQuery(trendingQueryOptions(Route.useLoaderDeps()));

  return (
    <DiscoveryResults
      query={resultsQuery}
      getKey={getTmdbMediaKey}
      renderCard={(result, eager) => (
        <MixedMediaCard
          media={result}
          sizes={sizes}
          eager={eager}
          showBadge={media === 'all'}
          showName={showNames}
          showRating={showRatings}
          showYear={showYears}
        />
      )}
    />
  );
}
