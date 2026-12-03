// will-change keeps each card on its own compositor layer at rest. Without it, Chromium on
// Windows promotes the card to a GPU layer only while the scale animates and drops it
// afterwards. The image and text are drawn by a different path each time, so they snap
// by a pixel at the start and end of every hover.
export const cardInteractionClass =
  'will-change-transform transition-[scale,border-color] duration-200 ease-[var(--ease-out)] hover:scale-[1.03] hover:border-accent active:scale-[0.98] motion-reduce:transition-colors motion-reduce:hover:scale-100 motion-reduce:active:scale-100 after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-inset after:ring-white/10';

export const cardRevealClass =
  'opacity-0 transition-opacity duration-200 ease-[var(--ease-out)] group-hover:opacity-100 group-focus-visible:opacity-100';
