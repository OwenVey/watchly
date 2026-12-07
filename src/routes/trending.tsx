import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { Await, createFileRoute, retainSearchParams, stripSearchParams, useNavigate } from '@tanstack/react-router';
import {
  CalendarDaysIcon,
  ClockIcon,
  FilmIcon,
  LayoutGridIcon,
  TvIcon,
  UsersIcon,
  type LucideIcon,
} from 'lucide-react';
import * as v from 'valibot';
import { CardViewOptions } from '@/components/card-view-options';
import { DiscoveryResults } from '@/components/discovery-results';
import { PageHeader } from '@/components/headings';
import { MixedMediaCard } from '@/components/mixed-media-card';
import { DiscoveryGridPending } from '@/components/route-pending';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { routeCacheHeaders } from '@/lib/cache';
import { CARD_GRID_SIZE_CLASSES, DEFAULT_CARD_VIEW } from '@/lib/constants';
import { ogCard, pageHead } from '@/lib/head';
import { GRID_POSTER_SIZES } from '@/lib/poster-sizes';
import { getTmdbMediaKey } from '@/lib/tmdb-pagination';
import { cn } from '@/lib/utils';
import { trendingQueryOptions } from '@/query-options';
import { cardViewEntries, searchField, TrendingMediaTypeSchema } from '@/schemas';
import type { TrendingMediaType } from '@/types';

const TimeWindowSchema = v.picklist(['day', 'week']);
type TimeWindow = v.InferOutput<typeof TimeWindowSchema>;

type SegmentItem<T extends string> = { icon: LucideIcon; label: string; value: T };

const MEDIA_ITEMS = [
  { icon: LayoutGridIcon, label: 'All', value: 'all' },
  { icon: FilmIcon, label: 'Movies', value: 'movies' },
  { icon: TvIcon, label: 'Series', value: 'tv' },
  { icon: UsersIcon, label: 'People', value: 'people' },
] satisfies SegmentItem<TrendingMediaType>[];

const TIME_WINDOW_ITEMS = [
  { icon: ClockIcon, label: 'Today', value: 'day' },
  { icon: CalendarDaysIcon, label: 'This week', value: 'week' },
] satisfies SegmentItem<TimeWindow>[];

/** Single-select segmented control: every option stays visible and switches in one click. */
function SegmentedControl<T extends string>({
  label,
  items,
  value,
  isValue,
  onChange,
}: {
  label: string;
  items: SegmentItem<T>[];
  value: T;
  isValue: (value: unknown) => value is T;
  onChange: (value: T) => void;
}) {
  return (
    <ToggleGroup
      aria-label={label}
      spacing={0}
      size="sm"
      variant="outline"
      value={[value]}
      onValueChange={(values) => {
        const next = values.at(-1);
        if (isValue(next)) onChange(next);
      }}
    >
      {items.map(({ icon: Icon, label, value }) => (
        <ToggleGroupItem key={value} value={value} className="gap-1.5 px-3">
          <Icon className="max-sm:hidden" />
          {label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

const isMediaType = (value: unknown) => v.is(TrendingMediaTypeSchema, value);
const isTimeWindow = (value: unknown) => v.is(TimeWindowSchema, value);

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
  head: () =>
    pageHead('Trending', 'See trending movies, TV series, and people on Watchly.', { ogImage: ogCard('trending') }),
  component: Trending,
});

function Trending() {
  const search = Route.useSearch();
  const { cardSize, media, timeWindow } = search;
  const { resultsReady } = Route.useLoaderData();
  const navigate = useNavigate({ from: Route.fullPath });

  return (
    <div className="flex w-full flex-1 flex-col gap-4 p-4">
      <PageHeader title="Trending">
        <div className="order-last flex w-full flex-wrap items-center gap-2 md:order-0 md:w-auto">
          <SegmentedControl
            label="Media"
            items={MEDIA_ITEMS}
            value={media}
            isValue={isMediaType}
            onChange={(value) => void navigate({ search: { media: value } })}
          />
          <SegmentedControl
            label="Time window"
            items={TIME_WINDOW_ITEMS}
            value={timeWindow}
            isValue={isTimeWindow}
            onChange={(value) => void navigate({ search: { timeWindow: value } })}
          />
        </div>
        <CardViewOptions value={search} onChange={(patch) => void navigate({ search: patch })} />
      </PageHeader>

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
