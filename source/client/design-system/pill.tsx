import type { ReactNode } from 'react';
import { Tooltip } from '#source/client/design-system/tooltip';
import '#source/client/design-system/pill.css';

export enum PillTone {
  DANGER = 'danger',
  DEFAULT = 'default',
  NEUTRAL = 'neutral',
  QUIET = 'quiet',
  SUCCESS = 'success',
  WARNING = 'warning',
}

export function Pill(props: PillProps): ReactNode {
  const pill = (
    <span
      className="pill"
      data-look={props.avatar == null ? undefined : 'avatar'}
      data-tone={props.tone}
    >
      {props.avatar}
      {props.children}
    </span>
  );
  return props.tooltip == null ? pill : <Tooltip label={props.tooltip}>{pill}</Tooltip>;
}

type PillProps = {
  readonly avatar?: ReactNode;
  readonly children: ReactNode;
  readonly tone: PillTone;
  readonly tooltip?: string | undefined;
};
