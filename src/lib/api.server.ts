import { createFetch, createSchema } from '@better-fetch/fetch';
import { TMDB, type TMDBOptions } from '@lorenzopant/tmdb';
import { env } from 'cloudflare:workers';
import * as v from 'valibot';

const createTmdbApi = (apiKey: string): TMDB =>
  new TMDB(apiKey, {
    // The SDK's in-flight fetches belong to the request that started them.
    deduplication: false,
    region: 'US',
    timezone: (Intl.DateTimeFormat().resolvedOptions().timeZone as TMDBOptions['timezone']) ?? 'America/Chicago',
    images: {
      autocomplete_paths: true,
      auto_include_image_language: true,
      image_language_priority: {
        // 1. textless posters first  2. English  3. any remaining
        backdrops: ['null', 'en', '*'],
        logos: ['null', 'en', '*'],
        posters: ['null', 'en', '*'],
        profiles: ['null', 'en', '*'],
        stills: ['null', 'en', '*'],
      },
      default_image_sizes: {
        backdrops: 'w780',
        logos: 'w92',
        posters: 'w342',
        profiles: 'w185',
        still: 'w300',
      },
    },
  });

let tmdb: { apiKey: string; client: TMDB } | undefined;

export const getTmdbApi = (): TMDB => {
  const apiKey = env.TMDB_API_KEY;
  if (!tmdb || tmdb.apiKey !== apiKey) {
    tmdb = { apiKey, client: createTmdbApi(apiKey) };
  }
  return tmdb.client;
};

const omdbSchema = createSchema(
  {
    '/': {
      output: v.union([
        v.object({
          Ratings: v.array(
            v.object({
              Source: v.string(),
              Value: v.string(),
            }),
          ),
          Response: v.literal('True'),
          imdbRating: v.string(),
          imdbVotes: v.string(),
        }),
        v.object({
          Error: v.string(),
          Response: v.literal('False'),
        }),
      ]),
      query: v.object({
        apikey: v.optional(v.string()),
        i: v.string(),
      }),
    },
  },
  { strict: true },
);

const OMDB_TIMEOUT_MS = 2500;

const createOmdbApi = (apiKey: string) =>
  createFetch({
    baseURL: 'https://www.omdbapi.com',
    query: { apikey: apiKey },
    throw: true,
    schema: omdbSchema,
    // Detail-page SSR waits on OMDb, so cap how long a slow response can hold up the page.
    timeout: OMDB_TIMEOUT_MS,
  });

let omdb: { apiKey: string; client: ReturnType<typeof createOmdbApi> } | undefined;

export const getOmdbApi = () => {
  const apiKey = env.OMDB_API_KEY;
  if (!apiKey) {
    return null;
  }

  if (omdb?.apiKey !== apiKey) {
    omdb = { apiKey, client: createOmdbApi(apiKey) };
  }
  return omdb.client;
};
