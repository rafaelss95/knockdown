import { render, screen, within } from '@testing-library/react';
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
  render(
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
  const header = screen.getByTestId('skeleton-header');
  expect(within(header).getByTestId('skeleton-title')).toBeInTheDocument();
  const sizes = screen.getAllByTestId('skeleton-section').map(({ dataset }) => dataset.size);
  expect(sizes).toStrictEqual([SkeletonSection.PANEL, SkeletonSection.TOOLBAR]);
  expect(screen.getByTestId('skeleton-head').children).toHaveLength(COLUMN_COUNT);
  expect(screen.getAllByTestId('skeleton-item')).toHaveLength(ROW_COUNT);
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('drops the table head when a small screen shows the rows as a form', () => {
  smallScreen();
  render(
    <ScreenSkeleton
      columnCount={COLUMN_COUNT}
      rowCount={ROW_COUNT}
      variant={SkeletonVariant.TABLE}
    />,
  );
  expect(screen.queryByTestId('skeleton-head')).toBeNull();
  expect(screen.queryByTestId('skeleton-section')).toBeNull();
});

test('draws cards on the card grid when the screen shows cards', () => {
  render(
    <ScreenSkeleton
      columnCount={COLUMN_COUNT}
      rowCount={ROW_COUNT}
      variant={SkeletonVariant.CARDS}
    />,
  );
  const cards = screen.getAllByTestId('skeleton-card');
  expect(cards).toHaveLength(ROW_COUNT);
  expect([...screen.getByTestId('skeleton-grid').children]).toStrictEqual(cards);
  expect(screen.queryByTestId('skeleton-head')).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});
