import { MovieReleaseType, MovieReleaseTypeLabel } from '@lorenzopant/tmdb';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, getRouteApi, Link, Outlet, useNavigate } from '@tanstack/react-router';
import { useToggle } from '@uidotdev/usehooks';
import { ArrowDownIcon, ArrowUpIcon, CalendarIcon, FilterIcon, RotateCcwIcon } from 'lucide-react';
import React from 'react';
import { CardViewOptions } from '@/components/card-view-options';
import MultiCombobox from '@/components/multi-combobox';
import { ShowMoreButton } from '@/components/show-more-button';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover.js';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton.js';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip.js';
import { searchCompanies, searchKeywords } from '@/lib/api.functions';
import {
  CARD_GRID_SIZE_CLASSES,
  DEFAULT_CARD_VIEW,
  DEFAULT_MOVIE_SEARCH,
  LANGUAGES_MAP,
  MOVIE_GENRES_MAP,
} from '@/lib/constants';
import { calendarDateToDate, dateToCalendarDate, formatNumericCalendarDate } from '@/lib/date.js';
import { cn, formatMinutesToHHMM, toggleItemInArray } from '@/lib/utils.js';
import { movieWatchProvidersQueryOptions } from '@/query-options';
import type { MovieSearchParams } from '@/schemas';

const LazyCalendar = React.lazy(() =>
  import('@/components/ui/calendar').then((module) => ({ default: module.Calendar })),
);

function CalendarFallback() {
  return <Skeleton className="m-2 h-64 w-56 rounded-md" />;
}

const MoviesRoute = getRouteApi('/(movies)/_sidebar/movies');

const MOVIE_SORT_MAP: Record<MovieSearchParams['sort'], string> = {
  vote_average: 'Rating',
  primary_release_date: 'Release Date',
  revenue: 'Revenue',
  popularity: 'Popularity',
  title: 'Title',
  vote_count: 'Vote Count',
};

const MOVIE_SORT_ITEMS = [
  { value: null, label: 'Select sort' },
  ...Object.entries(MOVIE_SORT_MAP).map(([value, label]) => ({ value, label })),
];

const MOVIE_LANGUAGE_ITEMS = [
  { value: null, label: 'Select language' },
  ...Object.entries(LANGUAGES_MAP).map(([value, label]) => ({ value, label })),
];

export const Route = createFileRoute('/(movies)/_sidebar')({
  loader: ({ context }) => context.queryClient.prefetchQuery(movieWatchProvidersQueryOptions),
  component: MoviesSidebar,
});

function MoviesSidebar() {
  const { cardSize } = MoviesRoute.useSearch();

  return (
    <>
      <Card
        className="sticky top-23.5 left-4 m-4 mr-0 hidden max-h-[calc(100vh-94px-16px)] w-80 flex-col md:flex"
        render={
          <aside>
            <SidebarContent />
          </aside>
        }
      />
      <main className="flex flex-1 flex-col">
        <Sheet>
          <SheetTrigger
            render={
              <Button className="mx-4 mt-4 md:hidden" variant="outline">
                <FilterIcon />
                Filters
              </Button>
            }
          />
          <SheetContent>
            <SidebarContent />
          </SheetContent>
        </Sheet>

        <ul className={cn('grid auto-rows-min gap-4 p-4', CARD_GRID_SIZE_CLASSES[cardSize])}>
          <Outlet />
        </ul>
      </main>
    </>
  );
}

function SidebarContent() {
  return (
    <>
      <div className="flex flex-1 flex-col overflow-y-auto">
        <ViewOptions />
        <Filters />
      </div>
      <ClearFilters />
    </>
  );
}

function ViewOptions() {
  const { cardSize, showNames, showRatings, showYears } = MoviesRoute.useSearch();
  const navigate = useNavigate({ from: '/movies' });

  return (
    <CardViewOptions
      cardSize={cardSize}
      showNames={showNames}
      showRatings={showRatings}
      showYears={showYears}
      onCardSizeChange={(cardSize) => void navigate({ search: { cardSize }, to: '/movies' })}
      onShowNamesChange={(showNames) => void navigate({ search: { showNames }, to: '/movies' })}
      onShowRatingsChange={(showRatings) => void navigate({ search: { showRatings }, to: '/movies' })}
      onShowYearsChange={(showYears) => void navigate({ search: { showYears }, to: '/movies' })}
    />
  );
}

