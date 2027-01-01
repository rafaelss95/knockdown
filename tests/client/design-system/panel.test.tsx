import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { Paragraph } from '#source/client/design-system/typography';
import { screenCopy } from '#source/client/texts/screen-copy';
import { markupProblems } from '#tests/client/clean-markup';
import { hasPart } from '#tests/client/parts';

test('names a panel region by a title that only screen readers hear', () => {
  render(
    <Panel isTitleHidden look={PanelLook.FRAMED} title={screenCopy.verdict.title}>
      <Paragraph>{copy.common.reason}</Paragraph>
    </Panel>,
  );
  const region = screen.getByRole('region', { name: screenCopy.verdict.title });
  expect(region).toHaveAttribute('data-look', PanelLook.FRAMED);
  expect(screen.getByRole('heading', { name: screenCopy.verdict.title })).toHaveAttribute(
    'data-visibility',
    'reader',
  );
  expect(hasPart(region, 'stack')).toBe(false);
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});
