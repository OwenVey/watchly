import type {
  Cast,
  Crew,
  MovieDetailsWithAppends,
  MovieResultItem,
  PersonCombinedCastCredit,
  PersonCombinedCrewCredit,
  PersonDetailsWithAppends,
  PersonResultItem,
  TVDetailsWithAppends,
  TVSeriesResultItem,
  WatchProviderListResponse,
} from '@lorenzopant/tmdb';
import { MAX_CAROUSEL_ITEMS } from './constants';

/**
 * Server-side projections of TMDB responses. Each function keeps TMDB's field names and nesting for the fields the UI
 * renders, so route components read the same shape they would from TMDB, minus the bulk (other regions, unused fields)
 * that would otherwise be serialized into SSR HTML.
 */

const US_REGION = 'US';

const pick = <T extends object, const K extends keyof T>(source: T, keys: readonly K[]): Pick<T, K> => {
  const picked: Partial<Pick<T, K>> = {};
  for (const key of keys) picked[key] = source[key];
  return picked as Pick<T, K>;
};

const idAndName = <T extends { id: number; name: string }>(item: T) => pick(item, ['id', 'name']);

const MOVIE_CARD_KEYS = [
  'id',
  'title',
  'overview',
  'poster_path',
  'release_date',
  'vote_average',
  'vote_count',
] as const;
const SERIES_CARD_KEYS = [
  'id',
  'name',
  'overview',
  'poster_path',
  'first_air_date',
  'vote_average',
  'vote_count',
] as const;

type CardFields<T, K extends keyof T> = Pick<T, Exclude<K, 'vote_count'>> & { vote_count?: number };

export type MovieCardItem = CardFields<MovieResultItem, (typeof MOVIE_CARD_KEYS)[number]>;
export type SeriesCardItem = CardFields<TVSeriesResultItem, (typeof SERIES_CARD_KEYS)[number]>;
export type PersonCardItem = Pick<PersonResultItem, 'id' | 'name' | 'profile_path'>;

const toMovieCard = (movie: MovieCardItem) => pick(movie, MOVIE_CARD_KEYS);
const toSeriesCard = (series: SeriesCardItem) => pick(series, SERIES_CARD_KEYS);
const toCastCredit = (member: Cast) => pick(member, ['id', 'credit_id', 'name', 'profile_path', 'character']);
const toCrewCredit = (member: Crew) => pick(member, ['id', 'credit_id', 'name', 'profile_path', 'job']);

export const trimCredits = ({ cast, crew }: { cast: Cast[]; crew: Crew[] }) => ({
  cast: cast.map(toCastCredit),
  crew: crew.map(toCrewCredit),
});

export type TrimmedCredits = ReturnType<typeof trimCredits>;

const trimCreditPreviews = ({ cast, crew }: { cast: Cast[]; crew: Crew[] }) =>
  trimCredits({ cast: cast.slice(0, MAX_CAROUSEL_ITEMS), crew: crew.slice(0, MAX_CAROUSEL_ITEMS) });

/**
 * Rent/buy storefronts whose logos duplicate a subscription service in the filter grid (Apple TV Store, Google Play
 * Movies, Amazon Video).
 */
const STOREFRONT_PROVIDER_IDS = new Set([2, 3, 10]);
/** Add-on channels resold through another platform, plus JustWatch's own promotional listings. */
const RESOLD_CHANNEL_PATTERN = /(Amazon Channel|Apple TV Channel|Roku Premium Channel|^JustWatch\b)/i;

const isSelectionOnlyProvider = ({ provider_id, provider_name }: WatchProviderListResponse['results'][number]) =>
  STOREFRONT_PROVIDER_IDS.has(provider_id) || RESOLD_CHANNEL_PATTERN.test(provider_name);

/** Discover uses `watch_region=US`; only list providers ranked for the US, in priority order. */
export const trimWatchProviders = ({ results }: WatchProviderListResponse) => ({
  results: results
    .flatMap((provider) => {
      const priority = provider.display_priorities[US_REGION];
      return priority === undefined ? [] : [{ provider, priority }];
    })
    .sort((a, b) => a.priority - b.priority)
    .map(({ provider }) => ({
      ...pick(provider, ['provider_id', 'provider_name', 'logo_path']),
      selectionOnly: isSelectionOnlyProvider(provider),
    })),
});

