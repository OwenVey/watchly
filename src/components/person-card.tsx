import { Link } from '@tanstack/react-router';
import { UserRoundIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { cardInteractionClass, cardRevealClass } from '@/components/card-interaction';
import type { PersonCardItem } from '@/lib/tmdb-payloads';
import { cn } from '@/lib/utils';
import { Route as PersonIdRoute } from '@/routes/(people)/people_/$personId';

interface Props {
  person: PersonCardItem;
  title?: string | null;
  eager?: boolean;
}

export function PersonCard({ person, title, eager = false }: Props) {
  const portraitRef = useRef<HTMLImageElement>(null);
  const [failedImageSrc, setFailedImageSrc] = useState<string>();
  const profile = person.profile_path;

  return (
    <Link
      to={PersonIdRoute.to}
      params={{ personId: person.id }}
      preloadDelay={500}
      viewTransition={{
        types: () => {
          // The router calls this just before the browser captures the outgoing image.
          portraitRef.current?.style.setProperty('view-transition-name', `person-profile-${person.id}`);
          return [];
        },
      }}
      className={cn(
        'group relative isolate grid aspect-4/5 items-end overflow-hidden rounded-xl border bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        cardInteractionClass,
      )}
    >
      {profile && failedImageSrc !== profile ? (
        <>
          <img
            ref={portraitRef}
            loading={eager ? undefined : 'lazy'}
            decoding="async"
            width={421}
            height={632}
            className="absolute inset-0 size-full object-cover object-[center_25%]"
            src={profile}
            alt=""
            onError={() => setFailedImageSrc(profile)}
          />
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-0 bg-black/30 group-focus-visible:transition-none',
              cardRevealClass,
            )}
          />
        </>
      ) : (
        <div className="absolute inset-0 grid place-items-center bg-muted">
          <UserRoundIcon aria-hidden="true" className="size-8 -translate-y-3 text-muted-foreground" />
        </div>
      )}
      <div className="relative isolate flex min-w-0 flex-col gap-0.5 px-3 pt-4 pb-2.5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-10 bottom-0 -z-10 bg-[linear-gradient(to_bottom,transparent,rgb(0_0_0/0.03)_10px,rgb(0_0_0/0.13)_24px,rgb(0_0_0/0.34)_40px,rgb(0_0_0/0.58)_56px,rgb(0_0_0/0.74)_76px,rgb(0_0_0/0.78))]"
        />
        <div title={person.name} className="line-clamp-2 text-base leading-snug font-semibold wrap-anywhere text-white">
          {person.name}
        </div>
        {title && (
          <div title={title} className="line-clamp-2 text-sm leading-snug wrap-anywhere text-white/85">
            {title}
          </div>
        )}
      </div>
    </Link>
  );
}
