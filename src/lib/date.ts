type CalendarDateParts = {
  year: number;
  month: number;
  day: number;
};

const CALENDAR_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})/;

const DISPLAY_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

const pad2 = (value: number): string => String(value).padStart(2, '0');
const pad4 = (value: number): string => String(value).padStart(4, '0');

function parseCalendarDateParts(value: string): CalendarDateParts {
  const match = CALENDAR_DATE_PATTERN.exec(value);
  if (!match) {
    throw new RangeError(`Invalid calendar date: ${value}`);
  }

  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

function toUtcCalendarDate({ year, month, day }: CalendarDateParts): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

function compareCalendarDateParts(first: CalendarDateParts, second: CalendarDateParts): number {
  if (first.year !== second.year) return first.year - second.year;
  if (first.month !== second.month) return first.month - second.month;
  return first.day - second.day;
}

export function formatCalendarDate(value: string): string {
  return DISPLAY_DATE_FORMATTER.format(toUtcCalendarDate(parseCalendarDateParts(value)));
}

export function formatCalendarYear(value: string): string {
  return pad4(parseCalendarDateParts(value).year);
}

export function formatNumericCalendarDate(value: string): string {
  const { year, month, day } = parseCalendarDateParts(value);
  return `${pad2(month)}/${pad2(day)}/${pad4(year)}`;
}

export function calendarDateToDate(value: string): Date {
  const { year, month, day } = parseCalendarDateParts(value);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function dateToCalendarDate(value: Date): string {
  return `${pad4(value.getFullYear())}-${pad2(value.getMonth() + 1)}-${pad2(value.getDate())}`;
}

export function getTodayCalendarDate(): string {
  return dateToCalendarDate(new Date());
}

export function differenceInCalendarYears(start: string, end: string): number {
  const startParts = parseCalendarDateParts(start);
  const endParts = parseCalendarDateParts(end);
  const sign = Math.sign(compareCalendarDateParts(endParts, startParts));
  if (sign === 0) return 0;

  const [earlier, later] = sign > 0 ? [startParts, endParts] : [endParts, startParts];
  let years = later.year - earlier.year;
  if (later.month < earlier.month || (later.month === earlier.month && later.day < earlier.day)) {
    years -= 1;
  }

  return years === 0 ? 0 : sign * years;
}

export function compareIsoDates(first: string, second: string): number {
  const diff = Date.parse(first) - Date.parse(second);
  if (diff < 0) return -1;
  if (diff > 0) return 1;
  return diff === 0 ? 0 : Number.NaN;
}
