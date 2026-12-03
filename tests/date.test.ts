import { strictEqual } from 'node:assert';
import { test } from 'node:test';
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

void test('formats the calendar portion of an ISO timestamp', () => {
  const timestamp = '1992-11-12T00:00:00.000Z';

  strictEqual(formatCalendarDate(timestamp), 'Nov 12, 1992');
  strictEqual(formatNumericCalendarDate(timestamp), '11/12/1992');
  strictEqual(formatCalendarYear(timestamp), '1992');
});

void test('round-trips calendar dates through the date-picker boundary', () => {
  const calendarDate = '2026-08-09';

  strictEqual(dateToCalendarDate(calendarDateToDate(calendarDate)), calendarDate);
});

void test('calculates completed calendar years', () => {
  const birthday = '2000-08-10';

  strictEqual(differenceInCalendarYears(birthday, '2026-08-09'), 25);
  strictEqual(differenceInCalendarYears(birthday, '2026-08-10'), 26);
  strictEqual(differenceInCalendarYears('2026-08-09', birthday), -25);
  strictEqual(differenceInCalendarYears('2026-08-10', birthday), -26);
  strictEqual(differenceInCalendarYears('2026-08-09', '2026-08-09'), 0);
});

void test('handles leap-day birthdays and timezone-independent calendar formatting', () => {
  strictEqual(differenceInCalendarYears('2000-02-29', '2001-02-28'), 0);
  strictEqual(differenceInCalendarYears('2000-02-29', '2001-03-01'), 1);
  strictEqual(differenceInCalendarYears('2000-02-29', '2004-02-29'), 4);
  strictEqual(formatCalendarDate('2024-02-29'), 'Feb 29, 2024');
  strictEqual(formatCalendarDate('2026-08-09'), 'Aug 9, 2026');
  strictEqual(formatNumericCalendarDate('2026-08-09'), '08/09/2026');
  strictEqual(formatCalendarDate('1999-12-31T23:59:59.000Z'), 'Dec 31, 1999');
  strictEqual(formatCalendarYear('2000-01-01T00:00:00.000Z'), '2000');
});

void test('orders ISO timestamps chronologically', () => {
  strictEqual(compareIsoDates('2026-08-09T12:00:00Z', '2026-08-09T13:00:00Z'), -1);
  strictEqual(compareIsoDates('2026-08-09T13:00:00Z', '2026-08-09T12:00:00Z'), 1);
  strictEqual(compareIsoDates('2026-08-09', '2026-08-09'), 0);
  strictEqual(compareIsoDates('2026-08-09T12:00:00+02:00', '2026-08-09T11:00:00Z'), -1);
});

void test('formats year ranges, collapsing single years and open-ended ranges', () => {
  strictEqual(formatYearRange(2008, 2013), '2008–2013');
  strictEqual(formatYearRange(2019, 2019), '2019');
  strictEqual(formatYearRange(2022), '2022–present');
});

void test('parses numeric calendar years and ignores missing or invalid values', () => {
  strictEqual(parseCalendarYear('2024-02-29'), 2024);
  strictEqual(parseCalendarYear('1999-12-31T23:59:59.000Z'), 1999);
  strictEqual(parseCalendarYear(''), undefined);
  strictEqual(parseCalendarYear(undefined), undefined);
  strictEqual(parseCalendarYear('not-a-year'), undefined);
});
