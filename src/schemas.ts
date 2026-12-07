import { DiscoverTVStatusLabel, DiscoverTVType, MovieReleaseType } from '@lorenzopant/tmdb';
import { notFound } from '@tanstack/react-router';
import * as v from 'valibot';
import {
  DEFAULT_CARD_VIEW,
  DEFAULT_DISCOVERY_SEARCH,
  DEFAULT_MOVIE_SEARCH,
  DEFAULT_SERIES_SEARCH,
  LANGUAGES_MAP,
} from '@/lib/constants';

const CALENDAR_DATE_LENGTH = 10;
const PositiveIntegerParamSchema = v.pipe(v.string(), v.regex(/^[1-9]\d*$/), v.transform(Number));
const CalendarDateParamSchema = v.pipe(
  v.union([v.pipe(v.string(), v.isoDate()), v.pipe(v.string(), v.isoTimestamp())]),
  v.transform((date) => date.slice(0, CALENDAR_DATE_LENGTH)),
);

const CollectionIdParamsSchema = v.object({ collectionId: PositiveIntegerParamSchema });
const MovieIdParamsSchema = v.object({ movieId: PositiveIntegerParamSchema });
const PersonIdParamsSchema = v.object({ personId: PositiveIntegerParamSchema });
const SeriesIdParamsSchema = v.object({ seriesId: PositiveIntegerParamSchema });

const OgEntityTypeSchema = v.picklist(['movie', 'series', 'person', 'collection']);
export type OgEntityType = v.InferOutput<typeof OgEntityTypeSchema>;

/** Parses a positive integer path segment (e.g. a TMDB id), or `undefined` when it isn't one. */
export function parsePositiveIntegerParam(value: string | undefined): number | undefined {
  const result = v.safeParse(PositiveIntegerParamSchema, value);
  return result.success ? result.output : undefined;
}

export function parseOgEntityType(value: string): OgEntityType | undefined {
  const result = v.safeParse(OgEntityTypeSchema, value);
  return result.success ? result.output : undefined;
}

const parseIdParams = <Schema extends v.GenericSchema>(schema: Schema, params: Record<string, string>) => {
  const result = v.safeParse(schema, params);
  if (!result.success) {
    throw notFound();
  }
  return result.output;
};

// Route `params` configs: parse the id segment to a number, stringify it back for links.
export const collectionIdParams = {
  parse: (params: Record<string, string>) => parseIdParams(CollectionIdParamsSchema, params),
  stringify: ({ collectionId }: { collectionId: number }) => ({ collectionId: collectionId.toString() }),
};
export const movieIdParams = {
  parse: (params: Record<string, string>) => parseIdParams(MovieIdParamsSchema, params),
  stringify: ({ movieId }: { movieId: number }) => ({ movieId: movieId.toString() }),
};
export const personIdParams = {
  parse: (params: Record<string, string>) => parseIdParams(PersonIdParamsSchema, params),
  stringify: ({ personId }: { personId: number }) => ({ personId: personId.toString() }),
};
export const seriesIdParams = {
  parse: (params: Record<string, string>) => parseIdParams(SeriesIdParamsSchema, params),
  stringify: ({ seriesId }: { seriesId: number }) => ({ seriesId: seriesId.toString() }),
};

export const OptionsSchema = v.array(v.object({ value: v.string(), label: v.string() }));

export const TrendingMediaTypeSchema = v.picklist(['all', 'movies', 'tv', 'people']);

export const searchField = <Schema extends v.GenericSchema, Default extends v.InferOutput<Schema>>(
  schema: Schema,
  defaultValue: Default,
) => v.optional(v.fallback(schema, defaultValue), defaultValue);

const rangeBound = (max: number, defaultValue: number) =>
  searchField(v.pipe(v.number(), v.minValue(0), v.maxValue(max)), defaultValue);

/** Smallest rating increment the slider allows; the lower bound must stay one step below the max. */
export const RATING_STEP = 0.5;

/** Genre matching only matters once two or more genres are selected. */
export const GENRE_MATCH_THRESHOLD = 2;

export const cardViewEntries = {
  cardSize: searchField(v.picklist(['small', 'medium', 'large']), DEFAULT_CARD_VIEW.cardSize),
  showNames: searchField(v.boolean(), DEFAULT_CARD_VIEW.showNames),
  showRatings: searchField(v.boolean(), DEFAULT_CARD_VIEW.showRatings),
  showYears: searchField(v.boolean(), DEFAULT_CARD_VIEW.showYears),
};

type CardView = Record<keyof typeof DEFAULT_CARD_VIEW, unknown>;

