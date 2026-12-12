import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { Space } from '#source/client/design-system/layout';
import {
  Definition,
  DefinitionList,
  DefinitionLook,
  List,
  ListLook,
  ListItem,
  ListMarker,
} from '#source/client/design-system/list';
import { Separator } from '#source/client/design-system/separator';
import { TextLink } from '#source/client/design-system/text-link';
import { markupProblems } from '#tests/client/clean-markup';

test('lists items with bullets, numbers, or nothing, and announces an alert list', () => {
  render(
    <>
      <List gap={Space.SMALL} look={ListLook.DIVIDED} marker={ListMarker.BULLET}>
        <ListItem>{copy.common.reason}</ListItem>
      </List>
      <List look={ListLook.BOXED} marker={ListMarker.NUMBER}>
        <ListItem>{copy.action.move}</ListItem>
      </List>
      <List isAnnounced look={ListLook.PLAIN} marker={ListMarker.NONE}>
        <ListItem>{copy.address.city}</ListItem>
      </List>
    </>,
  );
  const [bullets, numbers] = screen.getAllByRole('list');
  expect(bullets?.tagName).toBe('UL');
  expect(bullets).toHaveAttribute('data-look', ListLook.DIVIDED);
  expect(numbers?.tagName).toBe('OL');
  const alert = screen.getByRole('alert');
  expect(alert.tagName).toBe('UL');
  expect(alert).toHaveTextContent(copy.address.city);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('pairs terms with their values on a grid or as a divided list', () => {
  const { container } = render(
    <>
      <DefinitionList look={DefinitionLook.GRID}>
        <Definition term={copy.address.city}>{copy.common.reason}</Definition>
      </DefinitionList>
      <DefinitionList look={DefinitionLook.DIVIDED}>
        <Definition term={copy.filter.title}>{copy.action.move}</Definition>
      </DefinitionList>
      <DefinitionList look={DefinitionLook.ROWS}>
        <Definition term={copy.app.loading}>{copy.pipeline.triage}</Definition>
      </DefinitionList>
      <DefinitionList look={DefinitionLook.STACKED}>
        <Definition term={copy.action.remove}>{copy.action.save}</Definition>
      </DefinitionList>
    </>,
  );
  const [gridTerm, dividedTerm] = screen.getAllByRole('term');
  expect(gridTerm).toHaveTextContent(copy.address.city);
  expect(dividedTerm).toHaveTextContent(copy.filter.title);
  const [gridValue, dividedValue] = screen.getAllByRole('definition');
  expect(gridValue).toHaveTextContent(copy.common.reason);
  expect(dividedValue).toHaveTextContent(copy.action.move);
  expect(container.querySelector('[data-look="grid"]')).not.toBeNull();
  expect(container.querySelector('[data-look="divided"]')).not.toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('links inline text and separates blocks with a rule', () => {
  render(
    <>
      <TextLink href="/grupos">{copy.filter.title}</TextLink>
      <Separator />
    </>,
  );
  expect(screen.getByRole('link', { name: copy.filter.title })).toHaveAttribute('href', '/grupos');
  expect(screen.getByRole('separator')).toBeInTheDocument();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
