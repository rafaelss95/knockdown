import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { Note } from '#source/client/design-system/note';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { Tile } from '#source/client/design-system/tile';
import { Tone } from '#source/client/design-system/tone';
import { Paragraph } from '#source/client/design-system/typography';
import { markupProblems } from '#tests/client/clean-markup';

test('names a panel region by a title that only screen readers hear', () => {
  render(
    <Panel isTitleHidden look={PanelStyle.FRAMED} title={copy.verdict}>
      <Paragraph>{copy.reason}</Paragraph>
    </Panel>,
  );
  const region = screen.getByRole('region', { name: copy.verdict });
  expect(region).toHaveAttribute('data-look', PanelStyle.FRAMED);
  expect(screen.getByRole('heading', { name: copy.verdict })).toHaveAttribute(
    'data-visibility',
    'reader',
  );
  expect(region.querySelector('.panel-head')).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('marks a note and a tile with their tone', () => {
  render(
    <>
      <Note tone={Tone.WARNING}>
        <Paragraph>{copy.reason}</Paragraph>
      </Note>
      <Tile tone={Tone.ACTION}>
        <Paragraph>{copy.move}</Paragraph>
      </Tile>
    </>,
  );
  expect(screen.getByText(copy.reason).parentElement).toHaveAttribute('data-tone', Tone.WARNING);
  expect(screen.getByText(copy.move).parentElement).toHaveAttribute('data-tone', Tone.ACTION);
  expect(screen.getByText(copy.move).parentElement?.tagName).toBe('SPAN');
});
