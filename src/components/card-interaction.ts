// The card's edge is a single inset ring on ::after (the card has no CSS border). It is 1px at
// rest and 2px on hover or keyboard focus. One shape with the card's own radius means the edge
// can't split at the corners, which is what happens when a border and a ring are stacked. The
// ring is a box-shadow, so the card never changes size or moves; only the ring animates, which
// avoids the pixel snapping and blur that a scale animation causes on Windows.
export const cardInteractionClass =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-inset after:ring-border after:transition-[box-shadow] after:duration-200 after:ease-[var(--ease-out)] hover:after:ring-2 hover:after:ring-foreground/50 focus-visible:after:ring-2 focus-visible:after:ring-foreground/50';

export const cardRevealClass =
  'opacity-0 transition-opacity duration-200 ease-[var(--ease-out)] group-hover:opacity-100 group-focus-visible:opacity-100';
