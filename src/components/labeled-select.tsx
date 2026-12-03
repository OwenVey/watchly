import { useId, type ComponentProps } from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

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
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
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
    </div>
  );
}
