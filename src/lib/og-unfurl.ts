import { entityOg, pageHead, siteUrl } from '@/lib/head';
import { type OgEntityType, parsePositiveIntegerParam } from '@/schemas';

const SOCIAL_UNFURLER_UA_PATTERN =
  /twitterbot|discordbot|slackbot|facebookexternalhit|facebot|whatsapp|telegrambot|linkedinbot|bluesky|cardyb|embedly|iframely|pinterest|redditbot|skypeuripreview/i;

/** Top-level path segment of each client-only (`ssr: false`) detail route. */
const SECTION_TYPES = new Map<string, OgEntityType>([
  ['movies', 'movie'],
  ['series', 'series'],
  ['people', 'person'],
  ['collections', 'collection'],
]);
const SUBPAGE_TYPES = new Set<OgEntityType>(['movie', 'series']);
const SUBPAGES = new Set(['cast', 'crew', 'similar', 'recommendations']);

export interface UnfurlTarget {
  type: OgEntityType;
  id: number;
}

export function isSocialUnfurler(userAgent: string | null): boolean {
  return userAgent !== null && SOCIAL_UNFURLER_UA_PATTERN.test(userAgent);
}

/** Matches `/movies/:id` and other client-only detail paths (plus movie/series sub-pages) to the entity they show. */
export function matchUnfurlTarget(pathname: string): UnfurlTarget | null {
  const [section = '', rawId, subpage, ...rest] = pathname.split('/').filter(Boolean);
  const type = SECTION_TYPES.get(section);
  const id = parsePositiveIntegerParam(rawId);
  if (!type || id === undefined || rest.length > 0) {
    return null;
  }
  if (subpage !== undefined && !(SUBPAGE_TYPES.has(type) && SUBPAGES.has(subpage))) {
    return null;
  }
  return { type, id };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Meta-only HTML document for link-preview bots, with the same tags `pageHead()` gives server-rendered pages. */
export function renderUnfurlHtml({
  target,
  title,
  description,
  pathname,
}: {
  target: UnfurlTarget;
  title: string;
  description?: string;
  pathname: string;
}): string {
  const url = escapeHtml(siteUrl(pathname));
  const tags = [`<link rel="canonical" href="${url}" />`, `<meta property="og:url" content="${url}" />`];

  for (const entry of pageHead(title, description, entityOg(target.type, target.id)).meta) {
    if ('title' in entry) {
      tags.unshift(`<title>${escapeHtml(entry.title)}</title>`);
    } else if ('property' in entry) {
      tags.push(`<meta property="${entry.property}" content="${escapeHtml(entry.content)}" />`);
    } else {
      tags.push(`<meta name="${entry.name}" content="${escapeHtml(entry.content)}" />`);
    }
  }

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
${tags.join('\n')}
</head>
<body></body>
</html>`;
}
