import { Accordion } from '@base-ui/react/accordion';
import { Link, useLocation, useNavigate, useRouter } from '@tanstack/react-router';
import { FilmIcon, MenuIcon, SearchIcon, TrendingUpIcon, TvIcon, UsersIcon, XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { WatchlyLogo } from '@/components/logos/watchly-logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { DEFAULT_MOVIE_SEARCH, DEFAULT_SERIES_SEARCH } from '@/lib/constants';
import { isSearchPathname, normalizeSearchQuery, SEARCH_QUERY_MAX_LENGTH } from '@/lib/search-query';

const SEARCH_DEBOUNCE_MS = 300;

const LINKS = [
  {
    icon: FilmIcon,
    label: 'Movies',
    to: '/movies',
    search: DEFAULT_MOVIE_SEARCH,
  },
  {
    icon: TvIcon,
    label: 'Series',
    to: '/series',
    search: DEFAULT_SERIES_SEARCH,
  },
  {
    icon: UsersIcon,
    label: 'People',
    to: '/people',
  },
  {
    icon: TrendingUpIcon,
    label: 'Trending',
    to: '/trending',
  },
];

type SearchDraft = {
  /** Location the draft was last reconciled with. */
  location: unknown;
  /** History key of the in-flight navigation started by this input, if any. */
  sentLocationKey: string | null;
  /** Query this input last sent to the URL, so its own navigation does not reset the draft. */
  sentQuery: string | null;
  value: string;
};

export function Navbar() {
  const navigate = useNavigate();
  const router = useRouter();
  const location = useLocation();
  const isSearchPage = isSearchPathname(location.pathname);
  const query = isSearchPage ? normalizeSearchQuery(location.search.query) : '';
  const [draft, setDraft] = useState<SearchDraft>({
    location,
    sentLocationKey: null,
    sentQuery: null,
    value: query,
  });

  // Keep the typed text when the location change is this input's own navigation;
  // any other change (back/forward, links, direct URLs) resets the draft to the URL.
  const isOwnNavigation = isSearchPage && draft.sentQuery === query;
  const draftValue = draft.location === location || isOwnNavigation ? draft.value : query;
  const draftQuery = normalizeSearchQuery(draftValue);

  if (draft.location !== location) {
    setDraft({ location, sentLocationKey: null, sentQuery: null, value: draftValue });
  }

  useEffect(() => {
    if (draft.location !== location || draftQuery === query || draftQuery === draft.sentQuery) {
      return;
    }

    const expectedHistoryKey = draft.sentLocationKey ?? location.state.__TSR_key;
    const timeout = setTimeout(() => {
      if (router.history.location.state.__TSR_key !== expectedHistoryKey) {
        return;
      }

      void navigate({
        replace: isSearchPage || draft.sentLocationKey !== null,
        search: { query: draftQuery },
        to: '/search',
      });
      const sentLocationKey = router.history.location.state.__TSR_key ?? null;
      setDraft((current) => ({ ...current, sentLocationKey, sentQuery: draftQuery }));
    }, SEARCH_DEBOUNCE_MS);

    // Cancel as soon as history changes, even while the next route is loading.
    const unsubscribe = router.history.subscribe(() => clearTimeout(timeout));

    return () => {
      clearTimeout(timeout);
      unsubscribe();
    };
  }, [
    draft.location,
    draft.sentLocationKey,
    draft.sentQuery,
    draftQuery,
    isSearchPage,
    location,
    navigate,
    query,
    router,
  ]);

  return (
    <Accordion.Root className="group sticky top-0 z-10 p-4 pb-0">
      <Accordion.Item>
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-background from-[1rem]" />
        <Card className="px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Link
                to="/"
                className="-m-1 flex items-center gap-2 rounded-lg p-1 text-lg font-semibold text-foreground"
              >
                <WatchlyLogo className="size-8 text-primary" />
                Watchly
              </Link>

              <div className="ml-8 hidden items-center gap-2 text-sm md:flex">
                {LINKS.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    search={link.search}
                    className="flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-all"
                    inactiveProps={{
                      className: 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    }}
                    activeProps={{ className: 'bg-primary text-white' }}
                    activeOptions={{
                      includeSearch: false,
                    }}
                  >
                    <link.icon className="size-5" />
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="flex flex-1 justify-center gap-2 md:justify-end">
              <InputGroup className="mr-6 ml-8 max-w-96 md:mr-0 md:ml-2 md:max-w-52">
                <InputGroupInput
                  value={draftValue}
                  maxLength={SEARCH_QUERY_MAX_LENGTH}
                  onChange={(event) => {
                    const { value } = event.target;
                    setDraft((current) => ({ ...current, value }));
                  }}
                  aria-label="Search"
                  id="inline-start-input"
                  placeholder="Search..."
                />
                <InputGroupAddon align="inline-start">
                  <SearchIcon className="text-muted-foreground" />
                </InputGroupAddon>
              </InputGroup>

              <div className="hidden md:block">
                <ThemeToggle />
              </div>
            </div>

            <Accordion.Header className="md:hidden">
              <Accordion.Trigger
                render={
                  <Button variant="ghost" size="icon" className="group text-muted-foreground hover:text-foreground">
                    <XIcon className="hidden size-6 group-data-panel-open:block" />
                    <MenuIcon className="block size-6 group-data-panel-open:hidden" />
                  </Button>
                }
              ></Accordion.Trigger>
            </Accordion.Header>
          </div>

          <Accordion.Panel className="mt-3 space-y-1 md:hidden">
            {LINKS.map((link) => (
              <Accordion.Trigger
                key={link.to}
                render={
                  <Link
                    to={link.to}
                    search={link.search}
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-base font-medium"
                    inactiveProps={{
                      className: 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    }}
                    activeProps={{ className: 'bg-primary text-white' }}
                    activeOptions={{
                      includeSearch: false,
                    }}
                  >
                    <link.icon className="size-6" />
                    {link.label}
                  </Link>
                }
              ></Accordion.Trigger>
            ))}
          </Accordion.Panel>
        </Card>
      </Accordion.Item>
    </Accordion.Root>
  );
}
