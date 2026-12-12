import type { ReactNode } from 'react';
import { createElement } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';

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

export enum LiveMode {
  POLITE = 'polite',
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

export function Text(props: LabelTextProps): ReactNode {
  return <TextElement element="span" id={props.id} look={props} />;
}

export function Subheading(props: SubheadingProps): ReactNode {
  return (
    <TextElement
      element="h3"
      look={{ children: props.children, size: TextSize.BODY, weight: TextWeight.SEMIBOLD }}
    />
  );
}

export function Status(props: TextProps): ReactNode {
  return <TextElement element="output" look={props} />;
}

export function Time(props: TimeProps): ReactNode {
  return <TextElement dateTime={props.dateTime} element="time" look={props} />;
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
      'aria-live': look.live,
      className: 'text',
      'data-example': look.isExample === true ? 'true' : undefined,
      'data-icon': look.icon == null ? undefined : 'true',
      'data-label': look.isLabel === true ? 'true' : undefined,
      'data-numeric': look.isNumeric === true ? 'true' : undefined,
      'data-size': look.size,
      'data-tone': look.tone,
      'data-visibility': look.isReaderOnly === true ? 'reader' : undefined,
      'data-weight': look.weight,
      'data-wrap': wrapOf(look),
      dateTime: props.dateTime,
      id: props.id,
    },
    look.icon == null ? null : <look.icon />,
    look.children,
  );
}

function wrapOf(look: TextProps): string | undefined {
  if (look.isSingleLine === true) {
    return 'none';
  }
  return look.hasLineBreaks === true ? 'lines' : undefined;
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
  readonly children: ReactNode;
  readonly hasLineBreaks?: boolean | undefined;
  readonly icon?: IconComponent | undefined;
  readonly isExample?: boolean | undefined;
  readonly isLabel?: boolean | undefined;
  readonly isNumeric?: boolean | undefined;
  readonly isReaderOnly?: boolean | undefined;
  readonly isSingleLine?: boolean | undefined;
  readonly live?: LiveMode | undefined;
  readonly size?: TextSize | undefined;
  readonly tone?: TextTone | undefined;
  readonly weight?: TextWeight | undefined;
};

type HeadingProps = HeadingPlace & TextProps;

type LabelTextProps = TextProps & TextTarget;

type SubheadingProps = { readonly children: ReactNode };

type TimeProps = TimeMoment & TextProps;

type TimeMoment = { readonly dateTime: string };

type HeadingPlace = { readonly id?: string | undefined; readonly level: HeadingLevel };

type TextTarget = { readonly id?: string | undefined };

type TextElementProps = {
  readonly dateTime?: string | undefined;
  readonly element: string;
  readonly id?: string | undefined;
  readonly look: TextProps;
};
