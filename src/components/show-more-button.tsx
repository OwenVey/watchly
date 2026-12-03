import { ChevronsDownIcon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ShowMoreButtonProps extends ComponentProps<'button'> {
  showAll: boolean;
  /** Label while collapsed, e.g. "Show all 152". */
  moreLabel?: ReactNode;
  /** Label while expanded. */
  lessLabel?: ReactNode;
}

export function ShowMoreButton({
  showAll,
  moreLabel = 'Show More',
  lessLabel = 'Show Less',
  className,
  ...buttonProps
}: ShowMoreButtonProps) {
  const icon = (
    <ChevronsDownIcon
      className={cn(
        'size-4 text-muted-foreground transition-[transform,color] duration-200 ease-[var(--ease-out)] group-hover:text-secondary-foreground motion-reduce:transition-colors',
        showAll && 'rotate-180',
      )}
    />
  );

  return (
    <button
      type="button"
      aria-expanded={showAll}
      className={cn(
        buttonVariants({
          className: 'group gap-1 px-3 py-1 h-auto text-xs',
          variant: 'outline',
        }),
        className,
      )}
      {...buttonProps}
    >
      {icon}
      {showAll ? lessLabel : moreLabel}
      {icon}
    </button>
  );
}
