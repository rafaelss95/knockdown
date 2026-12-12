import type { ReactNode } from 'react';
import '#source/client/design-system/pill.css';

export enum PillTone {
  DEFAULT = 'default',
  QUIET = 'quiet',
  WARNING = 'warning',
}

export function Pill(props: PillProps): ReactNode {
  return (
    <span className="pill" data-tone={props.tone}>
      {props.children}
    </span>
  );
}

type PillProps = {
  children: ReactNode;
  tone: PillTone;
};
