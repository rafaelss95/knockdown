import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { FigureList } from '#source/client/design-system/figure-list';
import { Tone } from '#source/client/design-system/tone';
import { fakeLabel } from '#tests/support/fake';

const NOW_LABEL = fakeLabel();
const BELOW_TARGET_LABEL = fakeLabel();
const figures = [
  { label: NOW_LABEL, tone: Tone.SUCCESS, value: '3' },
  { label: BELOW_TARGET_LABEL, value: '7' },
];

test('lays the figures out in a free grid by default', () => {
  const { container } = render(<FigureList figures={figures} />);
  expect(container.querySelector('.definition-list')).toHaveAttribute('data-look', 'grid');
  expect(screen.getByText(NOW_LABEL)).toBeVisible();
  expect(screen.getByText('7')).toBeVisible();
});

test('lines the figures up with the columns of the cards below', () => {
  const { container } = render(<FigureList figures={figures} isAlignedWithCards />);
  expect(container.querySelector('.definition-list')).toHaveAttribute('data-look', 'card-columns');
});
