type ExternalIds = {
  imdb_id?: string;
  instagram_id?: string;
  twitter_id?: string;
  tiktok_id?: string;
  youtube_id?: string;
  facebook_id?: string;
};

export type ExternalLinkId = 'imdb' | 'instagram' | 'x' | 'tiktok' | 'youtube' | 'facebook' | 'homepage';
export type ExternalLink = { id: ExternalLinkId; label: string; href: string };

/** IMDb puts people under `/name/` and movies and series under `/title/`. */
type ImdbKind = 'name' | 'title';

const YOUTUBE_CHANNEL_ID_PATTERN = /^UC[\w-]{22}$/;
const LEADING_AT_PATTERN = /^@/;

const toYoutubeUrl = (id: string) =>
  YOUTUBE_CHANNEL_ID_PATTERN.test(id)
    ? `https://www.youtube.com/channel/${encodeURIComponent(id)}`
    : `https://www.youtube.com/@${encodeURIComponent(id.replace(LEADING_AT_PATTERN, ''))}`;

/** TMDB homepages are user-submitted; only plain web links are shown. */
function toSafeHomepage(homepage: string | undefined): string | undefined {
  if (!homepage) return undefined;
  try {
    const url = new URL(homepage.trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/** Outbound links for a person, movie or series, in display order; IDs TMDB doesn't have are skipped. */
export function buildExternalLinks(ids: ExternalIds, imdbKind: ImdbKind, homepage?: string): ExternalLink[] {
  const candidates: Array<
    [id: ExternalLinkId, label: string, value: string | undefined, toHref: (value: string) => string]
  > = [
    ['imdb', 'IMDb', ids.imdb_id, (value) => `https://www.imdb.com/${imdbKind}/${encodeURIComponent(value)}/`],
    ['instagram', 'Instagram', ids.instagram_id, (value) => `https://www.instagram.com/${encodeURIComponent(value)}/`],
    ['x', 'X', ids.twitter_id, (value) => `https://x.com/${encodeURIComponent(value)}`],
    [
      'tiktok',
      'TikTok',
      ids.tiktok_id,
      (value) => `https://www.tiktok.com/@${encodeURIComponent(value.replace(LEADING_AT_PATTERN, ''))}`,
    ],
    ['youtube', 'YouTube', ids.youtube_id, toYoutubeUrl],
    ['facebook', 'Facebook', ids.facebook_id, (value) => `https://www.facebook.com/${encodeURIComponent(value)}`],
  ];

  const links: ExternalLink[] = [];
  for (const [id, label, value, toHref] of candidates) {
    const trimmed = value?.trim();
    if (trimmed) links.push({ id, label, href: toHref(trimmed) });
  }

  const safeHomepage = toSafeHomepage(homepage);
  if (safeHomepage) links.push({ id: 'homepage', label: 'Website', href: safeHomepage });

  return links;
}
