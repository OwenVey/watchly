export { cn } from 'cn';
import { HIGH_SCORE_THRESHOLD, LOW_SCORE_THRESHOLD, SOLID_SCORE_THRESHOLD } from '@/lib/constants';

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

export function formatPosterRating(voteAverage: number, voteCount?: number): { score: string; votes?: string } {
  if (voteCount === 0) {
    return { score: 'Not yet rated' };
  }

  const score = voteAverageToPercentage(voteAverage);
  if (voteCount == null || !Number.isFinite(voteCount) || voteCount < 0) {
    return { score };
  }

  return { score, votes: `${VOTE_COUNT_FORMATTER.format(voteCount)} ${voteCount === 1 ? 'vote' : 'votes'}` };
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

export function formatTmdbScoreLabel(voteCount?: number): string {
  if (voteCount != null && voteCount > 0) {
    return `TMDb User Score (${VOTE_COUNT_FORMATTER.format(voteCount)} ${voteCount === 1 ? 'vote' : 'votes'})`;
  }
  return 'TMDb User Score';
}

export type ScoreTone = 'high' | 'solid' | 'low' | 'poor';

/** Buckets a 0–100 score into the tones used to color ratings. */
export function getScoreTone(percent: number): ScoreTone {
  if (percent >= HIGH_SCORE_THRESHOLD) {
    return 'high';
  }
  if (percent >= SOLID_SCORE_THRESHOLD) {
    return 'solid';
  }
  if (percent >= LOW_SCORE_THRESHOLD) {
    return 'low';
  }
  return 'poor';
}

/** Text color per score tone, from the `--score-*` theme tokens (also used by the OG image cards). */
export const SCORE_TONE_CLASSES: Record<ScoreTone, string> = {
  high: 'text-score-high',
  solid: 'text-foreground',
  low: 'text-score-low',
  poor: 'text-score-poor',
};

/** Text color for a rating score ("72%" or "7.2"): green when high, amber or red when low. */
export function getScoreToneClass(score: string): string {
  const numeric = Number.parseFloat(score);
  if (!Number.isFinite(numeric)) {
    return 'text-foreground';
  }
  return SCORE_TONE_CLASSES[getScoreTone(score.includes('%') ? numeric : numeric * 10)];
}

/** Collapses whitespace and truncates to `maxLength` characters with an ellipsis; `undefined` when empty. */
export function truncate(text: string | null | undefined, maxLength: number): string | undefined {
  const normalized = text?.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return undefined;
  }
  return normalized.length > maxLength ? `${normalized.slice(0, maxLength - 1).trimEnd()}…` : normalized;
}

/** Whether a keyboard event target is somewhere the user is typing, so global shortcuts should stay out of the way. */
export function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target.closest('input, textarea, select, [contenteditable]') !== null;
}
