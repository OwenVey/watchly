import '@tanstack/react-start/server-only';
import { TMDBError } from '@lorenzopant/tmdb';
import type { ReactElement } from 'react';
import { ImageResponse } from 'takumi-js/response';
import { getTmdbApi } from '@/lib/api.server';
import { ogImageCacheHeaders } from '@/lib/cache';
import {
  HIGH_SCORE_THRESHOLD,
  LOW_SCORE_THRESHOLD,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  SITE_DOMAIN,
  SOLID_SCORE_THRESHOLD,
} from '@/lib/constants';
import { formatYearRange, parseCalendarYear } from '@/lib/date';
import { formatMinutesToHHMM, voteAverageToPercentage } from '@/lib/utils';

const HTTP_BAD_REQUEST = 400;
const HTTP_NOT_FOUND = 404;
const MAX_ENTITY_DESCRIPTION_LENGTH = 170;
const MAX_GENRES = 2;
const LONG_TITLE_LENGTH = 34;
const MEDIUM_TITLE_LENGTH = 22;

const BRAND_RED = '#e7000b';
const BRAND_RED_LIGHT = '#fb2c36';
const SURFACE_BG = '#0b0b0d';
const SURFACE_CARD = '#141418';
const TEXT_PRIMARY = '#fafafa';
const TEXT_SECONDARY = '#d4d4d8';
const TEXT_MUTED = '#a1a1aa';

const PAGE_CARDS = {
  default: {
    eyebrow: 'DISCOVER CINEMA & TV',
    title: 'Watchly',
    subtitle: 'Discover movies, TV series, and the people behind them.',
  },
  trending: {
    eyebrow: 'TRENDING NOW',
    title: 'Trending on Watchly',
    subtitle: 'See the movies, TV series, and people everyone is watching right now.',
  },
  movies: {
    eyebrow: 'MOVIES',
    title: 'Discover Movies',
    subtitle: 'Filter films by genre, rating, release date, runtime, and where to stream.',
  },
  series: {
    eyebrow: 'TV SERIES',
    title: 'Discover TV Series',
    subtitle: 'Filter shows by genre, network, status, rating, and streaming providers.',
  },
  people: {
    eyebrow: 'PEOPLE',
    title: 'Popular People',
    subtitle: 'Explore actors, directors, writers, and crew across film and television.',
  },
  search: {
    eyebrow: 'SEARCH',
    title: 'Search Watchly',
    subtitle: 'Find movies, TV series, people, and collections in one place.',
  },
} as const;

export type OgPageKey = keyof typeof PAGE_CARDS;
type OgEntityType = 'movie' | 'series' | 'person' | 'collection';

const VALID_ENTITY_TYPES = new Set<string>(['movie', 'series', 'person', 'collection']);

interface EntityCardData {
  category: string;
  title: string;
  subtitle?: string;
  meta: string[];
  rating?: { score: string; color: string };
  backdropUrl?: string | null;
  posterUrl?: string | null;
}

function truncateText(text: string | null | undefined, maxLength: number): string | undefined {
  const normalized = text?.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return undefined;
  }
  if (normalized.length <= maxLength) {
    return normalized;
  }
  return `${normalized.slice(0, maxLength - 1).trimEnd()}…`;
}

function getTitleFontSize(title: string): number {
  if (title.length > LONG_TITLE_LENGTH) {
    return 46;
  }
  if (title.length > MEDIUM_TITLE_LENGTH) {
    return 54;
  }
  return 64;
}

function getScoreBadgeColor(voteAverage: number): string {
  const percent = Math.round(voteAverage * 10);
  if (percent >= HIGH_SCORE_THRESHOLD) {
    return '#34d399';
  }
  if (percent >= SOLID_SCORE_THRESHOLD) {
    return TEXT_PRIMARY;
  }
  if (percent >= LOW_SCORE_THRESHOLD) {
    return '#fbbf24';
  }
  return '#f87171';
}

function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="64" height="64" rx="16" fill={BRAND_RED} />
      <rect x="11" y="16" width="42" height="32" rx="6" fill="#ffffff" />
      <rect x="15" y="20" width="5" height="5" rx="1.5" fill={BRAND_RED} />
      <rect x="15" y="29.5" width="5" height="5" rx="1.5" fill={BRAND_RED} />
      <rect x="15" y="39" width="5" height="5" rx="1.5" fill={BRAND_RED} />
      <rect x="44" y="20" width="5" height="5" rx="1.5" fill={BRAND_RED} />
      <rect x="44" y="29.5" width="5" height="5" rx="1.5" fill={BRAND_RED} />
      <rect x="44" y="39" width="5" height="5" rx="1.5" fill={BRAND_RED} />
      <path
        d="M28.2 25.5C28.2 24.4 29.4 23.7 30.4 24.3L39.2 30.8C39.9 31.3 39.9 32.7 39.2 33.2L30.4 39.7C29.4 40.3 28.2 39.6 28.2 38.5V25.5Z"
        fill={BRAND_RED}
      />
    </svg>
  );
}

