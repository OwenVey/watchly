import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export const groupLabelClassName = 'text-[11px] font-semibold tracking-wider text-muted-foreground uppercase';

export function PageTitle({ className, children, ...props }: ComponentProps<'h1'>) {
  return (
    <h1 className={cn('text-2xl leading-tight font-semibold text-foreground', className)} {...props}>
      {children}
    </h1>
  );
}

/**
 * Shared top row for listing pages: title (plus optional inline meta such as a result count) on the left, page controls
 * on the right.
 */
export function PageHeader({
  title,
  meta,
  className,
  children,
}: {
  title: string;
  /** Shown beside the title, vertically centered on it, e.g. a result count. */
  meta?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <header className={cn('flex flex-wrap items-center gap-x-2 gap-y-3', className)}>
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <PageTitle className="shrink-0">{title}</PageTitle>
        {meta}
      </div>
      {children}
    </header>
  );
}

export function SectionTitle({ className, children, ...props }: ComponentProps<'h2'>) {
  return (
    <h2 className={cn('text-2xl leading-tight font-semibold text-foreground', className)} {...props}>
      {children}
    </h2>
  );
}
