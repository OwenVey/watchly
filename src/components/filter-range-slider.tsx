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

/** Index of the stop closest to `value`, so URL values between stops still land on the slider. */
function nearestStopIndex(stops: readonly number[], value: number) {
  let nearest = 0;
  for (const [index, stop] of stops.entries()) {
    if (Math.abs(stop - value) < Math.abs(stops[nearest] - value)) {
      nearest = index;
    }
  }
  return nearest;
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
  // With stops, the slider moves over stop indices and maps back to real values.
  const toPosition = (realValue: number) => (steps ? nearestStopIndex(steps, realValue) : realValue);
  const toValue = (position: number) => (steps ? steps[position] : position);
  const sliderMin = steps ? 0 : min;
  const sliderMax = steps ? steps.length - 1 : max;
  const sliderStep = steps ? 1 : step;
  const minGap = minStepsBetweenValues * sliderStep;
  // Keep the two thumbs separated even if a hand-edited URL maps both bounds onto the same stop.
  const toPositionPair = (lowValue: number, highValue: number): [number, number] => {
    const high = Math.max(sliderMin + minGap, Math.min(sliderMax, toPosition(highValue)));
    const low = Math.max(sliderMin, Math.min(high - minGap, toPosition(lowValue)));
    return [low, high];
  };

  const [minValue, maxValue] = value;
  const [committedValue, setCommittedValue] = useState<[number, number]>([minValue, maxValue]);
  const [position, setPosition] = useState<[number, number]>(() => toPositionPair(minValue, maxValue));

  // Re-sync when the URL changes underneath us (e.g. reset or back navigation).
  if (committedValue[0] !== minValue || committedValue[1] !== maxValue) {
    setCommittedValue([minValue, maxValue]);
    setPosition(toPositionPair(minValue, maxValue));
  }

  const selected: [number, number] = [toValue(position[0]), toValue(position[1])];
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
        value={position}
        onValueChange={(next) => setPosition(next as [number, number])}
        onValueCommitted={(next) => {
          const [low, high] = next as [number, number];
          onCommit([toValue(low), toValue(high)]);
        }}
        min={sliderMin}
        max={sliderMax}
        step={sliderStep}
        minStepsBetweenValues={minStepsBetweenValues}
      />
    </div>
  );
}
