import { Link } from '@tanstack/react-router';
import { CircleArrowRightIcon } from 'lucide-react';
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
        <Link className="group -m-1 flex min-w-0 items-center gap-1.5 rounded-md p-1" to={link}>
          <h2 className="truncate text-2xl leading-tight font-semibold text-foreground">{title}</h2>
          <CircleArrowRightIcon className="size-6 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" />
        </Link>
        <div className="flex shrink-0 gap-2">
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
