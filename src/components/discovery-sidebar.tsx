import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useToggle } from '@uidotdev/usehooks';
import { ArrowDownIcon, ArrowUpIcon, FilterIcon, RotateCcwIcon } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { CardViewOptions } from '@/components/card-view-options';
import { DateFilterPopover } from '@/components/date-filter-popover';
import { FilterRangeSlider } from '@/components/filter-range-slider';
import MultiCombobox from '@/components/multi-combobox';
import { ShowMoreButton } from '@/components/show-more-button';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { CARD_GRID_SIZE_CLASSES, DEFAULT_DISCOVERY_SEARCH, LANGUAGES_MAP, type CardSize } from '@/lib/constants';
import { cn, toggleItemInArray } from '@/lib/utils';
import type { movieWatchProvidersQueryOptions } from '@/query-options';
import type { MovieSearchParams, SeriesSearchParams } from '@/schemas';

type DiscoveryPath = '/movies' | '/series';
type SharedSearch = Omit<Pick<MovieSearchParams, keyof MovieSearchParams & keyof SeriesSearchParams>, 'sort'>;

const LANGUAGE_ITEMS = [
  { value: null, label: 'Select language' },
  ...Object.entries(LANGUAGES_MAP).map(([value, label]) => ({
    value: value as keyof typeof LANGUAGES_MAP,
    label,
  })),
];

export function DiscoveryLayout({
  cardSize,
  sidebar,
  children,
}: {
  cardSize: CardSize;
  sidebar: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <Card
        className="sticky top-23.5 left-4 m-4 mr-0 hidden max-h-[calc(100vh-94px-16px)] w-80 flex-col md:flex"
        render={<aside />}
      >
        {sidebar}
      </Card>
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
          <SheetContent>{sidebar}</SheetContent>
        </Sheet>

        <ul className={cn('grid auto-rows-min gap-4 p-4', CARD_GRID_SIZE_CLASSES[cardSize])}>{children}</ul>
      </main>
    </>
  );
}

type DateRangeProps = {
  label: string;
  accessiblePrefix: string;
  after: string | undefined;
  before: string | undefined;
  onAfterChange: (value: string | undefined) => void;
  onBeforeChange: (value: string | undefined) => void;
};

export function DiscoveryDateRange({
  label,
  accessiblePrefix,
  after,
  before,
  onAfterChange,
  onBeforeChange,
}: DateRangeProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      <div className="flex gap-2">
        <DateFilterPopover
          label="After"
          accessibleLabel={`${accessiblePrefix} after`}
          value={after}
          onChange={onAfterChange}
        />
        <DateFilterPopover
          label="Before"
          accessibleLabel={`${accessiblePrefix} before`}
          value={before}
          onChange={onBeforeChange}
        />
      </div>
    </div>
  );
}

