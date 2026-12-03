import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useToggle } from '@uidotdev/usehooks';
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, ChevronDownIcon, FilterIcon, RotateCcwIcon } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { CardViewOptions } from '@/components/card-view-options';
import { DateFilterPopover } from '@/components/date-filter-popover';
import { FilterRangeSlider } from '@/components/filter-range-slider';
import { LanguageCombobox } from '@/components/language-combobox';
import MultiCombobox from '@/components/multi-combobox';
import { ShowMoreButton } from '@/components/show-more-button';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetClose, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { CARD_GRID_SIZE_CLASSES, DEFAULT_DISCOVERY_SEARCH, type CardSize } from '@/lib/constants';
import { cn, countActiveFilters, toggleItemInArray } from '@/lib/utils';
import type { movieWatchProvidersQueryOptions } from '@/query-options';
import { RATING_STEP, type MovieSearchParams, type SeriesSearchParams } from '@/schemas';
import type { DiscoveryPath } from '@/types';

type SharedSearch = Omit<Pick<MovieSearchParams, keyof MovieSearchParams & keyof SeriesSearchParams>, 'sort'>;

/**
 * Vote counts span 0 to tens of thousands, so the slider snaps to stops instead of moving linearly. The last stop is
 * the open-ended default (`10K+`).
 */
const VOTE_COUNT_STOPS = [0, 10, 50, 100, 250, 500, 1000, 2500, 5000, DEFAULT_DISCOVERY_SEARCH.voteCountMax] as const;
const COMPACT_NUMBER = new Intl.NumberFormat('en-US', { notation: 'compact' });

/** Genre matching only matters once two or more genres are selected. */
const GENRE_MATCH_THRESHOLD = 2;

const CONTENT_FILTER_DEFAULTS = {
  genres: DEFAULT_DISCOVERY_SEARCH.genres,
  genresMatch: DEFAULT_DISCOVERY_SEARCH.genresMatch,
  keywords: DEFAULT_DISCOVERY_SEARCH.keywords,
  originalLanguage: DEFAULT_DISCOVERY_SEARCH.originalLanguage,
};

const PRODUCTION_FILTER_DEFAULTS = {
  studios: DEFAULT_DISCOVERY_SEARCH.studios,
  adult: DEFAULT_DISCOVERY_SEARCH.adult,
};

const RATING_FILTER_DEFAULTS = {
  ratingMin: DEFAULT_DISCOVERY_SEARCH.ratingMin,
  ratingMax: DEFAULT_DISCOVERY_SEARCH.ratingMax,
  voteCountMin: DEFAULT_DISCOVERY_SEARCH.voteCountMin,
  voteCountMax: DEFAULT_DISCOVERY_SEARCH.voteCountMax,
};

function ActiveFilterBadge({ count }: { count: number }) {
  if (count === 0) {
    return null;
  }

  return (
    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary/15 px-1.5 text-xs font-semibold text-primary tabular-nums">
      <span className="sr-only">Active filters: </span>
      {count}
    </span>
  );
}

/** Singular and plural names for the titles being browsed, e.g. movie/movies. */
export type ResultNoun = { one: string; other: string };

/** `undefined` while the first page of results is loading. */
type ResultCount = number | undefined;

function formatResultCount(count: number, noun: ResultNoun) {
  return `${count.toLocaleString('en-US')} ${count === 1 ? noun.one : noun.other}`;
}

