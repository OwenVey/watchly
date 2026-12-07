import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { CakeIcon, CalendarRangeIcon, ClapperboardIcon, SearchIcon, UserRoundIcon } from 'lucide-react';
import { useState } from 'react';
import {
  DetailBackdrop,
  DetailFacts,
  DetailHeader,
  DetailMeta,
  DetailMetaItem,
  DetailOverview,
  DetailTitle,
} from '@/components/detail-page';
import { SectionTitle } from '@/components/headings';
import { MovieCard } from '@/components/movie-card';
import { PaddedLayout } from '@/components/padded-layout';
import { SeriesCard } from '@/components/series-card';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import type { getPersonDetails } from '@/lib/api.functions';
import { routeCacheHeaders } from '@/lib/cache';
import { CARD_GRID_SIZE_CLASSES } from '@/lib/constants';
import {
  differenceInCalendarYears,
  formatCalendarDate,
  formatCalendarYear,
  formatYearRange,
  getTodayCalendarDate,
  parseCalendarYear,
} from '@/lib/date';
import { buildExternalLinks } from '@/lib/external-links';
import { entityOg, pageHead } from '@/lib/head';
import { getActiveYears, groupPersonCredits, rankPersonCredits } from '@/lib/person-credits';
import { cn } from '@/lib/utils';
import { personIdQueryOptions } from '@/query-options';
import { personIdParams } from '@/schemas';

export const Route = createFileRoute('/(people)/people_/$personId')({
  params: personIdParams,
  ssr: 'data-only',
  loader: async ({ context, params }) => {
    const person = await context.queryClient.query(personIdQueryOptions(params.personId));
    return {
      today: getTodayCalendarDate(),
      name: person.name,
      biography: person.biography,
      profile: person.profile_path,
    };
  },
  headers: routeCacheHeaders('entityDetails'),
  head: ({ loaderData }) => pageHead(loaderData?.name, loaderData?.biography, entityOg('person', loaderData?.profile)),
  component: Person,
});

type PersonCombinedCredits = Awaited<ReturnType<typeof getPersonDetails>>['combined_credits'];
type PersonCredit = PersonCombinedCredits['cast'][number] | PersonCombinedCredits['crew'][number];
type CreditGroups = ReturnType<typeof groupPersonCredits<PersonCredit>>;

const KNOWN_FOR_COUNT = 4;
const ACTING_DEPARTMENT = 'Acting';

