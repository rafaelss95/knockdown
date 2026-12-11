import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy.ts';
import { Space } from '#source/client/design-system/layout.tsx';
import {
  Definition,
  DefinitionList,
  List,
  ListItem,
  ListMarker,
} from '#source/client/design-system/list.tsx';
import { Separator } from '#source/client/design-system/separator.tsx';
import { TextLink } from '#source/client/design-system/text-link.tsx';
import { markupProblems } from '#tests/client/clean-markup.ts';

test('lists items with bullets, numbers, or nothing, and announces an alert list', () => {
  render(
    <>
      <List gap={Space.SMALL} isDivided marker={ListMarker.BULLET}>
        <ListItem>{copy.reason}</ListItem>
      </List>
      <List marker={ListMarker.NUMBER}>
        <ListItem>{copy.move}</ListItem>
      </List>
      <List isAlert marker={ListMarker.NONE}>
        <ListItem>{copy.city}</ListItem>
      </List>
    </>,
  );
  const [bullets, numbers] = screen.getAllByRole('list');
  expect(bullets?.tagName).toBe('UL');
  expect(bullets).toHaveAttribute('data-divided', 'true');
  expect(numbers?.tagName).toBe('OL');
  const alert = screen.getByRole('alert');
  expect(alert.tagName).toBe('UL');
  expect(alert).toHaveTextContent(copy.city);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('pairs terms with their values on a grid or as a divided list', () => {
  const { container } = render(
    <>
      <DefinitionList isGrid>
        <Definition term={copy.city}>{copy.reason}</Definition>
      </DefinitionList>
      <DefinitionList isDivided>
        <Definition term={copy.filters}>{copy.move}</Definition>
      </DefinitionList>
    </>,
  );
  const [gridTerm, dividedTerm] = screen.getAllByRole('term');
  expect(gridTerm).toHaveTextContent(copy.city);
  expect(dividedTerm).toHaveTextContent(copy.filters);
  const [gridValue, dividedValue] = screen.getAllByRole('definition');
  expect(gridValue).toHaveTextContent(copy.reason);
  expect(dividedValue).toHaveTextContent(copy.move);
  expect(container.querySelector('[data-columns="true"]')).not.toBeNull();
  expect(container.querySelector('[data-divided="true"]')).not.toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('links inline text and separates blocks with a rule', () => {
  render(
    <>
      <TextLink href="/grupos">{copy.filters}</TextLink>
      <Separator />
    </>,
  );
  expect(screen.getByRole('link', { name: copy.filters })).toHaveAttribute('href', '/grupos');
  expect(screen.getByRole('separator')).toBeInTheDocument();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
