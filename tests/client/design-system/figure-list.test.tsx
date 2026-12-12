import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { FigureList, FigureTone } from '#source/client/design-system/figure-list';

const figures = [
  { label: 'Valem agora', tone: FigureTone.SUCCESS, value: '3' },
  { label: 'Abaixo do alvo', value: '7' },
];

test('lays the figures out in a free grid by default', () => {
  const { container } = render(<FigureList figures={figures} />);
  expect(container.querySelector('.definition-list')).toHaveAttribute('data-look', 'grid');
  expect(screen.getByText('Valem agora')).toBeVisible();
  expect(screen.getByText('7')).toBeVisible();
});

test('lines the figures up with the columns of the cards below', () => {
  const { container } = render(<FigureList figures={figures} isAlignedWithCards />);
  expect(container.querySelector('.definition-list')).toHaveAttribute('data-look', 'card-columns');
});
