import type { ReactNode } from 'react';

export enum BoxLook {
  ACCENT = 'accent',
  CALLOUT = 'callout',
  CENTERED = 'centered',
  MARK = 'mark',
  STATE = 'state',
  STRIP = 'strip',
  TOOLBAR = 'toolbar',
}

export enum BoxTone {
  ACTION = 'action',
  DANGER = 'danger',
  NEUTRAL = 'neutral',
  SUCCESS = 'success',
  WARNING = 'warning',
}

export function Box(props: BoxProps): ReactNode {
  return (
    <div className="box" data-look={props.look} data-tone={props.tone}>
      {props.children}
    </div>
  );
}

type BoxProps = {
  children: ReactNode;
  look: BoxLook;
  tone?: BoxTone | undefined;
};
