import { deepStrictEqual } from 'node:assert/strict';
import { test } from 'node:test';
import type {
  MovieDetailsWithAppends,
  PersonDetailsWithAppends,
  TVDetailsWithAppends,
  WatchProviderListResponse,
} from '@lorenzopant/tmdb';
import { MAX_CAROUSEL_ITEMS } from '../src/lib/constants.ts';
import {
  pickTrailer,
  trimCredits,
  trimMovieDetails,
  trimPersonDetails,
  trimSeriesDetails,
  trimWatchProviders,
} from '../src/lib/tmdb-payloads.ts';

type MovieDetails = MovieDetailsWithAppends<
  ['recommendations', 'similar', 'credits', 'release_dates', 'keywords', 'external_ids', 'videos']
>;
type SeriesDetails = TVDetailsWithAppends<
  ['recommendations', 'similar', 'credits', 'external_ids', 'keywords', 'content_ratings', 'videos']
>;
type PersonDetails = PersonDetailsWithAppends<['combined_credits', 'external_ids', 'images']>;

// Fixtures only spell out the fields under test; the trimmers never read the rest.
const fixture = <T>(partial: Record<string, unknown>) => partial as unknown as T;

const UNUSED = { popularity: 99, adult: false, original_title: 'drop me', genre_ids: [1] };

const movieCard = {
  id: 2,
  title: 'Interstellar',
  overview: 'Space',
  poster_path: '/i.jpg',
  release_date: '2014-11-05',
  vote_average: 8.6,
  vote_count: 12483,
};
const seriesCard = {
  id: 3,
  name: 'Better Call Saul',
  overview: 'Law',
  poster_path: '/b.jpg',
  first_air_date: '2015-02-08',
  vote_average: 8.7,
  vote_count: 0,
};
const castMember = { id: 6193, credit_id: 'c1', name: 'Leonardo DiCaprio', profile_path: '/l.jpg', character: 'Cobb' };
const crewMember = { id: 525, credit_id: 'c2', name: 'Christopher Nolan', profile_path: '/n.jpg', job: 'Director' };
const repeatedCastRole = { ...castMember, credit_id: 'c3' };
const repeatedCrewRole = { ...crewMember, credit_id: 'c4' };
const previewCast = [
  castMember,
  repeatedCastRole,
  ...Array.from({ length: MAX_CAROUSEL_ITEMS - 2 }, (_, index) => ({ ...castMember, credit_id: `cast-${index}` })),
];
const previewCrew = [
  crewMember,
  repeatedCrewRole,
  ...Array.from({ length: MAX_CAROUSEL_ITEMS - 2 }, (_, index) => ({ ...crewMember, credit_id: `crew-${index}` })),
];
const extraCastMember = { ...castMember, credit_id: 'extra-cast' };
const extraCrewMember = { ...crewMember, credit_id: 'extra-crew' };
const credits = {
  cast: [...previewCast, extraCastMember].map((member, order) => ({
    ...member,
    order,
    known_for_department: 'Acting',
  })),
  crew: [...previewCrew, extraCrewMember].map((member) => ({
    ...member,
    department: 'Directing',
    known_for_department: 'Directing',
  })),
};

void test('full credit projections keep credits beyond the carousel cap in order', () => {
  deepStrictEqual(trimCredits(fixture<Parameters<typeof trimCredits>[0]>(credits)), {
    cast: [...previewCast, extraCastMember],
    crew: [...previewCrew, extraCrewMember],
  });
});

void test('trimWatchProviders keeps US providers in US priority order without mutating input', () => {
  const input = fixture<WatchProviderListResponse>({
    results: [
      {
        provider_id: 9,
        provider_name: 'Prime',
        logo_path: '/p.jpg',
        display_priority: 0,
        display_priorities: { US: 2, GB: 0 },
      },
      {
        provider_id: 39,
        provider_name: 'NOW',
        logo_path: '/n.jpg',
        display_priority: 1,
        display_priorities: { GB: 1 },
      },
      {
        provider_id: 8,
        provider_name: 'Netflix',
        logo_path: '/f.jpg',
        display_priority: 5,
        display_priorities: { US: 0 },
      },
    ],
  });

  deepStrictEqual(trimWatchProviders(input), {
    results: [
      { provider_id: 8, provider_name: 'Netflix', logo_path: '/f.jpg', selectionOnly: false },
      { provider_id: 9, provider_name: 'Prime', logo_path: '/p.jpg', selectionOnly: false },
    ],
  });
  deepStrictEqual(
    input.results.map(({ provider_id }) => provider_id),
    [9, 39, 8],
  );
});