export const trimMovieDetails = (
  movie: MovieDetailsWithAppends<['recommendations', 'similar', 'credits', 'release_dates', 'keywords']>,
) => ({
  ...pick(movie, [
    'id',
    'imdb_id',
    'title',
    'tagline',
    'overview',
    'release_date',
    'runtime',
    'status',
    'revenue',
    'budget',
    'original_language',
    'vote_average',
    'vote_count',
    'poster_path',
    'backdrop_path',
  ]),
  belongs_to_collection:
    movie.belongs_to_collection && pick(movie.belongs_to_collection, ['id', 'name', 'backdrop_path']),
  genres: movie.genres.map(idAndName),
  production_countries: movie.production_countries.map((country) => pick(country, ['name'])),
  production_companies: movie.production_companies.map(idAndName),
  keywords: { keywords: movie.keywords.keywords.map(idAndName) },
  us_release_dates: (
    movie.release_dates.results.find(({ iso_3166_1 }) => iso_3166_1 === US_REGION)?.release_dates ?? []
  ).map((release) => pick(release, ['certification', 'release_date', 'type'])),
  credits: trimCreditPreviews(movie.credits),
  recommendations: { results: movie.recommendations.results.map(toMovieCard) },
  similar: { results: movie.similar.results.map(toMovieCard) },
});

export const trimSeriesDetails = (
  series: TVDetailsWithAppends<
    ['recommendations', 'similar', 'credits', 'external_ids', 'keywords', 'content_ratings']
  >,
) => ({
  ...pick(series, [
    'id',
    'name',
    'overview',
    'status',
    'first_air_date',
    'original_language',
    'vote_average',
    'vote_count',
    'poster_path',
    'backdrop_path',
  ]),
  imdb_id: series.external_ids.imdb_id,
  episode_run_time: series.episode_run_time.at(0),
  next_episode_to_air: series.next_episode_to_air
    ? pick(series.next_episode_to_air, ['name', 'season_number', 'episode_number', 'air_date'])
    : undefined,
  content_rating: series.content_ratings.results.find(({ iso_3166_1 }) => iso_3166_1 === US_REGION)?.rating,
  genres: series.genres.map(idAndName),
  production_countries: series.production_countries?.map((country) => pick(country, ['name'])),
  production_companies: series.production_companies?.map(idAndName),
  networks: series.networks?.map(idAndName),
  seasons: series.seasons?.map((season) =>
    pick(season, [
      'id',
      'name',
      'overview',
      'season_number',
      'episode_count',
      'vote_average',
      'air_date',
      'poster_path',
    ]),
  ),
  keywords: { results: series.keywords.results.map(idAndName) },
  credits: trimCreditPreviews(series.credits),
  recommendations: { results: series.recommendations.results.map(toSeriesCard) },
  similar: { results: series.similar.results.map(toSeriesCard) },
});

const toPersonCastCredit = (credit: PersonCombinedCastCredit) => {
  const role = pick(credit, ['character', 'backdrop_path']);
  return credit.media_type === 'movie'
    ? { ...toMovieCard(credit), ...role, media_type: credit.media_type }
    : { ...toSeriesCard(credit), ...role, media_type: credit.media_type };
};

const toPersonCrewCredit = (credit: PersonCombinedCrewCredit) =>
  credit.media_type === 'movie'
    ? { ...toMovieCard(credit), job: credit.job, media_type: credit.media_type }
    : { ...toSeriesCard(credit), job: credit.job, media_type: credit.media_type };

export const trimPersonDetails = (person: PersonDetailsWithAppends<['combined_credits']>) => ({
  ...pick(person, ['id', 'name', 'profile_path', 'birthday', 'place_of_birth', 'biography']),
  combined_credits: {
    cast: person.combined_credits.cast.map(toPersonCastCredit),
    crew: person.combined_credits.crew.map(toPersonCrewCredit),
  },
});
