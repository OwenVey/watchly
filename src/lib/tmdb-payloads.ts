import type {
  Cast,
  Crew,
  MovieDetailsWithAppends,
  MovieExternalIDs,
  MovieResultItem,
  MovieWatchProviders,
  PersonCombinedCastCredit,
  PersonCombinedCrewCredit,
  PersonDetailsWithAppends,
  PersonExternalIDs,
  PersonResultItem,
  TVDetailsWithAppends,
  TVExternalIDs,
  VideoResults,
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

const MAX_KEY_CREW = 3;
const DIRECTOR_JOBS = new Set(['Director']);
const WRITER_JOBS = new Set(['Screenplay', 'Writer', 'Teleplay']);

/** Distinct people holding any of `jobs`, in billing order; read from the full crew before it is cut to a preview. */
const pickCrew = (crew: Crew[], jobs: ReadonlySet<string>) => {
  const people = new Map<number, { id: number; name: string }>();
  for (const member of crew) {
    if (jobs.has(member.job) && !people.has(member.id)) people.set(member.id, idAndName(member));
  }
  return Array.from(people.values()).slice(0, MAX_KEY_CREW);
};

const YOUTUBE_SITE = 'YouTube';
const TRAILER_TYPES = ['Trailer', 'Teaser'];

/** Best YouTube trailer: official trailers first, then any trailer, then teasers. */
export const pickTrailer = ({ results }: VideoResults) => {
  const candidates = results.filter((video) => video.site === YOUTUBE_SITE && TRAILER_TYPES.includes(video.type));
  const score = (video: (typeof candidates)[number]) =>
    TRAILER_TYPES.indexOf(video.type) * 2 + (video.official ? 0 : 1);
  const [best] = candidates.sort((a, b) => score(a) - score(b));
  return best ? pick(best, ['key', 'name']) : undefined;
};

const trimTitleExternalIds = (ids: MovieExternalIDs | TVExternalIDs) =>
  pick(ids, ['imdb_id', 'instagram_id', 'twitter_id', 'facebook_id']);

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

const WATCH_PROVIDER_GROUPS = [
  ['flatrate', 'Subscription'],
  ['free', 'Free'],
  ['ads', 'Free with ads'],
  ['rent', 'Rent'],
  ['buy', 'Buy'],
] as const;

const trimWatchAvailability = (availability: MovieWatchProviders | undefined) => {
  const region = availability?.results?.[US_REGION];
  if (!region) return undefined;

  const groups = WATCH_PROVIDER_GROUPS.flatMap(([key, label]) => {
    const providers = region[key];
    if (!providers?.length) return [];
    return [
      {
        label,
        providers: providers.map(({ provider_name }) => provider_name),
      },
    ];
  });

  return groups.length > 0 ? { link: region.link, groups } : undefined;
};

export type WatchAvailability = ReturnType<typeof trimWatchAvailability>;

export const trimMovieDetails = (
  movie: MovieDetailsWithAppends<
    ['recommendations', 'similar', 'credits', 'release_dates', 'keywords', 'external_ids', 'videos']
  > & { 'watch/providers'?: MovieWatchProviders },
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
    'homepage',
  ]),
  external_ids: trimTitleExternalIds(movie.external_ids),
  trailer: pickTrailer(movie.videos),
  watchAvailability: trimWatchAvailability(movie['watch/providers']),
  directors: pickCrew(movie.credits.crew, DIRECTOR_JOBS),
  writers: pickCrew(movie.credits.crew, WRITER_JOBS),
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
    ['recommendations', 'similar', 'credits', 'external_ids', 'keywords', 'content_ratings', 'videos']
  > & { 'watch/providers'?: MovieWatchProviders },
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
    'homepage',
    'last_air_date',
    'in_production',
    'number_of_episodes',
  ]),
  imdb_id: series.external_ids.imdb_id,
  external_ids: trimTitleExternalIds(series.external_ids),
  trailer: pickTrailer(series.videos),
  watchAvailability: trimWatchAvailability(series['watch/providers']),
  created_by: series.created_by.map(idAndName),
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

const toPersonCredit = <
  Credit extends PersonCombinedCastCredit | PersonCombinedCrewCredit,
  Role extends Record<string, unknown>,
>(
  credit: Credit,
  role: Role,
) =>
  credit.media_type === 'movie'
    ? { ...toMovieCard(credit), ...role, media_type: credit.media_type }
    : {
        ...toSeriesCard(credit),
        ...role,
        first_credit_air_date: credit.first_credit_air_date,
        media_type: credit.media_type,
      };

const toPersonCastCredit = (credit: PersonCombinedCastCredit) =>
  toPersonCredit(credit, pick(credit, ['character', 'backdrop_path']));

const toPersonCrewCredit = (credit: PersonCombinedCrewCredit) =>
  toPersonCredit(credit, pick(credit, ['job', 'backdrop_path']));

/** Upper bound on alternate portraits sent to the client; the page shows them as a small gallery. */
const MAX_PROFILE_IMAGES = 5;
const MAX_ALSO_KNOWN_AS = 3;

const trimPersonExternalIds = (ids: PersonExternalIDs) =>
  pick(ids, ['imdb_id', 'instagram_id', 'twitter_id', 'tiktok_id', 'youtube_id', 'facebook_id']);

export const trimPersonDetails = (
  person: PersonDetailsWithAppends<['combined_credits', 'external_ids', 'images']>,
) => ({
  ...pick(person, [
    'id',
    'name',
    'profile_path',
    'birthday',
    'deathday',
    'place_of_birth',
    'biography',
    'known_for_department',
    'homepage',
  ]),
  also_known_as: person.also_known_as.slice(0, MAX_ALSO_KNOWN_AS),
  external_ids: trimPersonExternalIds(person.external_ids),
  profile_images: person.images.profiles.slice(0, MAX_PROFILE_IMAGES).map(({ file_path }) => file_path),
  combined_credits: {
    cast: person.combined_credits.cast.map(toPersonCastCredit),
    crew: person.combined_credits.crew.map(toPersonCrewCredit),
  },
});
