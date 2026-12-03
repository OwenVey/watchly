import { DetailGrid } from '@/components/detail-grid';
import { Skeleton } from '@/components/ui/skeleton';
import { CARD_GRID_SIZE_CLASSES } from '@/lib/constants';
import { cn } from '@/lib/utils';

function GridSkeletons({
  count,
  as: Container,
  className = 'aspect-2/3 w-full rounded-xl border',
}: {
  count: number;
  as: 'div' | 'li';
  className?: string;
}) {
  return Array.from({ length: count }, (_, index) => (
    <Container key={`placeholder-${index}`} aria-hidden="true">
      <Skeleton className={className} />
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

export function DiscoveryGridPending({ className }: { className?: string } = {}) {
  return <GridSkeletons count={60} as="li" className={className} />;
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
