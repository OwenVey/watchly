import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { useToggle } from '@uidotdev/usehooks';
import { UserRoundIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DetailBackdrop, DetailHeader } from '@/components/detail-page';
import { MovieCard } from '@/components/movie-card';
import { PaddedLayout } from '@/components/padded-layout';
import { SeriesCard } from '@/components/series-card';
import { ShowMoreButton } from '@/components/show-more-button';
import { routeCacheHeaders } from '@/lib/cache';
import { CARD_GRID_SIZE_CLASSES } from '@/lib/constants';
import { differenceInCalendarYears, formatNumericCalendarDate, getTodayCalendarDate } from '@/lib/date';
import { pageHead } from '@/lib/head';
import { groupPersonCredits } from '@/lib/person-credits';
import { cn } from '@/lib/utils';
import { personIdQueryOptions } from '@/query-options';
import { personIdParams } from '@/schemas';

export const Route = createFileRoute('/(people)/people_/$personId')({
  params: personIdParams,
  loader: async ({ context, params }) => {
    const person = await context.queryClient.query(personIdQueryOptions(params.personId));
    return { today: getTodayCalendarDate(), name: person.name, biography: person.biography };
  },
  headers: routeCacheHeaders('entityDetails'),
  head: ({ loaderData }) => pageHead(loaderData?.name, loaderData?.biography),
  component: Person,
});

const BACKDROP_ROTATION_MS = 5000;
const BACKDROP_FADE_MS = 1000;

function PersonBackdrop({ backdrops }: { backdrops: string[] }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [fade, setFade] = useState(true);

  useEffect(() => {
    if (backdrops.length <= 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let fadeTimeout: ReturnType<typeof setTimeout> | undefined;

    const interval = setInterval(() => {
      if (document.hidden) return;
      setFade(false);
      fadeTimeout = setTimeout(() => {
        setCurrentIndex((prevIndex) => (prevIndex + 1) % backdrops.length);
        setFade(true);
      }, BACKDROP_FADE_MS);
    }, BACKDROP_ROTATION_MS);

    return () => {
      clearInterval(interval);
      if (fadeTimeout !== undefined) {
        clearTimeout(fadeTimeout);
      }
    };
  }, [backdrops.length]);

  const currentBackdrop = backdrops[currentIndex];
  if (!currentBackdrop) return null;

  return (
    <DetailBackdrop
      src={currentBackdrop}
      alt="cast backdrop"
      className={cn('transition-opacity duration-1000', !fade && 'opacity-0')}
    />
  );
}

function Person() {
  const { personId } = Route.useParams();
  const { today } = Route.useLoaderData();
  const { data: person } = useSuspenseQuery(personIdQueryOptions(personId));

  const [showEntireBio, toggleShowEntireBio] = useToggle(false);

  const cast = groupPersonCredits(person.combined_credits.cast, (credit) => credit.character);
  const crew = groupPersonCredits(person.combined_credits.crew, (credit) => credit.job);

  const backdrops = cast.map(([, { credit }]) => credit.backdrop_path).filter((path): path is string => Boolean(path));

  const age = person.birthday ? differenceInCalendarYears(person.birthday, today) : undefined;
  const isLongBio = Boolean(person.biography && (person.biography.length > 360 || person.biography.includes('\n\n')));

  return (
    <PaddedLayout>
      <PersonBackdrop key={person.id} backdrops={backdrops} />

      <DetailHeader
        poster={person.profile_path}
        posterAlt={`profile for ${person.name}`}
        fallbackIcon={UserRoundIcon}
        transitionName={`person-profile-${person.id}`}
        className="max-w-xl"
      >
        <h1 className="max-w-full text-center text-3xl leading-tight font-bold wrap-anywhere text-foreground md:text-left">
          {person.name}
        </h1>
        {person.birthday && (
          <div className="text-center text-muted-foreground tabular-nums md:text-left">
            Born {formatNumericCalendarDate(person.birthday)}
            {age !== undefined && age >= 0 && ` (${age} ${age === 1 ? 'year' : 'years'} old)`}
          </div>
        )}
        {person.place_of_birth && (
          <div className="text-center text-muted-foreground md:text-left">{person.place_of_birth}</div>
        )}

        {person.biography && (
          <div className="w-full">
            <p className={cn('mt-4 text-sm text-muted-foreground', isLongBio && !showEntireBio && 'line-clamp-8')}>
              {person.biography}
            </p>
            {isLongBio && (
              <ShowMoreButton onClick={() => toggleShowEntireBio()} className="mt-1" showAll={showEntireBio} />
            )}
          </div>
        )}
      </DetailHeader>

      {cast.length > 0 && (
        <div className="mt-12">
          <h2 className="text-2xl font-semibold text-foreground">Appearances</h2>
          <ul className={cn('mt-2 grid auto-rows-min gap-4', CARD_GRID_SIZE_CLASSES.medium)}>
            {cast.map(([mediaKey, { credit, roles: characters }]) => (
              <li key={mediaKey} className="min-w-0">
                {credit.media_type === 'movie' && <MovieCard movie={credit} showBadge />}
                {credit.media_type === 'tv' && <SeriesCard series={credit} showBadge />}
                {characters.length > 0 && (
                  <div
                    title={`as ${characters.join(' / ')}`}
                    className="mt-1 line-clamp-1 text-center text-xs font-medium text-muted-foreground"
                  >
                    as {characters.join(' / ')}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {crew.length > 0 && (
        <div>
          <h2 className="mt-12 text-2xl font-semibold text-foreground">Crew</h2>
          <ul className={cn('mt-2 grid auto-rows-min gap-4', CARD_GRID_SIZE_CLASSES.medium)}>
            {crew.map(([mediaKey, { credit, roles: jobs }]) => (
              <li key={mediaKey} className="min-w-0">
                {credit.media_type === 'movie' && <MovieCard movie={credit} showBadge />}
                {credit.media_type === 'tv' && <SeriesCard series={credit} showBadge />}
                {jobs.length > 0 && (
                  <div
                    title={jobs.join(' / ')}
                    className="mt-1 line-clamp-1 text-center text-xs font-medium text-muted-foreground"
                  >
                    {jobs.join(' / ')}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </PaddedLayout>
  );
}
