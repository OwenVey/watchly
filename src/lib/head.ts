import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH, SITE_ORIGIN } from '@/lib/constants';
import { buildTmdbBackdropUrl } from '@/lib/tmdb-images';

const APP_NAME = 'Watchly';
export const DEFAULT_DESCRIPTION = 'Discover movies, TV series, and the people behind them.';
const MAX_DESCRIPTION_LENGTH = 160;
// TMDB backdrops are 16:9, so the `w1280` size is always 1280×720.
const TMDB_OG_BACKDROP_SIZE = 'w1280';
const TMDB_OG_BACKDROP_WIDTH = 1280;
const TMDB_OG_BACKDROP_HEIGHT = 720;
// The TMDB client returns `h632` profile URLs, and TMDB portraits are 2:3.
const TMDB_PROFILE_WIDTH = 421;
const TMDB_PROFILE_HEIGHT = 632;

/** Site pages with a pre-rendered card in `public/og/<page>.jpg` (see `scripts/generate-og-cards.tsx`). */
export const OG_CARD_PAGES = ['default', 'trending', 'movies', 'series', 'people'] as const;
export type OgCardPage = (typeof OG_CARD_PAGES)[number];

type OgType = 'website' | 'video.movie' | 'video.tv_show' | 'profile';

/** Always set the size: routes inherit the parent's `og:image:width` / `og:image:height` tags when they omit them. */
interface OgImage {
  url: string;
  width: number;
  height: number;
}

export interface PageHeadOptions {
  /** Open Graph / Twitter image. Defaults to the site's default card. */
  ogImage?: OgImage;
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

/** A site page's pre-rendered, Watchly-branded card. */
export function ogCard(page: OgCardPage): OgImage {
  return { url: `${SITE_ORIGIN}/og/${page}.jpg`, width: OG_IMAGE_WIDTH, height: OG_IMAGE_HEIGHT };
}

/**
 * Open Graph options for a page about a single TMDB entity. Titles and collections use their TMDB backdrop. People use
 * their portrait as a small thumbnail, since a wide crop would cut through their face. Without an image, the page falls
 * back to the default card.
 */
export function entityOg(type: keyof typeof ENTITY_OG_TYPES, image: string | null | undefined): PageHeadOptions {
  const ogType = ENTITY_OG_TYPES[type];

  if (type === 'person') {
    return image
      ? {
          ogType,
          ogImage: { url: image, width: TMDB_PROFILE_WIDTH, height: TMDB_PROFILE_HEIGHT },
          twitterCard: 'summary',
        }
      : { ogType };
  }

  const url = buildTmdbBackdropUrl(image, TMDB_OG_BACKDROP_SIZE);
  return url
    ? { ogType, ogImage: { url, width: TMDB_OG_BACKDROP_WIDTH, height: TMDB_OG_BACKDROP_HEIGHT } }
    : { ogType };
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
    { property: 'og:image', content: ogImage.url },
    { property: 'og:image:width', content: String(ogImage.width) },
    { property: 'og:image:height', content: String(ogImage.height) },
    { property: 'og:image:alt', content: fullTitle },
    { name: 'twitter:card', content: twitterCard },
    { name: 'twitter:title', content: fullTitle },
    { name: 'twitter:description', content: fullDescription },
    { name: 'twitter:image', content: ogImage.url },
  ];

  return { meta };
}
