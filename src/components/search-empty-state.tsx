import { Link, useNavigate } from '@tanstack/react-router';
import { ChevronRightIcon, SearchIcon, XIcon } from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';
import { CardCarousel } from '@/components/card-carousel';
import { PageTitle } from '@/components/headings';
import { NAV_LINKS } from '@/components/navbar';
import { PaddedLayout } from '@/components/padded-layout';
import { buttonVariants } from '@/components/ui/button';
import { CarouselItem } from '@/components/ui/carousel';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group';
import { Skeleton } from '@/components/ui/skeleton';
import { CAROUSEL_SKELETON_ITEMS } from '@/lib/constants';
import { normalizeSearchQuery, SEARCH_QUERY_MAX_LENGTH } from '@/lib/search-query';
import { cn } from '@/lib/utils';

export const TRENDING_PREVIEW_TITLE = 'Trending Today';

/** Landing state for `/search` with no query: a search form, quick links to each section, and trending titles. */
export function SearchEmptyState({ trending }: { trending: ReactNode }) {
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = normalizeSearchQuery(value);
    if (query.length === 0) {
      inputRef.current?.focus();
      return;
    }
    inputRef.current?.blur();
    void navigate({ to: '/search', search: { query } });
  };

  return (
    <PaddedLayout className="flex flex-col gap-10 pt-8 sm:gap-12 sm:pt-16">
      <section aria-labelledby="search-empty-title" className="flex flex-col items-center gap-5 text-center">
        <div className="flex w-full flex-col items-center gap-5">
          <div className="flex flex-col gap-2">
            <PageTitle id="search-empty-title" className="text-3xl text-balance sm:text-4xl">
              Search Watchly
            </PageTitle>
            <p className="max-w-md text-balance text-muted-foreground">
              Find movies, series, and people by title or name.
            </p>
          </div>

          <search className="w-full max-w-md">
            <form onSubmit={handleSubmit}>
              <InputGroup className="h-11 rounded-xl bg-card">
                <InputGroupAddon align="inline-start" className="pl-3">
                  <SearchIcon aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  ref={inputRef}
                  type="search"
                  enterKeyHint="search"
                  value={value}
                  maxLength={SEARCH_QUERY_MAX_LENGTH}
                  onChange={(event) => setValue(event.target.value)}
                  aria-label="Search Watchly"
                  placeholder="Search titles or people..."
                  className="h-full text-base md:text-sm [&::-webkit-search-cancel-button]:appearance-none"
                />
                <InputGroupAddon align="inline-end" className="gap-1 pr-1.5 has-[>button]:mr-0">
                  {value.length > 0 && (
                    <InputGroupButton
                      size="icon-xs"
                      aria-label="Clear search"
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setValue('');
                        inputRef.current?.focus();
                      }}
                      className="relative rounded-full text-muted-foreground hover:text-foreground pointer-coarse:after:absolute pointer-coarse:after:-inset-1"
                    >
                      <XIcon aria-hidden="true" />
                    </InputGroupButton>
                  )}
                  <InputGroupButton type="submit" variant="default" size="sm" className="h-8 rounded-lg px-3.5">
                    Search
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
            </form>
          </search>
        </div>

        {/* The navbar hides these links behind its menu on small screens; on wider screens they would duplicate it. */}
        <nav aria-label="Browse Watchly" className="w-full max-w-md border-t border-border/60 pt-5 md:hidden">
          <ul className="grid grid-cols-2 gap-2">
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  search={link.search}
                  className={cn(buttonVariants({ variant: 'outline' }), 'w-full justify-between px-3')}
                >
                  <span className="flex items-center gap-2">
                    <link.icon aria-hidden="true" className="size-4 text-muted-foreground" />
                    {link.label}
                  </span>
                  <ChevronRightIcon aria-hidden="true" className="size-4 text-muted-foreground/70" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      {trending}
    </PaddedLayout>
  );
}

export function TrendingPreviewPending() {
  return (
    <CardCarousel title={TRENDING_PREVIEW_TITLE} link="/trending">
      {Array.from({ length: CAROUSEL_SKELETON_ITEMS }, (_, index) => (
        <CarouselItem key={`placeholder-${index}`} aria-hidden="true">
          <Skeleton className="aspect-2/3 w-full rounded-xl border" />
        </CarouselItem>
      ))}
    </CardCarousel>
  );
}
