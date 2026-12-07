import { Link } from '@tanstack/react-router';
import { SearchIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { CardCarousel } from '@/components/card-carousel';
import { PageTitle } from '@/components/headings';
import { NAV_LINKS } from '@/components/navbar';
import { PaddedLayout } from '@/components/padded-layout';
import { Button, buttonVariants } from '@/components/ui/button';
import { CarouselItem } from '@/components/ui/carousel';
import { Kbd } from '@/components/ui/kbd';
import { Skeleton } from '@/components/ui/skeleton';
import { CAROUSEL_SKELETON_ITEMS, NAVBAR_SEARCH_INPUT_ID, SEARCH_FOCUS_SHORTCUT } from '@/lib/constants';
import { cn, focusInputById } from '@/lib/utils';

export const TRENDING_PREVIEW_TITLE = 'Trending Today';

/** Landing state for `/search` with no query: a prompt, quick links to each section, and trending titles. */
export function SearchEmptyState({ trending }: { trending: ReactNode }) {
  return (
    <PaddedLayout className="flex flex-col gap-10 pt-8 sm:gap-12 sm:pt-16">
      <section aria-labelledby="search-empty-title" className="flex flex-col items-center gap-6 text-center">
        <div className="flex flex-col items-center gap-4">
          <div className="grid size-14 place-items-center rounded-2xl bg-primary/12 text-primary dark:bg-primary/15">
            <SearchIcon aria-hidden className="size-6" />
          </div>
          <div className="flex flex-col gap-2">
            <PageTitle id="search-empty-title" className="text-3xl text-balance sm:text-4xl">
              Search Watchly
            </PageTitle>
            <p className="max-w-md text-balance text-muted-foreground">
              Find movies, series, and people by title or name.
            </p>
          </div>
          <Button onClick={() => focusInputById(NAVBAR_SEARCH_INPUT_ID)}>
            <SearchIcon data-icon="inline-start" aria-hidden />
            Start typing
            <Kbd className="bg-primary-foreground/15 text-primary-foreground pointer-coarse:hidden">
              {SEARCH_FOCUS_SHORTCUT}
            </Kbd>
          </Button>
        </div>

        {/* The navbar hides these links behind its menu on small screens; on wider screens they would duplicate it. */}
        <nav aria-label="Browse Watchly" className="w-full max-w-xs md:hidden">
          <ul className="grid grid-cols-2 gap-2">
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  search={link.search}
                  className={cn(buttonVariants({ variant: 'outline' }), 'w-full')}
                >
                  <link.icon data-icon="inline-start" aria-hidden />
                  {link.label}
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
