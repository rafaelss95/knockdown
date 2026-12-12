import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { Tile } from '#source/client/design-system/tile';
import { Tone } from '#source/client/design-system/tone';
import { Paragraph } from '#source/client/design-system/typography';

test('marks a tile with its tone inside a span', () => {
  render(
    <Tile tone={Tone.ACTION}>
      <Paragraph>{copy.action.move}</Paragraph>
    </Tile>,
  );
  const tile = screen.getByText(copy.action.move).parentElement;
  expect(tile).toHaveAttribute('data-tone', Tone.ACTION);
  expect(tile?.tagName).toBe('SPAN');
});
