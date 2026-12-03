import { Link } from '@tanstack/react-router';
import { useToggle } from '@uidotdev/usehooks';
import { TagIcon, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { CardCarousel } from '@/components/card-carousel';
import { PersonCard } from '@/components/person-card';
import { ShowMoreButton } from '@/components/show-more-button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { CarouselItem } from '@/components/ui/carousel';
import { formatCalendarYear } from '@/lib/date';
import type { TrimmedCredits } from '@/lib/tmdb-payloads';
import { cn } from '@/lib/utils';
import type { MovieSearchParams, SeriesSearchParams } from '@/schemas';
import type { DiscoveryPath } from '@/types';

const KEYWORD_PREVIEW_COUNT = 10;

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

/** Faded atmospheric backdrop behind the top of a detail page. */
export function DetailBackdrop({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <div className="pointer-events-none absolute top-0 right-0 left-0 -z-10 overflow-hidden">
      <img
        fetchPriority="low"
        decoding="async"
        width={1280}
        height={720}
        className={cn('h-180 w-full object-cover opacity-20 dark:opacity-35', className)}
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
  className?: string;
  children: ReactNode;
};

/** Poster (or a placeholder icon) beside the page's title block. */
export function DetailHeader({
  poster,
  posterAlt,
  fallbackIcon: FallbackIcon,
  transitionName,
  className,
  children,
}: DetailHeaderProps) {
  const [failedImageSrc, setFailedImageSrc] = useState<string>();

  return (
    <div className="flex min-w-0 flex-col items-center gap-4 md:flex-row md:items-start">
      {poster && failedImageSrc !== poster ? (
        <img
          fetchPriority="high"
          decoding="async"
          className="aspect-2/3 w-48 shrink-0 rounded-xl object-cover shadow-lg ring-1 ring-black/10 dark:ring-white/15"
          width={192}
          height={288}
          src={poster}
          alt={posterAlt}
          onError={() => setFailedImageSrc(poster)}
          style={transitionName ? { viewTransitionName: transitionName } : undefined}
        />
      ) : (
        <div className="grid aspect-2/3 w-48 shrink-0 place-items-center rounded-xl bg-card shadow-lg">
          <div className="grid size-24 place-items-center rounded-full border bg-muted">
            <FallbackIcon className="size-8 text-muted-foreground" />
          </div>
        </div>
      )}
      <div className={cn('flex min-w-0 flex-1 flex-col items-center md:items-baseline', className)}>{children}</div>
    </div>
  );
}

export function DetailTitle({ title, date }: { title: string; date: string | null | undefined }) {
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

export function CertificationBadge({ children }: { children: ReactNode }) {
  return (
    <div className="rounded border px-1.5 py-0.5 font-mono text-xs leading-none font-bold tracking-wider text-foreground uppercase">
      {children}
    </div>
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
          variant="secondary"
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

export function KeywordBadges({ to, keywords }: { to: DiscoveryPath; keywords: NamedItem[] }) {
  const [showAll, toggleShowAll] = useToggle(false);
  const visibleKeywords = showAll ? keywords : keywords.slice(0, KEYWORD_PREVIEW_COUNT);

  return (
    <div className="max-w-full">
      <ul className="mt-4 flex flex-wrap gap-1">
        {visibleKeywords.map((keyword) => (
          <li key={keyword.id} className="max-w-full">
            <Badge
              variant="secondary"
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
      </ul>
      {keywords.length > KEYWORD_PREVIEW_COUNT && (
        <ShowMoreButton className="mt-1" onClick={() => toggleShowAll()} showAll={showAll} />
      )}
    </div>
  );
}

/** Sidebar card with the ratings row and a label/value list; facts without a value are skipped. */
export function DetailFacts({ ratings, facts }: { ratings: ReactNode; facts: { label: string; value: ReactNode }[] }) {
  return (
    <Card className="h-fit">
      {ratings}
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
    </Card>
  );
}

/** Cast, crew, recommendations and similar-title carousels; each links to its full-list route. */
export function DetailCarousels<Item extends { id: number }>({
  credits,
  recommendations,
  similar,
  renderCard,
}: {
  credits: TrimmedCredits;
  recommendations: Item[];
  similar: Item[];
  renderCard: (item: Item) => ReactNode;
}) {
  return (
    <div className="mt-12 flex flex-col gap-8">
      {credits.cast.length > 0 && (
        <CardCarousel title="Cast" link="cast">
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

      {recommendations.length > 0 && (
        <CardCarousel title="Recommendations" link="recommendations">
          {recommendations.map((item) => (
            <CarouselItem key={item.id}>{renderCard(item)}</CarouselItem>
          ))}
        </CardCarousel>
      )}

      {similar.length > 0 && (
        <CardCarousel title="Similar Titles" link="similar">
          {similar.map((item) => (
            <CarouselItem key={item.id}>{renderCard(item)}</CarouselItem>
          ))}
        </CardCarousel>
      )}
    </div>
  );
}
