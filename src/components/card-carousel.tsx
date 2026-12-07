import { Link } from '@tanstack/react-router';
import { ArrowRightIcon } from 'lucide-react';
import { SectionTitle } from '@/components/headings';
import { buttonVariants } from '@/components/ui/button';
import { Carousel, CarouselContent, CarouselNext, CarouselPrevious, useCarousel } from '@/components/ui/carousel';
import { cn } from '@/lib/utils';

// PaddedLayout adds 2rem of padding. Each slide includes a 1rem gutter. Below 48rem the track bleeds into that padding
// (100vw wide). Every breakpoint fits a whole number of slides plus half of the next, so there's always a peek.
export const CAROUSEL_POSTER_SIZES = [
  '(min-width: 66rem) calc((min(100vw, 72rem) - 1rem) / 6.5 - 1rem)',
  '(min-width: 58rem) calc((100vw - 1rem) / 5.5 - 1rem)',
  '(min-width: 50rem) calc((100vw - 1rem) / 4.5 - 1rem)',
  '(min-width: 48rem) calc((100vw - 1rem) / 3.5 - 1rem)',
  '(min-width: 38rem) calc(100vw / 3.5 - 1rem)',
  'calc(100vw / 2.5 - 1rem)',
].join(', ');

/** Width of the fade on a carousel edge that has more slides beyond it. */
const EDGE_FADE = '2rem';

interface Props {
  id?: string;
  title: string;
  children: React.ReactNode;
  link: string;
}

export function CardCarousel({ id, title, children, link }: Props) {
  return (
    <Carousel
      id={id}
      aria-label={title}
      tabIndex={id ? -1 : undefined}
      className={cn('@container', id && 'scroll-mt-[calc(6rem+env(safe-area-inset-top,0px))]')}
      opts={{
        align: 'start',
        slidesToScroll: 'auto',
      }}
    >
      <div className="flex items-end justify-between gap-2">
        <SectionTitle className="min-w-0 wrap-anywhere">{title}</SectionTitle>
        <div className="flex shrink-0 items-center gap-2">
          <Link className={buttonVariants({ variant: 'link', size: 'sm' })} to={link} aria-label={`View all: ${title}`}>
            View all
            <ArrowRightIcon data-icon="inline-end" />
          </Link>
          {/* Touch screens swipe the carousel, so the arrows would only crowd the header. */}
          <CarouselPrevious className="pointer-coarse:hidden" />
          <CarouselNext className="pointer-coarse:hidden" />
        </div>
      </div>
      <CarouselTrack>{children}</CarouselTrack>
    </Carousel>
  );
}

/**
 * Slide track with swipe hints: half of the next slide peeks in, on small screens the track runs to the screen edge,
 * and any edge with more slides beyond it fades out.
 */
function CarouselTrack({ children }: { children: React.ReactNode }) {
  const { canScrollPrev, canScrollNext } = useCarousel();
  const fadeStart = canScrollPrev ? EDGE_FADE : '0px';
  const fadeEnd = canScrollNext ? EDGE_FADE : '0px';
  const maskImage =
    canScrollPrev || canScrollNext
      ? `linear-gradient(to right, transparent, black ${fadeStart}, black calc(100% - ${fadeEnd}), transparent)`
      : undefined;

  return (
    // The negative margin cancels PaddedLayout's padding so slides slide off the screen edge, not the page margin.
    <div className="mt-3 max-md:-mx-4" style={maskImage ? { maskImage } : undefined}>
      {/* Without the track's negative margin, each slide's 1rem gutter lines the first card up with the title; the last
      slide's margin adds the same gutter after it. */}
      {/* --slides is how many slides fit at each width; the extra half is the peek. Keep CAROUSEL_POSTER_SIZES in sync. */}
      <CarouselContent className="-ml-4 [--slides:2.5] *:basis-[calc(100%/var(--slides))] max-md:ml-0 max-md:*:last:mr-4 @xl:[--slides:3.5] @3xl:[--slides:4.5] @4xl:[--slides:5.5] @5xl:[--slides:6.5]">
        {children}
      </CarouselContent>
    </div>
  );
}
