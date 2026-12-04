import { Link } from '@tanstack/react-router';
import { ArrowRightIcon } from 'lucide-react';
import { SectionTitle } from '@/components/headings';
import { buttonVariants } from '@/components/ui/button';
import { Carousel, CarouselContent, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { cn } from '@/lib/utils';

// PaddedLayout adds 2rem of padding. Each slide includes a 1rem gutter.
export const DETAIL_CAROUSEL_POSTER_SIZES = [
  '(min-width: 66rem) calc((min(100vw, 72rem) - 1rem) / 6 - 1rem)',
  '(min-width: 58rem) calc((100vw - 1rem) / 5 - 1rem)',
  '(min-width: 50rem) calc((100vw - 1rem) / 4 - 1rem)',
  '(min-width: 38rem) calc((100vw - 1rem) / 3 - 1rem)',
  '(min-width: 26rem) calc((100vw - 1rem) / 2 - 1rem)',
  'calc(100vw - 2rem)',
].join(', ');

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
          <CarouselPrevious />
          <CarouselNext />
        </div>
      </div>
      <CarouselContent className="mt-3 -ml-4 *:basis-1/1 @sm:*:basis-1/2 @xl:*:basis-1/3 @3xl:*:basis-1/4 @4xl:*:basis-1/5 @5xl:*:basis-1/6">
        {children}
      </CarouselContent>
    </Carousel>
  );
}