function DefaultPageCard({ page }: { page: OgPageKey }) {
  const card = PAGE_CARDS[page];

  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        width: '100%',
        height: '100%',
        padding: '64px 72px',
        backgroundColor: SURFACE_BG,
        backgroundImage:
          'radial-gradient(circle at 85% 15%, rgba(231, 0, 11, 0.28) 0%, rgba(231, 0, 11, 0.06) 38%, rgba(11, 11, 13, 0) 70%)',
        color: TEXT_PRIMARY,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <BrandMark size={48} />
        <span style={{ fontSize: '30px', fontWeight: 700, letterSpacing: '-0.02em' }}>Watchly</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '920px' }}>
        <span
          style={{
            fontSize: '18px',
            fontWeight: 700,
            letterSpacing: '0.16em',
            color: BRAND_RED_LIGHT,
          }}
        >
          {card.eyebrow}
        </span>
        <div
          style={{
            fontSize: '74px',
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: '-0.03em',
          }}
        >
          {card.title}
        </div>
        <div
          style={{
            fontSize: '30px',
            lineHeight: 1.4,
            color: TEXT_SECONDARY,
          }}
        >
          {card.subtitle}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: '1px solid rgba(255, 255, 255, 0.12)',
          paddingTop: '24px',
          fontSize: '20px',
          color: TEXT_MUTED,
        }}
      >
        <span>{SITE_DOMAIN}</span>
        <span>Movies · TV Series · People · Collections</span>
      </div>
    </div>
  );
}