function PortraitGallery({
  images,
  name,
  selectedImage,
  onSelect,
}: {
  images: string[];
  name: string;
  selectedImage: string | undefined;
  onSelect: (image: string) => void;
}) {
  return (
    <ul className="grid grid-cols-5 gap-1.5" aria-label={`Photos of ${name}`}>
      {images.map((image, index) => {
        const isSelected = image === selectedImage;
        return (
          <li key={image}>
            <button
              type="button"
              aria-label={`Show photo ${index + 1} of ${images.length}`}
              aria-pressed={isSelected}
              onClick={() => onSelect(image)}
              className={cn(
                'block w-full overflow-hidden rounded-md ring-offset-2 ring-offset-background transition-[opacity,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-ring',
                isSelected ? 'ring-2 ring-foreground/70' : 'opacity-55 hover:opacity-100',
              )}
            >
              <img
                loading="lazy"
                decoding="async"
                width={40}
                height={60}
                className="aspect-2/3 w-full object-cover"
                src={image}
                alt=""
              />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

const KNOWN_FOR_POSTER_SIZES =
  '(min-width: 64rem) min(6.4375rem, calc((100vw - 42.25rem) / 4)), min(6.4375rem, calc((100vw - 4.25rem) / 4))';

function CreditCard({
  credit,
  showBadge = false,
  sizes,
}: {
  credit: PersonCredit;
  showBadge?: boolean;
  sizes?: string;
}) {
  return credit.media_type === 'movie' ? (
    <MovieCard movie={credit} showName={!showBadge} showBadge={showBadge} sizes={sizes} />
  ) : (
    <SeriesCard series={credit} showName={!showBadge} showBadge={showBadge} sizes={sizes} />
  );
}

function Person() {
  const { personId } = Route.useParams();
  const { today } = Route.useLoaderData();
  const { data: person } = useSuspenseQuery(personIdQueryOptions(personId));
  const [selectedImage, setSelectedImage] = useState<string>();

  const cast = groupPersonCredits(person.combined_credits.cast, (credit) => credit.character);
  const crew = groupPersonCredits(person.combined_credits.crew, (credit) => credit.job);

  const isActor = (person.known_for_department ?? ACTING_DEPARTMENT) === ACTING_DEPARTMENT;
  const rankedCast = rankPersonCredits(cast);
  const rankedCrew = rankPersonCredits(crew);
  const knownForPool = isActor || rankedCrew.length === 0 ? rankedCast : rankedCrew;
  const knownFor = knownForPool.slice(0, KNOWN_FOR_COUNT);
  const backdrop = [...knownForPool, ...rankedCast, ...rankedCrew].find(
    (credit) => credit.backdrop_path,
  )?.backdrop_path;

  const images = [
    ...new Set([person.profile_path, ...person.profile_images].filter((src): src is string => Boolean(src))),
  ];
  const portrait = selectedImage && images.includes(selectedImage) ? selectedImage : images[0];

  const creditCount = new Set([...cast, ...crew].map(([mediaKey]) => mediaKey)).size;
  const currentYear = parseCalendarYear(today);
  const activeYears = getActiveYears([...rankedCast, ...rankedCrew]);

  const ageAtDeath =
    person.birthday && person.deathday ? differenceInCalendarYears(person.birthday, person.deathday) : undefined;
  const age = person.birthday && !person.deathday ? differenceInCalendarYears(person.birthday, today) : undefined;
  const lifespan =
    person.birthday && person.deathday
      ? `${formatCalendarYear(person.birthday)}–${formatCalendarYear(person.deathday)}`
      : undefined;

  const facts = [
    { label: 'Born', value: person.birthday && formatCalendarDate(person.birthday) },
    { label: 'Died', value: person.deathday && formatCalendarDate(person.deathday) },
    { label: 'Birthplace', value: person.place_of_birth },
    {
      label: 'Credits',
      value:
        (cast.length > 0 || crew.length > 0) &&
        [cast.length > 0 && `${cast.length} acting`, crew.length > 0 && `${crew.length} crew`]
          .filter(Boolean)
          .join(' · '),
    },
    {
      label: 'Also Known As',
      value: person.also_known_as.length > 0 && (
        <ul>
          {person.also_known_as.map((alias) => (
            <li key={alias}>{alias}</li>
          ))}
        </ul>
      ),
    },
  ];

  return (
    <PaddedLayout>
      {backdrop && <DetailBackdrop key={person.id} src={backdrop} alt="" />}

      <div className="grid grid-cols-1 gap-y-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-10">
        <DetailHeader
          poster={portrait}
          posterAlt={`profile for ${person.name}`}
          fallbackIcon={UserRoundIcon}
          transitionName={`person-profile-${person.id}`}
          posterAccessory={
            images.length > 1 && (
              <PortraitGallery
                images={images}
                name={person.name}
                selectedImage={portrait}
                onSelect={setSelectedImage}
              />
            )
          }
        >
          <DetailTitle title={person.name} />
          <DetailMeta>
            {lifespan && (
              <DetailMetaItem icon={CakeIcon}>
                {lifespan}
                {ageAtDeath !== undefined && ageAtDeath >= 0 && ` · aged ${ageAtDeath}`}
              </DetailMetaItem>
            )}
            {age !== undefined && age >= 0 && <DetailMetaItem icon={CakeIcon}>Age {age}</DetailMetaItem>}
            {creditCount > 0 && (
              <DetailMetaItem icon={ClapperboardIcon}>
                {creditCount} {creditCount === 1 ? 'credit' : 'credits'}
              </DetailMetaItem>
            )}
            {activeYears && (
              <DetailMetaItem icon={CalendarRangeIcon} tooltip="Years active, first to most recent credit">
                {formatYearRange(
                  activeYears.first,
                  currentYear !== undefined && activeYears.last >= currentYear ? undefined : activeYears.last,
                )}
              </DetailMetaItem>
            )}
          </DetailMeta>

          {person.biography && <DetailOverview>{person.biography}</DetailOverview>}

          {knownFor.length > 0 && (
            <section className="mt-6 w-full max-w-md">
              <h2 className="text-center text-sm font-semibold text-foreground md:text-left">Known For</h2>
              <ul className="mt-2 grid grid-cols-4 gap-3">
                {knownFor.map((credit) => (
                  <li key={`${credit.media_type}-${credit.id}`} className="min-w-0">
                    <CreditCard credit={credit} sizes={KNOWN_FOR_POSTER_SIZES} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </DetailHeader>

        <aside aria-label="Person details" className="flex min-w-0 flex-col gap-2">
          <DetailFacts facts={facts} links={buildExternalLinks(person.external_ids, 'name', person.homepage)} />
        </aside>
      </div>

      {(cast.length > 0 || crew.length > 0) && <Filmography key={`filmography-${person.id}`} cast={cast} crew={crew} />}
    </PaddedLayout>
  );
}

function Filmography({ cast, crew }: { cast: CreditGroups; crew: CreditGroups }) {
  const [query, setQuery] = useState('');
  const titleQuery = query.trim().toLowerCase();

  const matchesTitle = ([, { credit }]: CreditGroups[number]) =>
    (credit.media_type === 'movie' ? credit.title : credit.name).toLowerCase().includes(titleQuery);

  const appearances = cast.filter(matchesTitle);
  const crewCredits = crew.filter(matchesTitle);
  const resultCount = appearances.length + crewCredits.length;

  return (
    <section className="mt-12 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle>Filmography</SectionTitle>
        <InputGroup className="w-full sm:w-64">
          <InputGroupAddon>
            <SearchIcon aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            aria-label="Filter filmography by title"
            placeholder="Filter by title"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </InputGroup>
      </div>
      <output className={resultCount === 0 ? 'text-sm text-muted-foreground' : 'sr-only'}>
        {resultCount === 0
          ? 'No credits match that title.'
          : titleQuery && `${resultCount} matching ${resultCount === 1 ? 'credit' : 'credits'}`}
      </output>
      <FilmographyGroup title="Appearances" credits={appearances} rolePrefix="as " />
      <FilmographyGroup title="Crew" credits={crewCredits} />
    </section>
  );
}

function FilmographyGroup({
  title,
  credits,
  rolePrefix = '',
}: {
  title: string;
  credits: CreditGroups;
  rolePrefix?: string;
}) {
  if (credits.length === 0) return null;

  return (
    <div>
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      <ul className={cn('mt-2 grid auto-rows-min gap-4', CARD_GRID_SIZE_CLASSES.medium)}>
        {credits.map(([mediaKey, { credit, roles }]) => {
          const role = roles.length > 0 ? `${rolePrefix}${roles.join(' / ')}` : undefined;

          return (
            <li key={mediaKey} className="min-w-0">
              <CreditCard credit={credit} showBadge />
              {role && (
                <div title={role} className="mt-1 line-clamp-1 text-center text-xs font-medium text-muted-foreground">
                  {role}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
