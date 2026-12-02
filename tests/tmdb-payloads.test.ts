import { deepStrictEqual } from 'node:assert/strict';
import { test } from 'node:test';
import type {
  MovieDetailsWithAppends,
  PersonDetailsWithAppends,
  TVDetailsWithAppends,
  WatchProviderListResponse,
} from '@lorenzopant/tmdb';
import {
  trimMovieDetails,
  trimPersonDetails,
  trimSeriesDetails,
  trimWatchProviders,
} from '../src/lib/tmdb-payloads.ts';

void test('trimWatchProviders sorts by display_priority without mutating input and drops display_priorities', () => {
  const input: WatchProviderListResponse = {
    results: [
      {
        provider_id: 9,
        provider_name: 'Amazon Prime Video',
        logo_path: 'https://image.tmdb.org/t/p/w92/prime.jpg',
        display_priority: 2,
        display_priorities: { US: 2, GB: 3, CA: 5 },
      },
      {
        provider_id: 8,
        provider_name: 'Netflix',
        logo_path: 'https://image.tmdb.org/t/p/w92/netflix.jpg',
        display_priority: 0,
        display_priorities: { US: 0, GB: 0, JP: 1 },
      },
      {
        provider_id: 337,
        provider_name: 'Disney Plus',
        logo_path: 'https://image.tmdb.org/t/p/w92/disney.jpg',
        display_priority: 1,
        display_priorities: { US: 1, FR: 4 },
      },
    ],
  };

  const trimmed = trimWatchProviders(input);

  deepStrictEqual(trimmed, {
    results: [
      {
        provider_id: 8,
        provider_name: 'Netflix',
        logo_path: 'https://image.tmdb.org/t/p/w92/netflix.jpg',
      },
      {
        provider_id: 337,
        provider_name: 'Disney Plus',
        logo_path: 'https://image.tmdb.org/t/p/w92/disney.jpg',
      },
      {
        provider_id: 9,
        provider_name: 'Amazon Prime Video',
        logo_path: 'https://image.tmdb.org/t/p/w92/prime.jpg',
      },
    ],
  });

  // Original input array order must not be mutated.
  deepStrictEqual(
    input.results.map(({ provider_id }) => provider_id),
    [9, 8, 337],
  );
});

