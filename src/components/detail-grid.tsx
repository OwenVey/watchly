import type { ReactNode } from 'react';
import { PageTitle } from '@/components/headings';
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
          <PageTitle>{title}</PageTitle>
          {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
        </>
      )}
      <div className={cn('mt-2 grid gap-4', CARD_GRID_SIZE_CLASSES.medium)}>{children}</div>
    </PaddedLayout>
  );
}