function Filters() {
  const search = MoviesRoute.useSearch();
  const {
    releasedAfter,
    releasedBefore,
    ratingMin,
    ratingMax,
    voteCountMin,
    voteCountMax,
    runtimeMin,
    runtimeMax,
    sort,
    sortDir,
    genres,
    releaseTypes,
    keywords,
    studios,
    originalLanguage,
    watchProviders,
    adult,
  } = search;

  const { data: movieWatchProviders, isPending: providersPending } = useQuery(movieWatchProvidersQueryOptions);
  const navigate = useNavigate({ from: '/movies' });

  const [rating, setRating] = React.useState([ratingMin, ratingMax]);
  const [voteCount, setVoteCount] = React.useState([voteCountMin, voteCountMax]);
  const [runtime, setRuntime] = React.useState([runtimeMin, runtimeMax]);
  const [showAllServices, toggleShowAllServices] = useToggle(false);

  return (
    <>
      <div className="flex items-center justify-between px-4 py-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <FilterIcon className="size-5" />
          Filters
        </h2>
        <span className="text-sm text-muted-foreground">
          {
            (Object.keys(DEFAULT_MOVIE_SEARCH) as Array<keyof typeof DEFAULT_MOVIE_SEARCH>).filter(
              (key) => JSON.stringify(search[key]) !== JSON.stringify(DEFAULT_MOVIE_SEARCH[key]),
            ).length
          }{' '}
          Active
        </span>
      </div>

      <div className="flex flex-col gap-6 p-4">
        {/* Release Date */}
        <div className="flex flex-col gap-1.5">
          <Label>Release Date</Label>
          <div className="flex gap-2">
            <Popover>
              <PopoverTrigger
                render={
                  <Button
                    variant="outline"
                    className={cn(
                      'flex-1 justify-start px-3 text-left font-normal',
                      !releasedAfter && 'text-muted-foreground',
                    )}
                  >
                    <CalendarIcon />
                    {releasedAfter ? formatNumericCalendarDate(releasedAfter) : 'After'}
                  </Button>
                }
              />
              <PopoverContent className="w-auto p-0" align="start">
                <React.Suspense fallback={<CalendarFallback />}>
                  <LazyCalendar
                    mode="single"
                    selected={releasedAfter ? calendarDateToDate(releasedAfter) : undefined}
                    onSelect={(releasedAfter) =>
                      navigate({
                        to: '/movies',
                        search: { releasedAfter: releasedAfter ? dateToCalendarDate(releasedAfter) : undefined },
                      })
                    }
                  />
                </React.Suspense>
              </PopoverContent>
            </Popover>

            <Popover>
              <PopoverTrigger
                render={
                  <Button
                    variant="outline"
                    className={cn(
                      'flex-1 justify-start px-3 text-left font-normal',
                      !releasedBefore && 'text-muted-foreground',
                    )}
                  >
                    <CalendarIcon />
                    {releasedBefore ? formatNumericCalendarDate(releasedBefore) : 'Before'}
                  </Button>
                }
              />
              <PopoverContent className="w-auto p-0" align="start">
                <React.Suspense fallback={<CalendarFallback />}>
                  <LazyCalendar
                    mode="single"
                    selected={releasedBefore ? calendarDateToDate(releasedBefore) : undefined}
                    onSelect={(releasedBefore) =>
                      navigate({
                        to: '/movies',
                        search: { releasedBefore: releasedBefore ? dateToCalendarDate(releasedBefore) : undefined },
                      })
                    }
                  />
                </React.Suspense>
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* Rating */}
        <div className="flex flex-col gap-1.5">
          <Label>Rating</Label>
          <Slider
            className="mt-1 mb-4"
            value={rating}
            onValueChange={(value) => setRating(value as number[])}
            onValueCommitted={(value) => {
              const [ratingMin, ratingMax] = value as [number, number];
              void navigate({ to: '/movies', search: { ratingMin, ratingMax } });
            }}
            defaultValue={[DEFAULT_MOVIE_SEARCH.ratingMin, DEFAULT_MOVIE_SEARCH.ratingMax]}
            min={DEFAULT_MOVIE_SEARCH.ratingMin}
            max={DEFAULT_MOVIE_SEARCH.ratingMax}
            step={1}
            minStepsBetweenValues={1}
            label={(value) => value}
          />
        </div>

        {/* Vote Count */}
        <div className="flex flex-col gap-1.5">
          <Label>Vote Count</Label>
          <Slider
            className="mt-1 mb-4"
            value={voteCount}
            onValueChange={(value) => setVoteCount(value as number[])}
            onValueCommitted={(value) => {
              const [voteCountMin, voteCountMax] = value as [number, number];
              void navigate({ to: '/movies', search: { voteCountMin, voteCountMax } });
            }}
            defaultValue={[DEFAULT_MOVIE_SEARCH.voteCountMin, DEFAULT_MOVIE_SEARCH.voteCountMax]}
            min={DEFAULT_MOVIE_SEARCH.voteCountMin}
            max={DEFAULT_MOVIE_SEARCH.voteCountMax}
            step={1}
            minStepsBetweenValues={1}
            label={(value) => `${value?.toLocaleString()}${value === DEFAULT_MOVIE_SEARCH.voteCountMax ? '+' : ''}`}
          />
        </div>

        {/* Runtime */}
        <div className="flex flex-col gap-1.5">
          <Label>Runtime</Label>
          <Slider
            className="mt-1 mb-4"
            value={runtime}
            onValueChange={(value) => setRuntime(value as number[])}
            onValueCommitted={(value) => {
              const [runtimeMin, runtimeMax] = value as [number, number];
              void navigate({ to: '/movies', search: { runtimeMin, runtimeMax } });
            }}
            defaultValue={[DEFAULT_MOVIE_SEARCH.runtimeMin, DEFAULT_MOVIE_SEARCH.runtimeMax]}
            min={DEFAULT_MOVIE_SEARCH.runtimeMin}
            max={DEFAULT_MOVIE_SEARCH.runtimeMax}
            step={1}
            minStepsBetweenValues={1}
            label={(value) => formatMinutesToHHMM(value ?? 0)}
          />
        </div>

        {/* Sort */}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="sort">Sort By</Label>
          <div className="flex gap-2">
            <Select
              items={MOVIE_SORT_ITEMS}
              value={sort ?? null}
              onValueChange={(sort) =>
                navigate({
                  to: '/movies',
                  search: {
                    sort: (sort ?? DEFAULT_MOVIE_SEARCH.sort) as MovieSearchParams['sort'],
                  },
                })
              }
            >
              <SelectTrigger id="sort" className="flex-1">
                <SelectValue placeholder="Select sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {MOVIE_SORT_ITEMS.map(({ value, label }) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            <Link
              from="/movies"
              to="/movies"
              search={{ sortDir: (sortDir === 'asc' ? 'desc' : 'asc') as MovieSearchParams['sortDir'] }}
              className={cn('shrink-0', buttonVariants({ variant: 'outline', size: 'icon' }))}
            >
              {sortDir === 'asc' ? <ArrowUpIcon /> : <ArrowDownIcon />}
            </Link>
          </div>
        </div>

        {/* Genres */}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="genres">Genres</Label>
          <MultiCombobox
            id="genres"
            placeholder="Select genres"
            items={Object.entries(MOVIE_GENRES_MAP).map(([value, label]) => ({ value, label }))}
            value={genres.map((value) => ({
              value: value.toString(),
              label: MOVIE_GENRES_MAP[value as keyof typeof MOVIE_GENRES_MAP],
            }))}
            onValueChange={(options) =>
              navigate({ to: '/movies', search: { genres: options.map(({ value }) => +value) } })
            }
          />
        </div>

        {/* Release Type */}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="release-types">Release Type</Label>
          <MultiCombobox
            id="release-types"
            placeholder="Select release types"
            items={Object.entries(MovieReleaseTypeLabel).map(([value, label]) => ({ label, value }))}
            value={releaseTypes.map((value) => ({
              value: value.toString(),
              label: MovieReleaseTypeLabel[value],
            }))}
            onValueChange={(options) =>
              navigate({
                to: '/movies',
                search: {
                  releaseTypes: options.map(({ value }) => +value as MovieReleaseType),
                },
              })
            }
          />
        </div>

        {/* Keywords */}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="keywords">Keywords</Label>
          <MultiCombobox
            id="keywords"
            placeholder="Select keywords"
            items={[]}
            value={keywords}
            onValueChange={(keywords) => navigate({ to: '/movies', search: { keywords } })}
            onSearch={(query) => searchKeywords({ data: { query } })}
          />
        </div>

        {/* Studio */}
        <div className="flex flex-col gap-1.5">
          <Label>Studio</Label>
          <MultiCombobox
            id="studio"
            placeholder="Select studios"
            items={[]}
            value={studios}
            onValueChange={(studios) => navigate({ to: '/movies', search: { studios } })}
            onSearch={(query) => searchCompanies({ data: { query } })}
          />
        </div>

        {/* Original Language */}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="original-language">Original Language</Label>
          <Select
            key={originalLanguage}
            items={MOVIE_LANGUAGE_ITEMS}
            value={originalLanguage ?? null}
            onValueChange={(originalLanguage) =>
              navigate({
                to: '/movies',
                search: {
                  originalLanguage: originalLanguage ?? undefined,
                },
              })
            }
          >
            <SelectTrigger id="original-language" className="w-full">
              <SelectValue placeholder="Select language" />
            </SelectTrigger>
            <SelectContent>
              {MOVIE_LANGUAGE_ITEMS.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Streaming Services */}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="streaming-services">Streaming Services</Label>
          <div className="grid grid-cols-5 gap-1">
            {providersPending
              ? Array.from({ length: 10 }).map((_, index) => (
                  <Skeleton className="aspect-square" key={`placeholder-${index}`} />
                ))
              : (movieWatchProviders?.results ?? [])
                  .sort((a, b) => a.display_priority - b.display_priority)
                  .slice(0, showAllServices ? movieWatchProviders?.results.length : 10)
                  .map((provider) => (
                    <Tooltip key={provider.provider_id}>
                      <TooltipTrigger
                        render={
                          <Link
                            from="/movies"
                            to="/movies"
                            search={{
                              watchProviders: toggleItemInArray(watchProviders, provider.provider_id),
                            }}
                            className={cn(
                              'aspect-square overflow-hidden rounded-lg border p-1.5',
                              'outline-none focus-visible:border-foreground focus-visible:ring-1 focus-visible:ring-foreground',
                              watchProviders.includes(provider.provider_id)
                                ? 'border-primary/50 bg-primary/10 hover:border-primary hover:bg-primary/30'
                                : 'bg-muted hover:border-ring hover:bg-accent',
                            )}
                          >
                            {provider.logo_path && (
                              <img
                                loading="lazy"
                                decoding="async"
                                src={provider.logo_path}
                                alt={`${provider.provider_name} logo`}
                                className="rounded-md"
                              />
                            )}
                          </Link>
                        }
                      />
                      <TooltipContent>{provider.provider_name}</TooltipContent>
                    </Tooltip>
                  ))}
          </div>
          <ShowMoreButton className="mt-1 w-full" onClick={() => toggleShowAllServices()} showAll={showAllServices} />
        </div>

        {/* Adult Content */}
        <div className="flex items-center gap-2">
          <Switch
            id="adult-content"
            checked={adult}
            onCheckedChange={(adult) => navigate({ to: '/movies', search: { adult } })}
          />
          <Label htmlFor="adult-content">Include Adult Content</Label>
        </div>
      </div>
    </>
  );
}

function ClearFilters() {
  return (
    <div className="border-t p-4">
      <Link
        from="/movies"
        to="/movies"
        search={{ ...DEFAULT_MOVIE_SEARCH, ...DEFAULT_CARD_VIEW }}
        className={cn('w-full', buttonVariants({ variant: 'outline' }))}
      >
        <RotateCcwIcon />
        Reset
      </Link>
    </div>
  );
}
