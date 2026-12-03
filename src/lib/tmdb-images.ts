import { ImageAPI, type PosterSize } from '@lorenzopant/tmdb/image';
import type { CardSize } from '@/lib/constants';

export type PosterWidthSize = Exclude<PosterSize, 'original'>;

const POSTER_WIDTHS: Record<PosterWidthSize, number> = {
  w92: 92,
  w154: 154,
  w185: 185,
  w342: 342,
  w500: 500,
  w780: 780,
};

const VALID_POSTER_SIZES = new Set<string>([...Object.keys(POSTER_WIDTHS), 'original']);

const TMDB_IMAGE_URL_PATTERN = /^https?:\/\/image\.tmdb\.org\/t\/p\/([^/]+)(\/[^/\s?#]+)$/;
const TMDB_IMAGE_PATH_PATTERN = /^\/[^/\s?#]+$/;

const tmdbImages = new ImageAPI({ secure_images_url: true });

export const POSTER_CARD_SRCSET_WIDTHS: readonly PosterWidthSize[] = ['w185', 'w342', 'w500'];
export const DETAIL_POSTER_SRCSET_WIDTHS: readonly PosterWidthSize[] = ['w342', 'w500', 'w780'];
export const SEASON_POSTER_SRCSET_WIDTHS: readonly PosterWidthSize[] = ['w92', 'w154', 'w185'];

/**
 * Responsive `sizes` hints matching `CARD_GRID_SIZE_CLASSES` (`minmax(8rem/10rem/13rem, 1fr)`). Keeps 1× desktop
 * medium/small cards on `w185` while stepping up to `w342`/`w500` on HiDPI or large cards.
 */
export const POSTER_CARD_SIZES: Record<CardSize, string> = {
  small: '(max-width: 639px) calc((100vw - 3rem) / 2), 160px',
  medium: '(max-width: 639px) calc((100vw - 3rem) / 2), 185px',
  large: '(max-width: 639px) calc(100vw - 2rem), 260px',
};

/** Responsive `sizes` hint matching `CardCarousel`'s container-query column counts inside `PaddedLayout`. */
export const POSTER_CAROUSEL_SIZES =
  '(min-width: 1056px) 174px, (min-width: 928px) 192px, (min-width: 800px) 212px, (min-width: 608px) 245px, (min-width: 416px) calc((100vw - 3rem) / 2), calc(100vw - 2rem)';

/** Fixed poster slot width in `DetailHeader` (`w-48` mobile, `md:w-56` desktop). */
export const DETAIL_POSTER_SIZES = '(min-width: 768px) 224px, 192px';

/** Fixed season thumbnail width in `SeriesSeasons` (`w-12`). */
export const SEASON_POSTER_SIZES = '48px';

/**
 * Extracts a raw TMDB poster file path (e.g. `"/abc123.jpg"`) from a full TMDB poster URL or a leading-slash file path.
 * Returns `undefined` for non-TMDB URLs or non-poster sizes (e.g. `h632` profiles).
 */
export function extractTmdbPosterPath(poster: string | null | undefined): string | undefined {
  if (!poster) {
    return undefined;
  }

  if (TMDB_IMAGE_PATH_PATTERN.test(poster)) {
    return poster;
  }

  const match = TMDB_IMAGE_URL_PATTERN.exec(poster);
  if (!match) {
    return undefined;
  }

  const [, size, filePath] = match;
  if (!size || !filePath || !VALID_POSTER_SIZES.has(size)) {
    return undefined;
  }

  return filePath;
}

/**
 * Builds a responsive `srcSet` string of TMDB poster URLs with width descriptors. Returns `undefined` if `poster` is
 * missing or does not match a TMDB poster URL/path.
 */
export function buildTmdbPosterSrcSet(
  poster: string | null | undefined,
  widths: readonly PosterWidthSize[] = POSTER_CARD_SRCSET_WIDTHS,
): string | undefined {
  if (widths.length === 0) {
    return undefined;
  }

  const filePath = extractTmdbPosterPath(poster);
  if (!filePath) {
    return undefined;
  }

  return widths.map((size) => `${tmdbImages.poster(filePath, size)} ${POSTER_WIDTHS[size]}w`).join(', ');
}
