import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import React from 'react';
import { LoadMore } from '@/components/load-more';
import { PersonCard } from '@/components/person-card';
import { FullPageGridPending } from '@/components/route-pending';
import { routeCacheHeaders } from '@/lib/cache';
import { EAGER_LIST_ITEMS } from '@/lib/constants';
import { peopleQueryOptions } from '@/query-options';

export const Route = createFileRoute('/(people)/people')({
  loader: ({ context }) => context.queryClient.ensureInfiniteQueryData(peopleQueryOptions),
  headers: routeCacheHeaders('discovery'),
  pendingMs: 0,
  pendingComponent: FullPageGridPending,
  component: People,
});

function People() {
  const resultsQuery = useSuspenseInfiniteQuery(peopleQueryOptions);
  const { data: people } = resultsQuery;

  return (
    <ul className="grid w-full auto-rows-min grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-4 p-4">
      {people.pages.map(({ page, results }, pageIndex) => (
        <React.Fragment key={page}>
          {results.map((person, index) => (
            <li key={person.id}>
              <PersonCard person={person} eager={pageIndex === 0 && index < EAGER_LIST_ITEMS} />
            </li>
          ))}
        </React.Fragment>
      ))}

      <LoadMore as="li" className="col-span-full" query={resultsQuery} autoLoad />
    </ul>
  );
}
