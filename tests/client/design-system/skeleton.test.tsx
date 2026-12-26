import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import {
  ScreenSkeleton,
  SkeletonSection,
  SkeletonVariant,
} from '#source/client/design-system/skeleton';
import { markupProblems } from '#tests/client/clean-markup';
import { smallScreen } from '#tests/client/small-screen';

const COLUMN_COUNT = 3;
const ROW_COUNT = 2;

test('draws the header, the lead sections, and the table head the screen will show', () => {
  const { container } = render(
    <ScreenSkeleton
      columnCount={COLUMN_COUNT}
      rowCount={ROW_COUNT}
      sections={[SkeletonSection.PANEL, SkeletonSection.TOOLBAR]}
      variant={SkeletonVariant.TABLE}
    />,
  );
  expect(screen.getByRole('status', { name: copy.app.loading })).toHaveAttribute(
    'aria-busy',
    'true',
  );
  expect(container.querySelector('.page-header .page-title')).not.toBeNull();
  const sizes = [...container.querySelectorAll<HTMLElement>('.skeleton > .skeleton-bar')].map(
    (bar) => bar.dataset.size,
  );
  expect(sizes).toStrictEqual([SkeletonSection.PANEL, SkeletonSection.TOOLBAR]);
  expect(container.querySelectorAll('.skeleton-head > .skeleton-bar')).toHaveLength(COLUMN_COUNT);
  expect(container.querySelectorAll('.skeleton-item')).toHaveLength(ROW_COUNT);
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('drops the table head when a small screen shows the rows as a form', () => {
  smallScreen();
  const { container } = render(
    <ScreenSkeleton
      columnCount={COLUMN_COUNT}
      rowCount={ROW_COUNT}
      variant={SkeletonVariant.TABLE}
    />,
  );
  expect(container.querySelector('.skeleton-head')).toBeNull();
  expect(container.querySelector('.skeleton > .skeleton-bar')).toBeNull();
});

test('draws cards on the card grid when the screen shows cards', () => {
  const { container } = render(
    <ScreenSkeleton
      columnCount={COLUMN_COUNT}
      rowCount={ROW_COUNT}
      variant={SkeletonVariant.CARDS}
    />,
  );
  expect(container.querySelectorAll('.card-grid > .skeleton-card')).toHaveLength(ROW_COUNT);
  expect(container.querySelector('.skeleton-head')).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});
