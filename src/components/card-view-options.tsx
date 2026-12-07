import { CheckIcon, Columns2Icon, Columns3Icon, Columns4Icon, Settings2Icon } from 'lucide-react';
import { useId } from 'react';
import { groupLabelClassName } from '@/components/headings';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldTitle } from '@/components/ui/field';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { CardSize } from '@/lib/constants';

const CARD_SIZE_OPTIONS = [
  { icon: Columns4Icon, label: 'Small', value: 'small' },
  { icon: Columns3Icon, label: 'Medium', value: 'medium' },
  { icon: Columns2Icon, label: 'Large', value: 'large' },
] satisfies Array<{ icon: typeof Columns2Icon; label: string; value: CardSize }>;

const isCardSize = (value: string): value is CardSize => value === 'small' || value === 'medium' || value === 'large';

export interface CardViewSettings {
  cardSize: CardSize;
  showNames: boolean;
  showRatings: boolean;
  showYears: boolean;
}

interface Props {
  value: CardViewSettings;
  /** Receives only the setting that changed, so one click triggers one navigation. */
  onChange: (patch: Partial<CardViewSettings>) => void;
}

type CardDetail = 'title' | 'rating' | 'year';

const CARD_DETAIL_OPTIONS = [
  { label: 'Title', value: 'title' },
  { label: 'Rating', value: 'rating' },
  { label: 'Year', value: 'year' },
] satisfies Array<{ label: string; value: CardDetail }>;

/** Page header button that opens card display settings: rarely changed, so kept out of the filter list. */
export function CardViewOptions({ value, onChange }: Props) {
  const { cardSize, showNames, showRatings, showYears } = value;
  const id = useId();
  const detailState: Record<CardDetail, { checked: boolean; onChange: (checked: boolean) => void }> = {
    title: { checked: showNames, onChange: (checked) => onChange({ showNames: checked }) },
    rating: { checked: showRatings, onChange: (checked) => onChange({ showRatings: checked }) },
    year: { checked: showYears, onChange: (checked) => onChange({ showYears: checked }) },
  };
  const shownDetails = CARD_DETAIL_OPTIONS.filter(({ value }) => detailState[value].checked).map(({ value }) => value);

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button variant="outline" size="sm">
            <Settings2Icon />
            Display
          </Button>
        }
      />
      <PopoverContent align="end" positionMethod="fixed" className="w-76 gap-4 p-4">
        <PopoverTitle className={groupLabelClassName}>Display</PopoverTitle>

        <FieldGroup className="gap-4">
          <Field>
            <FieldTitle id={`${id}-size`} className="select-none">
              Card size
            </FieldTitle>
            <ToggleGroup
              aria-labelledby={`${id}-size`}
              className="w-full"
              spacing={0}
              size="default"
              variant="outline"
              value={[cardSize]}
              onValueChange={(values) => {
                const nextCardSize = values.at(-1);
                if (nextCardSize && isCardSize(nextCardSize)) {
                  onChange({ cardSize: nextCardSize });
                }
              }}
            >
              {CARD_SIZE_OPTIONS.map(({ icon: Icon, label, value }) => (
                <ToggleGroupItem key={value} value={value} className="flex-1 gap-1.5">
                  <Icon />
                  {label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Field>

          <Field>
            <FieldTitle id={`${id}-details`} className="select-none">
              Show on cards
            </FieldTitle>
            <ToggleGroup
              aria-labelledby={`${id}-details`}
              multiple
              className="w-full"
              spacing={0}
              size="default"
              variant="outline"
              value={shownDetails}
              onValueChange={(values) => {
                // Only notify the detail that flipped, so one click triggers one navigation.
                for (const { value } of CARD_DETAIL_OPTIONS) {
                  const isShown = values.includes(value);
                  if (isShown !== detailState[value].checked) {
                    detailState[value].onChange(isShown);
                  }
                }
              }}
            >
              {CARD_DETAIL_OPTIONS.map(({ label, value }) => (
                <ToggleGroupItem key={value} value={value} className="group/detail flex-1 gap-1.5">
                  <CheckIcon className="hidden group-data-pressed/detail:block" />
                  {label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Field>
        </FieldGroup>
      </PopoverContent>
    </Popover>
  );
}
