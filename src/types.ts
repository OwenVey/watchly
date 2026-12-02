import type { InferOutput } from 'valibot';
import { TrendingMediaTypeSchema, type OptionsSchema } from '@/schemas';

export type Option = InferOutput<typeof OptionsSchema>[number];
export type TrendingMediaType = InferOutput<typeof TrendingMediaTypeSchema>;

/** Discovery routes that the detail pages link into with filters applied. */
export type DiscoveryPath = '/movies' | '/series';
