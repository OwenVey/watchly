import { compareAsc, differenceInYears, lightFormat, parseISO } from 'date-fns';

const CALENDAR_DATE_LENGTH = 10;
const CALENDAR_DATE_FORMAT = 'yyyy-MM-dd';
const NUMERIC_DATE_FORMAT = 'MM/dd/yyyy';
const YEAR_FORMAT = 'yyyy';

// date-fns `format` pulls in the full en-US locale; Intl covers the one localized format we need.
const DISPLAY_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const parseCalendarDate = (value: string): Date => parseISO(value.slice(0, CALENDAR_DATE_LENGTH));

export function formatCalendarDate(value: string): string {
  return DISPLAY_DATE_FORMATTER.format(parseCalendarDate(value));
}

export function formatCalendarYear(value: string): string {
  return lightFormat(parseCalendarDate(value), YEAR_FORMAT);
}

export function formatNumericCalendarDate(value: string): string {
  return lightFormat(parseCalendarDate(value), NUMERIC_DATE_FORMAT);
}

export function calendarDateToDate(value: string): Date {
  return parseCalendarDate(value);
}

export function dateToCalendarDate(value: Date): string {
  return lightFormat(value, CALENDAR_DATE_FORMAT);
}

export function getTodayCalendarDate(): string {
  return dateToCalendarDate(new Date());
}

export function differenceInCalendarYears(start: string, end: string): number {
  return differenceInYears(parseCalendarDate(end), parseCalendarDate(start));
}

export function compareIsoDates(first: string, second: string): number {
  return compareAsc(parseISO(first), parseISO(second));
}

/** Leading 4-digit year from a calendar date string, or `undefined` when absent/invalid. */
export function parseCalendarYear(value: string | null | undefined): number | undefined {
  if (!value) return undefined;
  const year = Number.parseInt(value.slice(0, 4), 10);
  return Number.isFinite(year) ? year : undefined;
}

/** "2012–2019", "2019", or "2012–present" when `last` is omitted. */
export function formatYearRange(first: number, last?: number): string {
  if (last === undefined) return `${first}–present`;
  return first === last ? `${first}` : `${first}–${last}`;
}
