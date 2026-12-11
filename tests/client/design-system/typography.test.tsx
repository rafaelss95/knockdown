import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy.ts';
import {
  Heading,
  HeadingLevel,
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography.tsx';
import { markupProblems } from '#tests/client/clean-markup.ts';

test('writes paragraphs and inline text on the type scale', () => {
  render(
    <>
      <Paragraph size={TextSize.LARGE} tone={TextTone.SOFT} weight={TextWeight.MEDIUM}>
        {copy.reason}
      </Paragraph>
      <Text
        isExample
        isLabel
        isNumeric
        isReaderOnly
        isSingleLine
        size={TextSize.TINY}
        tone={TextTone.DEFAULT}
      >
        {copy.move}
      </Text>
    </>,
  );
  const paragraph = screen.getByText(copy.reason);
  expect(paragraph.tagName).toBe('P');
  expect(paragraph).toHaveAttribute('data-size', TextSize.LARGE);
  expect(paragraph).toHaveAttribute('data-tone', TextTone.SOFT);
  expect(paragraph).toHaveAttribute('data-weight', TextWeight.MEDIUM);
  const text = screen.getByText(copy.move);
  expect(text.tagName).toBe('SPAN');
  expect(text).toHaveAttribute('data-tone', TextTone.DEFAULT);
  expect(text).toHaveAttribute('data-example', 'true');
  expect(text).toHaveAttribute('data-label', 'true');
  expect(text).toHaveAttribute('data-numeric', 'true');
  expect(text).toHaveAttribute('data-wrap', 'none');
  expect(text).toHaveAttribute('data-visibility', 'reader');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('paints text in every tone of the palette', () => {
  const tones = [
    TextTone.DANGER,
    TextTone.EMPHASIS,
    TextTone.FAINT,
    TextTone.HIGHLIGHT,
    TextTone.SOFT,
    TextTone.SUCCESS,
  ] as const;
  render(
    <>
      {tones.map((tone) => (
        <Text key={tone} size={TextSize.BODY} tone={tone}>
          {tone}
        </Text>
      ))}
    </>,
  );
  for (const tone of tones) {
    expect(screen.getByText(tone)).toHaveAttribute('data-tone', tone);
  }
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('ranks headings from the page title down and gives them a semibold default', () => {
  const levels = [
    [HeadingLevel.ONE, copy.filters, TextSize.DISPLAY],
    [HeadingLevel.TWO, copy.city, TextSize.TITLE],
    [HeadingLevel.THREE, copy.reason, TextSize.MEDIUM],
    [HeadingLevel.FOUR, copy.move, TextSize.SMALL],
  ] as const;
  render(
    <>
      {levels.map(([level, title, size]) => (
        <Heading id={title} key={level} level={level} size={size}>
          {title}
        </Heading>
      ))}
      <Heading level={HeadingLevel.TWO} size={TextSize.CAPTION} weight={TextWeight.BOLD}>
        {copy.loading}
      </Heading>
    </>,
  );
  for (const [level, title] of levels) {
    const heading = screen.getByRole('heading', { level, name: title });
    expect(heading).toHaveAttribute('data-weight', TextWeight.SEMIBOLD);
    expect(heading).toHaveAttribute('id', title);
  }
  expect(screen.getByRole('heading', { name: copy.loading })).toHaveAttribute(
    'data-weight',
    TextWeight.BOLD,
  );
});
