import type { CardSize } from '@/lib/constants';

// Cover the first column changes, then use a representative width for the denser grid.
export const GRID_POSTER_SIZES: Record<CardSize, string> = {
  small: '(width < 19rem) calc(100vw - 2rem), (width < 28rem) calc((100vw - 3rem) / 2), 160px',
  medium:
    '(width < 23rem) calc(100vw - 2rem), (width < 34rem) calc((100vw - 3rem) / 2), (width < 45rem) calc((100vw - 4rem) / 3), 185px',
  large: '(width < 29rem) calc(100vw - 2rem), (width < 43rem) calc((100vw - 3rem) / 2), 240px',
};

// At md, DiscoveryLayout reserves 21rem for the sidebar and its margin.
export const DISCOVERY_POSTER_SIZES: Record<CardSize, string> = {
  small: `(48rem <= width < 49rem) calc((100vw - 24rem) / 2), ${GRID_POSTER_SIZES.small}`,
  medium: `(48rem <= width < 55rem) calc((100vw - 24rem) / 2), (55rem <= width < 66rem) calc((100vw - 25rem) / 3), ${GRID_POSTER_SIZES.medium}`,
  large: `(48rem <= width < 50rem) calc(100vw - 23rem), (50rem <= width < 64rem) calc((100vw - 24rem) / 2), ${GRID_POSTER_SIZES.large}`,
};
