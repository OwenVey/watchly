import { Link } from '@tanstack/react-router';
import { RotateCcwIcon, SearchXIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import type { MovieSearchParams, SeriesSearchParams } from '@/schemas';
import type { DiscoveryPath } from '@/types';

/** Shown in place of the grid when the current filters match nothing. */
export function DiscoveryEmptyState({
  to,
  noun,
  resetSearch,
}: {
  to: DiscoveryPath;
  /** Plural name for the titles being browsed, e.g. "movies". */
  noun: string;
  resetSearch: Partial<MovieSearchParams> | Partial<SeriesSearchParams>;
}) {
  return (
    <div className="flex max-w-xs flex-col items-center gap-4 text-center">
      <div className="grid size-12 place-items-center rounded-full bg-muted">
        <SearchXIcon aria-hidden className="size-5 text-muted-foreground" />
      </div>
      <div className="flex flex-col gap-1.5">
        <h2 className="font-semibold text-foreground">No {noun} match these filters</h2>
        <p className="text-sm text-muted-foreground">Try removing a filter or widening a range to see more results.</p>
      </div>
      <Link
        from={to}
        to={to}
        search={resetSearch}
        aria-label="Clear all filters"
        className={buttonVariants({ variant: 'ghost' })}
      >
        <RotateCcwIcon aria-hidden />
        Clear
      </Link>
    </div>
  );
}
