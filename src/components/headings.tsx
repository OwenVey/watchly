import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export const groupLabelClassName = 'text-[11px] font-semibold tracking-wider text-muted-foreground uppercase';

export function PageTitle({ className, children, ...props }: ComponentProps<'h1'>) {
  return (
    <h1 className={cn('text-2xl leading-tight font-semibold text-foreground', className)} {...props}>
      {children}
    </h1>
  );
}

export function SectionTitle({ className, children, ...props }: ComponentProps<'h2'>) {
  return (
    <h2 className={cn('text-2xl leading-tight font-semibold text-foreground', className)} {...props}>
      {children}
    </h2>
  );
}