export function DiscoveryLayout({
  cardSize,
  activeFilterCount,
  resultCount,
  resultNoun,
  sidebar,
  children,
}: {
  cardSize: CardSize;
  activeFilterCount: number;
  resultCount: ResultCount;
  resultNoun: ResultNoun;
  sidebar: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <Card
        className="sticky top-23.5 left-4 m-4 mr-0 hidden max-h-[calc(100vh-94px-16px)] w-80 shrink-0 flex-col gap-0 py-0 md:flex"
        render={<aside />}
      >
        {sidebar}
      </Card>
      <main className="flex min-w-0 flex-1 flex-col">
        <Sheet>
          <SheetTrigger
            render={
              <Button className="mx-4 mt-4 md:hidden" variant="outline">
                <FilterIcon />
                Filters
                <ActiveFilterBadge count={activeFilterCount} />
              </Button>
            }
          />
          <SheetContent className="gap-0" showCloseButton={false}>
            {sidebar}
            <div className="border-t p-4">
              <SheetClose
                render={
                  <Button className="w-full">
                    {resultCount === undefined ? 'Show results' : `Show ${formatResultCount(resultCount, resultNoun)}`}
                  </Button>
                }
              />
            </div>
          </SheetContent>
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
  /** Sets both bounds in one navigation, used by the presets menu. */
  onRangeChange: (after: string | undefined, before: string | undefined) => void;
};

const CURRENT_YEAR = new Date().getFullYear();
const YEARS_IN_RECENT_PRESET = 5;
const OLDEST_DECADE_PRESET = 1990;
const DECADE = 10;

type DatePreset = { label: string; after: string | undefined; before: string | undefined };

const decadePreset = (startYear: number): DatePreset => ({
  label: `${startYear}s`,
  after: `${startYear}-01-01`,
  before: `${startYear + DECADE - 1}-12-31`,
});

const currentDecade = CURRENT_YEAR - (CURRENT_YEAR % DECADE);

const DATE_PRESETS: DatePreset[] = [
  { label: 'This year', after: `${CURRENT_YEAR}-01-01`, before: undefined },
  {
    label: `Last ${YEARS_IN_RECENT_PRESET} years`,
    after: `${CURRENT_YEAR - YEARS_IN_RECENT_PRESET}-01-01`,
    before: undefined,
  },
  ...Array.from({ length: (currentDecade - OLDEST_DECADE_PRESET) / DECADE + 1 }, (_, index) =>
    decadePreset(currentDecade - index * DECADE),
  ),
  { label: `Before ${OLDEST_DECADE_PRESET}`, after: undefined, before: `${OLDEST_DECADE_PRESET - 1}-12-31` },
];

function DatePresetsMenu({
  label,
  onSelect,
}: {
  label: string;
  onSelect: (after: string | undefined, before: string | undefined) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`${label} presets`}
        className="-my-1 flex items-center gap-0.5 rounded-sm px-1 py-0.5 text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-popup-open:text-foreground"
      >
        Presets
        <ChevronDownIcon className="size-3" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" positionMethod="fixed" className="w-40">
        {DATE_PRESETS.map((preset) => (
          <DropdownMenuItem key={preset.label} onClick={() => onSelect(preset.after, preset.before)}>
            {preset.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function DiscoveryDateRange({
  label,
  accessiblePrefix,
  after,
  before,
  onAfterChange,
  onBeforeChange,
  onRangeChange,
}: DateRangeProps) {
  // Each date button has its own accessible name (e.g. "Released after"), so the label is visual only.
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm leading-none font-medium">{label}</span>
        <DatePresetsMenu label={label} onSelect={onRangeChange} />
      </div>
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

function FilterSection({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4 border-t px-4 py-5 first:border-t-0">
      <div className="flex min-h-4 items-center justify-between">
        <h3 id={headingId} className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

type FilterDefaults = Partial<MovieSearchParams> | Partial<SeriesSearchParams>;

/** Shows a section's Clear link only while one of its filters differs from its default. */
function SectionClearLink({
  to,
  search,
  defaults,
  label,
}: {
  to: DiscoveryPath;
  search: Record<string, unknown>;
  defaults: FilterDefaults;
  label: string;
}) {
  if (countActiveFilters(search, defaults) === 0) {
    return null;
  }

  return (
    <Link
      from={to}
      to={to}
      search={defaults}
      aria-label={`Clear ${label}`}
      className="rounded-sm text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      Clear
    </Link>
  );
}

type SortItem<Sort extends string> = { value: Sort; label: string };

function SortControl<Sort extends string>({
  to,
  items,
  sort,
  sortDir,
  onSortChange,
}: {
  to: DiscoveryPath;
  items: SortItem<Sort>[];
  sort: Sort;
  sortDir: SharedSearch['sortDir'];
  onSortChange: (sort: Sort) => void;
}) {
  const isAscending = sortDir === 'asc';
  const directionLabel = isAscending ? 'Ascending' : 'Descending';

  return (
    <div className="flex gap-2">
      <Select items={items} value={sort} onValueChange={(value) => value && onSortChange(value)}>
        <SelectTrigger aria-label="Sort by" className="flex-1">
          <SelectValue />
        </SelectTrigger>
        <SelectContent positionMethod="fixed">
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Tooltip>
        <TooltipTrigger
          render={
            <Link
              from={to}
              to={to}
              search={{ sortDir: isAscending ? 'desc' : 'asc' }}
              aria-label={`${directionLabel}. Switch to ${isAscending ? 'descending' : 'ascending'}`}
              className={cn('shrink-0', buttonVariants({ variant: 'outline', size: 'icon' }))}
            >
              {isAscending ? <ArrowUpIcon /> : <ArrowDownIcon />}
            </Link>
          }
        />
        <TooltipContent>{directionLabel}</TooltipContent>
      </Tooltip>
    </div>
  );
}

function GenreMatchToggle({
  value,
  onChange,
}: {
  value: SharedSearch['genresMatch'];
  onChange: (value: SharedSearch['genresMatch']) => void;
}) {
  return (
    <div className="-mt-1.5 -mb-0.5 flex items-center gap-1.5">
      <span className="text-xs text-muted-foreground">Match</span>
      <ToggleGroup
        aria-label="Match genres"
        spacing={0}
        size="sm"
        variant="outline"
        value={[value]}
        onValueChange={(values) => {
          const next = values.at(-1);
          if (next === 'any' || next === 'all') {
            onChange(next);
          }
        }}
      >
        <ToggleGroupItem value="any" aria-label="Any selected genre" className="h-5 px-2 text-xs">
          Any
        </ToggleGroupItem>
        <ToggleGroupItem value="all" aria-label="All selected genres" className="h-5 px-2 text-xs">
          All
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}

function AdultContentSwitch({
  checked,
  onCheckedChange,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  const id = useId();

  return (
    <div className="flex items-center justify-between gap-4">
      <Label htmlFor={id}>Include adult titles</Label>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

type DiscoverySidebarProps<Sort extends string> = {
  to: DiscoveryPath;
  search: SharedSearch & { sort: Sort };
  updateSearch: (patch: Partial<SharedSearch & { sort: Sort }>) => void;
  activeFilterCount: number;
  /** Filter defaults to navigate to on reset; sort and display settings are left as they are. */
  resetSearch: FilterDefaults;
  resultCount: ResultCount;
  resultNoun: ResultNoun;
  sortItems: SortItem<Sort>[];
  genreLabels: Partial<Record<number, string>>;
  providerOptions: typeof movieWatchProvidersQueryOptions;
  /** Release-related filters: date range plus media-specific fields such as runtime or status. */
  releaseFilters: ReactNode;
  /** Defaults for every field in `releaseFilters`, used by that section's Clear link. */
  releaseDefaults: FilterDefaults;
  /** Media-specific production filters, e.g. TV networks. */
  productionFilters?: ReactNode;
  /** Defaults for the fields in `productionFilters`, cleared alongside studios and adult titles. */
  productionDefaults?: FilterDefaults;
};

export function DiscoverySidebar<Sort extends string>({
  to,
  search,
  updateSearch,
  activeFilterCount,
  resetSearch,
  resultCount,
  resultNoun,
  sortItems,
  genreLabels,
  providerOptions,
  releaseFilters,
  releaseDefaults,
  productionFilters,
  productionDefaults,
}: DiscoverySidebarProps<Sort>) {
  const {
    adult,
    genres,
    genresMatch,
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
      <div className="flex h-15 shrink-0 items-center gap-2 border-b px-4">
        <div className="flex flex-col gap-1">
          {/* Fixed to the badge's height so the row doesn't grow when the badge appears. */}
          <div className="flex h-5 items-center gap-2">
            <h2 className="text-base leading-none font-semibold">Filters</h2>
            <ActiveFilterBadge count={activeFilterCount} />
          </div>
          {resultCount === undefined ? (
            <Skeleton className="h-3 w-20" />
          ) : (
            <p aria-live="polite" className="text-xs leading-none text-muted-foreground tabular-nums">
              {formatResultCount(resultCount, resultNoun)}
            </p>
          )}
        </div>
        <div className="ml-auto flex items-center gap-1">
          {activeFilterCount > 0 ? (
            <Link
              from={to}
              to={to}
              search={resetSearch}
              className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'text-muted-foreground')}
            >
              <RotateCcwIcon />
              Reset
            </Link>
          ) : (
            <Button variant="ghost" size="sm" disabled className="text-muted-foreground">
              <RotateCcwIcon />
              Reset
            </Button>
          )}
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
        </div>
      </div>

      <div className="flex flex-1 flex-col overflow-y-auto">
        <FilterSection title="Sort">
          <SortControl
            to={to}
            items={sortItems}
            sort={sort}
            sortDir={sortDir}
            onSortChange={(nextSort) => updateSearch({ sort: nextSort })}
          />
        </FilterSection>

        <FilterSection
          title="Where to watch"
          action={
            <SectionClearLink
              to={to}
              search={search}
              defaults={{ watchProviders: defaults.watchProviders }}
              label="streaming services"
            />
          }
        >
          <WatchProviderFilter to={to} selected={watchProviders} options={providerOptions} />
        </FilterSection>

        <FilterSection
          title="Content"
          action={
            <SectionClearLink to={to} search={search} defaults={CONTENT_FILTER_DEFAULTS} label="content filters" />
          }
        >
          <MultiCombobox
            label="Genres"
            placeholder="Any genre"
            items={Object.entries(genreLabels).map(([value, label]) => ({ value, label: label ?? value }))}
            value={genres.map((id) => ({ value: String(id), label: genreLabels[id] ?? String(id) }))}
            onValueChange={(options) =>
              updateSearch({
                genres: options.map(({ value }) => Number(value)),
                // Fall back to "any" once matching no longer applies, so a stale "all" can't linger in the URL.
                ...(options.length < GENRE_MATCH_THRESHOLD && { genresMatch: defaults.genresMatch }),
              })
            }
            labelAction={
              genres.length >= GENRE_MATCH_THRESHOLD && (
                <GenreMatchToggle value={genresMatch} onChange={(genresMatch) => updateSearch({ genresMatch })} />
              )
            }
          />
          <MultiCombobox
            label="Keywords"
            placeholder="Search keywords"
            value={keywords}
            onValueChange={(keywords) => updateSearch({ keywords })}
            lookup="keyword"
          />
          <LanguageCombobox
            label="Original language"
            value={originalLanguage}
            onChange={(originalLanguage) => updateSearch({ originalLanguage })}
          />
        </FilterSection>

        <FilterSection
          title="Release"
          action={<SectionClearLink to={to} search={search} defaults={releaseDefaults} label="release filters" />}
        >
          {releaseFilters}
        </FilterSection>

        <FilterSection
          title="Ratings"
          action={<SectionClearLink to={to} search={search} defaults={RATING_FILTER_DEFAULTS} label="ratings" />}
        >
          <FilterRangeSlider
            label="TMDB rating"
            value={[ratingMin, ratingMax]}
            min={defaults.ratingMin}
            max={defaults.ratingMax}
            step={RATING_STEP}
            formatValue={(value) => `★ ${value}`}
            onCommit={([ratingMin, ratingMax]) => updateSearch({ ratingMin, ratingMax })}
          />
          <FilterRangeSlider
            label="Vote count"
            value={[voteCountMin, voteCountMax]}
            steps={VOTE_COUNT_STOPS}
            formatValue={(value) => COMPACT_NUMBER.format(value)}
            onCommit={([voteCountMin, voteCountMax]) => updateSearch({ voteCountMin, voteCountMax })}
          />
        </FilterSection>

        <FilterSection
          title="Production"
          action={
            <SectionClearLink
              to={to}
              search={search}
              defaults={{ ...PRODUCTION_FILTER_DEFAULTS, ...productionDefaults }}
              label="production filters"
            />
          }
        >
          <MultiCombobox
            label="Studios"
            placeholder="Search studios"
            value={studios}
            onValueChange={(studios) => updateSearch({ studios })}
            lookup="company"
          />
          {productionFilters}
          <AdultContentSwitch checked={adult} onCheckedChange={(adult) => updateSearch({ adult })} />
        </FilterSection>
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
  // Collapsed, keep any selected service visible even if it ranks below the preview cutoff.
  const visibleProviders = showAll
    ? providers
    : providers.filter(({ provider_id }, index) => index < PROVIDER_PREVIEW_COUNT || selected.includes(provider_id));

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-5 gap-1.5">
        {isPending
          ? Array.from({ length: PROVIDER_PREVIEW_COUNT }, (_, index) => (
              <Skeleton className="aspect-square" key={`placeholder-${index}`} />
            ))
          : visibleProviders.map(({ provider_id, provider_name, logo_path }) => {
              const isSelected = selected.includes(provider_id);
              return (
                <Tooltip key={provider_id}>
                  <TooltipTrigger
                    render={
                      <Link
                        from={to}
                        to={to}
                        search={{ watchProviders: toggleItemInArray(selected, provider_id) }}
                        aria-label={isSelected ? `${provider_name}, selected` : provider_name}
                        className={cn(
                          'relative aspect-square rounded-lg p-0.5 ring-2 transition-shadow outline-none focus-visible:ring-ring',
                          isSelected ? 'ring-primary' : 'ring-transparent hover:ring-border',
                        )}
                      >
                        {logo_path && (
                          <img loading="lazy" decoding="async" src={logo_path} alt="" className="rounded-md" />
                        )}
                        {isSelected && (
                          <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-primary text-primary-foreground ring-2 ring-card">
                            <CheckIcon className="size-2.5" strokeWidth={3} />
                          </span>
                        )}
                      </Link>
                    }
                  />
                  <TooltipContent>{provider_name}</TooltipContent>
                </Tooltip>
              );
            })}
      </div>
      {providers.length > PROVIDER_PREVIEW_COUNT && (
        <ShowMoreButton
          className="self-center"
          showAll={showAll}
          moreLabel={`Show all ${providers.length}`}
          lessLabel="Show fewer"
          onClick={() => toggleShowAll()}
        />
      )}
    </div>
  );
}
