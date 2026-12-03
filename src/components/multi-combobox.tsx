'use client';
import type { ComboboxRootProps } from '@base-ui/react/combobox';
import { useQuery } from '@tanstack/react-query';
import { useDebounce } from '@uidotdev/usehooks';
import * as React from 'react';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from '@/components/ui/combobox';
import { Label } from '@/components/ui/label';
import { SEARCH_QUERY_MAX_LENGTH } from '@/lib/search-query';
import { companyLookupQueryOptions, keywordLookupQueryOptions } from '@/query-options';
import type { Option } from '@/types';

const lookupQueryOptions = {
  company: companyLookupQueryOptions,
  keyword: keywordLookupQueryOptions,
};

const EMPTY_ITEMS: Option[] = [];

export default function MultiCombobox({
  label,
  value: values,
  onValueChange,
  items = EMPTY_ITEMS,
  placeholder,
  emptyMessage = 'No items found.',
  loadingMessage = 'Loading...',
  lookup,
  labelAction,
  ...props
}: Omit<ComboboxRootProps<Option, true>, 'items'> & {
  label: string;
  /** Control shown at the end of the label row, e.g. a match-any/all switch. */
  labelAction?: React.ReactNode;
  items?: Option[];
  placeholder?: string;
  emptyMessage?: string;
  loadingMessage?: string;
  lookup?: keyof typeof lookupQueryOptions;
}) {
  const id = React.useId();
  const anchor = useComboboxAnchor();
  const [search, setSearch] = React.useState('');
  const debouncedSearch = useDebounce(search, 400);
  const normalizedSearch = debouncedSearch.trim().slice(0, SEARCH_QUERY_MAX_LENGTH).trim();
  const { data: asyncItems, isFetching } = useQuery(
    lookup ? lookupQueryOptions[lookup](normalizedSearch) : companyLookupQueryOptions(''),
  );

  const mergedItems = React.useMemo(() => {
    const map = new Map<string, Option>();

    for (const option of values ?? []) {
      map.set(option.value, option);
    }

    for (const option of items) {
      map.set(option.value, option);
    }

    for (const option of asyncItems ?? []) {
      map.set(option.value, option);
    }

    return [...map.values()];
  }, [asyncItems, items, values]);

  const handleValueChange: NonNullable<ComboboxRootProps<Option, true>['onValueChange']> = (...args) => {
    setSearch('');
    onValueChange?.(...args);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        {labelAction}
      </div>
      <Combobox
        multiple
        autoHighlight
        items={mergedItems}
        isItemEqualToValue={(item, value) => item.value === value.value}
        value={values}
        onValueChange={handleValueChange}
        {...props}
      >
        <ComboboxChips ref={anchor} className="w-full max-w-xs">
          <ComboboxValue placeholder="">
            {(val: typeof values) => (
              <React.Fragment>
                {val?.map((option) => (
                  <ComboboxChip key={option.value}>{option.label}</ComboboxChip>
                ))}
                <ComboboxChipsInput
                  id={id}
                  placeholder={values?.length ? undefined : placeholder}
                  value={search}
                  maxLength={SEARCH_QUERY_MAX_LENGTH}
                  onChange={(event) => {
                    setSearch(event.target.value);
                  }}
                />
              </React.Fragment>
            )}
          </ComboboxValue>
        </ComboboxChips>

        <ComboboxContent anchor={anchor} positionMethod="fixed">
          {isFetching ? <div className="px-2 py-1.5 text-sm text-muted-foreground">{loadingMessage}</div> : null}
          <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
          <ComboboxList>
            {(item: Option) => (
              <ComboboxItem key={item.value} value={item}>
                {item.label}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  );
}
