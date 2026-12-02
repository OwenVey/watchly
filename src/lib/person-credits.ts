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
