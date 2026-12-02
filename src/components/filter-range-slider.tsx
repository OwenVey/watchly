import React from 'react';
import { Slider } from '@/components/ui/slider';

type FilterRangeSliderProps = {
  label: string;
  value: readonly [number, number];
  defaultValue: readonly [number, number];
  min: number;
  max: number;
  step?: number;
  minStepsBetweenValues?: number;
  formatLabel?: (value: number | undefined) => React.ReactNode;
  onCommit: (value: [number, number]) => void;
};

export function FilterRangeSlider({
  label,
  value,
  defaultValue,
  min,
  max,
  step = 1,
  minStepsBetweenValues = 1,
  formatLabel,
  onCommit,
}: FilterRangeSliderProps) {
  const [minValue, maxValue] = value;
  const [prevMin, setPrevMin] = React.useState(minValue);
  const [prevMax, setPrevMax] = React.useState(maxValue);
  const [localValue, setLocalValue] = React.useState<[number, number]>([minValue, maxValue]);

  if (prevMin !== minValue || prevMax !== maxValue) {
    setPrevMin(minValue);
    setPrevMax(maxValue);
    setLocalValue([minValue, maxValue]);
  }

  return (
    <Slider
      className="mb-4"
      groupLabel={label}
      getAriaLabel={(index) => `${index === 0 ? 'Minimum' : 'Maximum'} ${label.toLowerCase()}`}
      value={localValue}
      onValueChange={(nextValue) => setLocalValue(nextValue as [number, number])}
      onValueCommitted={(nextValue) => onCommit(nextValue as [number, number])}
      defaultValue={[defaultValue[0], defaultValue[1]]}
      min={min}
      max={max}
      step={step}
      minStepsBetweenValues={minStepsBetweenValues}
      label={formatLabel}
    />
  );
}