void test('trimMovieDetails derives US release dates and projects credits and cards', () => {
  const trimmed = trimMovieDetails(
    fixture<MovieDetails>({
      ...UNUSED,
      id: 27205,
      imdb_id: 'tt1375666',
      title: 'Inception',
      tagline: 'Your mind is the scene of the crime.',
      overview: 'Dreams',
      release_date: '2010-07-15',
      runtime: 148,
      status: 'Released',
      revenue: 839030630,
      budget: 160000000,
      original_language: 'en',
      vote_average: 8.4,
      vote_count: 35000,
      poster_path: '/poster.jpg',
      backdrop_path: null,
      homepage: 'https://inception.example',
      external_ids: { imdb_id: 'tt1375666', instagram_id: 'inception', wikidata_id: 'Q25188' },
      videos: { results: [{ site: 'YouTube', type: 'Trailer', official: true, key: 'YoHD9XEInc0', name: 'Trailer' }] },
      belongs_to_collection: null,
      genres: [{ id: 28, name: 'Action' }],
      production_countries: [{ iso_3166_1: 'US', name: 'United States of America' }],
      production_companies: [{ id: 923, name: 'Legendary', logo_path: '/x.png', origin_country: 'US' }],
      keywords: { keywords: [{ id: 1, name: 'dream' }] },
      release_dates: {
        results: [
          {
            iso_3166_1: 'GB',
            release_dates: [{ certification: '12A', release_date: '2010-07-16', type: 3, note: '', descriptors: [] }],
          },
          {
            iso_3166_1: 'US',
            release_dates: [
              {
                certification: 'PG-13',
                release_date: '2010-07-15',
                type: 3,
                note: 'x',
                descriptors: [],
                iso_639_1: '',
              },
            ],
          },
        ],
      },
      credits,
      recommendations: { page: 1, results: [{ ...UNUSED, ...movieCard }], total_pages: 1, total_results: 1 },
      similar: { page: 1, results: [], total_pages: 0, total_results: 0 },
    }),
  );

  deepStrictEqual(trimmed, {
    id: 27205,
    imdb_id: 'tt1375666',
    title: 'Inception',
    tagline: 'Your mind is the scene of the crime.',
    overview: 'Dreams',
    release_date: '2010-07-15',
    runtime: 148,
    status: 'Released',
    revenue: 839030630,
    budget: 160000000,
    original_language: 'en',
    vote_average: 8.4,
    vote_count: 35000,
    poster_path: '/poster.jpg',
    backdrop_path: null,
    homepage: 'https://inception.example',
    external_ids: { imdb_id: 'tt1375666', instagram_id: 'inception', twitter_id: undefined, facebook_id: undefined },
    trailer: { key: 'YoHD9XEInc0', name: 'Trailer' },
    watchAvailability: undefined,
    directors: [{ id: 525, name: 'Christopher Nolan' }],
    writers: [],
    belongs_to_collection: null,
    genres: [{ id: 28, name: 'Action' }],
    production_countries: [{ name: 'United States of America' }],
    production_companies: [{ id: 923, name: 'Legendary' }],
    keywords: { keywords: [{ id: 1, name: 'dream' }] },
    us_release_dates: [{ certification: 'PG-13', release_date: '2010-07-15', type: 3 }],
    credits: { cast: previewCast, crew: previewCrew },
    recommendations: { results: [movieCard] },
    similar: { results: [] },
  });
});

void test('trimMovieDetails returns no release dates when TMDB has no US entry', () => {
  const trimmed = trimMovieDetails(
    fixture<MovieDetails>({
      genres: [],
      production_countries: [],
      production_companies: [],
      keywords: { keywords: [] },
      release_dates: {
        results: [{ iso_3166_1: 'FR', release_dates: [{ certification: '', release_date: '2010-07-21', type: 3 }] }],
      },
      credits: { cast: [], crew: [] },
      external_ids: {},
      videos: { results: [] },
      recommendations: { results: [] },
      similar: { results: [] },
    }),
  );

  deepStrictEqual(trimmed.us_release_dates, []);
  deepStrictEqual(trimmed.trailer, undefined);
});

