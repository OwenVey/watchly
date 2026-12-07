import { OG_CARD_VERSION, SITE_ORIGIN } from '@/lib/constants';
import { buildTmdbBackdropUrl } from '@/lib/tmdb-images';

const APP_NAME = 'Watchly';
export const DEFAULT_DESCRIPTION = 'Discover movies, TV series, and the people behind them.';
const MAX_DESCRIPTION_LENGTH = 160;
const TMDB_OG_BACKDROP_SIZE = 'w1280';

/** Site pages with a pre-rendered card in `public/og/<page>.jpg` (see `scripts/generate-og-cards.tsx`). */
export const OG_CARD_PAGES = ['default', 'trending', 'movies', 'series', 'people'] as const;
export type OgCardPage = (typeof OG_CARD_PAGES)[number];

type OgType = 'website' | 'video.movie' | 'video.tv_show' | 'profile';

export interface PageHeadOptions {
  /** Absolute URL for the Open Graph / Twitter image. Defaults to the site's default card. */
  ogImage?: string;
  /** Open Graph `og:type` value. Defaults to `"website"`. */
  ogType?: OgType;
  /** `summary` shows a small square thumbnail; `summary_large_image` (the default) a wide image. */
  twitterCard?: 'summary' | 'summary_large_image';
}

type MetaEntry = { title: string } | { name: string; content: string } | { property: string; content: string };

const ENTITY_OG_TYPES = {
  movie: 'video.movie',
  series: 'video.tv_show',
  person: 'profile',
  collection: 'website',
} as const satisfies Record<string, OgType>;

/** A site page's pre-rendered, Watchly-branded card URL. */
export function ogCard(page: OgCardPage): string {
  return `${SITE_ORIGIN}/og/${page}.jpg?v=${OG_CARD_VERSION}`;
}

/**
 * Open Graph options for a page about a single TMDB entity. Titles and collections use their TMDB backdrop. People use
 * their portrait as a small thumbnail, since a wide crop would cut through their face. Without an image, the page falls
 * back to the default card.
 */
export function entityOg(type: keyof typeof ENTITY_OG_TYPES, image: string | null | undefined): PageHeadOptions {
  const ogType = ENTITY_OG_TYPES[type];

  if (type === 'person') {
    return image ? { ogType, ogImage: image, twitterCard: 'summary' } : { ogType };
  }

  const ogImage = buildTmdbBackdropUrl(image, TMDB_OG_BACKDROP_SIZE);
  return ogImage ? { ogType, ogImage } : { ogType };
}

function formatDescription(text: string | null | undefined): string {
  const normalized = text?.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return DEFAULT_DESCRIPTION;
  }
  return normalized.length > MAX_DESCRIPTION_LENGTH
    ? `${normalized.slice(0, MAX_DESCRIPTION_LENGTH - 1).trimEnd()}…`
    : normalized;
}

/** Title, description, Open Graph and Twitter card tags. The root route uses it with no arguments for site defaults. */
export function pageHead(
  title?: string,
  description?: string,
  { ogImage = ogCard('default'), ogType = 'website', twitterCard = 'summary_large_image' }: PageHeadOptions = {},
) {
  const fullTitle = title ? `${title} — ${APP_NAME}` : APP_NAME;
  const fullDescription = formatDescription(description);

  const meta: MetaEntry[] = [
    { title: fullTitle },
    { name: 'description', content: fullDescription },
    { property: 'og:site_name', content: APP_NAME },
    { property: 'og:type', content: ogType },
    { property: 'og:title', content: fullTitle },
    { property: 'og:description', content: fullDescription },
    { property: 'og:image', content: ogImage },
    { property: 'og:image:alt', content: fullTitle },
    { name: 'twitter:card', content: twitterCard },
    { name: 'twitter:title', content: fullTitle },
    { name: 'twitter:description', content: fullDescription },
    { name: 'twitter:image', content: ogImage },
  ];

  return { meta };
}
