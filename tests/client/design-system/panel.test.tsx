import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { Paragraph } from '#source/client/design-system/typography';
import { markupProblems } from '#tests/client/clean-markup';

test('names a panel region by a title that only screen readers hear', () => {
  render(
    <Panel isTitleHidden look={PanelStyle.FRAMED} title={copy.verdict.title}>
      <Paragraph>{copy.common.reason}</Paragraph>
    </Panel>,
  );
  const region = screen.getByRole('region', { name: copy.verdict.title });
  expect(region).toHaveAttribute('data-look', PanelStyle.FRAMED);
  expect(screen.getByRole('heading', { name: copy.verdict.title })).toHaveAttribute(
    'data-visibility',
    'reader',
  );
  expect(region.querySelector('.panel-head')).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
