import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import React from 'react';
import { LoadMoreError } from '@/components/load-more-error';
import { PersonCard } from '@/components/person-card';
import { FullPageGridPending } from '@/components/route-pending';
import { Skeleton } from '@/components/ui/skeleton';
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver';
import { routeCacheHeaders } from '@/lib/cache';
import { EAGER_LIST_ITEMS, INFINITE_SCROLL_ROOT_MARGIN } from '@/lib/constants';
import { peopleQueryOptions } from '@/query-options';

export const Route = createFileRoute('/(people)/people')({
  loader: ({ context }) => context.queryClient.ensureInfiniteQueryData(peopleQueryOptions),
  headers: routeCacheHeaders('discovery'),
  pendingMs: 0,
  pendingComponent: FullPageGridPending,
  component: People,
});

function People() {
  const {
    data: people,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useSuspenseInfiniteQuery(peopleQueryOptions);

  const { ref: loadMoreRef } = useIntersectionObserver({
    rootMargin: INFINITE_SCROLL_ROOT_MARGIN,
    onChange: (isIntersecting) =>
      isIntersecting && !isFetchingNextPage && !isFetchNextPageError && hasNextPage && void fetchNextPage(),
  });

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

      {isFetchingNextPage ? (
        Array.from({ length: 60 }).map((_, index) => (
          <li key={`placeholder-${index}`}>
            <Skeleton className="aspect-2/3 w-full border" />
          </li>
        ))
      ) : (
        <li ref={loadMoreRef} aria-hidden="true" className="col-span-full h-1" />
      )}
      {isFetchNextPageError && !isFetchingNextPage && (
        <li className="col-span-full">
          <LoadMoreError onRetry={() => void fetchNextPage()} />
        </li>
      )}
    </ul>
  );
}
