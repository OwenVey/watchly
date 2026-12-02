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

const US_REGION = 'US';

export type MovieCardItem = Pick<
  MovieResultItem,
  'id' | 'title' | 'overview' | 'poster_path' | 'release_date' | 'vote_average'
>;

export type SeriesCardItem = Pick<
  TVSeriesResultItem,
  'id' | 'name' | 'overview' | 'poster_path' | 'first_air_date' | 'vote_average'
>;

export type PersonCardItem = Pick<PersonResultItem, 'id' | 'name' | 'profile_path'>;

const trimMovieCardItem = (movie: MovieCardItem): MovieCardItem => ({
  id: movie.id,
  title: movie.title,
  overview: movie.overview,
  release_date: movie.release_date,
  vote_average: movie.vote_average,
  ...(movie.poster_path && { poster_path: movie.poster_path }),
});

const trimSeriesCardItem = (series: SeriesCardItem): SeriesCardItem => ({
  id: series.id,
  name: series.name,
  overview: series.overview,
  first_air_date: series.first_air_date,
  vote_average: series.vote_average,
  ...(series.poster_path && { poster_path: series.poster_path }),
});

const trimCastMember = (member: Cast) => ({
  id: member.id,
  name: member.name,
  character: member.character,
  ...(member.profile_path && { profile_path: member.profile_path }),
});

const trimCrewMember = (member: Crew) => ({
  id: member.id,
  name: member.name,
  job: member.job,
  ...(member.profile_path && { profile_path: member.profile_path }),
});

export const trimWatchProviders = (response: WatchProviderListResponse) => ({
  results: [...response.results]
    .sort((a, b) => a.display_priority - b.display_priority)
    .map(({ provider_id, provider_name, logo_path }) => ({
      provider_id,
      provider_name,
      logo_path,
    })),
});

export const trimMovieDetails = (
  movie: MovieDetailsWithAppends<['recommendations', 'similar', 'credits', 'release_dates', 'keywords']>,
) => ({
  id: movie.id,
  title: movie.title,
  release_date: movie.release_date,
  status: movie.status,
  revenue: movie.revenue,
  budget: movie.budget,
  original_language: movie.original_language,
  vote_average: movie.vote_average,
  ...(movie.imdb_id && { imdb_id: movie.imdb_id }),
  ...(movie.runtime && { runtime: movie.runtime }),
  ...(movie.tagline && { tagline: movie.tagline }),
  ...(movie.overview && { overview: movie.overview }),
  ...(movie.poster_path && { poster_path: movie.poster_path }),
  ...(movie.backdrop_path && { backdrop_path: movie.backdrop_path }),
  ...(movie.belongs_to_collection && {
    belongs_to_collection: {
      id: movie.belongs_to_collection.id,
      name: movie.belongs_to_collection.name,
      ...(movie.belongs_to_collection.backdrop_path && {
        backdrop_path: movie.belongs_to_collection.backdrop_path,
      }),
    },
  }),
  genres: movie.genres.map(({ id, name }) => ({ id, name })),
  production_countries: movie.production_countries.map(({ name }) => ({ name })),
  production_companies: movie.production_companies.map(({ id, name }) => ({ id, name })),
  keywords: {
    keywords: movie.keywords.keywords.map(({ id, name }) => ({ id, name })),
  },
  release_dates: {
    results: movie.release_dates.results
      .filter(({ iso_3166_1 }) => iso_3166_1 === US_REGION)
      .map(({ iso_3166_1, release_dates }) => ({
        iso_3166_1,
        release_dates: release_dates.map(({ certification, release_date, type }) => ({
          certification,
          release_date,
          type,
        })),
      })),
  },
  credits: {
    cast: movie.credits.cast.map(trimCastMember),
    crew: movie.credits.crew.map(trimCrewMember),
  },
  recommendations: {
    results: movie.recommendations.results.map(trimMovieCardItem),
  },
  similar: {
    results: movie.similar.results.map(trimMovieCardItem),
  },
});