void test('trimMovieDetails keeps US release dates only and projects credits, cards, and metadata', () => {
  const input: MovieDetailsWithAppends<['recommendations', 'similar', 'credits', 'release_dates', 'keywords']> = {
    adult: false,
    softcore: false,
    backdrop_path: 'https://image.tmdb.org/t/p/w780/backdrop.jpg',
    belongs_to_collection: {
      id: 10,
      name: 'Inception Collection',
      poster_path: 'https://image.tmdb.org/t/p/w342/col-poster.jpg',
      backdrop_path: 'https://image.tmdb.org/t/p/w780/col-backdrop.jpg',
    },
    budget: 160_000_000,
    genres: [{ id: 28, name: 'Action' }],
    homepage: 'https://inceptionmovie.warnerbros.com/',
    id: 27205,
    imdb_id: 'tt1375666',
    origin_country: ['US', 'GB'],
    original_language: 'en',
    original_title: 'Inception',
    overview: 'A thief who steals corporate secrets...',
    popularity: 99.5,
    poster_path: 'https://image.tmdb.org/t/p/w342/poster.jpg',
    production_companies: [
      {
        id: 923,
        name: 'Legendary Pictures',
        logo_path: 'https://image.tmdb.org/t/p/w92/logo.png',
        origin_country: 'US',
      },
    ],
    production_countries: [{ iso_3166_1: 'US', name: 'United States of America' }],
    release_date: '2010-07-15',
    revenue: 825_532_764,
    runtime: 148,
    spoken_languages: [{ english_name: 'English', iso_639_1: 'en', name: 'English' }],
    status: 'Released',
    tagline: 'Your mind is the scene of the crime.',
    title: 'Inception',
    video: false,
    vote_average: 8.367,
    vote_count: 35_000,
    keywords: {
      id: 27205,
      keywords: [{ id: 1566, name: 'dream' }],
    },
    release_dates: {
      id: 27205,
      results: [
        {
          iso_3166_1: 'GB',
          release_dates: [
            {
              certification: '12A',
              iso_639_1: 'en',
              release_date: '2010-07-16T00:00:00.000Z',
              type: 3,
              note: 'UK theatrical',
              descriptors: ['moderate violence'],
            },
          ],
        },
        {
          iso_3166_1: 'US',
          release_dates: [
            {
              certification: 'PG-13',
              iso_639_1: 'en',
              release_date: '2010-07-16T00:00:00.000Z',
              type: 3,
              note: 'Wide release',
              descriptors: ['sequences of violence'],
            },
          ],
        },
      ],
    },
    credits: {
      id: 27205,
      cast: [
        {
          adult: false,
          gender: 2,
          id: 6193,
          known_for_department: 'Acting',
          name: 'Leonardo DiCaprio',
          original_name: 'Leonardo DiCaprio',
          popularity: 42.1,
          profile_path: 'https://image.tmdb.org/t/p/w185/leo.jpg',
          cast_id: 1,
          character: 'Dom Cobb',
          credit_id: 'abc',
          order: 0,
        },
      ],
      crew: [
        {
          adult: false,
          gender: 2,
          id: 525,
          known_for_department: 'Directing',
          name: 'Christopher Nolan',
          original_name: 'Christopher Nolan',
          popularity: 30.2,
          profile_path: undefined,
          credit_id: 'def',
          department: 'Directing',
          job: 'Director',
        },
      ],
    },
    recommendations: {
      page: 1,
      total_pages: 2,
      total_results: 40,
      results: [
        {
          adult: false,
          backdrop_path: 'https://image.tmdb.org/t/p/w780/rec-bd.jpg',
          genre_ids: [878],
          id: 157336,
          media_type: 'movie',
          original_language: 'en',
          original_title: 'Interstellar',
          overview: 'The adventures of a group of explorers...',
          popularity: 80,
          poster_path: 'https://image.tmdb.org/t/p/w342/rec.jpg',
          release_date: '2014-11-05',
          softcore: false,
          title: 'Interstellar',
          video: false,
          vote_average: 8.4,
          vote_count: 34_000,
        },
      ],
    },
    similar: {
      page: 1,
      total_pages: 1,
      total_results: 1,
      results: [
        {
          adult: false,
          backdrop_path: undefined,
          genre_ids: [53],
          id: 11324,
          original_language: 'en',
          original_title: 'Shutter Island',
          overview: 'World War II soldier-turned-U.S. Marshal...',
          popularity: 50,
          poster_path: undefined,
          release_date: '2010-02-14',
          softcore: false,
          title: 'Shutter Island',
          video: false,
          vote_average: 8.2,
          vote_count: 23_000,
        },
      ],
    },
  };

  deepStrictEqual(trimMovieDetails(input), {
    id: 27205,
    title: 'Inception',
    release_date: '2010-07-15',
    status: 'Released',
    revenue: 825_532_764,
    budget: 160_000_000,
    original_language: 'en',
    vote_average: 8.367,
    imdb_id: 'tt1375666',
    runtime: 148,
    tagline: 'Your mind is the scene of the crime.',
    overview: 'A thief who steals corporate secrets...',
    poster_path: 'https://image.tmdb.org/t/p/w342/poster.jpg',
    backdrop_path: 'https://image.tmdb.org/t/p/w780/backdrop.jpg',
    belongs_to_collection: {
      id: 10,
      name: 'Inception Collection',
      backdrop_path: 'https://image.tmdb.org/t/p/w780/col-backdrop.jpg',
    },
    genres: [{ id: 28, name: 'Action' }],
    production_countries: [{ name: 'United States of America' }],
    production_companies: [{ id: 923, name: 'Legendary Pictures' }],
    keywords: {
      keywords: [{ id: 1566, name: 'dream' }],
    },
    release_dates: {
      results: [
        {
          iso_3166_1: 'US',
          release_dates: [
            {
              certification: 'PG-13',
              release_date: '2010-07-16T00:00:00.000Z',
              type: 3,
            },
          ],
        },
      ],
    },
    credits: {
      cast: [
        {
          id: 6193,
          name: 'Leonardo DiCaprio',
          character: 'Dom Cobb',
          profile_path: 'https://image.tmdb.org/t/p/w185/leo.jpg',
        },
      ],
      crew: [
        {
          id: 525,
          name: 'Christopher Nolan',
          job: 'Director',
        },
      ],
    },
    recommendations: {
      results: [
        {
          id: 157336,
          title: 'Interstellar',
          overview: 'The adventures of a group of explorers...',
          release_date: '2014-11-05',
          vote_average: 8.4,
          poster_path: 'https://image.tmdb.org/t/p/w342/rec.jpg',
        },
      ],
    },
    similar: {
      results: [
        {
          id: 11324,
          title: 'Shutter Island',
          overview: 'World War II soldier-turned-U.S. Marshal...',
          release_date: '2010-02-14',
          vote_average: 8.2,
        },
      ],
    },
  });
});

