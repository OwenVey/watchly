import { useId } from 'react';
import { Field, FieldLabel } from '@/components/ui/field';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

interface Props {
  label: string;
  checked: boolean;
  className?: string;
  onCheckedChange: (checked: boolean) => void;
}

export function LabeledSwitch({ label, checked, className, onCheckedChange }: Props) {
  const id = useId();

  return (
    <Field orientation="horizontal" className={cn('w-auto', className)}>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
      <FieldLabel htmlFor={id} className="whitespace-nowrap">
        {label}
      </FieldLabel>
    </Field>
  );
}
