import { ChevronDownIcon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ShowMoreButtonProps extends ComponentProps<typeof Button> {
  showAll: boolean;
  /** Label while collapsed, e.g. "Show all 152". */
  moreLabel?: ReactNode;
}

export function ShowMoreButton({ showAll, moreLabel = 'Show more', className, ...buttonProps }: ShowMoreButtonProps) {
  const icon = (
    <ChevronDownIcon
      aria-hidden="true"
      className={cn(
        'size-4 text-muted-foreground transition-[rotate,color] duration-200 ease-out group-hover/button:text-foreground motion-reduce:transition-colors',
        showAll && 'rotate-180',
      )}
    />
  );

  return (
    <Button type="button" variant="input" size="sm" aria-expanded={showAll} className={className} {...buttonProps}>
      {showAll ? 'Show less' : moreLabel}
      {icon}
    </Button>
  );
}
