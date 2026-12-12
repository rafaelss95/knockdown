import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { Divider } from '#source/client/design-system/divider';
import { Space } from '#source/client/design-system/layout';
import {
  DefinitionList,
  DefinitionLook,
  List,
  ListLook,
  ListMarker,
} from '#source/client/design-system/list';
import { TextLink } from '#source/client/design-system/text-link';
import { screenCopy } from '#source/client/texts/screen-copy';
import { markupProblems } from '#tests/client/clean-markup';

test('lists items with bullets, numbers, or nothing, and announces an alert list', () => {
  render(
    <>
      <List.Root gap={Space.SMALL} look={ListLook.DIVIDED} marker={ListMarker.BULLET}>
        <List.Item>{copy.common.reason}</List.Item>
      </List.Root>
      <List.Root look={ListLook.BOXED} marker={ListMarker.NUMBER}>
        <List.Item>{copy.action.move}</List.Item>
      </List.Root>
      <List.Root isAnnounced look={ListLook.PLAIN} marker={ListMarker.NONE}>
        <List.Item>{screenCopy.address.city}</List.Item>
      </List.Root>
    </>,
  );
  const [bullets, numbers] = screen.getAllByRole('list');
  expect(bullets?.tagName).toBe('UL');
  expect(bullets).toHaveAttribute('data-look', ListLook.DIVIDED);
  expect(numbers?.tagName).toBe('OL');
  const alert = screen.getByRole('alert');
  expect(alert.tagName).toBe('UL');
  expect(alert).toHaveTextContent(screenCopy.address.city);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('pairs terms with their values on a grid or as a divided list', () => {
  const { container } = render(
    <>
      <DefinitionList.Root look={DefinitionLook.GRID}>
        <DefinitionList.Item term={screenCopy.address.city}>
          {copy.common.reason}
        </DefinitionList.Item>
      </DefinitionList.Root>
      <DefinitionList.Root look={DefinitionLook.DIVIDED}>
        <DefinitionList.Item term={screenCopy.filter.title}>{copy.action.move}</DefinitionList.Item>
      </DefinitionList.Root>
      <DefinitionList.Root look={DefinitionLook.ROWS}>
        <DefinitionList.Item term={copy.app.loading}>{copy.funnel.title}</DefinitionList.Item>
      </DefinitionList.Root>
      <DefinitionList.Root look={DefinitionLook.STACKED}>
        <DefinitionList.Item term={copy.action.remove}>{copy.action.save}</DefinitionList.Item>
      </DefinitionList.Root>
    </>,
  );
  const [gridTerm, dividedTerm] = screen.getAllByRole('term');
  expect(gridTerm).toHaveTextContent(screenCopy.address.city);
  expect(dividedTerm).toHaveTextContent(screenCopy.filter.title);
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
      <TextLink href="/grupos">{screenCopy.filter.title}</TextLink>
      <Divider />
    </>,
  );
  expect(screen.getByRole('link', { name: screenCopy.filter.title })).toHaveAttribute(
    'href',
    '/grupos',
  );
  expect(screen.getByRole('separator')).toBeInTheDocument();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
