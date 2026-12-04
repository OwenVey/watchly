import { Link } from '@tanstack/react-router';
import { ArrowDownIcon, ChevronDownIcon, GlobeIcon, PlayIcon, TagIcon, type LucideIcon } from 'lucide-react';
import {
  Fragment,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from 'react';
import { CardCarousel, DETAIL_CAROUSEL_POSTER_SIZES } from '@/components/card-carousel';
import { ImdbLogo } from '@/components/logos/imdb-logo';
import { FacebookLogo, InstagramLogo, TikTokLogo, XLogo, YouTubeLogo } from '@/components/logos/social-logos';
import { PersonCard } from '@/components/person-card';
import { ShowMoreButton } from '@/components/show-more-button';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CarouselItem } from '@/components/ui/carousel';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatCalendarYear } from '@/lib/date';
import type { ExternalLink, ExternalLinkId } from '@/lib/external-links';
import { buildTmdbPosterSrcSet, DETAIL_POSTER_SRCSET_WIDTHS } from '@/lib/tmdb-images';
import type { WatchAvailability } from '@/lib/tmdb-payloads';
import type { TrimmedCredits } from '@/lib/tmdb-payloads';
import { cn } from '@/lib/utils';
import type { MovieSearchParams, SeriesSearchParams } from '@/schemas';
import type { DiscoveryPath } from '@/types';

type MovieFilterSearch = Partial<Pick<MovieSearchParams, 'genres' | 'keywords' | 'originalLanguage' | 'studios'>>;
type SeriesFilterSearch = Partial<
  Pick<SeriesSearchParams, 'genres' | 'keywords' | 'networks' | 'originalLanguage' | 'studios'>
>;
type FilterLinkProps =
  | { to: '/movies'; search: MovieFilterSearch; children: ReactNode }
  | { to: '/series'; search: SeriesFilterSearch; children: ReactNode };
type NamedItem = { id: number; name: string };
type FilterLinkListProps =
  | { to: '/movies'; items: NamedItem[]; param: 'studios' }
  | { to: '/series'; items: NamedItem[]; param: 'networks' | 'studios' };

const toOption = ({ id, name }: NamedItem) => ({ value: id.toString(), label: name });

/** Faded atmospheric backdrop behind the top of a detail page, drifting slowly unless motion is reduced. */
export function DetailBackdrop({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <div className="pointer-events-none absolute top-0 right-0 left-0 -z-10 overflow-hidden">
      <img
        fetchPriority="low"
        decoding="async"
        width={1280}
        height={720}
        className={cn(
          'h-180 w-full object-cover opacity-20 motion-safe:animate-backdrop-drift dark:opacity-35',
          className,
        )}
        src={src}
        alt={alt}
      />
      <div className="absolute inset-0 bg-linear-to-b from-background/40 via-background/65 to-background" />
    </div>
  );
}

