import '@tanstack/react-start/server-only';
import { TMDBError } from '@lorenzopant/tmdb';
import type { ReactElement } from 'react';
import { ImageResponse } from 'takumi-js/response';
import { getTmdbApi } from '@/lib/api.server';
import { OG_IMAGE_CACHE_HEADERS } from '@/lib/cache';
import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH, SITE_DOMAIN } from '@/lib/constants';
import { formatYearRange, parseCalendarYear } from '@/lib/date';
import { buildTmdbBackdropUrl } from '@/lib/tmdb-images';
import { formatMinutesToHHMM, getScoreTone, type ScoreTone, truncate, voteAverageToPercentage } from '@/lib/utils';
import { type OgEntityType, parseOgEntityType, parsePositiveIntegerParam } from '@/schemas';

const HTTP_BAD_REQUEST = 400;
const HTTP_NOT_FOUND = 404;
const MAX_ENTITY_DESCRIPTION_LENGTH = 170;
const MAX_GENRES = 2;
const OG_BACKDROP_SIZE = 'w1280';
const OG_IMAGE_JPEG_QUALITY = 85;
const LONG_TITLE_LENGTH = 34;
const MEDIUM_TITLE_LENGTH = 22;

const BRAND_RED = '#e7000b';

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

type OgPageKey = keyof typeof PAGE_CARDS;

const SCORE_TONE_CLASSES: Record<ScoreTone, string> = {
  high: 'text-[#34d399]',
  solid: 'text-[#fafafa]',
  low: 'text-[#fbbf24]',
  poor: 'text-[#f87171]',
};

interface EntityCardData {
  category: string;
  title: string;
  subtitle?: string;
  meta: string[];
  rating?: { score: string; tone: ScoreTone };
  backdropUrl?: string | null;
  posterUrl?: string | null;
}

function getTitleClass(title: string): string {
  if (title.length > LONG_TITLE_LENGTH) {
    return 'text-[46px]';
  }
  if (title.length > MEDIUM_TITLE_LENGTH) {
    return 'text-[54px]';
  }
  return 'text-[64px]';
}

function BrandMark({ size }: { size: number }) {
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
      tw="flex h-full w-full flex-col justify-between bg-[#0b0b0d] px-[72px] py-16 text-[#fafafa]"
      style={{
        backgroundImage:
          'radial-gradient(circle at 85% 15%, rgba(231, 0, 11, 0.28) 0%, rgba(231, 0, 11, 0.06) 38%, rgba(11, 11, 13, 0) 70%)',
      }}
    >
      <div tw="flex items-center gap-4">
        <BrandMark size={48} />
        <span tw="text-[30px] font-bold tracking-[-0.02em]">Watchly</span>
      </div>

      <div tw="flex max-w-[920px] flex-col gap-5">
        <span tw="text-lg font-bold tracking-[0.16em] text-[#fb2c36]">{card.eyebrow}</span>
        <div tw="text-[74px] leading-[1.05] font-extrabold tracking-[-0.03em]">{card.title}</div>
        <div tw="text-[30px] leading-[1.4] text-[#d4d4d8]">{card.subtitle}</div>
      </div>

      <div tw="flex items-center justify-between border-t border-white/12 pt-6 text-xl text-[#a1a1aa]">
        <span>{SITE_DOMAIN}</span>
        <span>Movies · TV Series · People · Collections</span>
      </div>
    </div>
  );
}