function EntityCard({ data }: { data: EntityCardData }) {
  const hasPoster = Boolean(data.posterUrl);
  const titleFontSize = getTitleFontSize(data.title);

  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        width: '100%',
        height: '100%',
        backgroundColor: SURFACE_BG,
        color: TEXT_PRIMARY,
        overflow: 'hidden',
      }}
    >
      {data.backdropUrl ? (
        <img
          src={data.backdropUrl}
          alt=""
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.45,
          }}
        />
      ) : null}

      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundImage: data.backdropUrl
            ? 'linear-gradient(90deg, rgba(11, 11, 13, 0.96) 0%, rgba(11, 11, 13, 0.86) 58%, rgba(11, 11, 13, 0.55) 100%)'
            : 'radial-gradient(circle at 85% 20%, rgba(231, 0, 11, 0.24) 0%, rgba(11, 11, 13, 0) 65%)',
        }}
      />

      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '48px',
          width: '100%',
          height: '100%',
          padding: '56px 64px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            flex: 1,
            height: '100%',
            minWidth: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <BrandMark size={38} />
              <span style={{ fontSize: '24px', fontWeight: 700, letterSpacing: '-0.02em' }}>Watchly</span>
            </div>
            <span
              style={{
                padding: '6px 14px',
                borderRadius: '999px',
                backgroundColor: 'rgba(231, 0, 11, 0.18)',
                border: '1px solid rgba(251, 44, 54, 0.45)',
                color: '#fda4af',
                fontSize: '15px',
                fontWeight: 700,
                letterSpacing: '0.12em',
              }}
            >
              {data.category}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div
              style={{
                fontSize: `${titleFontSize}px`,
                fontWeight: 800,
                lineHeight: 1.08,
                letterSpacing: '-0.03em',
                maxHeight: `${Math.round(titleFontSize * 2.25)}px`,
                overflow: 'hidden',
              }}
            >
              {data.title}
            </div>

            {data.rating || data.meta.length > 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '14px', fontSize: '22px' }}>
                {data.rating ? (
                  <span
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '4px 12px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(255, 255, 255, 0.08)',
                      border: '1px solid rgba(255, 255, 255, 0.14)',
                      color: data.rating.color,
                      fontWeight: 700,
                    }}
                  >
                    {data.rating.score}
                  </span>
                ) : null}
                {data.meta.map((item) => (
                  <span key={item} style={{ color: TEXT_SECONDARY, fontWeight: 500 }}>
                    {item}
                  </span>
                ))}
              </div>
            ) : null}

            {data.subtitle ? (
              <div
                style={{
                  fontSize: '23px',
                  lineHeight: 1.45,
                  color: TEXT_MUTED,
                  maxWidth: hasPoster ? '700px' : '960px',
                }}
              >
                {data.subtitle}
              </div>
            ) : null}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', fontSize: '19px', color: TEXT_MUTED }}>
            {SITE_DOMAIN}
          </div>
        </div>

        {data.posterUrl ? (
          <div
            style={{
              display: 'flex',
              flexShrink: 0,
              width: '286px',
              height: '430px',
              borderRadius: '20px',
              overflow: 'hidden',
              backgroundColor: SURFACE_CARD,
              border: '1px solid rgba(255, 255, 255, 0.16)',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
            }}
          >
            <img
              src={data.posterUrl}
              alt=""
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function renderOgImage(element: ReactElement): Response {
  return new ImageResponse(element, {
    width: OG_IMAGE_WIDTH,
    height: OG_IMAGE_HEIGHT,
    format: 'png',
    images: { throwOnError: false },
    headers: ogImageCacheHeaders(),
  });
}

async function fetchEntityCardData(type: OgEntityType, id: number): Promise<EntityCardData> {
  const tmdb = getTmdbApi();

  if (type === 'movie') {
    const movie = await tmdb.movies.details({ movie_id: id });
    const year = parseCalendarYear(movie.release_date);
    const meta: string[] = [];
    if (year !== undefined) {
      meta.push(String(year));
    }
    if (movie.runtime && movie.runtime > 0) {
      meta.push(formatMinutesToHHMM(movie.runtime));
    }
    const genres = movie.genres.slice(0, MAX_GENRES).map((genre) => genre.name);
    if (genres.length > 0) {
      meta.push(genres.join(' · '));
    }

    return {
      category: 'MOVIE',
      title: movie.title,
      subtitle: truncateText(movie.tagline || movie.overview, MAX_ENTITY_DESCRIPTION_LENGTH),
      meta,
      rating:
        movie.vote_count > 0
          ? {
              score: voteAverageToPercentage(movie.vote_average),
              color: getScoreBadgeColor(movie.vote_average),
            }
          : undefined,
      backdropUrl: movie.backdrop_path,
      posterUrl: movie.poster_path,
    };
  }

  if (type === 'series') {
    const series = await tmdb.tv_series.details({ series_id: id });
    const firstYear = parseCalendarYear(series.first_air_date);
    const lastYear = series.in_production ? undefined : parseCalendarYear(series.last_air_date);
    const meta: string[] = [];
    if (firstYear !== undefined) {
      meta.push(formatYearRange(firstYear, lastYear));
    }
    if (series.number_of_seasons > 0) {
      meta.push(`${series.number_of_seasons} ${series.number_of_seasons === 1 ? 'Season' : 'Seasons'}`);
    }
    const genres = series.genres.slice(0, MAX_GENRES).map((genre) => genre.name);
    if (genres.length > 0) {
      meta.push(genres.join(' · '));
    }

    return {
      category: 'TV SERIES',
      title: series.name,
      subtitle: truncateText(series.tagline || series.overview, MAX_ENTITY_DESCRIPTION_LENGTH),
      meta,
      rating:
        series.vote_count > 0
          ? {
              score: voteAverageToPercentage(series.vote_average),
              color: getScoreBadgeColor(series.vote_average),
            }
          : undefined,
      backdropUrl: series.backdrop_path,
      posterUrl: series.poster_path,
    };
  }

  if (type === 'person') {
    const person = await tmdb.people.details({ person_id: id });
    const birthYear = parseCalendarYear(person.birthday);
    const deathYear = parseCalendarYear(person.deathday);
    const meta: string[] = [];
    if (person.known_for_department) {
      meta.push(person.known_for_department);
    }
    if (birthYear !== undefined) {
      meta.push(deathYear !== undefined ? `${birthYear}–${deathYear}` : `Born ${birthYear}`);
    }

    return {
      category: 'PERSON',
      title: person.name,
      subtitle: truncateText(person.biography || person.place_of_birth, MAX_ENTITY_DESCRIPTION_LENGTH),
      meta,
      posterUrl: person.profile_path,
    };
  }

  const collection = await tmdb.collections.details({ collection_id: id });
  const filmCount = collection.parts.length;
  const meta = filmCount > 0 ? [`${filmCount} ${filmCount === 1 ? 'Movie' : 'Movies'}`] : [];

  return {
    category: 'COLLECTION',
    title: collection.name,
    subtitle: truncateText(collection.overview, MAX_ENTITY_DESCRIPTION_LENGTH),
    meta,
    backdropUrl: collection.backdrop_path,
    posterUrl: collection.poster_path,
  };
}

export function resolveOgPageKey(value: string | null): OgPageKey {
  if (value && value in PAGE_CARDS) {
    return value as OgPageKey;
  }
  return 'default';
}

export function createPageOgResponse(page: OgPageKey): Response {
  return renderOgImage(<DefaultPageCard page={page} />);
}

export async function createEntityOgResponse(rawType: string, rawId: string): Promise<Response> {
  if (!VALID_ENTITY_TYPES.has(rawType)) {
    return new Response('Invalid OG image type.', { status: HTTP_BAD_REQUEST });
  }

  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1 || String(id) !== rawId) {
    return new Response('Invalid OG image id.', { status: HTTP_BAD_REQUEST });
  }

  try {
    const data = await fetchEntityCardData(rawType as OgEntityType, id);
    return renderOgImage(<EntityCard data={data} />);
  } catch (error) {
    if (error instanceof TMDBError && error.http_status_code === HTTP_NOT_FOUND) {
      return new Response('Not found.', { status: HTTP_NOT_FOUND });
    }
    throw error;
  }
}
