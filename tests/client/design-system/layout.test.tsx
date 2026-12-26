import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import {
  Alignment,
  Direction,
  Justification,
  SmallScreenLayout,
  Space,
  Stack,
  StackElement,
} from '#source/client/design-system/layout';
import { Paragraph } from '#source/client/design-system/typography';
import { screenCopy } from '#source/client/texts/screen-copy';
import { markupProblems } from '#tests/client/clean-markup';

test('stacks content in a row or a column with a gap from the spacing scale', () => {
  render(
    <>
      <Stack
        align={Alignment.CENTER}
        direction={Direction.ROW}
        element={StackElement.ASIDE}
        gap={Space.LARGE}
        isGrowing
        isWrapped
        justify={Justification.BETWEEN}
        label={screenCopy.filter.title}
        smallScreenLayout={SmallScreenLayout.COLUMN}
      >
        <Paragraph>{copy.common.reason}</Paragraph>
      </Stack>
      <Stack
        direction={Direction.COLUMN}
        element={StackElement.SECTION}
        label={screenCopy.address.city}
      >
        <Paragraph>{copy.action.move}</Paragraph>
      </Stack>
      <Stack element={StackElement.HEADER}>
        <Paragraph>{copy.app.loading}</Paragraph>
      </Stack>
    </>,
  );
  const row = screen.getByRole('complementary', { name: screenCopy.filter.title });
  expect(row).toHaveAttribute('data-direction', 'row');
  expect(row).toHaveAttribute('data-align', Alignment.CENTER);
  expect(row).toHaveAttribute('data-justify', Justification.BETWEEN);
  expect(row).toHaveAttribute('data-gap', Space.LARGE);
  expect(row).toHaveAttribute('data-grow', 'true');
  expect(row).toHaveAttribute('data-small-screen', 'column');
  expect(row).toHaveAttribute('data-wrap', 'true');
  const column = screen.getByRole('region', { name: screenCopy.address.city });
  expect(column).toHaveAttribute('data-direction', Direction.COLUMN);
  expect(column).toHaveAttribute('data-gap', Space.MEDIUM);
  expect(screen.getByRole('banner')).toHaveAttribute('data-gap', Space.MEDIUM);
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});
