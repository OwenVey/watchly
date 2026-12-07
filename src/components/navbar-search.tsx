import { trimPathRight, useRouter, type ParsedLocation } from '@tanstack/react-router';
import { SearchIcon, XIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group';
import { Kbd } from '@/components/ui/kbd';
import { NAVBAR_SEARCH_INPUT_ID, SEARCH_FOCUS_SHORTCUT } from '@/lib/constants';
import { normalizeSearchQuery, SEARCH_QUERY_MAX_LENGTH } from '@/lib/search-query';
import { cn, isEditableTarget } from '@/lib/utils';

const SEARCH_DEBOUNCE_MS = 300;
const SEARCH_PATH = '/search';

const readQuery = ({ pathname, search }: ParsedLocation<Record<string, unknown>>) =>
  trimPathRight(pathname).toLowerCase() === SEARCH_PATH ? normalizeSearchQuery(search.query) : undefined;

interface NavbarSearchProps {
  onOpen?: () => void;
}

export function NavbarSearch({ onOpen }: NavbarSearchProps) {
  const router = useRouter();
  const [value, setValue] = useState(() => readQuery(router.state.location) ?? '');
  // Small screens collapse the field to an icon; it expands while focused or while it holds a search.
  const [open, setOpen] = useState(() => value.length > 0);
  const inputRef = useRef<HTMLInputElement>(null);
  const onOpenRef = useRef(onOpen);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pendingQueryRef = useRef<string | null>(null);
  const hasLiveEntryRef = useRef(false);

  useEffect(() => {
    onOpenRef.current = onOpen;
  }, [onOpen]);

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
      const nextOpen = Boolean(query);
      setOpen(nextOpen);
      if (nextOpen) onOpenRef.current?.();
    });

    return () => {
      cancelPendingNavigation();
      unsubscribe();
    };
  }, [router]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== SEARCH_FOCUS_SHORTCUT || event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.altKey || isEditableTarget(event.target)) return;
      event.preventDefault();
      inputRef.current?.focus();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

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

  const close = () => {
    setOpen(false);
    inputRef.current?.blur();
  };

  const clear = () => {
    setValue('');
    cancelPendingNavigation();
    search('');
    inputRef.current?.focus();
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
    <search
      data-search={open ? 'open' : 'closed'}
      className="group/search flex min-w-0 items-center gap-2 data-[search=open]:w-full md:mr-0 md:ml-2 md:w-full md:max-w-52"
    >
      {/* Label focuses the still-mounted input natively within the tap (so iOS opens the keyboard) without adding a duplicate tab stop. */}
      <label
        htmlFor={NAVBAR_SEARCH_INPUT_ID}
        className={cn(
          buttonVariants({ variant: 'ghost', size: 'icon' }),
          'cursor-pointer text-muted-foreground group-data-[search=open]/search:hidden hover:text-foreground md:hidden',
        )}
      >
        <SearchIcon aria-hidden="true" className="size-6" />
        <span className="sr-only">Open search</span>
      </label>
      <form
        className="min-w-0 flex-1 group-data-[search=closed]/search:max-md:sr-only motion-safe:group-data-[search=open]/search:max-md:animate-in motion-safe:group-data-[search=open]/search:max-md:fade-in-0 motion-safe:group-data-[search=open]/search:max-md:slide-in-from-right-4"
        onSubmit={(event) => {
          event.preventDefault();
          cancelPendingNavigation();
          search(value);
          hasLiveEntryRef.current = false;
          // Dismiss the on-screen keyboard so results are visible; onBlur keeps the bar open while text is present.
          inputRef.current?.blur();
        }}
      >
        <InputGroup>
          <InputGroupInput
            ref={inputRef}
            id={NAVBAR_SEARCH_INPUT_ID}
            type="search"
            enterKeyHint="search"
            value={value}
            maxLength={SEARCH_QUERY_MAX_LENGTH}
            onChange={(event) => handleChange(event.target.value)}
            onFocus={() => {
              hasLiveEntryRef.current = false;
              setOpen(true);
              onOpen?.();
            }}
            onBlur={(event) => {
              if (event.target.value.trim().length === 0) setOpen(false);
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return;
              // Stop browsers from clearing the field, which would also clear the search.
              event.preventDefault();
              close();
            }}
            // Our own clear button replaces the browser's, which looked like a second close button on small screens.
            className="[&::-webkit-search-cancel-button]:appearance-none"
            aria-label="Search"
            aria-keyshortcuts={SEARCH_FOCUS_SHORTCUT}
            placeholder="Search..."
          />
          <InputGroupAddon align="inline-start">
            <SearchIcon aria-hidden="true" />
          </InputGroupAddon>
          {value.length > 0 ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                aria-label="Clear search"
                // Keep focus (and the keyboard) in the field while clearing.
                onPointerDown={(event) => event.preventDefault()}
                onClick={clear}
                // On touch screens an invisible 4px outset grows the 24px button to a 32px tap target.
                className="relative rounded-full text-muted-foreground hover:text-foreground pointer-coarse:after:absolute pointer-coarse:after:-inset-1"
              >
                <XIcon aria-hidden="true" />
              </InputGroupButton>
            </InputGroupAddon>
          ) : (
            <InputGroupAddon
              align="inline-end"
              aria-hidden="true"
              className="group-focus-within/input-group:hidden pointer-coarse:hidden"
            >
              <Kbd>{SEARCH_FOCUS_SHORTCUT}</Kbd>
            </InputGroupAddon>
          )}
        </InputGroup>
      </form>
      <Button
        variant="ghost"
        // Keep focus in the field until the click lands; an early blur would collapse the row under the tap.
        onPointerDown={(event) => event.preventDefault()}
        className="-mr-2 group-data-[search=closed]/search:hidden md:hidden"
        onClick={close}
      >
        Cancel
      </Button>
    </search>
  );
}
