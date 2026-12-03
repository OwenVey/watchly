import { CalendarIcon } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { calendarDateToDate, dateToCalendarDate, formatNumericCalendarDate } from '@/lib/date';
import { cn } from '@/lib/utils';

/** Earliest year offered in the calendar's year dropdown; TMDB has very few titles before this. */
const EARLIEST_CALENDAR_YEAR = 1900;
const FUTURE_CALENDAR_YEARS = 5;

const LazyCalendar = lazy(() => import('@/components/ui/calendar').then((module) => ({ default: module.Calendar })));

type DateFilterPopoverProps = {
  label: string;
  /** Full name for assistive tech, since the visible label is abbreviated (e.g. "Released after"). */
  accessibleLabel: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
};

export function DateFilterPopover({ label, accessibleLabel, value, onChange }: DateFilterPopoverProps) {
  const formattedDate = value ? formatNumericCalendarDate(value) : undefined;
  const [latestCalendarYear] = useState(() => new Date().getFullYear() + FUTURE_CALENDAR_YEARS);

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            aria-label={formattedDate ? `${accessibleLabel} ${formattedDate}` : accessibleLabel}
            variant="outline"
            className={cn(
              'flex-1 justify-start px-3 text-left font-normal tabular-nums',
              !value && 'text-muted-foreground',
            )}
          >
            <CalendarIcon />
            {formattedDate ?? label}
          </Button>
        }
      />
      <PopoverContent className="w-auto p-0" align="start" positionMethod="fixed">
        <Suspense fallback={<Skeleton className="m-2 h-64 w-56 rounded-md" />}>
          <LazyCalendar
            mode="single"
            captionLayout="dropdown"
            startMonth={new Date(EARLIEST_CALENDAR_YEAR, 0)}
            endMonth={new Date(latestCalendarYear, 11)}
            defaultMonth={value ? calendarDateToDate(value) : undefined}
            selected={value ? calendarDateToDate(value) : undefined}
            onSelect={(date) => onChange(date ? dateToCalendarDate(date) : undefined)}
          />
        </Suspense>
      </PopoverContent>
    </Popover>
  );
}
