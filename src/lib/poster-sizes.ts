import type { CardSize } from '@/lib/constants';

// The minimum track widths in CARD_GRID_SIZE_CLASSES, with a 1rem gap and 2rem total padding.
const GRID_MIN_WIDTH_REM: Record<CardSize, number> = { small: 8, medium: 10, large: 13 };
const GRID_GAP_REM = 1;
const GRID_PADDING_REM = 2;
// DiscoveryLayout shows a 20rem sidebar with a 1rem margin at md.
const SIDEBAR_WIDTH_REM = 21;
const SIDEBAR_BREAKPOINT_REM = 48;
const WIDE_VIEWPORT_REM = 160;
const PADDED_LAYOUT_MAX_WIDTH_REM = 72;

function gridSizeRanges(minWidth: number, sidebarWidth: number, from: number, to: number): string[] {
  const ranges: string[] = [];
  const fixedSpace = sidebarWidth + GRID_PADDING_REM - GRID_GAP_REM;
  const trackWithGap = minWidth + GRID_GAP_REM;
  for (let columns = 1; ; columns++) {
    const nextTrackBreakpoint = fixedSpace + (columns + 1) * trackWithGap;
    if (nextTrackBreakpoint > from) {
      const rangeEnd = Math.min(nextTrackBreakpoint, to);
      const width = `calc((100vw - ${fixedSpace}rem) / ${columns} - ${GRID_GAP_REM}rem)`;
      ranges.push(`(width < ${rangeEnd}rem) ${width}`);
    }
    if (nextTrackBreakpoint >= to) break;
  }
  return ranges;
}

export function getGridPosterSizes(cardSize: CardSize, layout: 'full' | 'sidebar' | 'padded' = 'full'): string {
  const minWidth = GRID_MIN_WIDTH_REM[cardSize];
  if (layout === 'padded') {
    const widthWithGap = PADDED_LAYOUT_MAX_WIDTH_REM - GRID_PADDING_REM + GRID_GAP_REM;
    const columns = Math.floor(widthWithGap / (minWidth + GRID_GAP_REM));
    const maxLayoutTrackWidth = `calc(${widthWithGap}rem / ${columns} - ${GRID_GAP_REM}rem)`;
    return [...gridSizeRanges(minWidth, 0, 0, PADDED_LAYOUT_MAX_WIDTH_REM), maxLayoutTrackWidth].join(', ');
  }

  const ranges =
    layout === 'sidebar'
      ? [
          ...gridSizeRanges(minWidth, 0, 0, SIDEBAR_BREAKPOINT_REM),
          ...gridSizeRanges(minWidth, SIDEBAR_WIDTH_REM, SIDEBAR_BREAKPOINT_REM, WIDE_VIEWPORT_REM),
        ]
      : gridSizeRanges(minWidth, 0, 0, WIDE_VIEWPORT_REM);
  // At wider viewports the many columns leave little extra space per track.
  return [...ranges, `${minWidth + GRID_GAP_REM}rem`].join(', ');
}
