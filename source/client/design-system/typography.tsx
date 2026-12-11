import type { ReactNode } from 'react';
import { createElement } from 'react';

export enum TextSize {
  BODY = 'body',
  CAPTION = 'caption',
  DISPLAY = 'display',
  LARGE = 'large',
  MEDIUM = 'medium',
  SMALL = 'small',
  TINY = 'tiny',
  TITLE = 'title',
}

export enum TextTone {
  DANGER = 'danger',
  DEFAULT = 'default',
  EMPHASIS = 'emphasis',
  FAINT = 'faint',
  HIGHLIGHT = 'highlight',
  SOFT = 'soft',
  SUCCESS = 'success',
}

export enum TextWeight {
  BOLD = 'bold',
  MEDIUM = 'medium',
  REGULAR = 'regular',
  SEMIBOLD = 'semibold',
}

export enum HeadingLevel {
  FOUR = 4,
  ONE = 1,
  THREE = 3,
  TWO = 2,
}

export function Paragraph(props: TextProps): ReactNode {
  return <TextElement element="p" look={props} />;
}

export function Text(props: TextProps): ReactNode {
  return <TextElement element="span" look={props} />;
}

export function Heading(props: HeadingProps): ReactNode {
  return (
    <TextElement
      element={headingElement(props.level)}
      id={props.id}
      look={{ weight: TextWeight.SEMIBOLD, ...props }}
    />
  );
}

function TextElement(props: TextElementProps): ReactNode {
  const { look } = props;
  return createElement(
    props.element,
    {
      className: 'text',
      'data-example': look.isExample === true ? 'true' : undefined,
      'data-label': look.isLabel === true ? 'true' : undefined,
      'data-numeric': look.isNumeric === true ? 'true' : undefined,
      'data-size': look.size,
      'data-tone': look.tone === TextTone.DEFAULT ? undefined : look.tone,
      'data-weight': look.weight,
      'data-wrap': look.isSingleLine === true ? 'none' : undefined,
      id: props.id,
    },
    look.children,
  );
}

function headingElement(level: HeadingLevel): string {
  switch (level) {
    case HeadingLevel.FOUR:
      return 'h4';
    case HeadingLevel.ONE:
      return 'h1';
    case HeadingLevel.THREE:
      return 'h3';
    case HeadingLevel.TWO:
      return 'h2';
  }
}

type TextProps = {
  children: ReactNode;
  isExample?: boolean | undefined;
  isLabel?: boolean | undefined;
  isNumeric?: boolean | undefined;
  isSingleLine?: boolean | undefined;
  size?: TextSize | undefined;
  tone?: TextTone | undefined;
  weight?: TextWeight | undefined;
};

type HeadingProps = HeadingPlace & TextProps;

type HeadingPlace = {
  id?: string | undefined;
  level: HeadingLevel;
};

type TextElementProps = {
  element: string;
  id?: string | undefined;
  look: TextProps;
};
