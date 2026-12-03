import type { ComponentProps } from 'react';
import { useId, type ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
  /** Controls rendered next to the select, e.g. a sort direction toggle. */
  children?: ReactNode;
};

export function LabeledSelect<Value extends string>({
  label,
  items,
  value,
  placeholder,
  className,
  onChange,
  positionMethod,
  children,
}: Props<Value>) {
  const id = useId();

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <Select items={items} value={value} onValueChange={onChange}>
          <SelectTrigger id={id} className="w-full">
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent positionMethod={positionMethod}>
            {items.map((item) => (
              <SelectItem key={item.value ?? 'placeholder'} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {children}
      </div>
    </div>
  );
}