void test('trimSeriesDetails derives US content rating and flattens single-use nested fields', () => {
  const series = fixture<SeriesDetails>({
    ...UNUSED,
    id: 1396,
    name: 'Breaking Bad',
    overview: 'Chemistry',
    status: 'Ended',
    first_air_date: '2008-01-20',
    original_language: 'en',
    vote_average: 8.9,
    vote_count: 14000,
    poster_path: '/bb.jpg',
    backdrop_path: '/bbb.jpg',
    homepage: 'https://www.amc.com/shows/breaking-bad',
    last_air_date: '2013-09-29',
    in_production: false,
    number_of_episodes: 62,
    created_by: [{ id: 66633, credit_id: 'cb', name: 'Vince Gilligan', gender: 2, profile_path: '/v.jpg' }],
    videos: { results: [] },
    external_ids: { imdb_id: 'tt0903747', tvdb_id: 81189, twitter_id: 'BreakingBad' },
    episode_run_time: [45, 47],
    next_episode_to_air: null,
    content_ratings: {
      results: [
        { iso_3166_1: 'DE', rating: '16', descriptors: [] },
        { iso_3166_1: 'US', rating: 'TV-MA', descriptors: [] },
      ],
    },
    genres: [{ id: 18, name: 'Drama' }],
    production_countries: [{ iso_3166_1: 'US', name: 'United States of America' }],
    production_companies: [{ id: 11073, name: 'Sony', logo_path: null, origin_country: 'US' }],
    networks: [{ id: 174, name: 'AMC', logo_path: '/amc.png', origin_country: 'US' }],
    seasons: [
      {
        id: 3572,
        name: 'Season 1',
        overview: '',
        season_number: 1,
        episode_count: 7,
        vote_average: 8.3,
        air_date: '2008-01-20',
        poster_path: '/s1.jpg',
      },
    ],
    keywords: { results: [{ id: 2, name: 'drug' }] },
    credits,
    recommendations: { results: [{ ...UNUSED, ...seriesCard }] },
    similar: { results: [] },
  });
  const trimmed = trimSeriesDetails(series);

  deepStrictEqual(trimmed, {
    id: 1396,
    name: 'Breaking Bad',
    overview: 'Chemistry',
    status: 'Ended',
    first_air_date: '2008-01-20',
    original_language: 'en',
    vote_average: 8.9,
    vote_count: 14000,
    poster_path: '/bb.jpg',
    backdrop_path: '/bbb.jpg',
    homepage: 'https://www.amc.com/shows/breaking-bad',
    last_air_date: '2013-09-29',
    in_production: false,
    number_of_episodes: 62,
    imdb_id: 'tt0903747',
    external_ids: { imdb_id: 'tt0903747', instagram_id: undefined, twitter_id: 'BreakingBad', facebook_id: undefined },
    trailer: undefined,
    watchAvailability: undefined,
    created_by: [{ id: 66633, name: 'Vince Gilligan' }],
    episode_run_time: 45,
    next_episode_to_air: undefined,
    content_rating: 'TV-MA',
    genres: [{ id: 18, name: 'Drama' }],
    production_countries: [{ name: 'United States of America' }],
    production_companies: [{ id: 11073, name: 'Sony' }],
    networks: [{ id: 174, name: 'AMC' }],
    seasons: [
      {
        id: 3572,
        name: 'Season 1',
        overview: '',
        season_number: 1,
        episode_count: 7,
        vote_average: 8.3,
        air_date: '2008-01-20',
        poster_path: '/s1.jpg',
      },
    ],
    keywords: { results: [{ id: 2, name: 'drug' }] },
    credits: { cast: previewCast, crew: previewCrew },
    recommendations: { results: [seriesCard] },
    similar: { results: [] },
  });

  const nextEpisode = {
    name: 'The Quiet Crossing',
    season_number: 2,
    episode_number: 4,
    air_date: '2026-12-09',
  };
  const upcoming = trimSeriesDetails(
    fixture<SeriesDetails>({
      ...series,
      next_episode_to_air: { ...nextEpisode, id: 123, overview: 'Unused episode overview' },
    }),
  );

  deepStrictEqual(upcoming.next_episode_to_air, nextEpisode);
});

void test('pickTrailer prefers official YouTube trailers over unofficial ones and teasers', () => {
  const video = (key: string, type: string, official: boolean, site = 'YouTube') => ({
    key,
    name: key,
    type,
    official,
    site,
  });
  const pickFrom = (...results: ReturnType<typeof video>[]) =>
    pickTrailer(fixture<Parameters<typeof pickTrailer>[0]>({ results }));

  deepStrictEqual(
    pickFrom(
      video('teaser', 'Teaser', true),
      video('fan', 'Trailer', false),
      video('vimeo', 'Trailer', true, 'Vimeo'),
      video('clip', 'Clip', true),
      video('official', 'Trailer', true),
    ),
    { key: 'official', name: 'official' },
  );
  deepStrictEqual(pickFrom(video('teaser', 'Teaser', true), video('clip', 'Clip', true)), {
    key: 'teaser',
    name: 'teaser',
  });
  deepStrictEqual(pickFrom(video('clip', 'Clip', true)), undefined);
});

