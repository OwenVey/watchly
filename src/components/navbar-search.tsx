import { trimPathRight, useRouter, type ParsedLocation } from '@tanstack/react-router';
import { SearchIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { normalizeSearchQuery, SEARCH_QUERY_MAX_LENGTH } from '@/lib/search-query';

const SEARCH_DEBOUNCE_MS = 300;
const SEARCH_PATH = '/search';

const readQuery = ({ pathname, search }: ParsedLocation<Record<string, unknown>>) =>
  trimPathRight(pathname).toLowerCase() === SEARCH_PATH ? normalizeSearchQuery(search.query) : undefined;

export function NavbarSearch() {
  const router = useRouter();
  const [value, setValue] = useState(() => readQuery(router.state.location) ?? '');
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pendingQueryRef = useRef<string | null>(null);
  const hasLiveEntryRef = useRef(false);

  const cancelPendingNavigation = () => {
    clearTimeout(timerRef.current);
    timerRef.current = undefined;
  };

  useEffect(() => {
    const unsubscribe = router.subscribe('onBeforeNavigate', ({ toLocation }) => {
      cancelPendingNavigation();
      const query = readQuery(toLocation);
      const isOwnSearch = pendingQueryRef.current === query;
      pendingQueryRef.current = null;

      // Keep the text as typed for live searches, including spaces at the cursor.
      if (isOwnSearch) return;
      hasLiveEntryRef.current = false;
      setValue(query ?? '');
    });

    return () => {
      cancelPendingNavigation();
      unsubscribe();
    };
  }, [router]);

  const search = (text: string) => {
    const query = normalizeSearchQuery(text);
    if (query === (pendingQueryRef.current ?? readQuery(router.state.location) ?? '')) {
      return;
    }

    // Keep the previous search in history, then update this entry as typing continues.
    const replace = hasLiveEntryRef.current;
    hasLiveEntryRef.current = true;
    pendingQueryRef.current = query;
    void router.navigate({ replace, search: { query }, to: SEARCH_PATH });
  };

  const handleChange = (nextValue: string) => {
    setValue(nextValue);
    cancelPendingNavigation();

    timerRef.current = setTimeout(() => {
      timerRef.current = undefined;
      search(nextValue);
    }, SEARCH_DEBOUNCE_MS);
  };

  return (
    <search className="mx-2 w-full max-w-96 min-w-0 sm:mx-6 md:mr-0 md:ml-2 md:max-w-52">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          cancelPendingNavigation();
          search(value);
          hasLiveEntryRef.current = false;
        }}
      >
        <InputGroup>
          <InputGroupInput
            type="search"
            enterKeyHint="search"
            value={value}
            maxLength={SEARCH_QUERY_MAX_LENGTH}
            onChange={(event) => handleChange(event.target.value)}
            onFocus={() => {
              hasLiveEntryRef.current = false;
            }}
            aria-label="Search"
            placeholder="Search..."
          />
          <InputGroupAddon align="inline-start">
            <SearchIcon aria-hidden="true" />
          </InputGroupAddon>
        </InputGroup>
      </form>
    </search>
  );
}
