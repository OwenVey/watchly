import { Link } from '@tanstack/react-router';
import { UserRoundIcon } from 'lucide-react';
import { useState } from 'react';
import { Card } from '@/components/ui/card';
import type { PersonCardItem } from '@/lib/tmdb-payloads';
import { Route as PersonIdRoute } from '@/routes/(people)/people_/$personId';

interface Props {
  person: PersonCardItem;
  title?: string | null;
  eager?: boolean;
}

export function PersonCard({ person, title, eager = false }: Props) {
  const [isTransitionTarget, setIsTransitionTarget] = useState(false);
  const [failedImageSrc, setFailedImageSrc] = useState<string>();

  return (
    <Card
      hover
      render={
        <Link
          to={PersonIdRoute.to}
          params={{ personId: person.id }}
          preloadDelay={500}
          viewTransition
          onClick={() => {
            setIsTransitionTarget(true);
          }}
          className="flex aspect-2/3 flex-col items-center justify-center overflow-hidden p-2 transition-[scale,border-color,background-color] duration-200 ease-[var(--ease-out)] hover:scale-[1.03] active:scale-[0.98] motion-reduce:transition-colors motion-reduce:hover:scale-100 motion-reduce:active:scale-100"
        >
          {person.profile_path && failedImageSrc !== person.profile_path ? (
            <img
              loading={eager ? undefined : 'lazy'}
              decoding="async"
              width={96}
              height={96}
              className="size-24 shrink-0 rounded-full border object-cover"
              src={person.profile_path}
              alt={`profile for ${person.name}`}
              onError={() => setFailedImageSrc(person.profile_path)}
              style={{
                viewTransitionName: isTransitionTarget ? `person-profile-${person.id}` : 'none',
              }}
            />
          ) : (
            <div className="grid size-24 shrink-0 place-items-center rounded-full border bg-muted">
              <UserRoundIcon className="size-8 text-muted-foreground" />
            </div>
          )}
          <div
            title={person.name}
            className="mt-2 line-clamp-2 w-full min-w-0 text-center leading-snug font-medium wrap-anywhere text-foreground"
          >
            {person.name}
          </div>
          {title && (
            <div
              title={title}
              className="line-clamp-2 w-full min-w-0 text-center text-sm leading-snug wrap-anywhere text-muted-foreground"
            >
              {title}
            </div>
          )}
        </Link>
      }
    />
  );
}
