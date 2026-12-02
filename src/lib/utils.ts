import * as v from 'valibot';

export { cn } from 'cn';

export function formatMinutesToHHMM(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  const hoursPart = hours > 0 ? `${hours}h` : '';
  const minutesPart = `${remainingMinutes}m`;

  // Join the parts with a space if hoursPart is present
  return [hoursPart, minutesPart].filter((part) => part !== '').join(' ');
}

export function toggleItemInArray<T extends string | number>(array: T[], item: T) {
  if (array.includes(item)) {
    return array.filter((i) => i !== item);
  }
  return [...array, item];
}

/**
 * Formats a number as a currency string based on the specified locale and currency.
 *
 * @param {number} amount - The amount of money to format.
 * @param {string} - The locale string (e.g., 'en-US', 'de-DE'). Default is `'en-US'`
 */
export function formatCurrency(
  amount: number,
  locale: string = 'en-US',
  currency: string = 'USD',
  options: Intl.NumberFormatOptions = {},
) {
  try {
    // Merge default and custom options
    const formatOptions: Intl.NumberFormatOptions = {
      currency,
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
      style: 'currency',
      ...options,
    };

    // Create a new Intl.NumberFormat instance
    const formatter = new Intl.NumberFormat(locale, formatOptions);

    // Format the amount
    return formatter.format(amount);
  } catch (error) {
    console.error('Error formatting currency:', error);
    return amount.toString(); // Fallback to a simple string representation
  }
}

export function schemaObjectKeys<T extends Record<string, unknown>>(obj: T) {
  const keys = Object.keys(obj) as Extract<keyof T, string>[];
  return v.picklist(keys as [Extract<keyof T, string>, ...Extract<keyof T, string>[]]);
}

export function voteAverageToPercentage(voteAverage: number) {
  return `${Math.round(voteAverage * 10)}%`;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function areShallowRecordsEqual(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);

  if (aKeys.length !== bKeys.length) {
    return false;
  }

  for (const key of aKeys) {
    if (!Object.hasOwn(b, key) || !Object.is(a[key], b[key])) {
      return false;
    }
  }

  return true;
}

export function areFilterValuesEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) {
    return true;
  }

  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) {
      return false;
    }

    for (let i = 0; i < a.length; i += 1) {
      const itemA = a[i];
      const itemB = b[i];

      if (Object.is(itemA, itemB)) {
        continue;
      }

      if (isPlainRecord(itemA) && isPlainRecord(itemB)) {
        if (!areShallowRecordsEqual(itemA, itemB)) {
          return false;
        }
        continue;
      }

      return false;
    }

    return true;
  }

  if (isPlainRecord(a) && isPlainRecord(b)) {
    return areShallowRecordsEqual(a, b);
  }

  return false;
}

export function countActiveFilters<TDefaults extends Record<string, unknown>>(
  search: { [K in keyof TDefaults]?: unknown },
  defaults: TDefaults,
): number {
  let count = 0;

  for (const key of Object.keys(defaults) as Array<keyof TDefaults>) {
    if (!areFilterValuesEqual(search[key], defaults[key])) {
      count += 1;
    }
  }

  return count;
}
