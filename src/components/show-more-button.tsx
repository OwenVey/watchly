import { ChevronsDownIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ShowMoreButtonProps extends ComponentProps<'button'> {
  showAll: boolean;
}

export function ShowMoreButton({ showAll, className, ...buttonProps }: ShowMoreButtonProps) {
  const icon = (
    <ChevronsDownIcon
      className={cn(
        'size-4 text-muted-foreground transition-colors group-hover:text-secondary-foreground',
        showAll && 'rotate-180',
      )}
    />
  );

  return (
    <button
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
      {showAll ? 'Show Less' : 'Show More'}
      {icon}
    </button>
  );
}