/** Card view options only change rendering, so they are left out of loader deps and query keys. */
export function omitCardView<Search extends CardView>(search: Search): Omit<Search, keyof CardView> {
  const {
    cardSize: _cardSize,
    showNames: _showNames,
    showRatings: _showRatings,
    showYears: _showYears,
    ...params
  } = search;
  return params;
}

const optionalSearchField = <Schema extends v.GenericSchema>(schema: Schema) =>
  v.optional(v.fallback(v.optional(schema), undefined), undefined);

const DISCOVER_TV_STATUS_VALUES = ['', ...Object.keys(DiscoverTVStatusLabel)] as const;

const discoveryEntries = {
  ratingMin: rangeBound(DEFAULT_DISCOVERY_SEARCH.ratingMax - RATING_STEP, DEFAULT_DISCOVERY_SEARCH.ratingMin),
  ratingMax: rangeBound(DEFAULT_DISCOVERY_SEARCH.ratingMax, DEFAULT_DISCOVERY_SEARCH.ratingMax),
  voteCountMin: rangeBound(DEFAULT_DISCOVERY_SEARCH.voteCountMax - 1, DEFAULT_DISCOVERY_SEARCH.voteCountMin),
  voteCountMax: rangeBound(DEFAULT_DISCOVERY_SEARCH.voteCountMax, DEFAULT_DISCOVERY_SEARCH.voteCountMax),
  sortDir: searchField(v.picklist(['asc', 'desc']), DEFAULT_DISCOVERY_SEARCH.sortDir),
  genres: searchField(v.array(v.number()), DEFAULT_DISCOVERY_SEARCH.genres),
  genresMatch: searchField(v.picklist(['any', 'all']), DEFAULT_DISCOVERY_SEARCH.genresMatch),
  keywords: searchField(OptionsSchema, DEFAULT_DISCOVERY_SEARCH.keywords),
  studios: searchField(OptionsSchema, DEFAULT_DISCOVERY_SEARCH.studios),
  originalLanguage: optionalSearchField(v.picklist(Object.keys(LANGUAGES_MAP) as (keyof typeof LANGUAGES_MAP)[])),
  watchProviders: searchField(v.array(v.number()), DEFAULT_DISCOVERY_SEARCH.watchProviders),
  adult: searchField(v.boolean(), DEFAULT_DISCOVERY_SEARCH.adult),
  ...cardViewEntries,
};

/** Resets the match mode when fewer than two genres are selected. */
const normalizeGenreMatch = <Search extends { genres: number[]; genresMatch: 'any' | 'all' }>(search: Search): Search =>
  search.genres.length < GENRE_MATCH_THRESHOLD && search.genresMatch !== DEFAULT_DISCOVERY_SEARCH.genresMatch
    ? { ...search, genresMatch: DEFAULT_DISCOVERY_SEARCH.genresMatch }
    : search;

export const MovieSearchSchema = v.pipe(
  v.object({
    ...discoveryEntries,
    releasedAfter: optionalSearchField(CalendarDateParamSchema),
    releasedBefore: optionalSearchField(CalendarDateParamSchema),
    runtimeMin: rangeBound(DEFAULT_MOVIE_SEARCH.runtimeMax - 1, DEFAULT_MOVIE_SEARCH.runtimeMin),
    runtimeMax: rangeBound(DEFAULT_MOVIE_SEARCH.runtimeMax, DEFAULT_MOVIE_SEARCH.runtimeMax),
    sort: searchField(
      v.picklist(['vote_average', 'primary_release_date', 'revenue', 'popularity', 'title', 'vote_count']),
      DEFAULT_MOVIE_SEARCH.sort,
    ),
    releaseTypes: searchField(v.array(v.picklist(Object.values(MovieReleaseType))), DEFAULT_MOVIE_SEARCH.releaseTypes),
  }),
  v.transform(normalizeGenreMatch),
);

export type MovieSearchParams = v.InferOutput<typeof MovieSearchSchema>;

export const SeriesSearchSchema = v.pipe(
  v.object({
    ...discoveryEntries,
    firstAirDateAfter: optionalSearchField(CalendarDateParamSchema),
    firstAirDateBefore: optionalSearchField(CalendarDateParamSchema),
    sort: searchField(
      v.picklist(['first_air_date', 'name', 'popularity', 'vote_average', 'vote_count']),
      DEFAULT_SERIES_SEARCH.sort,
    ),
    status: searchField(v.picklist(DISCOVER_TV_STATUS_VALUES), DEFAULT_SERIES_SEARCH.status),
    types: searchField(v.array(v.picklist(Object.values(DiscoverTVType))), DEFAULT_SERIES_SEARCH.types),
    networks: searchField(OptionsSchema, DEFAULT_SERIES_SEARCH.networks),
  }),
  v.transform(normalizeGenreMatch),
);

export type SeriesSearchParams = v.InferOutput<typeof SeriesSearchSchema>;
