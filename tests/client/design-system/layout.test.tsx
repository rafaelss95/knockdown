import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import {
  Alignment,
  ColumnSize,
  Direction,
  Grid,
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
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('names every alignment and element a stack can take', () => {
  const alignments = [
    Alignment.BASELINE,
    Alignment.CENTER,
    Alignment.END,
    Alignment.START,
    Alignment.STRETCH,
  ] as const;
  const justifications = [
    Justification.BETWEEN,
    Justification.CENTER,
    Justification.END,
    Justification.START,
  ] as const;
  const { container } = render(
    <>
      {alignments.map((alignment) => (
        <Stack align={alignment} key={alignment}>
          <Paragraph>{alignment}</Paragraph>
        </Stack>
      ))}
      {justifications.map((justification) => (
        <Stack element={StackElement.ARTICLE} justify={justification} key={justification}>
          <Paragraph>{justification}</Paragraph>
        </Stack>
      ))}
      <Stack element={StackElement.ASIDE} gap={Space.NONE}>
        <Paragraph>{copy.common.reason}</Paragraph>
      </Stack>
      <Stack element={StackElement.HEADER} gap={Space.XXSMALL}>
        <Paragraph>{copy.action.move}</Paragraph>
      </Stack>
      <Stack element={StackElement.FOOTER} gap={Space.XSMALL}>
        <Paragraph>{screenCopy.address.city}</Paragraph>
      </Stack>
      <Stack element={StackElement.DIV} gap={Space.SMALL}>
        <Paragraph>{screenCopy.filter.title}</Paragraph>
      </Stack>
      <Stack gap={Space.XLARGE}>
        <Paragraph>{copy.app.loading}</Paragraph>
      </Stack>
      <Stack gap={Space.XXLARGE}>
        <Paragraph>{copy.funnel.title}</Paragraph>
      </Stack>
    </>,
  );
  expect(container.querySelectorAll('[data-align]')).toHaveLength(alignments.length);
  expect(container.querySelectorAll('article[data-justify]')).toHaveLength(justifications.length);
  expect(container.querySelector('aside')).toHaveAttribute('data-gap', Space.NONE);
  expect(container.querySelector('header')).toHaveAttribute('data-gap', Space.XXSMALL);
  expect(container.querySelector('footer')).toHaveAttribute('data-gap', Space.XSMALL);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('lays items on a grid whose columns grow from a minimum size', () => {
  const sizes = [ColumnSize.LARGE, ColumnSize.MEDIUM, ColumnSize.SMALL] as const;
  const { container } = render(
    <>
      {sizes.map((size) => (
        <Grid columnSize={size} key={size}>
          <Paragraph>{size}</Paragraph>
        </Grid>
      ))}
    </>,
  );
  for (const size of sizes) {
    expect(container.querySelector(`[data-columns="${size}"]`)).toHaveAttribute(
      'data-gap',
      Space.MEDIUM,
    );
  }
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