void test('trimSeriesDetails keeps US content ratings only and projects seasons, credits, and cards', () => {
  const input: TVDetailsWithAppends<
    ['recommendations', 'similar', 'credits', 'external_ids', 'keywords', 'content_ratings']
  > = {
    adult: false,
    backdrop_path: 'https://image.tmdb.org/t/p/w780/bb-bd.jpg',
    created_by: [
      {
        id: 66633,
        credit_id: 'c1',
        name: 'Vince Gilligan',
        original_name: 'Vince Gilligan',
        gender: 2,
        profile_path: 'https://image.tmdb.org/t/p/w185/vince.jpg',
      },
    ],
    episode_run_time: [45, 47],
    first_air_date: '2008-01-20',
    genres: [{ id: 18, name: 'Drama' }],
    homepage: 'https://www.amc.com/shows/breaking-bad',
    id: 1396,
    in_production: false,
    languages: ['en'],
    last_air_date: '2013-09-29',
    last_episode_to_air: {
      id: 62161,
      name: 'Felina',
      overview: 'All bad things must come to an end.',
      vote_average: 9.2,
      vote_count: 200,
      air_date: '2013-09-29',
      episode_number: 16,
      season_number: 5,
      show_id: 1396,
    },
    name: 'Breaking Bad',
    next_episode_to_air: {
      id: 999,
      name: 'Upcoming',
      overview: 'Next episode',
      vote_average: 0,
      vote_count: 0,
      air_date: '2026-01-01',
      episode_number: 1,
      season_number: 6,
      show_id: 1396,
    },
    networks: [
      {
        id: 174,
        name: 'AMC',
        logo_path: 'https://image.tmdb.org/t/p/w92/amc.png',
        origin_country: 'US',
      },
    ],
    number_of_episodes: 62,
    number_of_seasons: 5,
    origin_country: ['US'],
    original_language: 'en',
    original_name: 'Breaking Bad',
    overview: 'A chemistry teacher diagnosed with inoperable lung cancer...',
    popularity: 200,
    poster_path: 'https://image.tmdb.org/t/p/w342/bb.jpg',
    production_companies: [
      {
        id: 11073,
        name: 'Sony Pictures Television',
        logo_path: 'https://image.tmdb.org/t/p/w92/sony.png',
        origin_country: 'US',
      },
    ],
    production_countries: [{ iso_3166_1: 'US', name: 'United States of America' }],
    seasons: [
      {
        air_date: '2008-01-20',
        episode_count: 7,
        id: 3572,
        name: 'Season 1',
        overview: 'High school chemistry teacher Walter White...',
        poster_path: 'https://image.tmdb.org/t/p/w342/s1.jpg',
        season_number: 1,
        vote_average: 8.3,
      },
    ],
    softcore: false,
    spoken_languages: [{ english_name: 'English', iso_639_1: 'en', name: 'English' }],
    status: 'Ended',
    tagline: 'Change the equation.',
    type: 'Scripted',
    vote_average: 8.9,
    vote_count: 13_000,
    external_ids: {
      id: 1396,
      imdb_id: 'tt0903747',
      tvdb_id: 81189,
      wikidata_id: 'Q1079',
    },
    keywords: {
      id: 1396,
      results: [{ id: 10292, name: 'gore' }],
    },
    content_ratings: {
      id: 1396,
      results: [
        { descriptors: ['violence'], iso_3166_1: 'DE', rating: '16' },
        { descriptors: ['language', 'violence'], iso_3166_1: 'US', rating: 'TV-MA' },
      ],
    },
    credits: {
      id: 1396,
      cast: [
        {
          adult: false,
          gender: 2,
          id: 17419,
          known_for_department: 'Acting',
          name: 'Bryan Cranston',
          original_name: 'Bryan Cranston',
          popularity: 35,
          profile_path: 'https://image.tmdb.org/t/p/w185/bryan.jpg',
          character: 'Walter White',
          credit_id: 'c2',
          order: 0,
        },
      ],
      crew: [
        {
          adult: false,
          gender: 2,
          id: 66633,
          known_for_department: 'Writing',
          name: 'Vince Gilligan',
          original_name: 'Vince Gilligan',
          popularity: 20,
          credit_id: 'c3',
          department: 'Production',
          job: 'Executive Producer',
        },
      ],
    },
    recommendations: {
      page: 1,
      total_pages: 1,
      total_results: 1,
      results: [
        {
          adult: false,
          backdrop_path: 'https://image.tmdb.org/t/p/w780/bcs-bd.jpg',
          first_air_date: '2015-02-08',
          genre_ids: [80, 18],
          id: 60059,
          media_type: 'tv',
          name: 'Better Call Saul',
          origin_country: ['US'],
          original_language: 'en',
          original_name: 'Better Call Saul',
          overview: 'Six years before Saul Goodman meets Walter White...',
          popularity: 120,
          poster_path: 'https://image.tmdb.org/t/p/w342/bcs.jpg',
          softcore: false,
          vote_average: 8.7,
          vote_count: 5000,
        },
      ],
    },
    similar: {
      page: 1,
      total_pages: 1,
      total_results: 1,
      results: [
        {
          adult: false,
          first_air_date: '2002-06-02',
          genre_ids: [80, 18],
          id: 1438,
          name: 'The Wire',
          origin_country: ['US'],
          original_language: 'en',
          original_name: 'The Wire',
          overview: 'Told from the points of view of both the Baltimore homicide...',
          popularity: 90,
          softcore: false,
          vote_average: 8.6,
          vote_count: 2200,
        },
      ],
    },
  };

  deepStrictEqual(trimSeriesDetails(input), {
    id: 1396,
    name: 'Breaking Bad',
    first_air_date: '2008-01-20',
    episode_run_time: [45],
    original_language: 'en',
    vote_average: 8.9,
    status: 'Ended',
    overview: 'A chemistry teacher diagnosed with inoperable lung cancer...',
    poster_path: 'https://image.tmdb.org/t/p/w342/bb.jpg',
    backdrop_path: 'https://image.tmdb.org/t/p/w780/bb-bd.jpg',
    next_episode_to_air: { air_date: '2026-01-01' },
    genres: [{ id: 18, name: 'Drama' }],
    production_countries: [{ name: 'United States of America' }],
    production_companies: [{ id: 11073, name: 'Sony Pictures Television' }],
    networks: [{ id: 174, name: 'AMC' }],
    seasons: [
      {
        id: 3572,
        name: 'Season 1',
        overview: 'High school chemistry teacher Walter White...',
        season_number: 1,
        episode_count: 7,
        vote_average: 8.3,
        air_date: '2008-01-20',
        poster_path: 'https://image.tmdb.org/t/p/w342/s1.jpg',
      },
    ],
    external_ids: {
      imdb_id: 'tt0903747',
    },
    keywords: {
      results: [{ id: 10292, name: 'gore' }],
    },
    content_ratings: {
      results: [{ iso_3166_1: 'US', rating: 'TV-MA' }],
    },
    credits: {
      cast: [
        {
          id: 17419,
          name: 'Bryan Cranston',
          character: 'Walter White',
          profile_path: 'https://image.tmdb.org/t/p/w185/bryan.jpg',
        },
      ],
      crew: [
        {
          id: 66633,
          name: 'Vince Gilligan',
          job: 'Executive Producer',
        },
      ],
    },
    recommendations: {
      results: [
        {
          id: 60059,
          name: 'Better Call Saul',
          overview: 'Six years before Saul Goodman meets Walter White...',
          first_air_date: '2015-02-08',
          vote_average: 8.7,
          poster_path: 'https://image.tmdb.org/t/p/w342/bcs.jpg',
        },
      ],
    },
    similar: {
      results: [
        {
          id: 1438,
          name: 'The Wire',
          overview: 'Told from the points of view of both the Baltimore homicide...',
          first_air_date: '2002-06-02',
          vote_average: 8.6,
        },
      ],
    },
  });
});

