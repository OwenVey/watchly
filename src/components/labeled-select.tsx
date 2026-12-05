import { useId, type ComponentProps } from 'react';
import { Field, FieldLabel } from '@/components/ui/field';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type Props<Value extends string> = {
  label: string;
  items: { value: Value | null; label: string }[];
  value: Value | null;
  placeholder: string;
  className?: string;
  onChange: (value: Value | null) => void;
  /** Use `fixed` when the select sits in a sticky container, so the popup doesn't lag while the page scrolls. */
  positionMethod?: ComponentProps<typeof SelectContent>['positionMethod'];
};

export function LabeledSelect<Value extends string>({
  label,
  items,
  value,
  placeholder,
  className,
  onChange,
  positionMethod,
}: Props<Value>) {
  const id = useId();

  return (
    <Field className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select items={items} value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent positionMethod={positionMethod}>
          <SelectGroup>
            {items.map((item) => (
              <SelectItem key={item.value ?? 'placeholder'} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  );
}
