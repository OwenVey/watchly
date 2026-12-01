import { useLocation, useMatch, useNavigate, useRouter } from '@tanstack/react-router';
import { SearchIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { normalizeSearchQuery, SEARCH_QUERY_MAX_LENGTH } from '@/lib/search-query';

const SEARCH_DEBOUNCE_MS = 300;

export function NavbarSearch() {
  const navigate = useNavigate();
  const router = useRouter();
  const href = useLocation({ select: (location) => location.href });
  const searchMatch = useMatch({ from: '/search', shouldThrow: false });
  const isSearchPage = Boolean(searchMatch);
  const urlQuery = searchMatch?.search.query ?? '';

  const [value, setValue] = useState(urlQuery);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingQueryRef = useRef<string | null>(null);

  const cancelPendingNavigation = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  // Sync the input from the URL on external navigations (back/forward, links, direct URLs).
  useEffect(() => {
    if (isSearchPage && pendingQueryRef.current === urlQuery) {
      pendingQueryRef.current = null;
      return;
    }

    pendingQueryRef.current = null;
    setValue(urlQuery);
  }, [href, isSearchPage, urlQuery]);

  // Cancel any pending debounced search as soon as another navigation starts.
  useEffect(() => {
    const unsubscribe = router.subscribe('onBeforeNavigate', cancelPendingNavigation);

    return () => {
      cancelPendingNavigation();
      unsubscribe();
    };
  }, [router]);

  const handleChange = (nextValue: string) => {
    setValue(nextValue);
    cancelPendingNavigation();

    const nextQuery = normalizeSearchQuery(nextValue);
    if (nextQuery === urlQuery && pendingQueryRef.current === null) {
      return;
    }

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      const replace = isSearchPage || pendingQueryRef.current !== null;
      pendingQueryRef.current = nextQuery;
      void navigate({
        replace,
        search: { query: nextQuery },
        to: '/search',
      });
    }, SEARCH_DEBOUNCE_MS);
  };

  return (
    <InputGroup className="mr-6 ml-8 max-w-96 md:mr-0 md:ml-2 md:max-w-52">
      <InputGroupInput
        value={value}
        maxLength={SEARCH_QUERY_MAX_LENGTH}
        onChange={(event) => {
          handleChange(event.target.value);
        }}
        aria-label="Search"
        id="inline-start-input"
        placeholder="Search..."
      />
      <InputGroupAddon align="inline-start">
        <SearchIcon className="text-muted-foreground" />
      </InputGroupAddon>
    </InputGroup>
  );
}
