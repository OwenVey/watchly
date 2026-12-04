import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { DiscoveryResults } from '@/components/discovery-results';
import { PageTitle } from '@/components/headings';
import { PersonCard } from '@/components/person-card';
import { DiscoveryGridPending } from '@/components/route-pending';
import { routeCacheHeaders } from '@/lib/cache';
import { CARD_GRID_SIZE_CLASSES } from '@/lib/constants';
import { pageHead } from '@/lib/head';
import { cn } from '@/lib/utils';
import { peopleQueryOptions } from '@/query-options';

export const Route = createFileRoute('/(people)/people')({
  loader: ({ context }) => context.queryClient.infiniteQuery(peopleQueryOptions),
  headers: routeCacheHeaders('discovery'),
  head: () => pageHead('People', 'Explore popular actors, directors, and crew on Watchly.'),
  pendingMs: 0,
  pendingComponent: PeoplePending,
  component: People,
});

function PeopleGrid({ children }: { children: ReactNode }) {
  return <ul className={cn('grid w-full auto-rows-min gap-4 p-4', CARD_GRID_SIZE_CLASSES.medium)}>{children}</ul>;
}

function PeoplePending() {
  return (
    <PeopleGrid>
      <DiscoveryGridPending className="aspect-2/3 w-full rounded-xl border motion-reduce:animate-none" />
    </PeopleGrid>
  );
}

function People() {
  const resultsQuery = useSuspenseInfiniteQuery(peopleQueryOptions);

  return (
    <>
      <PageTitle className="sr-only">People</PageTitle>
      <PeopleGrid>
        <DiscoveryResults
          query={resultsQuery}
          renderCard={(person, eager) => <PersonCard person={person} eager={eager} />}
        />
      </PeopleGrid>
    </>
  );
}
