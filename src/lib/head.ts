import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH, SITE_ORIGIN } from '@/lib/constants';
import { truncate } from '@/lib/utils';
import type { OgEntityType } from '@/schemas';

const APP_NAME = 'Watchly';
const DEFAULT_DESCRIPTION = 'Discover movies, TV series, and the people behind them.';
const MAX_DESCRIPTION_LENGTH = 160;

type OgType = 'website' | 'video.movie' | 'video.tv_show' | 'profile';

export interface PageHeadOptions {
  /** Site-relative path of the Open Graph / Twitter image, e.g. `"/og/movie/550"`. Defaults to `"/og"`. */
  ogImage?: string;
  /** Open Graph `og:type` value. Defaults to `"website"`. */
  ogType?: OgType;
}

type MetaEntry = { title: string } | { name: string; content: string } | { property: string; content: string };

const ENTITY_OG_TYPES: Record<OgEntityType, OgType> = {
  movie: 'video.movie',
  series: 'video.tv_show',
  person: 'profile',
  collection: 'website',
};

export function siteUrl(path: string): string {
  return `${SITE_ORIGIN}${path}`;
}

/** Open Graph options for a page about a single TMDB entity (or one of its sub-pages). */
export function entityOg(type: OgEntityType, id: number): PageHeadOptions {
  return { ogImage: `/og/${type}/${id}`, ogType: ENTITY_OG_TYPES[type] };
}

/** Title, description, Open Graph and Twitter card tags. The root route uses it with no arguments for site defaults. */
export function pageHead(
  title?: string,
  description?: string,
  { ogImage = '/og', ogType = 'website' }: PageHeadOptions = {},
) {
  const fullTitle = title ? `${title} — ${APP_NAME}` : APP_NAME;
  const fullDescription = truncate(description, MAX_DESCRIPTION_LENGTH) ?? DEFAULT_DESCRIPTION;
  const imageUrl = siteUrl(ogImage);

  const meta: MetaEntry[] = [
    { title: fullTitle },
    { name: 'description', content: fullDescription },
    { property: 'og:site_name', content: APP_NAME },
    { property: 'og:type', content: ogType },
    { property: 'og:title', content: fullTitle },
    { property: 'og:description', content: fullDescription },
    { property: 'og:image', content: imageUrl },
    { property: 'og:image:type', content: 'image/png' },
    { property: 'og:image:width', content: String(OG_IMAGE_WIDTH) },
    { property: 'og:image:height', content: String(OG_IMAGE_HEIGHT) },
    { property: 'og:image:alt', content: fullTitle },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: fullTitle },
    { name: 'twitter:description', content: fullDescription },
    { name: 'twitter:image', content: imageUrl },
  ];

  return { meta };
}
