import type { UseInfiniteQueryResult } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver';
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

  const { ref } = useIntersectionObserver({
    rootMargin: INFINITE_SCROLL_ROOT_MARGIN,
    onChange: (isIntersecting) => {
      if (isIntersecting && canAutoLoad) loadNextPage();
    },
  });

  if (!hasNextPage) return null;

  return (
    <Container ref={canAutoLoad ? ref : undefined} className={cn('flex flex-col items-center gap-2 py-4', className)}>
      <output className="sr-only">{isFetchingNextPage ? 'Loading more results' : ''}</output>
      {showError && (
        <p role="alert" className="text-sm text-muted-foreground">
          Couldn&apos;t load more results.
        </p>
      )}
      <Button variant="outline" disabled={!canLoad} focusableWhenDisabled onClick={loadNextPage}>
        {isFetchingNextPage ? 'Loading…' : showError ? 'Retry' : 'Load More'}
      </Button>
    </Container>
  );
}
