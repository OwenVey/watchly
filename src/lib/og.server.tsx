import '@tanstack/react-start/server-only';
import { TMDBError } from '@lorenzopant/tmdb';
import type { ReactElement, ReactNode } from 'react';
import { ImageResponse } from 'takumi-js/response';
import { WatchlyLogo } from '@/components/logos/watchly-logo';
import { getTmdbApi } from '@/lib/api.server';
import { OG_IMAGE_CACHE_HEADERS } from '@/lib/cache';
import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH, SITE_DOMAIN } from '@/lib/constants';
import { formatYearRange, parseCalendarYear } from '@/lib/date';
import { getOgThemeOptions } from '@/lib/og-theme.server';
import { buildTmdbBackdropUrl } from '@/lib/tmdb-images';
import {
  formatMinutesToHHMM,
  getScoreTone,
  SCORE_TONE_CLASSES,
  type ScoreTone,
  truncate,
  voteAverageToPercentage,
} from '@/lib/utils';
import { type OgEntityType, parseOgEntityType, parsePositiveIntegerParam } from '@/schemas';

const HTTP_BAD_REQUEST = 400;
const HTTP_NOT_FOUND = 404;
const MAX_ENTITY_DESCRIPTION_LENGTH = 170;
const MAX_GENRES = 2;
const OG_BACKDROP_SIZE = 'w1280';
const OG_IMAGE_JPEG_QUALITY = 85;
const LONG_TITLE_LENGTH = 34;
const MEDIUM_TITLE_LENGTH = 22;

// Gradients take raw CSS, but their colors still come from the theme tokens.
const BRAND_GLOW =
  'radial-gradient(circle at 85% 15%, color-mix(in oklab, var(--primary) 28%, transparent) 0%, color-mix(in oklab, var(--primary) 6%, transparent) 38%, transparent 70%)';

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

interface EntityCardData {
  category: string;
  title: string;
  subtitle?: string;
  meta: string[];
  rating?: { score: string; tone: ScoreTone };
  backdropUrl?: string | null;
  posterUrl?: string | null;
}

function getTitleSizeClass(title: string): string {
  if (title.length > LONG_TITLE_LENGTH) {
    return 'text-[46px]';
  }
  if (title.length > MEDIUM_TITLE_LENGTH) {
    return 'text-[54px]';
  }
  return 'text-[64px]';
}

/** Logo and wordmark, styled like the navbar's. */
function Brand() {
  return (
    <div tw="flex items-center gap-3 text-primary">
      <WatchlyLogo width={40} height={40} />
      <span tw="font-heading text-[26px] font-bold tracking-tight text-foreground">Watchly</span>
    </div>
  );
}

/** Theme glow behind cards with no backdrop image. */
function BrandGlow() {
  return <div tw="absolute inset-0" style={{ backgroundImage: BRAND_GLOW }} />;
}

/** Dimmed backdrop with a left-to-right scrim so the text stays readable. */
function Backdrop({ src }: { src: string }) {
  return (
    <>
      <img src={src} alt="" tw="absolute inset-0 h-full w-full object-cover opacity-45" />
      <div tw="absolute inset-0 bg-linear-to-r from-background/95 via-background/85 to-background/55" />
    </>
  );
}

/**
 * Shared layout for every card: background, brand row with a category pill, content, and the site domain, with an
 * optional image on the right.
 */
function CardFrame({
  category,
  background,
  aside,
  children,
}: {
  category: string;
  background: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div tw="relative flex h-full w-full overflow-hidden bg-background font-sans text-foreground">
      {background}
      <div tw="relative flex h-full w-full items-center justify-between gap-12 px-16 py-14">
        <div tw="flex h-full min-w-0 flex-1 flex-col justify-between">
          <div tw="flex items-center gap-4">
            <Brand />
            <span tw="rounded-full border border-primary/45 bg-primary/20 px-3.5 py-1.5 text-[15px] font-bold tracking-[0.12em] text-primary-foreground">
              {category}
            </span>
          </div>
          <div tw="flex flex-col gap-5">{children}</div>
          <span tw="text-[19px] text-muted-foreground">{SITE_DOMAIN}</span>
        </div>
        {aside}
      </div>
    </div>
  );
}

function DefaultPageCard({ page }: { page: OgPageKey }) {
  const card = PAGE_CARDS[page];

  return (
    <CardFrame category={card.eyebrow} background={<BrandGlow />}>
      <div tw="font-heading text-[76px] leading-[1.05] font-bold tracking-tight">{card.title}</div>
      <div tw="max-w-[920px] text-[30px] leading-[1.4] text-foreground/85">{card.subtitle}</div>
    </CardFrame>
  );
}

function EntityCard({ data }: { data: EntityCardData }) {
  return (
    <CardFrame
      category={data.category}
      background={data.backdropUrl ? <Backdrop src={data.backdropUrl} /> : <BrandGlow />}
      aside={
        data.posterUrl ? (
          <div tw="flex h-[430px] w-[286px] shrink-0 overflow-hidden rounded-2xl border border-foreground/15 bg-card shadow-2xl">
            <img src={data.posterUrl} alt="" tw="h-full w-full object-cover" />
          </div>
        ) : undefined
      }
    >
      <div tw={`line-clamp-2 font-heading leading-[1.08] font-bold tracking-tight ${getTitleSizeClass(data.title)}`}>
        {data.title}
      </div>

      {data.rating || data.meta.length > 0 ? (
        <div tw="flex flex-wrap items-center gap-3.5 text-[22px]">
          {data.rating ? (
            <span
              tw={`flex rounded-lg border border-border bg-foreground/8 px-3 py-1 font-bold ${SCORE_TONE_CLASSES[data.rating.tone]}`}
            >
              {data.rating.score}
            </span>
          ) : null}
          {data.meta.map((item) => (
            <span key={item} tw="font-medium text-foreground/85">
              {item}
            </span>
          ))}
        </div>
      ) : null}

      {data.subtitle ? (
        <div
          tw={`text-[23px] leading-[1.45] text-muted-foreground ${data.posterUrl ? 'max-w-[700px]' : 'max-w-[960px]'}`}
        >
          {data.subtitle}
        </div>
      ) : null}
    </CardFrame>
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
    ...getOgThemeOptions(),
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