export function DiscoverySelect<Value extends string>({
  id,
  items,
  value,
  placeholder,
  onChange,
}: {
  id: string;
  items: { value: Value | null; label: string }[];
  value: Value | null;
  placeholder: string;
  onChange: (value: Value | null) => void;
}) {
  return (
    <Select items={items} value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {items.map(({ value, label }) => (
          <SelectItem key={value ?? 'placeholder'} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

type DiscoverySidebarProps<Sort extends string> = {
  to: DiscoveryPath;
  search: SharedSearch & { sort: Sort };
  updateSearch: (patch: Partial<SharedSearch & { sort: Sort }>) => void;
  activeFilterCount: number;
  resetSearch: Partial<MovieSearchParams> | Partial<SeriesSearchParams>;
  sortItems: { value: Sort | null; label: string }[];
  genreLabels: Partial<Record<number, string>>;
  providerOptions: typeof movieWatchProvidersQueryOptions;
  studioLabel: string;
  dateRange: ReactNode;
  runtime?: ReactNode;
  mediaFilters: ReactNode;
  networks?: ReactNode;
};

export function DiscoverySidebar<Sort extends string>({
  to,
  search,
  updateSearch,
  activeFilterCount,
  resetSearch,
  sortItems,
  genreLabels,
  providerOptions,
  studioLabel,
  dateRange,
  runtime,
  mediaFilters,
  networks,
}: DiscoverySidebarProps<Sort>) {
  const id = useId();
  const {
    adult,
    genres,
    keywords,
    originalLanguage,
    ratingMin,
    ratingMax,
    sort,
    sortDir,
    studios,
    voteCountMin,
    voteCountMax,
    watchProviders,
  } = search;
  const defaults = DEFAULT_DISCOVERY_SEARCH;

  return (
    <>
      <div className="flex flex-1 flex-col overflow-y-auto">
        <CardViewOptions
          cardSize={search.cardSize}
          showNames={search.showNames}
          showRatings={search.showRatings}
          showYears={search.showYears}
          onCardSizeChange={(cardSize) => updateSearch({ cardSize })}
          onShowNamesChange={(showNames) => updateSearch({ showNames })}
          onShowRatingsChange={(showRatings) => updateSearch({ showRatings })}
          onShowYearsChange={(showYears) => updateSearch({ showYears })}
        />
        <div className="flex items-center justify-between px-4 py-2">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <FilterIcon className="size-5" />
            Filters
          </h2>
          <span className="text-sm text-muted-foreground">{activeFilterCount} Active</span>
        </div>

        <div className="flex flex-col gap-6 p-4">
          {dateRange}
          <FilterRangeSlider
            label="Rating"
            value={[ratingMin, ratingMax]}
            min={defaults.ratingMin}
            max={defaults.ratingMax}
            formatLabel={(value) => value}
            onCommit={([ratingMin, ratingMax]) => updateSearch({ ratingMin, ratingMax })}
          />
          <FilterRangeSlider
            label="Vote Count"
            value={[voteCountMin, voteCountMax]}
            min={defaults.voteCountMin}
            max={defaults.voteCountMax}
            formatLabel={(value) => `${value?.toLocaleString('en-US')}${value === defaults.voteCountMax ? '+' : ''}`}
            onCommit={([voteCountMin, voteCountMax]) => updateSearch({ voteCountMin, voteCountMax })}
          />
          {runtime}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${id}-sort`}>Sort By</Label>
            <div className="flex gap-2">
              <DiscoverySelect
                id={`${id}-sort`}
                items={sortItems}
                value={sort}
                placeholder="Select sort"
                onChange={(value) => updateSearch({ sort: value ?? undefined })}
              />
              <Link
                from={to}
                to={to}
                search={{ sortDir: sortDir === 'asc' ? 'desc' : 'asc' }}
                aria-label={sortDir === 'asc' ? 'Sort descending' : 'Sort ascending'}
                className={cn('shrink-0', buttonVariants({ variant: 'outline', size: 'icon' }))}
              >
                {sortDir === 'asc' ? <ArrowUpIcon /> : <ArrowDownIcon />}
              </Link>
            </div>
          </div>

          <MultiCombobox
            label="Genres"
            placeholder="Select genres"
            items={Object.entries(genreLabels).map(([value, label]) => ({ value, label: label ?? value }))}
            value={genres.map((id) => ({ value: String(id), label: genreLabels[id] ?? String(id) }))}
            onValueChange={(options) => updateSearch({ genres: options.map(({ value }) => Number(value)) })}
          />
          {mediaFilters}
          <MultiCombobox
            label="Keywords"
            placeholder="Select keywords"
            value={keywords}
            onValueChange={(keywords) => updateSearch({ keywords })}
            lookup="keyword"
          />
          <MultiCombobox
            label={studioLabel}
            placeholder="Select studios"
            value={studios}
            onValueChange={(studios) => updateSearch({ studios })}
            lookup="company"
          />
          {networks}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${id}-language`}>Original Language</Label>
            <DiscoverySelect
              key={originalLanguage}
              id={`${id}-language`}
              items={LANGUAGE_ITEMS}
              value={originalLanguage ?? null}
              placeholder="Select language"
              onChange={(value) => updateSearch({ originalLanguage: value ?? undefined })}
            />
          </div>
          <WatchProviderFilter to={to} selected={watchProviders} options={providerOptions} />

          <div className="flex items-center gap-2">
            <Switch id={`${id}-adult`} checked={adult} onCheckedChange={(adult) => updateSearch({ adult })} />
            <Label htmlFor={`${id}-adult`}>Include Adult Content</Label>
          </div>
        </div>
      </div>

      <div className="border-t p-4">
        <Link from={to} to={to} search={resetSearch} className={cn('w-full', buttonVariants({ variant: 'outline' }))}>
          <RotateCcwIcon />
          Reset
        </Link>
      </div>
    </>
  );
}

const PROVIDER_PREVIEW_COUNT = 10;

function WatchProviderFilter({
  to,
  selected,
  options,
}: {
  to: DiscoveryPath;
  selected: number[];
  options: typeof movieWatchProvidersQueryOptions;
}) {
  const { data, isPending } = useQuery(options);
  const [showAll, toggleShowAll] = useToggle(false);
  const providers = data?.results ?? [];
  const visibleProviders = showAll ? providers : providers.slice(0, PROVIDER_PREVIEW_COUNT);

  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm leading-none font-medium">Streaming Services</legend>
      <div className="grid grid-cols-5 gap-1">
        {isPending
          ? Array.from({ length: PROVIDER_PREVIEW_COUNT }, (_, index) => (
              <Skeleton className="aspect-square" key={`placeholder-${index}`} />
            ))
          : visibleProviders.map(({ provider_id, provider_name, logo_path }) => (
              <Tooltip key={provider_id}>
                <TooltipTrigger
                  render={
                    <Link
                      from={to}
                      to={to}
                      search={{ watchProviders: toggleItemInArray(selected, provider_id) }}
                      aria-label={provider_name}
                      className={cn(
                        'aspect-square overflow-hidden rounded-lg border p-1.5',
                        'outline-none focus-visible:border-foreground focus-visible:ring-1 focus-visible:ring-foreground',
                        selected.includes(provider_id)
                          ? 'border-primary/50 bg-primary/10 hover:border-primary hover:bg-primary/30'
                          : 'bg-muted hover:border-ring hover:bg-accent',
                      )}
                    >
                      {logo_path && (
                        <img loading="lazy" decoding="async" src={logo_path} alt="" className="rounded-md" />
                      )}
                    </Link>
                  }
                />
                <TooltipContent>{provider_name}</TooltipContent>
              </Tooltip>
            ))}
      </div>
      <ShowMoreButton className="mt-1 w-full" onClick={() => toggleShowAll()} showAll={showAll} />
    </fieldset>
  );
}
