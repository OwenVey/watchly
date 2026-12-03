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

export function FullPageGridPending({ title }: { title?: string } = {}) {
  return (
    <div className="flex w-full flex-1 flex-col gap-4 p-4">
      {title && <h1 className="text-2xl font-semibold text-foreground">{title}</h1>}
      <ul className={cn('grid auto-rows-min gap-4', CARD_GRID_SIZE_CLASSES.medium)}>
        <DiscoveryGridPending />
      </ul>
    </div>
  );
}
