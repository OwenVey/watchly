import { type BackdropSize, ImageAPI, type PosterSize, type StillSize } from '@lorenzopant/tmdb/image';

export type PosterWidthSize = Exclude<PosterSize, 'original'>;
export type StillWidthSize = Exclude<StillSize, 'original'>;

const POSTER_WIDTHS: Record<PosterWidthSize, number> = {
  w92: 92,
  w154: 154,
  w185: 185,
  w342: 342,
  w500: 500,
  w780: 780,
};

const STILL_WIDTHS: Record<StillWidthSize, number> = {
  w92: 92,
  w185: 185,
  w300: 300,
};

const VALID_STILL_SIZES = new Set<string>([...Object.keys(STILL_WIDTHS), 'original']);

const VALID_BACKDROP_SIZES = new Set<string>(['w300', 'w780', 'w1280', 'original']);

const VALID_POSTER_SIZES = new Set<string>([...Object.keys(POSTER_WIDTHS), 'original']);

const TMDB_IMAGE_URL_PATTERN = /^https?:\/\/image\.tmdb\.org\/t\/p\/([^/]+)(\/[^/\s?#]+)$/;
const TMDB_IMAGE_PATH_PATTERN = /^\/[^/\s?#]+$/;

const tmdbImages = new ImageAPI({ secure_images_url: true });

export const POSTER_CARD_SRCSET_WIDTHS: readonly PosterWidthSize[] = ['w185', 'w342', 'w500'];
export const DETAIL_POSTER_SRCSET_WIDTHS: readonly PosterWidthSize[] = ['w342', 'w500', 'w780'];
export const SEASON_POSTER_SRCSET_WIDTHS: readonly PosterWidthSize[] = ['w154', 'w185', 'w342'];
const EPISODE_STILL_SRCSET_WIDTHS: readonly StillWidthSize[] = ['w185', 'w300'];

function extractTmdbFilePath(image: string | null | undefined, validSizes: Set<string>): string | undefined {
  if (!image) {
    return undefined;
  }

  if (TMDB_IMAGE_PATH_PATTERN.test(image)) {
    return image;
  }

  const match = TMDB_IMAGE_URL_PATTERN.exec(image);
  if (!match) {
    return undefined;
  }

  const [, size, filePath] = match;
  if (!size || !filePath || !validSizes.has(size)) {
    return undefined;
  }

  return filePath;
}

/**
 * Extracts a raw TMDB poster file path (e.g. `"/abc123.jpg"`) from a full TMDB poster URL or a leading-slash file path.
 * Returns `undefined` for non-TMDB URLs or non-poster sizes (e.g. `h632` profiles).
 */
export function extractTmdbPosterPath(poster: string | null | undefined): string | undefined {
  return extractTmdbFilePath(poster, VALID_POSTER_SIZES);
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

/**
 * Builds a responsive `srcSet` string of TMDB episode still URLs with width descriptors. Returns `undefined` if `still`
 * is missing or does not match a TMDB still URL/path.
 */
export function buildTmdbStillSrcSet(
  still: string | null | undefined,
  widths: readonly StillWidthSize[] = EPISODE_STILL_SRCSET_WIDTHS,
): string | undefined {
  if (widths.length === 0) {
    return undefined;
  }

  const filePath = extractTmdbFilePath(still, VALID_STILL_SIZES);
  if (!filePath) {
    return undefined;
  }

  return widths.map((size) => `${tmdbImages.still(filePath, size)} ${STILL_WIDTHS[size]}w`).join(', ');
}

/**
 * Re-sizes a TMDB episode still URL/path to a single size, e.g. `original` for full-width banners. Returns `undefined`
 * if `still` is missing or does not match a TMDB still URL/path.
 */
export function buildTmdbStillUrl(still: string | null | undefined, size: StillSize): string | undefined {
  const filePath = extractTmdbFilePath(still, VALID_STILL_SIZES);
  if (!filePath) {
    return undefined;
  }

  return tmdbImages.still(filePath, size);
}

/**
 * Re-sizes a TMDB backdrop URL/path to a single size. Returns `undefined` if `backdrop` is missing or does not match a
 * TMDB backdrop URL/path.
 */
export function buildTmdbBackdropUrl(backdrop: string | null | undefined, size: BackdropSize): string | undefined {
  const filePath = extractTmdbFilePath(backdrop, VALID_BACKDROP_SIZES);
  if (!filePath) {
    return undefined;
  }

  return tmdbImages.backdrop(filePath, size);
}
