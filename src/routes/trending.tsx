import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { createFileRoute, retainSearchParams, stripSearchParams, useNavigate } from '@tanstack/react-router';
import * as v from 'valibot';
import { CardNameToggle } from '@/components/card-name-toggle';
import { LoadMore } from '@/components/load-more';
import { MixedMediaCard } from '@/components/mixed-media-card';
import { FullPageGridPending } from '@/components/route-pending';
import { Field, FieldGroup, FieldLabel, FieldSet } from '@/components/ui/field';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { routeCacheHeaders } from '@/lib/cache';
import { CARD_GRID_SIZE_CLASSES, DEFAULT_CARD_VIEW, EAGER_LIST_ITEMS } from '@/lib/constants';
import { getTmdbMediaKey } from '@/lib/tmdb-pagination';
import { cn } from '@/lib/utils';
import { trendingQueryOptions } from '@/query-options';
import { cardViewEntries, searchField, TrendingMediaTypeSchema } from '@/schemas';
import type { TrendingMediaType } from '@/types';

const TRENDING_MEDIA_OPTIONS = [
  { label: 'All', value: 'all' },
  { label: 'Movies', value: 'movies' },
  { label: 'Series', value: 'tv' },
  { label: 'People', value: 'people' },
] satisfies { label: string; value: TrendingMediaType }[];

const DEFAULT_TRENDING_SEARCH = {
  media: 'all' as TrendingMediaType,
  ...DEFAULT_CARD_VIEW,
  timeWindow: 'day' as 'day' | 'week',
};

export const Route = createFileRoute('/trending')({
  validateSearch: v.object({
    ...cardViewEntries,
    media: searchField(TrendingMediaTypeSchema, DEFAULT_TRENDING_SEARCH.media),
    timeWindow: searchField(v.picklist(['day', 'week']), DEFAULT_TRENDING_SEARCH.timeWindow),
  }),
  search: {
    middlewares: [
      retainSearchParams(Object.keys(DEFAULT_TRENDING_SEARCH) as Array<keyof typeof DEFAULT_TRENDING_SEARCH>),
      stripSearchParams(DEFAULT_TRENDING_SEARCH),
    ],
  },
  loaderDeps: ({ search: { media, timeWindow } }) => ({ media, timeWindow }),

  loader: ({ context, deps }) => context.queryClient.ensureInfiniteQueryData(trendingQueryOptions(deps)),
  headers: routeCacheHeaders('discovery'),
  pendingComponent: FullPageGridPending,
  component: Trending,
});

function Trending() {
  const { cardSize, showNames, showRatings, showYears } = Route.useSearch();
  const deps = Route.useLoaderDeps();
  const { media, timeWindow } = deps;
  const navigate = useNavigate({ from: Route.fullPath });

  const resultsQuery = useSuspenseInfiniteQuery(trendingQueryOptions(deps));
  const { data } = resultsQuery;

  if (data.pages[0]?.totalResults === 0) {
    return <div className="mt-48 grid w-full place-items-center text-muted-foreground">No results</div>;
  }

  return (
    <div className="flex w-full flex-1 flex-col p-4">
      <FieldSet>
        <FieldGroup className="flex-row sm:max-w-md">
          <Field>
            <FieldLabel htmlFor="trending-media">Media</FieldLabel>
            <Select
              items={TRENDING_MEDIA_OPTIONS}
              value={media}
              onValueChange={(value) => navigate({ search: { media: value ?? undefined } })}
            >
              <SelectTrigger id="trending-media">
                <SelectValue placeholder="Select media" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {TRENDING_MEDIA_OPTIONS.map(({ label, value }) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel htmlFor="trending-time-window">Time Window</FieldLabel>
            <Select
              items={[
                { label: 'Day', value: 'day' },
                { label: 'Week', value: 'week' },
              ]}
              value={timeWindow}
              onValueChange={(value) => navigate({ search: { timeWindow: value ?? undefined } })}
            >
              <SelectTrigger id="trending-time-window">
                <SelectValue placeholder="Select time window" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {[
                    { label: 'Day', value: 'day' },
                    { label: 'Week', value: 'week' },
                  ].map(({ label, value }) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>

          <CardNameToggle
            checked={showNames}
            className="self-end sm:h-8"
            onCheckedChange={(showNames) => void navigate({ search: { showNames } })}
          />
        </FieldGroup>
      </FieldSet>

      <div className="w-full">
        <h1 className="mt-4 text-2xl font-semibold text-foreground">Search Results</h1>
        <ul className={cn('grid auto-rows-min gap-4', CARD_GRID_SIZE_CLASSES[cardSize])}>
          {data.pages.map(({ page, results }, pageIndex) =>
            results.map((result, index) => {
              const eager = pageIndex === 0 && index < EAGER_LIST_ITEMS;
              return (
                <li key={`${page}-${getTmdbMediaKey(result)}`}>
                  <MixedMediaCard
                    media={result}
                    eager={eager}
                    showBadge={media === 'all'}
                    showName={showNames}
                    showRating={showRatings}
                    showYear={showYears}
                  />
                </li>
              );
            }),
          )}
        </ul>

        <LoadMore query={resultsQuery} autoLoad />
      </div>
    </div>
  );
}