void test('trimPersonDetails projects combined credits to card fields plus role', () => {
  const trimmed = trimPersonDetails(
    fixture<PersonDetails>({
      ...UNUSED,
      id: 6193,
      name: 'Leonardo DiCaprio',
      profile_path: '/l.jpg',
      birthday: '1974-11-11',
      place_of_birth: 'Los Angeles',
      biography: 'Actor',
      deathday: undefined,
      known_for_department: 'Acting',
      homepage: 'https://example.com',
      also_known_as: ['Leo', 'Leo D.', 'Lenny', 'L. DiCaprio'],
      external_ids: { imdb_id: 'nm0000138', instagram_id: 'leonardodicaprio', wikidata_id: 'Q38111' },
      images: { profiles: [{ file_path: '/a.jpg' }, { file_path: '/b.jpg' }] },
      combined_credits: {
        cast: [
          {
            ...UNUSED,
            ...movieCard,
            media_type: 'movie',
            character: 'Cooper',
            backdrop_path: '/bd.jpg',
            credit_id: 'a',
          },
          {
            ...UNUSED,
            ...seriesCard,
            media_type: 'tv',
            character: 'Himself',
            credit_id: 'b',
            episode_count: 1,
            first_credit_air_date: '2016-04-01',
          },
        ],
        crew: [
          {
            ...UNUSED,
            ...movieCard,
            media_type: 'movie',
            job: 'Producer',
            department: 'Production',
            backdrop_path: '/bd.jpg',
            credit_id: 'c',
          },
        ],
      },
    }),
  );

  deepStrictEqual(trimmed, {
    id: 6193,
    name: 'Leonardo DiCaprio',
    profile_path: '/l.jpg',
    birthday: '1974-11-11',
    place_of_birth: 'Los Angeles',
    biography: 'Actor',
    deathday: undefined,
    known_for_department: 'Acting',
    homepage: 'https://example.com',
    also_known_as: ['Leo', 'Leo D.', 'Lenny'],
    external_ids: {
      imdb_id: 'nm0000138',
      instagram_id: 'leonardodicaprio',
      twitter_id: undefined,
      tiktok_id: undefined,
      youtube_id: undefined,
      facebook_id: undefined,
    },
    profile_images: ['/a.jpg', '/b.jpg'],
    combined_credits: {
      cast: [
        { ...movieCard, media_type: 'movie', character: 'Cooper', backdrop_path: '/bd.jpg' },
        {
          ...seriesCard,
          media_type: 'tv',
          character: 'Himself',
          backdrop_path: undefined,
          first_credit_air_date: '2016-04-01',
        },
      ],
      crew: [{ ...movieCard, media_type: 'movie', job: 'Producer', backdrop_path: '/bd.jpg' }],
    },
  });
});

void test('trimWatchProviders marks storefronts and resold channels for existing selections only', () => {
  const provider = (provider_id: number, provider_name: string) => ({
    provider_id,
    provider_name,
    logo_path: `/${provider_id}.jpg`,
    display_priority: 0,
    display_priorities: { US: provider_id },
  });
  const input = fixture<WatchProviderListResponse>({
    results: [
      provider(8, 'Netflix'),
      provider(9, 'Amazon Prime Video'),
      provider(10, 'Amazon Video'),
      provider(2, 'Apple TV Store'),
      provider(3, 'Google Play Movies'),
      provider(1899, 'HBO Max Amazon Channel'),
      provider(1854, 'AMC Plus Apple TV Channel'),
      provider(633, 'AMC+ Roku Premium Channel'),
      provider(2242, 'JustWatch TV Free'),
      provider(350, 'Apple TV'),
    ],
  });

  const { results } = trimWatchProviders(input);
  deepStrictEqual(
    results.filter((provider) => !provider.selectionOnly).map((provider) => provider.provider_id),
    [8, 9, 350],
  );
  deepStrictEqual(
    results.filter((provider) => provider.selectionOnly).map((provider) => provider.provider_id),
    [2, 3, 10, 633, 1854, 1899, 2242],
  );
});
