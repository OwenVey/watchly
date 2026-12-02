import { RotateCwIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Shown in place of the infinite-scroll sentinel after a next-page fetch fails, so a failing page is retried only when
 * the user asks instead of every time the sentinel re-enters view.
 */
export function LoadMoreError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-sm text-muted-foreground">
      <p role="alert">Couldn&apos;t load more results.</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RotateCwIcon />
        Retry
      </Button>
    </div>
  );
}
