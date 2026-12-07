import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useToggle } from '@uidotdev/usehooks';
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, ChevronDownIcon, FilterIcon, RotateCcwIcon } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { CardViewOptions, type CardViewSettings } from '@/components/card-view-options';
import { DateFilterPopover } from '@/components/date-filter-popover';
import { FilterRangeSlider } from '@/components/filter-range-slider';
import { groupLabelClassName, PageHeader } from '@/components/headings';
import { LabeledSwitch } from '@/components/labeled-switch';
import { LanguageCombobox } from '@/components/language-combobox';
import MultiCombobox from '@/components/multi-combobox';
import { ShowMoreButton } from '@/components/show-more-button';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Field, FieldGroup, FieldTitle } from '@/components/ui/field';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetClose, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { CARD_GRID_SIZE_CLASSES, DEFAULT_DISCOVERY_SEARCH } from '@/lib/constants';
import { cn, countActiveFilters, toggleItemInArray } from '@/lib/utils';
import type { movieWatchProvidersQueryOptions } from '@/query-options';
import { GENRE_MATCH_THRESHOLD, RATING_STEP, type MovieSearchParams, type SeriesSearchParams } from '@/schemas';
import type { DiscoveryPath } from '@/types';

type SharedSearch = Omit<Pick<MovieSearchParams, keyof MovieSearchParams & keyof SeriesSearchParams>, 'sort'>;

/**
 * Vote counts span 0 to tens of thousands, so the slider snaps to stops instead of moving linearly. The last stop is
 * the open-ended default (`10K+`).
 */
const VOTE_COUNT_STOPS: readonly number[] = [
  0,
  10,
  50,
  100,
  250,
  500,
  1000,
  2500,
  5000,
  DEFAULT_DISCOVERY_SEARCH.voteCountMax,
];
const COMPACT_NUMBER = new Intl.NumberFormat('en-US', { notation: 'compact' });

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
    <Badge variant="accent" className="min-w-5 font-mono tabular-nums">
      <span className="sr-only">Active filters: </span>
      {count}
    </Badge>
  );
}

/** Singular and plural names for the titles being browsed, e.g. movie/movies. */
export type ResultNoun = { one: string; other: string };

/** `undefined` while the first page of results is loading. */
type ResultCount = number | undefined;

function formatResultCount(count: number, noun: ResultNoun) {
  return `${count.toLocaleString('en-US')} ${count === 1 ? noun.one : noun.other}`;
}

