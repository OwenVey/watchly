import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH, SITE_ORIGIN } from '@/lib/constants';
import { pageHead, rootSocialMeta } from '@/lib/head';

const SOCIAL_UNFURLER_UA_PATTERN =
  /twitterbot|discordbot|slackbot|facebookexternalhit|facebot|whatsapp|telegrambot|linkedinbot|bluesky|cardyb|embedly|iframely|pinterest|redditbot|skypeuripreview/i;

const ENTITY_SUBPAGES = new Set(['cast', 'crew', 'similar', 'recommendations']);

export type UnfurlTarget =
  | { kind: 'entity'; type: 'movie' | 'series'; id: number; subpage?: 'cast' | 'crew' | 'similar' | 'recommendations' }
  | { kind: 'entity'; type: 'person' | 'collection'; id: number }
  | { kind: 'search'; query?: string };

const ENTITY_ROUTE_PREFIX_TO_TYPE = {
  movies: 'movie',
  series: 'series',
  people: 'person',
  collections: 'collection',
} as const;

export function isSocialUnfurler(userAgent: string | null): boolean {
  return Boolean(userAgent && SOCIAL_UNFURLER_UA_PATTERN.test(userAgent));
}

export function matchUnfurlTarget(url: URL): UnfurlTarget | null {
  const segments = url.pathname.split('/').filter(Boolean);
  if (segments.length === 0) {
    return null;
  }

  const [section, rawId, subpage, extra] = segments;

  if (section === 'search' && segments.length === 1) {
    const query = url.searchParams.get('query')?.trim() || undefined;
    return { kind: 'search', query };
  }

  if (!section || !(section in ENTITY_ROUTE_PREFIX_TO_TYPE) || !rawId || extra !== undefined) {
    return null;
  }

  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1 || String(id) !== rawId) {
    return null;
  }

  const type = ENTITY_ROUTE_PREFIX_TO_TYPE[section as keyof typeof ENTITY_ROUTE_PREFIX_TO_TYPE];

  if (type === 'movie' || type === 'series') {
    if (subpage === undefined) {
      return { kind: 'entity', type, id };
    }
    if (ENTITY_SUBPAGES.has(subpage)) {
      return {
        kind: 'entity',
        type,
        id,
        subpage: subpage as 'cast' | 'crew' | 'similar' | 'recommendations',
      };
    }
    return null;
  }

  if (subpage !== undefined) {
    return null;
  }

  return { kind: 'entity', type, id };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderUnfurlHtml(params: {
  title?: string;
  description?: string;
  ogImage: string;
  ogType?: 'website' | 'video.movie' | 'video.tv_show' | 'profile';
  canonicalPath: string;
}): string {
  const { meta } = pageHead(params.title, params.description, {
    ogImage: params.ogImage,
    ogType: params.ogType,
  });

  // Merge root defaults with page-specific tags, letting page tags win by key.
  const merged = new Map<string, string>();
  let titleText = 'Watchly';

  const applyEntries = (
    entries: Array<{ title: string } | { name: string; content: string } | { property: string; content: string }>,
  ) => {
    for (const entry of entries) {
      if ('title' in entry) {
        titleText = entry.title;
      } else if ('property' in entry) {
        merged.set(
          `property:${entry.property}`,
          `<meta property="${escapeHtml(entry.property)}" content="${escapeHtml(entry.content)}" />`,
        );
      } else {
        merged.set(
          `name:${entry.name}`,
          `<meta name="${escapeHtml(entry.name)}" content="${escapeHtml(entry.content)}" />`,
        );
      }
    }
  };

  applyEntries(rootSocialMeta());
  applyEntries(meta);

  const canonicalUrl = `${SITE_ORIGIN}${params.canonicalPath.startsWith('/') ? params.canonicalPath : `/${params.canonicalPath}`}`;
  merged.set('property:og:url', `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`);
  merged.set('property:og:image:width', `<meta property="og:image:width" content="${OG_IMAGE_WIDTH}" />`);
  merged.set('property:og:image:height', `<meta property="og:image:height" content="${OG_IMAGE_HEIGHT}" />`);

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(titleText)}</title>
<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
${[...merged.values()].join('\n')}
</head>
<body></body>
</html>`;
}
