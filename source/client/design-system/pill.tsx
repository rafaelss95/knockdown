import type { ReactNode } from 'react';
import '#source/client/design-system/pill.css';
import type { Tone } from '#source/client/design-system/tone';
import { Tooltip } from '#source/client/design-system/tooltip';

export enum PillLook {
  QUIET = 'quiet',
}

export function Pill(props: PillProps): ReactNode {
  const pill = (
    <span
      className="pill"
      data-look={props.avatar == null ? props.look : 'avatar'}
      data-part="pill"
      data-tone={props.tone}
    >
      {props.avatar}
      {props.children}
    </span>
  );
  return props.tooltip == null ? pill : <Tooltip label={props.tooltip}>{pill}</Tooltip>;
}

type PillProps = {
  avatar?: ReactNode;
  children: ReactNode;
  look?: PillLook | undefined;
  tone?: Tone | undefined;
  tooltip?: string | undefined;
};
