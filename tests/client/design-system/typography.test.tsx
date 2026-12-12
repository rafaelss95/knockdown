import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import {
  Heading,
  HeadingLevel,
  Paragraph,
  Text,
  TextSize,
  TextWeight,
} from '#source/client/design-system/typography';
import { screenCopy } from '#source/client/texts/screen-copy';
import { markupProblems } from '#tests/client/clean-markup';

test('writes paragraphs and inline text on the type scale', () => {
  render(
    <>
      <Paragraph size={TextSize.LARGE} tone={Emphasis.SOFT} weight={TextWeight.MEDIUM}>
        {copy.common.reason}
      </Paragraph>
      <Text
        isExample
        isLabel
        isNumeric
        isReaderOnly
        isSingleLine
        size={TextSize.TINY}
        tone={Emphasis.DEFAULT}
      >
        {copy.action.move}
      </Text>
    </>,
  );
  const paragraph = screen.getByText(copy.common.reason);
  expect(paragraph.tagName).toBe('P');
  expect(paragraph).toHaveAttribute('data-size', TextSize.LARGE);
  expect(paragraph).toHaveAttribute('data-tone', Emphasis.SOFT);
  expect(paragraph).toHaveAttribute('data-weight', TextWeight.MEDIUM);
  const text = screen.getByText(copy.action.move);
  expect(text.tagName).toBe('SPAN');
  expect(text).toHaveAttribute('data-tone', Emphasis.DEFAULT);
  expect(text).toHaveAttribute('data-example', 'true');
  expect(text).toHaveAttribute('data-label', 'true');
  expect(text).toHaveAttribute('data-numeric', 'true');
  expect(text).toHaveAttribute('data-wrap', 'none');
  expect(text).toHaveAttribute('data-visibility', 'reader');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('paints text in every tone of the palette', () => {
  const tones = [
    Tone.DANGER,
    Tone.ACCENT,
    Emphasis.FAINT,
    Tone.WARNING,
    Emphasis.SOFT,
    Tone.SUCCESS,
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
    [HeadingLevel.ONE, screenCopy.filter.title, TextSize.DISPLAY],
    [HeadingLevel.TWO, screenCopy.address.city, TextSize.TITLE],
    [HeadingLevel.THREE, copy.common.reason, TextSize.MEDIUM],
    [HeadingLevel.FOUR, copy.action.move, TextSize.SMALL],
  ] as const;
  render(
    <>
      {levels.map(([level, title, size]) => (
        <Heading id={title} key={level} level={level} size={size}>
          {title}
        </Heading>
      ))}
      <Heading level={HeadingLevel.TWO} size={TextSize.CAPTION} weight={TextWeight.BOLD}>
        {copy.app.loading}
      </Heading>
    </>,
  );
  for (const [level, title] of levels) {
    const heading = screen.getByRole('heading', { level, name: title });
    expect(heading).toHaveAttribute('data-weight', TextWeight.SEMIBOLD);
    expect(heading).toHaveAttribute('id', title);
  }
  expect(screen.getByRole('heading', { name: copy.app.loading })).toHaveAttribute(
    'data-weight',
    TextWeight.BOLD,
  );
});
