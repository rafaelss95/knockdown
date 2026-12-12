import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { Note } from '#source/client/design-system/note';
import { Tone } from '#source/client/design-system/tone';
import { Paragraph } from '#source/client/design-system/typography';

test('marks a note with its tone', () => {
  render(
    <Note tone={Tone.WARNING}>
      <Paragraph>{copy.common.reason}</Paragraph>
    </Note>,
  );
  expect(screen.getByText(copy.common.reason).parentElement).toHaveAttribute(
    'data-tone',
    Tone.WARNING,
  );
});
