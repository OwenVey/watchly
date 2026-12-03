export { cn } from 'cn';

const MINUTES_PER_HOUR = 60;

export function formatMinutesToHHMM(minutes: number) {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const remainingMinutes = minutes % MINUTES_PER_HOUR;
  return hours > 0 ? `${hours}h ${remainingMinutes}m` : `${remainingMinutes}m`;
}

export function toggleItemInArray<T extends string | number>(array: T[], item: T) {
  if (array.includes(item)) {
    return array.filter((i) => i !== item);
  }
  return [...array, item];
}

const USD_FORMATTER = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const VOTE_COUNT_FORMATTER = new Intl.NumberFormat('en-US');

export function formatCurrency(amount: number) {
  return USD_FORMATTER.format(amount);
}

export function voteAverageToPercentage(voteAverage: number) {
  return `${Math.round(voteAverage * 10)}%`;
}

export function formatVoteCount(voteCount?: number) {
  if (voteCount == null || !Number.isFinite(voteCount) || voteCount <= 0) {
    return undefined;
  }

  return `${VOTE_COUNT_FORMATTER.format(voteCount)} ${voteCount === 1 ? 'vote' : 'votes'}`;
}

export function formatPosterRating(voteAverage: number, voteCount?: number) {
  if (voteCount === 0) {
    return 'Not yet rated';
  }

  const score = voteAverageToPercentage(voteAverage);
  const votes = formatVoteCount(voteCount);
  return votes ? `${score} · ${votes}` : score;
}

/**
 * Range bounds (`ratingMin`/`ratingMax`, `releasedAfter`/`releasedBefore`) and modifiers (`genresMatch`) belong to the
 * filter they qualify, so they share its key when counting.
 */
const FILTER_PART_SUFFIX = /(Min|Max|After|Before|Match)$/;

function matchesDefault(value: unknown, defaultValue: unknown) {
  if (value === defaultValue) {
    return true;
  }
  return (
    Array.isArray(value) &&
    Array.isArray(defaultValue) &&
    value.length === defaultValue.length &&
    defaultValue.every((item, index) => item === value[index])
  );
}

/** Counts filters that differ from their defaults, treating both bounds of a range as a single filter. */
export function countActiveFilters(search: Record<string, unknown>, defaults: Record<string, unknown>): number {
  const activeFilters = new Set<string>();

  for (const [key, defaultValue] of Object.entries(defaults)) {
    if (!matchesDefault(search[key], defaultValue)) {
      activeFilters.add(key.replace(FILTER_PART_SUFFIX, ''));
    }
  }

  return activeFilters.size;
}
