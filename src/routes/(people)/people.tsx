import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { DiscoveryResults } from '@/components/discovery-results';
import { PersonCard } from '@/components/person-card';
import { FullPageGridPending } from '@/components/route-pending';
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
  pendingComponent: FullPageGridPending,
  component: People,
});

function People() {
  const resultsQuery = useSuspenseInfiniteQuery(peopleQueryOptions);

  return (
    <ul className={cn('grid w-full auto-rows-min gap-4 p-4', CARD_GRID_SIZE_CLASSES.medium)}>
      <DiscoveryResults
        query={resultsQuery}
        renderCard={(person, eager) => <PersonCard person={person} eager={eager} />}
      />
    </ul>
  );
}
