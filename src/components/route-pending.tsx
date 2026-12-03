import { DetailGrid } from '@/components/detail-grid';
import { Skeleton } from '@/components/ui/skeleton';
import { CARD_GRID_SIZE_CLASSES } from '@/lib/constants';
import { cn } from '@/lib/utils';

function GridSkeletons({ count, as: Container }: { count: number; as: 'div' | 'li' }) {
  return Array.from({ length: count }, (_, index) => (
    <Container key={`placeholder-${index}`}>
      <Skeleton className="aspect-2/3 w-full border" />
    </Container>
  ));
}

export function GridPending() {
  return (
    <DetailGrid>
      <GridSkeletons count={24} as="div" />
    </DetailGrid>
  );
}

export function DiscoveryGridPending() {
  return <GridSkeletons count={60} as="li" />;
}

export function FullPageGridPending({ title, hasControls = false }: { title?: string; hasControls?: boolean } = {}) {
  return (
    <div className="flex w-full flex-1 flex-col gap-4 p-4">
      {title && <h1 className="text-2xl font-semibold text-foreground">{title}</h1>}
      {hasControls && (
        <div className="flex flex-wrap gap-4 sm:max-w-md" aria-hidden="true">
          <div className="flex min-w-32 flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-14" />
            <Skeleton className="h-8 w-full" />
          </div>
          <div className="flex min-w-32 flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-8 w-full" />
          </div>
          <Skeleton className="h-8 w-28 self-end" />
        </div>
      )}
      <ul className={cn('grid auto-rows-min gap-4', CARD_GRID_SIZE_CLASSES.medium)}>
        <DiscoveryGridPending />
      </ul>
    </div>
  );
}