export const trimSeriesDetails = (
  series: TVDetailsWithAppends<
    ['recommendations', 'similar', 'credits', 'external_ids', 'keywords', 'content_ratings']
  >,
) => ({
  id: series.id,
  name: series.name,
  first_air_date: series.first_air_date,
  episode_run_time: series.episode_run_time.slice(0, 1),
  original_language: series.original_language,
  vote_average: series.vote_average,
  ...(series.status && { status: series.status }),
  ...(series.overview && { overview: series.overview }),
  ...(series.poster_path && { poster_path: series.poster_path }),
  ...(series.backdrop_path && { backdrop_path: series.backdrop_path }),
  ...(series.next_episode_to_air?.air_date && {
    next_episode_to_air: { air_date: series.next_episode_to_air.air_date },
  }),
  genres: series.genres.map(({ id, name }) => ({ id, name })),
  ...(series.production_countries && {
    production_countries: series.production_countries.map(({ name }) => ({ name })),
  }),
  ...(series.production_companies && {
    production_companies: series.production_companies.map(({ id, name }) => ({ id, name })),
  }),
  ...(series.networks && {
    networks: series.networks.map(({ id, name }) => ({ id, name })),
  }),
  ...(series.seasons && {
    seasons: series.seasons.map(
      ({ id, name, overview, season_number, episode_count, vote_average, air_date, poster_path }) => ({
        id,
        name,
        overview,
        season_number,
        episode_count,
        vote_average,
        ...(air_date && { air_date }),
        ...(poster_path && { poster_path }),
      }),
    ),
  }),
  external_ids: {
    ...(series.external_ids.imdb_id && { imdb_id: series.external_ids.imdb_id }),
  },
  keywords: {
    results: series.keywords.results.map(({ id, name }) => ({ id, name })),
  },
  content_ratings: {
    results: series.content_ratings.results
      .filter(({ iso_3166_1 }) => iso_3166_1 === US_REGION)
      .map(({ iso_3166_1, rating }) => ({ iso_3166_1, rating })),
  },
  credits: {
    cast: series.credits.cast.map(trimCastMember),
    crew: series.credits.crew.map(trimCrewMember),
  },
  recommendations: {
    results: series.recommendations.results.map(trimSeriesCardItem),
  },
  similar: {
    results: series.similar.results.map(trimSeriesCardItem),
  },
});

const trimPersonCastCredit = (credit: PersonCombinedCastCredit) =>
  credit.media_type === 'movie'
    ? {
        ...trimMovieCardItem(credit),
        media_type: 'movie' as const,
        character: credit.character,
        ...(credit.backdrop_path && { backdrop_path: credit.backdrop_path }),
      }
    : {
        ...trimSeriesCardItem(credit),
        media_type: 'tv' as const,
        character: credit.character,
        ...(credit.backdrop_path && { backdrop_path: credit.backdrop_path }),
      };

const trimPersonCrewCredit = (credit: PersonCombinedCrewCredit) =>
  credit.media_type === 'movie'
    ? {
        ...trimMovieCardItem(credit),
        media_type: 'movie' as const,
        job: credit.job,
      }
    : {
        ...trimSeriesCardItem(credit),
        media_type: 'tv' as const,
        job: credit.job,
      };

export const trimPersonDetails = (person: PersonDetailsWithAppends<['combined_credits']>) => ({
  id: person.id,
  name: person.name,
  ...(person.profile_path && { profile_path: person.profile_path }),
  ...(person.birthday && { birthday: person.birthday }),
  ...(person.place_of_birth && { place_of_birth: person.place_of_birth }),
  ...(person.biography && { biography: person.biography }),
  combined_credits: {
    cast: person.combined_credits.cast.map(trimPersonCastCredit),
    crew: person.combined_credits.crew.map(trimPersonCrewCredit),
  },
});
