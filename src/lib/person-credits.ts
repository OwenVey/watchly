import { getTmdbMediaKey } from './tmdb-pagination';

export function groupPersonCredits<Credit extends { id: number; media_type: string }>(
  credits: readonly Credit[],
  selectRole: (credit: Credit) => string,
) {
  const groups = new Map<string, { credit: Credit; roles: string[] }>();

  for (const credit of credits) {
    const key = getTmdbMediaKey(credit);
    const role = selectRole(credit);
    const group = groups.get(key);

    if (group) {
      if (role) group.roles.push(role);
    } else {
      groups.set(key, { credit, roles: role ? [role] : [] });
    }
  }

  return Array.from(groups);
}

type RankableCredit = {
  id: number;
  media_type: string;
  vote_count?: number;
  release_date?: string;
  first_air_date?: string;
  /** For TV, when this person first appeared; a long-running show can premiere decades before that. */
  first_credit_air_date?: string;
};

/**
 * Appearances that say little about a person's work: talk shows, award shows, documentaries about them, and voice
 * roles, whose backdrops are usually unrelated artwork.
 */
const INCIDENTAL_ROLE_PATTERN =
  /^(?:self|himself|herself|themselves|themself)\b|\((?:voice|uncredited|archive footage)\)/i;

export const isIncidentalRole = (role: string): boolean => INCIDENTAL_ROLE_PATTERN.test(role.trim());

const byVoteCountDesc = (a: RankableCredit, b: RankableCredit) => (b.vote_count ?? 0) - (a.vote_count ?? 0);

/**
 * Most-voted credits first, skipping groups whose every role is incidental. Falls back to all credits when every role
 * is incidental (e.g. a presenter), so the page still has something to show.
 */
export function rankPersonCredits<Credit extends RankableCredit>(
  groups: ReadonlyArray<readonly [string, { credit: Credit; roles: string[] }]>,
): Credit[] {
  const substantive = groups.filter(
    ([, { roles }]) => roles.length === 0 || roles.some((role) => !isIncidentalRole(role)),
  );
  const pool = substantive.length > 0 ? substantive : groups;
  return pool.map(([, { credit }]) => credit).sort(byVoteCountDesc);
}

/** First and last calendar years across credits; `null` when no credit has a date. */
export function getActiveYears(credits: readonly RankableCredit[]): { first: number; last: number } | null {
  let first = Number.POSITIVE_INFINITY;
  let last = Number.NEGATIVE_INFINITY;

  for (const credit of credits) {
    const date = credit.release_date || credit.first_credit_air_date || credit.first_air_date;
    if (!date) continue;
    const year = Number.parseInt(date.slice(0, 4), 10);
    if (!Number.isFinite(year)) continue;
    first = Math.min(first, year);
    last = Math.max(last, year);
  }

  return Number.isFinite(first) ? { first, last } : null;
}
