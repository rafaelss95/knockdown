import type { ReactNode } from 'react';

export enum TextTone {
  EMPTY = 'empty',
  MUTED = 'muted',
  NOTE = 'note',
  WARNING = 'warning',
}

export function Text(props: TextProps): ReactNode {
  const className = classOf(props.tone);
  const example = props.isExample === true ? 'true' : undefined;
  return props.isInline === true ? (
    <span className={className} data-example={example}>
      {props.children}
    </span>
  ) : (
    <p className={className} data-example={example}>
      {props.children}
    </p>
  );
}

function classOf(tone: TextTone): string {
  switch (tone) {
    case TextTone.EMPTY:
      return 'empty';
    case TextTone.MUTED:
      return 'muted';
    case TextTone.NOTE:
      return 'panel-note';
    case TextTone.WARNING:
      return 'warning';
  }
}

type TextProps = {
  children: ReactNode;
  isExample?: boolean | undefined;
  isInline?: boolean | undefined;
  tone: TextTone;
};
