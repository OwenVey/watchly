import type { ReactNode } from 'react';
import { PaddedLayout } from '@/components/padded-layout';
import { Skeleton } from '@/components/ui/skeleton';
import { CARD_GRID_SIZE_CLASSES } from '@/lib/constants';
import { cn } from '@/lib/utils';

export function DetailGrid({ title, subtitle, children }: { title?: string; subtitle?: string; children: ReactNode }) {
  return (
    <PaddedLayout>
      {title === undefined ? (
        <>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-6 w-36" />
        </>
      ) : (
        <>
          <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
          <h2 className="font-sans tracking-normal text-muted-foreground">{subtitle}</h2>
        </>
      )}
      <div className={cn('mt-2 grid gap-4', CARD_GRID_SIZE_CLASSES.medium)}>{children}</div>
    </PaddedLayout>
  );
}
