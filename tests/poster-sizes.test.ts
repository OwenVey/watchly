import { deepStrictEqual, strictEqual } from 'node:assert/strict';
import { test } from 'node:test';
import { getGridPosterSizes } from '../src/lib/poster-sizes.ts';

void test('grid poster hints follow each card size’s first column breakpoints', () => {
  strictEqual(getGridPosterSizes('medium').split(', ')[0], '(width < 23rem) calc((100vw - 1rem) / 1 - 1rem)');
  strictEqual(getGridPosterSizes('large').split(', ')[1], '(width < 43rem) calc((100vw - 1rem) / 2 - 1rem)');
  strictEqual(getGridPosterSizes('small').split(', ')[3], '(width < 46rem) calc((100vw - 1rem) / 4 - 1rem)');
});

void test('discovery poster hints reserve sidebar space starting at the md breakpoint', () => {
  const ranges = getGridPosterSizes('medium', 'sidebar').split(', ');
  const desktopStart = ranges.findIndex((range) => range.startsWith('(width < 48rem)'));
  deepStrictEqual(ranges.slice(desktopStart, desktopStart + 3), [
    '(width < 48rem) calc((100vw - 1rem) / 4 - 1rem)',
    '(width < 55rem) calc((100vw - 22rem) / 2 - 1rem)',
    '(width < 66rem) calc((100vw - 22rem) / 3 - 1rem)',
  ]);
});

void test('detail grid hints stop growing at the padded layout’s maximum width', () => {
  deepStrictEqual(getGridPosterSizes('medium', 'padded').split(', ').slice(-2), [
    '(width < 72rem) calc((100vw - 1rem) / 6 - 1rem)',
    'calc(71rem / 6 - 1rem)',
  ]);
});
