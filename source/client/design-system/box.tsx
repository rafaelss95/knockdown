import type { ReactNode } from 'react';

export enum BoxLook {
  ACCENT = 'accent',
  CALLOUT = 'callout',
  CENTERED = 'centered',
  STATE = 'state',
  STRIP = 'strip',
  TOOLBAR = 'toolbar',
}

export enum BoxTone {
  DANGER = 'danger',
  NEUTRAL = 'neutral',
  SUCCESS = 'success',
  WARNING = 'warning',
}

export function Box(props: BoxProps): ReactNode {
  return (
    <div
      className="box"
      data-look={props.look}
      data-tone={props.tone}
      role={props.isAlert === true ? 'alert' : undefined}
    >
      {props.children}
    </div>
  );
}

type BoxProps = {
  children: ReactNode;
  isAlert?: boolean | undefined;
  look: BoxLook;
  tone?: BoxTone | undefined;
};