/** Result count beside the page title; turns accent-colored while filters narrow the results. */
function ResultCountBadge({ count, noun, filtered }: { count: ResultCount; noun: ResultNoun; filtered: boolean }) {
  return (
    <div aria-live="polite" className="flex">
      {count === undefined ? (
        <Skeleton className="h-5 w-14 rounded-4xl" />
      ) : (
        <Badge
          variant={filtered ? 'accent' : 'secondary'}
          className={cn('font-mono tabular-nums', !filtered && 'text-muted-foreground')}
        >
          {filtered && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
          {count.toLocaleString('en-US')}
          <span className="sr-only">
            {` ${count === 1 ? noun.one : noun.other}${filtered ? ' matching your filters' : ''}`}
          </span>
        </Badge>
      )}
    </div>
  );
}

export function DiscoveryLayout({
  title,
  cardView,
  onCardViewChange,
  activeFilterCount,
  resultCount,
  resultNoun,
  sidebar,
  children,
}: {
  title: string;
  cardView: CardViewSettings;
  onCardViewChange: (patch: Partial<CardViewSettings>) => void;
  activeFilterCount: number;
  resultCount: ResultCount;
  resultNoun: ResultNoun;
  sidebar: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <Card
        className="sticky top-23.5 left-4 m-4 mr-0 hidden max-h-[calc(100svh-94px-16px)] w-80 shrink-0 flex-col gap-0 py-0 md:flex"
        render={<aside />}
      >
        {sidebar}
      </Card>
      <main className="flex min-w-0 flex-1 flex-col">
        <PageHeader
          className="mx-4 mt-4"
          title={title}
          meta={<ResultCountBadge count={resultCount} noun={resultNoun} filtered={activeFilterCount > 0} />}
        >
          <Sheet>
            <SheetTrigger
              render={
                <Button className="md:hidden" variant="outline" size="sm">
                  <FilterIcon />
                  Filters
                  <ActiveFilterBadge count={activeFilterCount} />
                </Button>
              }
            />
            <SheetContent className="gap-0" showCloseButton={false} aria-label="Filters">
              {sidebar}
              <div className="border-t p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
                <SheetClose
                  render={
                    <Button className="w-full tabular-nums">
                      {resultCount === undefined
                        ? 'Show results'
                        : `Show ${formatResultCount(resultCount, resultNoun)}`}
                    </Button>
                  }
                />
              </div>
            </SheetContent>
          </Sheet>
          <CardViewOptions value={cardView} onChange={onCardViewChange} />
        </PageHeader>

        <ul className={cn('grid auto-rows-min gap-4 p-4', CARD_GRID_SIZE_CLASSES[cardView.cardSize])}>{children}</ul>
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

const YEARS_IN_RECENT_PRESET = 5;
const OLDEST_DECADE_PRESET = 1990;
const DECADE = 10;

type DatePreset = { label: string; after: string | undefined; before: string | undefined };

const decadePreset = (startYear: number): DatePreset => ({
  label: `${startYear}s`,
  after: `${startYear}-01-01`,
  before: `${startYear + DECADE - 1}-12-31`,
});

function getDatePresets(currentYear: number): DatePreset[] {
  const currentDecade = currentYear - (currentYear % DECADE);
  const yearEnd = `${currentYear}-12-31`;

  return [
    { label: 'This year', after: `${currentYear}-01-01`, before: yearEnd },
    {
      label: `Last ${YEARS_IN_RECENT_PRESET} years`,
      after: `${currentYear - YEARS_IN_RECENT_PRESET + 1}-01-01`,
      before: yearEnd,
    },
    ...Array.from({ length: (currentDecade - OLDEST_DECADE_PRESET) / DECADE + 1 }, (_, index) =>
      decadePreset(currentDecade - index * DECADE),
    ),
    { label: `Before ${OLDEST_DECADE_PRESET}`, after: undefined, before: `${OLDEST_DECADE_PRESET - 1}-12-31` },
  ];
}

function DatePresetsMenu({
  label,
  onSelect,
}: {
  label: string;
  onSelect: (after: string | undefined, before: string | undefined) => void;
}) {
  const [currentYear] = useState(() => new Date().getFullYear());
  const datePresets = getDatePresets(currentYear);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`${label} presets`}
        className={buttonVariants({ variant: 'ghost', size: 'xs', className: '-my-1 px-1 text-muted-foreground' })}
      >
        Presets
        <ChevronDownIcon className="size-3 transition-transform duration-150 ease-out in-data-popup-open:rotate-180 motion-reduce:transition-none" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" positionMethod="fixed" className="w-40">
        <DropdownMenuGroup>
          {datePresets.map((preset) => (
            <DropdownMenuItem
              key={preset.label}
              className="tabular-nums"
              onClick={() => onSelect(preset.after, preset.before)}
            >
              {preset.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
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
  const labelId = useId();
  return (
    <Field aria-labelledby={labelId}>
      <div className="flex items-center justify-between gap-2">
        <FieldTitle id={labelId}>{label}</FieldTitle>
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
    </Field>
  );
}

function FilterSection({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4 border-t px-4 py-5 first:border-t-0">
      <div className={cn('flex items-center justify-between', action ? 'min-h-6' : 'min-h-4')}>
        <h3 id={headingId} className={groupLabelClassName}>
          {title}
        </h3>
        {action}
      </div>
      <FieldGroup className="gap-4">{children}</FieldGroup>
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
      className={buttonVariants({ variant: 'ghost', size: 'xs', className: 'text-muted-foreground' })}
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
          <SelectGroup>
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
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

type DiscoverySidebarProps<Sort extends string> = {
  to: DiscoveryPath;
  search: SharedSearch & { sort: Sort };
  updateSearch: (patch: Partial<SharedSearch & { sort: Sort }>) => void;
  activeFilterCount: number;
  /** Filter defaults to navigate to on reset; sort and display settings are left as they are. */
  resetSearch: FilterDefaults;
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
        <h2 className="text-base leading-none font-semibold">Filters</h2>
        <ActiveFilterBadge count={activeFilterCount} />
        {activeFilterCount > 0 ? (
          <Link
            from={to}
            to={to}
            search={resetSearch}
            aria-label="Clear all filters"
            className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'ml-auto text-muted-foreground')}
          >
            <RotateCcwIcon />
            Clear
          </Link>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            disabled
            aria-label="Clear all filters"
            className="ml-auto text-muted-foreground"
          >
            <RotateCcwIcon />
            Clear
          </Button>
        )}
      </div>

      <ScrollArea className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] *:data-[slot=scroll-area-viewport]:scroll-fade-y *:data-[slot=scroll-area-viewport]:overscroll-contain *:data-[slot=scroll-area-viewport]:[--scroll-fade-mask:linear-gradient(to_bottom,transparent_0,#000_var(--scroll-fade-t,0px),#000_calc(100%-var(--scroll-fade-b,0px)),transparent_calc(100%-min(4px,var(--scroll-fade-b,0px)/2)),transparent_100%)] *:data-[slot=scroll-area-viewport]:scroll-fade-8">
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
            onValueChange={(options) => {
              const nextGenres = options.map(({ value }) => Number(value));
              const startsMatching =
                genres.length < GENRE_MATCH_THRESHOLD && nextGenres.length >= GENRE_MATCH_THRESHOLD;
              updateSearch(startsMatching ? { genres: nextGenres, genresMatch: 'any' } : { genres: nextGenres });
            }}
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
            formatValue={(value) =>
              VOTE_COUNT_STOPS.includes(value)
                ? COMPACT_NUMBER.format(value)
                : value.toLocaleString('en-US', { maximumFractionDigits: 20 })
            }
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
          <LabeledSwitch
            label="Include adult titles"
            checked={adult}
            className="flex-row-reverse justify-between gap-4"
            onCheckedChange={(adult) => updateSearch({ adult })}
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
      </ScrollArea>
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
  const offeredProviders = providers.filter(({ selectionOnly }) => !selectionOnly);
  const previewProviders = showAll ? offeredProviders : offeredProviders.slice(0, PROVIDER_PREVIEW_COUNT);
  const previewIds = new Set(previewProviders.map(({ provider_id }) => provider_id));
  const providersById = new Map(providers.map((provider) => [provider.provider_id, provider]));
  const visibleProviders = [
    ...previewProviders,
    ...[...new Set(selected)]
      .filter((id) => !previewIds.has(id))
      .map(
        (id) =>
          providersById.get(id) ?? {
            provider_id: id,
            provider_name: `Provider #${id}`,
            logo_path: null,
          },
      ),
  ];

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-5 gap-1.5">
        {isPending && selected.length === 0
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
                        aria-label={isSelected ? `Remove ${provider_name}` : provider_name}
                        className={cn(
                          'relative aspect-square rounded-lg p-0.5 ring-2 transition-[scale,box-shadow] duration-150 ease-out outline-none focus-visible:ring-ring active:scale-[0.95] motion-reduce:transition-shadow motion-reduce:active:scale-100',
                          isSelected ? 'ring-primary' : 'ring-transparent hover:ring-border',
                        )}
                      >
                        {logo_path ? (
                          <img
                            loading="lazy"
                            decoding="async"
                            width={45}
                            height={45}
                            src={logo_path}
                            alt=""
                            className="size-full rounded-md object-cover"
                          />
                        ) : (
                          <span className="grid h-full w-full place-items-center overflow-hidden p-0.5 text-center text-[10px] leading-tight wrap-anywhere">
                            <span className="line-clamp-2">{provider_name}</span>
                          </span>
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
      {isPending && selected.length === 0 ? (
        <Skeleton aria-hidden="true" className="h-6 w-24 self-center" />
      ) : (
        offeredProviders.length > PROVIDER_PREVIEW_COUNT && (
          <ShowMoreButton
            className="self-center"
            variant="outline"
            size="xs"
            showAll={showAll}
            moreLabel={`Show all ${offeredProviders.length}`}
            onClick={() => toggleShowAll()}
          />
        )
      )}
    </div>
  );
}
