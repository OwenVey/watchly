import type { InfiniteData } from '@tanstack/react-query';
import { Fragment, type ComponentProps, type ReactNode } from 'react';
import { LoadMore } from '@/components/load-more';
import { EAGER_LIST_ITEMS } from '@/lib/constants';
import type { TmdbPageBatch } from '@/lib/tmdb-pagination';

export function DiscoveryResults<Item extends { id: number }>({
  query,
  renderCard,
}: {
  query: ComponentProps<typeof LoadMore>['query'] & { data: InfiniteData<TmdbPageBatch<Item>> };
  renderCard: (item: Item, eager: boolean) => ReactNode;
}) {
  const { pages } = query.data;

  if (pages[0]?.totalResults === 0) {
    return <li className="col-span-full mt-48 grid place-items-center text-muted-foreground">No results</li>;
  }

  return (
    <>
      {pages.map(({ page, results }, pageIndex) => (
        <Fragment key={page}>
          {results.map((item, index) => (
            <li key={item.id}>{renderCard(item, pageIndex === 0 && index < EAGER_LIST_ITEMS)}</li>
          ))}
        </Fragment>
      ))}
      <LoadMore as="li" className="col-span-full" query={query} autoLoad />
    </>
  );
}
