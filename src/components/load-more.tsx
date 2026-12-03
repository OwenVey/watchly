import type { UseInfiniteQueryResult } from '@tanstack/react-query';
import { useEffect, useEffectEvent, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { INFINITE_SCROLL_ROOT_MARGIN } from '@/lib/constants';
import { cn } from '@/lib/utils';

type LoadMoreProps = {
  as?: 'div' | 'li';
  className?: string;
  autoLoad?: boolean;
  query: Pick<
    UseInfiniteQueryResult,
    'fetchNextPage' | 'hasNextPage' | 'isFetching' | 'isFetchingNextPage' | 'isFetchNextPageError'
  >;
};

export function LoadMore({ as: Container = 'div', className, autoLoad = false, query }: LoadMoreProps) {
  const { fetchNextPage, hasNextPage, isFetching, isFetchingNextPage, isFetchNextPageError } = query;
  const canLoad = hasNextPage && !isFetching;
  const canAutoLoad = autoLoad && canLoad && !isFetchNextPageError;
  const showError = isFetchNextPageError && !isFetchingNextPage;

  const loadNextPage = () => {
    if (canLoad) void fetchNextPage({ cancelRefetch: false });
  };

  const containerRef = useRef<HTMLElement>(null);
  const onIntersect = useEffectEvent(() => {
    if (canAutoLoad) loadNextPage();
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!canAutoLoad || !container || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onIntersect();
      },
      { rootMargin: INFINITE_SCROLL_ROOT_MARGIN },
    );
    observer.observe(container);
    return () => observer.disconnect();
  }, [canAutoLoad, Container]);

  if (!hasNextPage) return null;

  return (
    <Container
      ref={(node: HTMLElement | null) => {
        containerRef.current = node;
      }}
      className={cn('flex flex-col items-center gap-2 py-4', className)}
    >
      <output className="sr-only">{isFetchingNextPage ? 'Loading more results' : ''}</output>
      {showError && (
        <p role="alert" className="text-sm text-muted-foreground">
          Couldn&apos;t load more results.
        </p>
      )}
      <Button variant="outline" disabled={!canLoad} focusableWhenDisabled onClick={loadNextPage}>
        <span className="inline-grid place-items-center">
          <span className={cn('col-start-1 row-start-1', isFetchingNextPage || showError ? 'invisible' : undefined)}>
            Load More
          </span>
          <span className={cn('col-start-1 row-start-1', !isFetchingNextPage && 'invisible')}>Loading…</span>
          <span className={cn('col-start-1 row-start-1', !showError && 'invisible')}>Retry</span>
        </span>
      </Button>
    </Container>
  );
}
