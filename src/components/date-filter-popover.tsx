import { CalendarIcon } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { calendarDateToDate, dateToCalendarDate, formatNumericCalendarDate } from '@/lib/date';
import { cn } from '@/lib/utils';

const LazyCalendar = lazy(() => import('@/components/ui/calendar').then((module) => ({ default: module.Calendar })));

type DateFilterPopoverProps = {
  label: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
};

export function DateFilterPopover({ label, value, onChange }: DateFilterPopoverProps) {
  const formattedDate = value ? formatNumericCalendarDate(value) : undefined;

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            aria-label={formattedDate ? `${label} ${formattedDate}` : label}
            variant="outline"
            className={cn('flex-1 justify-start px-3 text-left font-normal', !value && 'text-muted-foreground')}
          >
            <CalendarIcon />
            {formattedDate ?? label}
          </Button>
        }
      />
      <PopoverContent className="w-auto p-0" align="start">
        <Suspense fallback={<Skeleton className="m-2 h-64 w-56 rounded-md" />}>
          <LazyCalendar
            mode="single"
            selected={value ? calendarDateToDate(value) : undefined}
            onSelect={(date) => onChange(date ? dateToCalendarDate(date) : undefined)}
          />
        </Suspense>
      </PopoverContent>
    </Popover>
  );
}
