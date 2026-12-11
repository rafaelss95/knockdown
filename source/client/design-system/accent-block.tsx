import type { ReactNode } from 'react';

export enum AccentTone {
  DANGER = 'danger',
  NEUTRAL = 'neutral',
  SUCCESS = 'success',
  WARNING = 'warning',
}

export function AccentBlock(props: AccentBlockProps): ReactNode {
  return (
    <div className="accent-block" data-tone={props.tone}>
      {props.children}
    </div>
  );
}

type AccentBlockProps = {
  children: ReactNode;
  tone: AccentTone;
};