void test('trimPersonDetails projects person metadata and combined movie/TV cast & crew credits', () => {
  const input: PersonDetailsWithAppends<['combined_credits']> = {
    adult: false,
    also_known_as: ['Leo DiCaprio'],
    biography: 'American actor and film producer.',
    birthday: '1974-11-11',
    deathday: undefined,
    gender: 2,
    homepage: 'https://leonardodicaprio.com',
    id: 6193,
    imdb_id: 'nm0000138',
    known_for_department: 'Acting',
    name: 'Leonardo DiCaprio',
    place_of_birth: 'Los Angeles, California, USA',
    popularity: 65.4,
    profile_path: 'https://image.tmdb.org/t/p/w185/leo.jpg',
    combined_credits: {
      id: 6193,
      cast: [
        {
          media_type: 'movie',
          adult: false,
          backdrop_path: 'https://image.tmdb.org/t/p/w780/inception-bd.jpg',
          genre_ids: [28, 878],
          id: 27205,
          original_language: 'en',
          original_title: 'Inception',
          overview: 'Cobb steals secrets through dream-sharing.',
          popularity: 95,
          poster_path: 'https://image.tmdb.org/t/p/w342/inception.jpg',
          release_date: '2010-07-15',
          softcore: false,
          title: 'Inception',
          video: false,
          vote_average: 8.4,
          vote_count: 35_000,
          character: 'Dom Cobb',
          credit_id: 'cast-1',
          order: 0,
        },
        {
          media_type: 'tv',
          adult: false,
          backdrop_path: undefined,
          first_air_date: '1985-09-24',
          genre_ids: [35],
          id: 54,
          name: 'Growing Pains',
          origin_country: ['US'],
          original_language: 'en',
          original_name: 'Growing Pains',
          overview: 'A sitcom about the Seaver family.',
          popularity: 20,
          poster_path: 'https://image.tmdb.org/t/p/w342/gp.jpg',
          softcore: false,
          vote_average: 7.1,
          vote_count: 300,
          character: 'Luke Brower',
          credit_id: 'cast-2',
          episode_count: 23,
          first_credit_air_date: '1991-09-18',
        },
      ],
      crew: [
        {
          media_type: 'movie',
          adult: false,
          backdrop_path: 'https://image.tmdb.org/t/p/w780/wolf-bd.jpg',
          genre_ids: [80, 18],
          id: 106646,
          original_language: 'en',
          original_title: 'The Wolf of Wall Street',
          overview: 'A New York stockbroker refuses to cooperate...',
          popularity: 85,
          poster_path: 'https://image.tmdb.org/t/p/w342/wolf.jpg',
          release_date: '2013-12-25',
          softcore: false,
          title: 'The Wolf of Wall Street',
          video: false,
          vote_average: 8.0,
          vote_count: 23_000,
          credit_id: 'crew-1',
          department: 'Production',
          job: 'Producer',
        },
        {
          media_type: 'tv',
          adult: false,
          backdrop_path: 'https://image.tmdb.org/t/p/w780/doc-bd.jpg',
          first_air_date: '2020-05-01',
          genre_ids: [99],
          id: 99999,
          name: 'Grant',
          origin_country: ['US'],
          original_language: 'en',
          original_name: 'Grant',
          overview: 'A miniseries about Ulysses S. Grant.',
          popularity: 12,
          poster_path: undefined,
          softcore: false,
          vote_average: 7.5,
          vote_count: 50,
          credit_id: 'crew-2',
          department: 'Production',
          episode_count: 3,
          first_credit_air_date: '2020-05-01',
          job: 'Executive Producer',
        },
      ],
    },
  };

  deepStrictEqual(trimPersonDetails(input), {
    id: 6193,
    name: 'Leonardo DiCaprio',
    profile_path: 'https://image.tmdb.org/t/p/w185/leo.jpg',
    birthday: '1974-11-11',
    place_of_birth: 'Los Angeles, California, USA',
    biography: 'American actor and film producer.',
    combined_credits: {
      cast: [
        {
          id: 27205,
          title: 'Inception',
          overview: 'Cobb steals secrets through dream-sharing.',
          release_date: '2010-07-15',
          vote_average: 8.4,
          poster_path: 'https://image.tmdb.org/t/p/w342/inception.jpg',
          media_type: 'movie',
          character: 'Dom Cobb',
          backdrop_path: 'https://image.tmdb.org/t/p/w780/inception-bd.jpg',
        },
        {
          id: 54,
          name: 'Growing Pains',
          overview: 'A sitcom about the Seaver family.',
          first_air_date: '1985-09-24',
          vote_average: 7.1,
          poster_path: 'https://image.tmdb.org/t/p/w342/gp.jpg',
          media_type: 'tv',
          character: 'Luke Brower',
        },
      ],
      crew: [
        {
          id: 106646,
          title: 'The Wolf of Wall Street',
          overview: 'A New York stockbroker refuses to cooperate...',
          release_date: '2013-12-25',
          vote_average: 8.0,
          poster_path: 'https://image.tmdb.org/t/p/w342/wolf.jpg',
          media_type: 'movie',
          job: 'Producer',
        },
        {
          id: 99999,
          name: 'Grant',
          overview: 'A miniseries about Ulysses S. Grant.',
          first_air_date: '2020-05-01',
          vote_average: 7.5,
          media_type: 'tv',
          job: 'Executive Producer',
        },
      ],
    },
  });
});
