import { expect, test } from 'vitest';
import { SkeletonVariant } from '#source/client/design-system/skeleton';
import { measuredShape } from '#source/client/design-system/skeleton-measure';

const COLUMN_COUNT = 3;
const ROW_COUNT = 2;

test('measures the header parts and the rows the screen showed', () => {
  const fallback = { columnCount: 2, rowCount: 6, variant: SkeletonVariant.TABLE };
  const page = document.createElement('div');
  page.innerHTML = [
    '<header class="page-header"><nav class="breadcrumb"></nav><div class="page-actions"></div></header>',
    '<table><tr><th class="sheet-column-head"></th><th class="sheet-column-head"></th><th class="sheet-column-head"></th></tr>',
    '<tr class="sheet-row"></tr><tr class="sheet-row"></tr></table>',
  ].join('');
  expect(measuredShape(page, fallback)).toStrictEqual({
    columnCount: COLUMN_COUNT,
    hasActions: true,
    hasBreadcrumb: true,
    hasDetails: false,
    hasSubtitle: false,
    rowCount: ROW_COUNT,
    variant: SkeletonVariant.TABLE,
  });
  page.innerHTML = '<ul><li class="data-card"></li></ul>';
  expect(measuredShape(page, fallback)).toStrictEqual({
    ...fallback,
    rowCount: 1,
    variant: SkeletonVariant.CARDS,
  });
  page.innerHTML = '';
  expect(measuredShape(page, fallback)).toStrictEqual(fallback);
  const form = { ...fallback, variant: SkeletonVariant.FORM };
  page.innerHTML = '<tr class="sheet-row"></tr>';
  expect(measuredShape(page, form)).toStrictEqual(form);
});

test('leaves out the parts of a skeleton still on the page', () => {
  const fallback = { columnCount: 2, rowCount: 6, variant: SkeletonVariant.TABLE };
  const page = document.createElement('div');
  page.innerHTML =
    '<output class="skeleton"><header class="page-header"><div class="page-actions"></div></header><div class="sheet-row"></div></output>';
  expect(measuredShape(page, fallback)).toStrictEqual(fallback);
});
