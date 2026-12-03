import { useId } from 'react';
import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
} from '@/components/ui/combobox';
import { Label } from '@/components/ui/label';
import { LANGUAGES_MAP } from '@/lib/constants';

type LanguageCode = keyof typeof LANGUAGES_MAP;
type LanguageItem = { value: LanguageCode; label: string };
type LanguageGroup = { value: string; items: LanguageItem[] };

/** Most common original languages on TMDB, listed ahead of the full alphabetical list. */
const COMMON_LANGUAGE_CODES = [
  'en',
  'es',
  'fr',
  'ja',
  'ko',
  'zh',
  'hi',
  'de',
  'it',
  'pt',
] as const satisfies readonly LanguageCode[];

const toItem = (code: LanguageCode): LanguageItem => ({ value: code, label: LANGUAGES_MAP[code] });

const COMMON_CODES = new Set<LanguageCode>(COMMON_LANGUAGE_CODES);

const LANGUAGE_GROUPS: LanguageGroup[] = [
  { value: 'Common', items: COMMON_LANGUAGE_CODES.map(toItem) },
  {
    value: 'All languages',
    items: (Object.keys(LANGUAGES_MAP) as LanguageCode[])
      .filter((code) => !COMMON_CODES.has(code))
      .map(toItem)
      .sort((a, b) => a.label.localeCompare(b.label)),
  },
];

export function LanguageCombobox({
  label,
  value,
  onChange,
}: {
  label: string;
  value: LanguageCode | undefined;
  onChange: (value: LanguageCode | undefined) => void;
}) {
  const id = useId();

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Combobox
        autoHighlight
        items={LANGUAGE_GROUPS}
        value={value ? toItem(value) : null}
        itemToStringLabel={(item: LanguageItem) => item.label}
        isItemEqualToValue={(item: LanguageItem, selected: LanguageItem) => item.value === selected.value}
        onValueChange={(item: LanguageItem | null) => onChange(item?.value)}
      >
        <ComboboxInput id={id} placeholder="Any language" showClear={Boolean(value)} className="w-full" />
        <ComboboxContent positionMethod="fixed">
          <ComboboxEmpty>No languages found.</ComboboxEmpty>
          <ComboboxList>
            {(group: LanguageGroup) => (
              <ComboboxGroup key={group.value} items={group.items}>
                <ComboboxLabel>{group.value}</ComboboxLabel>
                <ComboboxCollection>
                  {(item: LanguageItem) => (
                    <ComboboxItem key={item.value} value={item}>
                      {item.label}
                    </ComboboxItem>
                  )}
                </ComboboxCollection>
              </ComboboxGroup>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  );
}
