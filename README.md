# Watchly

Watchly is a React 19 + TypeScript app for exploring movies, TV series, people, and collections using TMDB data, with supplemental ratings pulled from OMDb.

The app centers on filter-heavy discovery flows, infinite lists, detailed title and person pages, and fast client-side navigation powered by TanStack Router and React Query.

## Features

- Movie discovery with a dedicated sidebar for release date, rating, vote count, runtime, sort order, genres, release types, keywords, studios, original language, watch providers, and adult-content filtering.
- Series discovery with a dedicated sidebar for first air date, rating, vote count, sort order, genres, status, TV show types, keywords, studios, networks, original language, watch providers, and adult-content filtering.
- Global search across movies, TV series, and people, with merged results sorted by popularity.
- Popular people browser with infinite scrolling.
- Movie detail pages with cast, crew, recommendations, similar titles, release dates, keywords, studios, runtime, and collection links when present.
- Series detail pages with cast, crew, recommendations, similar titles, content ratings, external IDs, and season/episode exploration.
- Person pages with biography, deduplicated cast appearances, and crew credits.
- Collection pages with collection metadata and sorted movie entries.
- Light, dark, and system theme support persisted in local storage.
- Responsive navigation with desktop tabs and a mobile accordion menu.

## Tech Stack

- React 19
- TypeScript in strict mode
- Vite 8 for dev and bundling
- `tsgo` for type-checking during builds
- TanStack React Router with generated route tree
- TanStack React Query for data loading and caching
- `@better-fetch/fetch` with Valibot schemas for API validation
- Tailwind CSS v4 with Base UI-based primitives in `src/components/ui`
- `lucide-react` icons

## Architecture

- Routes live in `src/routes` and generate `src/routeTree.gen.ts`.
- The root route redirects `/` to `/movies`.
- Search and discovery data access is centralized in `src/query-options.ts`.
- TanStack server functions live in `src/lib/api.functions.ts`, and the server-only TMDB and OMDb clients live in `src/lib/api.server.ts`.
- API response validation lives in `src/schemas.ts`.
- Default discovery state and lookup maps live in `src/lib/constants.ts`.
- Shared presentational primitives live in `src/components/ui`.

## Data Fetching

- Discovery and people pages use `infiniteQueryOptions()`.
- Detail pages use `queryOptions()`.
- Several infinite queries fetch three pages at a time and deduplicate results by ID before rendering.
- Router and query defaults treat fetched data as fresh with `staleTime: Number.POSITIVE_INFINITY`.
- Card links use intent-based preloading with `preloadDelay={500}`.

## Getting Started

### Prerequisites

- Node.js `24` or newer

### Install

Install Bun for dependencies and a supported Node.js release for the Cloudflare CLI.

```bash
bun install
```

### Start the development server

Create an ignored `.env.local` with the secret bindings declared in `cloudflare.config.ts`:

```bash
TMDB_API_KEY=your-tmdb-api-key
OMDB_API_KEY=your-omdb-api-key
```

The Cloudflare Vite plugin loads these secrets into the local Worker. Then run:

```bash
bun run dev
```

The app runs at `http://localhost:5173` by default.

## Scripts

- `bun run dev` starts the Vite development server.
- `bun run build` generates Worker types, type-checks the app, and creates Cloudflare Build Output.
- `bun run cf:types` regenerates Worker binding and runtime types from `cloudflare.config.ts` (also runs on install via `prepare` and before `typecheck`).
- `bun run typecheck` regenerates Worker types and runs `tsc --noEmit`.
- `bun run preview` serves the production build locally.
- `bun run lint` runs `oxlint`.
- `bun run lint:fix` runs `oxlint --fix`.
- `bun run format` runs `oxfmt`.
- `bun run knip` checks for unused files and exports.

## Development Notes

- Keep route files under `src/routes`; the TanStack router plugin regenerates the route tree.
- Update `src/query-options.ts` when adding new fetching flows.
- Validate any new or changed external API payloads in `src/schemas.ts`.
- Use helpers from `src/lib/utils.ts` and shared constants from `src/lib/constants.ts`.
- Theme preference is stored under the `watchly-ui-theme` local storage key.
- The root layout mounts TanStack Query and Router devtools panels.

## Cloudflare Workers Builds

When switching the Worker to this configuration, use these commands in Cloudflare:

| Setting                                         | Command                  |
| ----------------------------------------------- | ------------------------ |
| Build command                                   | `bun run typecheck`      |
| Deploy command                                  | `bun run deploy`         |
| Preview command, if Worker Previews are enabled | `bun run deploy:preview` |

Each deploy command builds with the appropriate Cloudflare configuration. Set `TMDB_API_KEY` and `OMDB_API_KEY` as runtime secrets in **Production** and, if using branch previews, in **Previews Base**. The build itself can run without API credentials. Use separate credentials for Previews if available.

Public HTML uses [Workers Cache](https://developers.cloudflare.com/workers/cache/). To verify it without changing production traffic, run `bun x cf workers versions create --preview-alias workers-cache-check` and send two identical GET requests to `/search` on the version preview URL. Expect `CF-Cache-Status: MISS` followed by `HIT`. Server functions, redirects, and error responses send `Cache-Control: no-store`.

## API and Security Notes

- TMDB is the primary data source for movies, TV, people, providers, and collections.
- OMDb is used for supplemental IMDb and Rotten Tomatoes ratings when an IMDb ID is available.
- Server code reads API credentials through typed Cloudflare bindings.
- The app has no authentication, no user accounts, and no user-generated content.

## License

No license file is currently defined in this repository.
