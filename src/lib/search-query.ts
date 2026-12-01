import * as v from 'valibot';

export const SEARCH_QUERY_MAX_LENGTH = 200;

export const SearchQuerySchema = v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(SEARCH_QUERY_MAX_LENGTH));

export const SearchParamsSchema = v.object({
  query: v.fallback(SearchQuerySchema, ''),
});

export const normalizeSearchQuery = (value: unknown): string => {
  const result = v.safeParse(SearchQuerySchema, value);
  return result.success ? result.output : '';
};

const TRAILING_SLASHES = /\/+$/;

export const isSearchPathname = (pathname: string): boolean => pathname.replace(TRAILING_SLASHES, '') === '/search';
