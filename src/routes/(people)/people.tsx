import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { DiscoveryResults } from '@/components/discovery-results';
import { PageHeader } from '@/components/headings';
import { PersonCard } from '@/components/person-card';
import { DiscoveryGridPending } from '@/components/route-pending';
import { routeCacheHeaders } from '@/lib/cache';
import { CARD_GRID_SIZE_CLASSES } from '@/lib/constants';
import { ogCard, pageHead } from '@/lib/head';
import { cn } from '@/lib/utils';
import { peopleQueryOptions } from '@/query-options';

export const Route = createFileRoute('/(people)/people')({
  loader: ({ context }) => context.queryClient.infiniteQuery(peopleQueryOptions),
  headers: routeCacheHeaders('discovery'),
  head: () =>
    pageHead('People', 'Explore popular actors, directors, and crew on Watchly.', { ogImage: ogCard('people') }),
  pendingMs: 0,
  pendingComponent: PeoplePending,
  component: People,
});

function PeoplePage({ children }: { children: ReactNode }) {
  return (
    <main className="flex w-full min-w-0 flex-col">
      <PageHeader className="mx-4 mt-4" title="People" />
      <ul className={cn('grid w-full auto-rows-min gap-4 p-4', CARD_GRID_SIZE_CLASSES.medium)}>{children}</ul>
    </main>
  );
}

function PeoplePending() {
  return (
    <PeoplePage>
      <DiscoveryGridPending className="aspect-2/3 w-full rounded-xl border motion-reduce:animate-none" />
    </PeoplePage>
  );
}

function People() {
  const resultsQuery = useSuspenseInfiniteQuery(peopleQueryOptions);

  return (
    <PeoplePage>
      <DiscoveryResults
        query={resultsQuery}
        renderCard={(person, eager) => <PersonCard person={person} eager={eager} />}
      />
    </PeoplePage>
  );
}