type DetailHeaderProps = {
  poster: string | null | undefined;
  posterAlt: string;
  /** Shown in place of a missing poster. */
  fallbackIcon: LucideIcon;
  /** Matches the card's `viewTransitionName` so the poster animates in from the clicked card. */
  transitionName?: string;
  /** Rendered under the poster, e.g. a strip of alternate images. */
  posterAccessory?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** Poster (or a placeholder icon) beside the page's title block. */
export function DetailHeader({
  poster,
  posterAlt,
  fallbackIcon: FallbackIcon,
  transitionName,
  posterAccessory,
  className,
  children,
}: DetailHeaderProps) {
  const [failedImageSrc, setFailedImageSrc] = useState<string>();
  const posterSrcSet = buildTmdbPosterSrcSet(poster, DETAIL_POSTER_SRCSET_WIDTHS);

  return (
    <div className="flex min-w-0 flex-col items-center gap-6 md:flex-row md:items-start">
      <div className="flex w-48 shrink-0 flex-col gap-2 md:w-56">
        {poster && failedImageSrc !== poster ? (
          <img
            fetchPriority="high"
            decoding="async"
            className="aspect-2/3 w-full rounded-xl object-cover shadow-xl ring-1 ring-black/10 dark:ring-white/15"
            width={224}
            height={336}
            src={poster}
            srcSet={posterSrcSet}
            sizes={posterSrcSet ? '(min-width: 48rem) 14rem, 12rem' : undefined}
            alt={posterAlt}
            onError={() => setFailedImageSrc(poster)}
            style={transitionName ? { viewTransitionName: transitionName } : undefined}
          />
        ) : (
          <div className="grid aspect-2/3 w-full place-items-center rounded-xl bg-card shadow-lg">
            <div className="grid size-24 place-items-center rounded-full border bg-muted">
              <FallbackIcon className="size-8 text-muted-foreground" />
            </div>
          </div>
        )}
        {posterAccessory}
      </div>
      <div className={cn('flex min-w-0 flex-1 flex-col items-center md:items-start', className)}>{children}</div>
    </div>
  );
}

export function DetailTitle({ title, date }: { title: string; date?: string | null }) {
  return (
    <h1 className="max-w-full text-center wrap-anywhere md:text-left">
      <span className="text-3xl leading-tight font-bold text-foreground">{title}</span>
      {date && (
        <span className="ml-1.5 font-mono text-sm font-normal tracking-normal whitespace-nowrap text-muted-foreground tabular-nums">
          ({formatCalendarYear(date)})
        </span>
      )}
    </h1>
  );
}

/** Row of short facts (rating, runtime, genres) under the title. */
export function DetailMeta({ children }: { children: ReactNode }) {
  return (
    <div className="mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 md:justify-start">{children}</div>
  );
}

/** Server-render guess at whether text overflows 5 lines, corrected once the browser measures it. */
const OVERVIEW_LONG_TEXT_LENGTH = 420;

/**
 * Overview or biography text. Long text is clamped to 5 lines with an ellipsis and expands on request; paragraph breaks
 * in the source text are kept.
 */
export function DetailOverview({ children, className }: { children: string; className?: string }) {
  const contentId = useId();
  const contentRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [isOverflowing, setIsOverflowing] = useState<boolean>();

  useEffect(() => {
    const content = contentRef.current;
    if (!content || expanded) return;
    const measure = () => setIsOverflowing(content.scrollHeight > content.clientHeight + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, [children, expanded]);

  const showToggle = isOverflowing ?? children.length > OVERVIEW_LONG_TEXT_LENGTH;

  return (
    <div className={cn('mt-4 flex w-full max-w-prose flex-col items-center md:items-start', className)}>
      <div
        id={contentId}
        ref={contentRef}
        className={cn('w-full text-pretty whitespace-pre-line text-foreground/75', !expanded && 'line-clamp-5')}
      >
        {children}
      </div>
      {showToggle && (
        <ShowMoreButton
          className="mt-2"
          aria-controls={contentId}
          showAll={expanded}
          moreLabel="Read more"
          onClick={() => setExpanded((value) => !value)}
        />
      )}
    </div>
  );
}

export function CertificationBadge({ children }: { children: ReactNode }) {
  return (
    <Badge variant="secondary" className="font-mono uppercase">
      {children}
    </Badge>
  );
}

/** Text link that opens a discovery page with one filter applied. */
export function FilterLink(props: FilterLinkProps) {
  const className = '-m-1 rounded-md p-1 underline-offset-2 transition-colors hover:text-foreground hover:underline';
  if (props.to === '/movies') {
    return (
      <Link to="/movies" search={props.search} className={className}>
        {props.children}
      </Link>
    );
  }
  return (
    <Link to="/series" search={props.search} className={className}>
      {props.children}
    </Link>
  );
}

/** List of companies or networks, each linking to the discovery page filtered by it. */
export function FilterLinkList(props: FilterLinkListProps) {
  return (
    <ul>
      {props.items.map((item) => (
        <li key={item.id}>
          {props.to === '/movies' ? (
            <FilterLink to="/movies" search={{ studios: [toOption(item)] }}>
              {item.name}
            </FilterLink>
          ) : (
            <FilterLink to="/series" search={{ [props.param]: [toOption(item)] }}>
              {item.name}
            </FilterLink>
          )}
        </li>
      ))}
    </ul>
  );
}

export function GenreBadges({ to, genres }: { to: DiscoveryPath; genres: NamedItem[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {genres.map(({ id, name }) => (
        <Badge
          key={id}
          variant="chip"
          render={
            <Link to={to} search={{ genres: [id] }}>
              {name}
            </Link>
          }
        />
      ))}
    </div>
  );
}

const KEYWORD_PREVIEW_COUNT = 5;

/** Sidebar card of keyword tags, each opening the discovery page filtered by it. */
export function DetailKeywords({ to, keywords }: { to: DiscoveryPath; keywords: NamedItem[] }) {
  const listId = useId();
  const [expanded, setExpanded] = useState(false);

  if (keywords.length === 0) return null;

  const visibleKeywords = expanded ? keywords : keywords.slice(0, KEYWORD_PREVIEW_COUNT);

  return (
    <section className="mt-5">
      <h2 className="text-sm font-semibold text-foreground">Keywords</h2>
      <ul id={listId} className="mt-2 flex flex-wrap items-center gap-1">
        {visibleKeywords.map((keyword) => (
          <li key={keyword.id} className="flex max-w-full">
            <Badge
              variant="chip"
              className="max-w-full"
              render={
                <Link to={to} search={{ keywords: [toOption(keyword)] }} title={keyword.name}>
                  <TagIcon className="mr-1 size-3 shrink-0 text-muted-foreground" />
                  <span className="truncate">{keyword.name}</span>
                </Link>
              }
            />
          </li>
        ))}
        {keywords.length > KEYWORD_PREVIEW_COUNT && (
          <li className="flex">
            <Badge
              variant="chip"
              className="hover:bg-muted"
              render={
                <button
                  type="button"
                  aria-controls={listId}
                  aria-expanded={expanded}
                  onClick={() => setExpanded((value) => !value)}
                >
                  {expanded ? 'Show less' : `+${keywords.length - KEYWORD_PREVIEW_COUNT} more`}
                  <ChevronDownIcon
                    aria-hidden="true"
                    className={cn('text-muted-foreground', expanded && 'rotate-180')}
                  />
                </button>
              }
            />
          </li>
        )}
      </ul>
    </section>
  );
}

/** "Directed by / Written by / Created by" rows linking to each person's page; empty rows are skipped. */
export function DetailKeyPeople({ rows }: { rows: { label: string; people: NamedItem[] }[] }) {
  const visibleRows = rows.filter(({ people }) => people.length > 0);
  if (visibleRows.length === 0) return null;

  return (
    <dl className="mt-5 grid w-full max-w-prose grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
      {visibleRows.map(({ label, people }) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 text-foreground">
            {people.map((person, index) => (
              <Fragment key={person.id}>
                {index > 0 && ', '}
                <Link
                  to="/people/$personId"
                  params={{ personId: person.id }}
                  className="font-medium underline-offset-2 hover:underline"
                >
                  {person.name}
                </Link>
              </Fragment>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const CAST_SECTION_ID = 'cast';

export function ViewCastLink({ hasCast }: { hasCast: boolean }) {
  if (!hasCast) return null;

  return (
    <a
      href={`#${CAST_SECTION_ID}`}
      className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline-offset-4 hover:underline"
    >
      View cast
      <ArrowDownIcon aria-hidden="true" className="size-3.5" />
    </a>
  );
}

/** Full-width button under the poster that opens the trailer on YouTube. */
export function TrailerButton({ trailer }: { trailer: { key: string; name: string } | undefined }) {
  if (!trailer) return null;

  return (
    <a
      href={`https://www.youtube.com/watch?v=${encodeURIComponent(trailer.key)}`}
      target="_blank"
      rel="noopener noreferrer"
      title={trailer.name}
      className={cn(buttonVariants({ variant: 'input', size: 'lg' }), 'w-full')}
    >
      <PlayIcon aria-hidden="true" className="size-4" fill="currentColor" />
      Watch trailer
    </a>
  );
}

// Match the breakpoint where the detail page gains a sidebar.
const WATCH_AVAILABILITY_DESKTOP_QUERY = '(min-width: 64rem)';

function subscribeToWatchAvailabilityLayout(onChange: () => void) {
  const media = window.matchMedia(WATCH_AVAILABILITY_DESKTOP_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function WatchAvailabilityProviders({ availability }: { availability: NonNullable<WatchAvailability> }) {
  return (
    <div className="flex flex-col gap-3 wrap-anywhere">
      <dl className="grid gap-2">
        {availability.groups.map(({ label, providers }) => (
          <div key={label}>
            <dt className="font-medium">{label}</dt>
            <dd className="text-muted-foreground">{providers.join(', ')}</dd>
          </div>
        ))}
      </dl>
      <p className="text-muted-foreground">
        Powered by JustWatch ·{' '}
        <a className="underline underline-offset-4" href={availability.link}>
          View availability on TMDB
        </a>
      </p>
    </div>
  );
}

export function DetailWatchAvailability({ availability }: { availability: WatchAvailability }) {
  const desktop = useSyncExternalStore(
    subscribeToWatchAvailabilityLayout,
    () => window.matchMedia(WATCH_AVAILABILITY_DESKTOP_QUERY).matches,
    () => false,
  );
  if (!availability) return null;

  const trigger = (
    <Button variant="neutral" size="lg" className="min-h-11 w-full justify-between lg:min-h-9">
      Where to watch
      <ChevronDownIcon className="in-data-popup-open:rotate-180" data-icon="inline-end" />
    </Button>
  );
  const title = 'Where to watch in the US';
  const providers = <WatchAvailabilityProviders availability={availability} />;

  if (desktop) {
    return (
      <Popover>
        <PopoverTrigger render={trigger} />
        <PopoverContent
          align="center"
          sideOffset={12}
          className="max-h-(--available-height) max-w-(--available-width) overflow-y-auto overscroll-contain p-4 shadow-xl ring-foreground/20"
        >
          <PopoverTitle>{title}</PopoverTitle>
          {providers}
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <Sheet>
      <SheetTrigger render={trigger} />
      <SheetContent side="bottom" className="max-h-[85dvh] gap-0 rounded-t-xl">
        <SheetHeader className="pr-14">
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-4">{providers}</div>
      </SheetContent>
    </Sheet>
  );
}

/**
 * Sidebar card: an optional header row (ratings), a label/value list, and outbound links along the bottom. Facts
 * without a value are skipped.
 */
export function DetailFacts({
  header,
  facts,
  links = [],
}: {
  header?: ReactNode;
  facts: { label: string; value: ReactNode }[];
  links?: ExternalLink[];
}) {
  return (
    <Card className="h-fit">
      {header}
      <dl className="divide-y text-sm">
        {facts
          .filter(({ value }) => value)
          .map(({ label, value }) => (
            <div key={label} className="flex items-baseline justify-between gap-4 px-4 py-3">
              <dt className="shrink-0 font-medium whitespace-nowrap text-foreground">{label}</dt>
              <dd className="min-w-0 text-end wrap-anywhere text-muted-foreground tabular-nums">{value}</dd>
            </div>
          ))}
      </dl>
      <ExternalLinks links={links} />
    </Card>
  );
}

type LogoComponent = ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>;

/** Brand colors from Simple Icons; X and TikTok are black marks, so they follow the text color in dark mode. */
const EXTERNAL_LINK_LOGOS = {
  imdb: { logo: ImdbLogo, className: 'w-7' },
  instagram: { logo: InstagramLogo, className: 'size-4 text-[#FF0069]' },
  x: { logo: XLogo, className: 'size-4 text-foreground' },
  tiktok: { logo: TikTokLogo, className: 'size-4 text-foreground' },
  youtube: { logo: YouTubeLogo, className: 'size-4 text-[#FF0000]' },
  facebook: { logo: FacebookLogo, className: 'size-4 text-[#0866FF]' },
  homepage: { logo: GlobeIcon, className: 'size-4 text-foreground' },
} satisfies Record<ExternalLinkId, { logo: LogoComponent; className: string }>;

/** Row of logo buttons linking out to a page's IMDb, social and official profiles. */
function ExternalLinks({ links }: { links: ExternalLink[] }) {
  if (links.length === 0) return null;

  return (
    <ul className="flex flex-wrap justify-center gap-1.5 border-t px-4 py-3">
      {links.map((link) => {
        const { logo: Logo, className: logoClassName } = EXTERNAL_LINK_LOGOS[link.id];
        return (
          <li key={link.id}>
            <Tooltip>
              <TooltipTrigger
                render={
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${link.label} (opens in a new tab)`}
                    className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
                  />
                }
              >
                <Logo aria-hidden="true" className={logoClassName} />
              </TooltipTrigger>
              <TooltipContent>{link.label}</TooltipContent>
            </Tooltip>
          </li>
        );
      })}
    </ul>
  );
}

/** Icon plus a short mono value for the row under the title; the tooltip names what the value means. */
export function DetailMetaItem({
  icon: Icon,
  tooltip,
  children,
}: {
  icon: LucideIcon;
  tooltip?: string;
  children: ReactNode;
}) {
  const content = (
    <>
      <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
      <span className="font-mono text-xs whitespace-nowrap text-foreground tabular-nums">{children}</span>
    </>
  );

  if (!tooltip) return <div className="flex items-center gap-1">{content}</div>;

  return (
    <Tooltip>
      <TooltipTrigger className="-m-1 flex items-center gap-1 rounded-md p-1">
        <span className="sr-only">{tooltip}: </span>
        {content}
      </TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  );
}

export function DetailCredits({ credits }: { credits: TrimmedCredits }) {
  if (credits.cast.length === 0 && credits.crew.length === 0) return null;

  return (
    <div className="mt-8 flex min-w-0 flex-col gap-8">
      {credits.cast.length > 0 && (
        <CardCarousel id={CAST_SECTION_ID} title="Cast" link="cast">
          {credits.cast.map((person) => (
            <CarouselItem key={person.credit_id}>
              <PersonCard person={person} title={person.character} />
            </CarouselItem>
          ))}
        </CardCarousel>
      )}

      {credits.crew.length > 0 && (
        <CardCarousel title="Crew" link="crew">
          {credits.crew.map((person) => (
            <CarouselItem key={person.credit_id}>
              <PersonCard person={person} title={person.job} />
            </CarouselItem>
          ))}
        </CardCarousel>
      )}
    </div>
  );
}

export function DetailRelatedTitles<Item extends { id: number }>({
  recommendations,
  similar,
  renderCard,
}: {
  recommendations: Item[];
  similar: Item[];
  renderCard: (item: Item, sizes: string) => ReactNode;
}) {
  if (recommendations.length === 0 && similar.length === 0) return null;

  return (
    <div className="mt-12 flex flex-col gap-8">
      {recommendations.length > 0 && (
        <CardCarousel title="Recommendations" link="recommendations">
          {recommendations.map((item) => (
            <CarouselItem key={item.id}>{renderCard(item, DETAIL_CAROUSEL_POSTER_SIZES)}</CarouselItem>
          ))}
        </CardCarousel>
      )}

      {similar.length > 0 && (
        <CardCarousel title="Similar Titles" link="similar">
          {similar.map((item) => (
            <CarouselItem key={item.id}>{renderCard(item, DETAIL_CAROUSEL_POSTER_SIZES)}</CarouselItem>
          ))}
        </CardCarousel>
      )}
    </div>
  );
}
