import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH, SITE_ORIGIN } from '@/lib/constants';

const APP_NAME = 'Watchly';
const DEFAULT_DESCRIPTION = 'Discover movies, TV series, and the people behind them.';
const DEFAULT_OG_IMAGE_PATH = '/og';
const MAX_DESCRIPTION_LENGTH = 160;

export interface PageHeadOptions {
  /** Relative path (e.g. `"/og/movie/550"`) or absolute URL for the Open Graph / Twitter image. */
  ogImage?: string;
  /** Open Graph `og:type` value (defaults to `"website"`). */
  ogType?: 'website' | 'video.movie' | 'video.tv_show' | 'profile';
}

type MetaEntry = { title: string } | { name: string; content: string } | { property: string; content: string };

export function resolveOgImageUrl(pathOrUrl: string = DEFAULT_OG_IMAGE_PATH): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${SITE_ORIGIN}${normalizedPath}`;
}

function formatDescription(description?: string): string | undefined {
  const trimmed = description?.trim();
  if (!trimmed) {
    return undefined;
  }
  return trimmed.length > MAX_DESCRIPTION_LENGTH
    ? `${trimmed.slice(0, MAX_DESCRIPTION_LENGTH - 1).trimEnd()}…`
    : trimmed;
}

export function rootSocialMeta(): MetaEntry[] {
  const defaultImage = resolveOgImageUrl(DEFAULT_OG_IMAGE_PATH);

  return [
    { name: 'description', content: DEFAULT_DESCRIPTION },
    { property: 'og:site_name', content: APP_NAME },
    { property: 'og:type', content: 'website' },
    { property: 'og:title', content: APP_NAME },
    { property: 'og:description', content: DEFAULT_DESCRIPTION },
    { property: 'og:image', content: defaultImage },
    { property: 'og:image:type', content: 'image/png' },
    { property: 'og:image:width', content: String(OG_IMAGE_WIDTH) },
    { property: 'og:image:height', content: String(OG_IMAGE_HEIGHT) },
    { property: 'og:image:alt', content: APP_NAME },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: APP_NAME },
    { name: 'twitter:description', content: DEFAULT_DESCRIPTION },
    { name: 'twitter:image', content: defaultImage },
  ];
}

export function pageHead(title?: string, description?: string, options?: PageHeadOptions) {
  const fullTitle = title ? `${title} — ${APP_NAME}` : APP_NAME;
  const formattedDescription = formatDescription(description);
  const ogDescription = formattedDescription ?? DEFAULT_DESCRIPTION;
  const ogImage = resolveOgImageUrl(options?.ogImage);
  const ogType = options?.ogType ?? 'website';

  const meta: MetaEntry[] = [
    { title: fullTitle },
    { property: 'og:type', content: ogType },
    { property: 'og:title', content: fullTitle },
    { property: 'og:description', content: ogDescription },
    { property: 'og:image', content: ogImage },
    { property: 'og:image:alt', content: fullTitle },
    { name: 'twitter:title', content: fullTitle },
    { name: 'twitter:description', content: ogDescription },
    { name: 'twitter:image', content: ogImage },
  ];

  if (formattedDescription) {
    meta.push({ name: 'description', content: formattedDescription });
  }

  return { meta };
}
