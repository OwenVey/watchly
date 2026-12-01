import * as v from 'valibot';

export const SearchQuerySchema = v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(200));

export const SearchParamsSchema = v.object({
  query: v.fallback(SearchQuerySchema, ''),
});

export const normalizeSearchQuery = (value: unknown): string => {
  const result = v.safeParse(SearchQuerySchema, value);
  return result.success ? result.output : '';
};
