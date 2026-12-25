import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { Button } from '#source/client/design-system/button';
import { PageHeader } from '#source/client/design-system/page-header';
import { AwayObserver } from '#tests/client/away-observer';
import { ReachedObserver } from '#tests/client/reached-observer';

const HEADER_AND_BAR_COUNT = 2;

function showHeader(): void {
  const button = <Button>{copy.bid.record}</Button>;
  render(<PageHeader actions={button} barAction={button} title={copy.lot.title} />);
}

test('keeps the name and the main action in a bar once the header leaves the screen', () => {
  vi.stubGlobal('IntersectionObserver', AwayObserver);
  showHeader();
  expect(screen.getAllByText(copy.lot.title)).toHaveLength(HEADER_AND_BAR_COUNT);
  expect(screen.getAllByRole('button', { name: copy.bid.record })).toHaveLength(
    HEADER_AND_BAR_COUNT,
  );
  expect(screen.getAllByRole('heading')).toHaveLength(1);
});

test('shows no bar while the header is on the screen', () => {
  vi.stubGlobal('IntersectionObserver', ReachedObserver);
  showHeader();
  expect(screen.getByText(copy.lot.title)).toBeVisible();
  expect(screen.getByRole('button', { name: copy.bid.record })).toBeVisible();
});

test('shows no bar for a header without a main action', () => {
  vi.stubGlobal('IntersectionObserver', AwayObserver);
  render(<PageHeader title={copy.lot.title} />);
  expect(screen.getByText(copy.lot.title)).toBeVisible();
});
