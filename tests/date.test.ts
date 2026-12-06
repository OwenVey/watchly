import { expect, test } from 'vite-plus/test';
import {
  calendarDateToDate,
  compareIsoDates,
  dateToCalendarDate,
  differenceInCalendarYears,
  formatCalendarDate,
  formatCalendarYear,
  formatNumericCalendarDate,
  formatYearRange,
  parseCalendarYear,
} from '../src/lib/date.ts';

test('formats the calendar portion of an ISO timestamp', () => {
  const timestamp = '1992-11-12T00:00:00.000Z';

  expect(formatCalendarDate(timestamp)).toBe('Nov 12, 1992');
  expect(formatNumericCalendarDate(timestamp)).toBe('11/12/1992');
  expect(formatCalendarYear(timestamp)).toBe('1992');
});

test('round-trips calendar dates through the date-picker boundary', () => {
  const calendarDate = '2026-08-09';

  expect(dateToCalendarDate(calendarDateToDate(calendarDate))).toBe(calendarDate);
});

test('calculates completed calendar years', () => {
  const birthday = '2000-08-10';

  expect(differenceInCalendarYears(birthday, '2026-08-09')).toBe(25);
  expect(differenceInCalendarYears(birthday, '2026-08-10')).toBe(26);
  expect(differenceInCalendarYears('2026-08-09', birthday)).toBe(-25);
  expect(differenceInCalendarYears('2026-08-10', birthday)).toBe(-26);
  expect(differenceInCalendarYears('2026-08-09', '2026-08-09')).toBe(0);
});

test('handles leap-day birthdays and timezone-independent calendar formatting', () => {
  expect(differenceInCalendarYears('2000-02-29', '2001-02-28')).toBe(0);
  expect(differenceInCalendarYears('2000-02-29', '2001-03-01')).toBe(1);
  expect(differenceInCalendarYears('2000-02-29', '2004-02-29')).toBe(4);
  expect(formatCalendarDate('2024-02-29')).toBe('Feb 29, 2024');
  expect(formatCalendarDate('2026-08-09')).toBe('Aug 9, 2026');
  expect(formatNumericCalendarDate('2026-08-09')).toBe('08/09/2026');
  expect(formatCalendarDate('1999-12-31T23:59:59.000Z')).toBe('Dec 31, 1999');
  expect(formatCalendarYear('2000-01-01T00:00:00.000Z')).toBe('2000');
});

test('orders ISO timestamps chronologically', () => {
  expect(compareIsoDates('2026-08-09T12:00:00Z', '2026-08-09T13:00:00Z')).toBe(-1);
  expect(compareIsoDates('2026-08-09T13:00:00Z', '2026-08-09T12:00:00Z')).toBe(1);
  expect(compareIsoDates('2026-08-09', '2026-08-09')).toBe(0);
  expect(compareIsoDates('2026-08-09T12:00:00+02:00', '2026-08-09T11:00:00Z')).toBe(-1);
});

test('formats year ranges, collapsing single years and open-ended ranges', () => {
  expect(formatYearRange(2008, 2013)).toBe('2008–2013');
  expect(formatYearRange(2019, 2019)).toBe('2019');
  expect(formatYearRange(2022)).toBe('2022–present');
});

test('parses numeric calendar years and ignores missing or invalid values', () => {
  expect(parseCalendarYear('2024-02-29')).toBe(2024);
  expect(parseCalendarYear('1999-12-31T23:59:59.000Z')).toBe(1999);
  expect(parseCalendarYear('')).toBe(undefined);
  expect(parseCalendarYear(undefined)).toBe(undefined);
  expect(parseCalendarYear('not-a-year')).toBe(undefined);
});