function EntityCard({ data }: { data: EntityCardData }) {
  return (
    <div tw="relative flex h-full w-full overflow-hidden bg-[#0b0b0d] text-[#fafafa]">
      {data.backdropUrl ? (
        <img src={data.backdropUrl} alt="" tw="absolute inset-0 h-full w-full object-cover opacity-45" />
      ) : null}

      <div
        tw="absolute inset-0"
        style={{
          backgroundImage: data.backdropUrl
            ? 'linear-gradient(90deg, rgba(11, 11, 13, 0.96) 0%, rgba(11, 11, 13, 0.86) 58%, rgba(11, 11, 13, 0.55) 100%)'
            : 'radial-gradient(circle at 85% 20%, rgba(231, 0, 11, 0.24) 0%, rgba(11, 11, 13, 0) 65%)',
        }}
      />

      <div tw="relative flex h-full w-full items-center justify-between gap-12 px-16 py-14">
        <div tw="flex h-full min-w-0 flex-1 flex-col justify-between">
          <div tw="flex items-center gap-4">
            <div tw="flex items-center gap-3">
              <BrandMark size={38} />
              <span tw="text-2xl font-bold tracking-[-0.02em]">Watchly</span>
            </div>
            <span tw="rounded-full border border-[rgba(251,44,54,0.45)] bg-[rgba(231,0,11,0.18)] px-3.5 py-1.5 text-[15px] font-bold tracking-[0.12em] text-[#fda4af]">
              {data.category}
            </span>
          </div>

          <div tw="flex flex-col gap-[18px]">
            <div tw={`line-clamp-2 leading-[1.08] font-extrabold tracking-[-0.03em] ${getTitleClass(data.title)}`}>
              {data.title}
            </div>

            {data.rating || data.meta.length > 0 ? (
              <div tw="flex flex-wrap items-center gap-3.5 text-[22px]">
                {data.rating ? (
                  <span
                    tw={`flex rounded-lg border border-white/14 bg-white/8 px-3 py-1 font-bold ${SCORE_TONE_CLASSES[data.rating.tone]}`}
                  >
                    {data.rating.score}
                  </span>
                ) : null}
                {data.meta.map((item) => (
                  <span key={item} tw="font-medium text-[#d4d4d8]">
                    {item}
                  </span>
                ))}
              </div>
            ) : null}

            {data.subtitle ? (
              <div
                tw={`text-[23px] leading-[1.45] text-[#a1a1aa] ${data.posterUrl ? 'max-w-[700px]' : 'max-w-[960px]'}`}
              >
                {data.subtitle}
              </div>
            ) : null}
          </div>

          <div tw="flex text-[19px] text-[#a1a1aa]">{SITE_DOMAIN}</div>
        </div>

        {data.posterUrl ? (
          <div
            tw="flex h-[430px] w-[286px] shrink-0 overflow-hidden rounded-[20px] border border-white/16 bg-[#141418]"
            style={{ boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)' }}
          >
            <img src={data.posterUrl} alt="" tw="h-full w-full object-cover" />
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
    format: 'jpeg',
    quality: OG_IMAGE_JPEG_QUALITY,
    images: { throwOnError: false },
    headers: OG_IMAGE_CACHE_HEADERS,
  });
}

function scoreBadge(voteAverage: number, voteCount: number): EntityCardData['rating'] {
  if (voteCount === 0) {
    return undefined;
  }
  return {
    score: voteAverageToPercentage(voteAverage),
    tone: getScoreTone(Math.round(voteAverage * 10)),
  };
}

function genreLabel(genres: { name: string }[]): string[] {
  const names = genres.slice(0, MAX_GENRES).map((genre) => genre.name);
  return names.length > 0 ? [names.join(' · ')] : [];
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
    meta.push(...genreLabel(movie.genres));

    return {
      category: 'MOVIE',
      title: movie.title,
      subtitle: truncate(movie.tagline || movie.overview, MAX_ENTITY_DESCRIPTION_LENGTH),
      meta,
      rating: scoreBadge(movie.vote_average, movie.vote_count),
      backdropUrl: buildTmdbBackdropUrl(movie.backdrop_path, OG_BACKDROP_SIZE),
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
    meta.push(...genreLabel(series.genres));

    return {
      category: 'TV SERIES',
      title: series.name,
      subtitle: truncate(series.tagline || series.overview, MAX_ENTITY_DESCRIPTION_LENGTH),
      meta,
      rating: scoreBadge(series.vote_average, series.vote_count),
      backdropUrl: buildTmdbBackdropUrl(series.backdrop_path, OG_BACKDROP_SIZE),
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
      subtitle: truncate(person.biography || person.place_of_birth, MAX_ENTITY_DESCRIPTION_LENGTH),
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
    subtitle: truncate(collection.overview, MAX_ENTITY_DESCRIPTION_LENGTH),
    meta,
    backdropUrl: buildTmdbBackdropUrl(collection.backdrop_path, OG_BACKDROP_SIZE),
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
  const type = parseOgEntityType(rawType);
  const id = parsePositiveIntegerParam(rawId);
  if (!type || id === undefined) {
    return new Response('Invalid OG image type or id.', { status: HTTP_BAD_REQUEST });
  }

  try {
    const data = await fetchEntityCardData(type, id);
    return renderOgImage(<EntityCard data={data} />);
  } catch (error) {
    if (error instanceof TMDBError && error.http_status_code === HTTP_NOT_FOUND) {
      return new Response('Not found.', { status: HTTP_NOT_FOUND });
    }
    throw error;
  }
}
