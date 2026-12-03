import { useState } from 'react';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';

/** A continuous scale, or a fixed list of stops for values that span orders of magnitude. */
type Scale =
  | { min: number; max: number; step?: number; steps?: never }
  | { steps: readonly number[]; min?: never; max?: never; step?: never };

type FilterRangeSliderProps = Scale & {
  label: string;
  value: readonly [number, number];
  minStepsBetweenValues?: number;
  /** Formats a single bound for the summary, e.g. `90` → `1h 30m`. */
  formatValue?: (value: number) => string;
  onCommit: (value: [number, number]) => void;
};

/** Describes the selected range in words: "Any", "7+", "Up to 2h", or "1h – 2h". */
function summarizeRange([low, high]: [number, number], min: number, max: number, format: (value: number) => string) {
  if (low === min && high === max) {
    return 'Any';
  }
  if (high === max) {
    return `${format(low)}+`;
  }
  if (low === min) {
    return `Up to ${format(high)}`;
  }
  return `${format(low)} – ${format(high)}`;
}

export function FilterRangeSlider({
  label,
  value,
  min,
  max,
  step = 1,
  steps,
  minStepsBetweenValues = 1,
  formatValue = String,
  onCommit,
}: FilterRangeSliderProps) {
  const [minValue, maxValue] = value;
  // Keep exact URL bounds available as stops so adjusting either thumb preserves the other bound.
  const stops = steps ? [...new Set([...steps, minValue, maxValue])].sort((a, b) => a - b) : undefined;
  const toValue = (position: number) => (stops ? stops[position] : position);
  const initialPosition: [number, number] = stops
    ? [stops.indexOf(minValue), stops.indexOf(maxValue)]
    : [minValue, maxValue];
  const sliderMin = steps ? 0 : min;
  const sliderMax = steps ? (stops?.length ?? steps.length) - 1 : max;
  const sliderStep = steps ? 1 : step;
  const rangeSteps = (initialPosition[1] - initialPosition[0]) / sliderStep;
  const minimumGap = Math.min(minStepsBetweenValues, Math.max(0, Math.floor(rangeSteps)));
  const [committedValue, setCommittedValue] = useState<[number, number]>([minValue, maxValue]);
  const [position, setPosition] = useState(initialPosition);

  // Re-sync when the URL changes underneath us (e.g. reset or back navigation).
  const boundsChanged = committedValue[0] !== minValue || committedValue[1] !== maxValue;
  if (boundsChanged) {
    setCommittedValue([minValue, maxValue]);
    setPosition(initialPosition);
  }

  const currentPosition = boundsChanged ? initialPosition : position;
  const selected: [number, number] = [toValue(currentPosition[0]), toValue(currentPosition[1])];
  const scaleMin = toValue(sliderMin);
  const scaleMax = toValue(sliderMax);
  const isUnset = selected[0] === scaleMin && selected[1] === scaleMax;

  // Thumbs carry their own accessible names, so the visible label is presentational.
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm leading-none font-medium">{label}</span>
        <output className={cn('text-sm leading-none tabular-nums', isUnset && 'text-muted-foreground')}>
          {summarizeRange(selected, scaleMin, scaleMax, formatValue)}
        </output>
      </div>
      <Slider
        getAriaLabel={(index) => `${index === 0 ? 'Minimum' : 'Maximum'} ${label.toLowerCase()}`}
        getAriaValueText={(_formatted, thumbPosition) => formatValue(toValue(thumbPosition))}
        value={currentPosition}
        onValueChange={(next) => setPosition(next as [number, number])}
        onValueCommitted={(next) => {
          const [low, high] = next as [number, number];
          onCommit([toValue(low), toValue(high)]);
        }}
        min={sliderMin}
        max={sliderMax}
        step={sliderStep}
        minStepsBetweenValues={minimumGap}
      />
    </div>
  );
}
