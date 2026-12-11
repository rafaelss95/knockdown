import type { ReactNode } from 'react';
import type { IconKind } from '#source/client/design-system/icon.tsx';
import { Icon } from '#source/client/design-system/icon.tsx';

export enum BadgeTone {
  ACCENT = 'accent',
  DANGER = 'danger',
  NEUTRAL = 'neutral',
  OUTLINE = 'outline',
  SUCCESS = 'success',
  WARNING = 'warning',
}

export function Badge(props: BadgeProps): ReactNode {
  return (
    <span
      className="badge"
      data-example={props.isExample === true ? 'true' : undefined}
      data-tone={props.tone === BadgeTone.NEUTRAL ? undefined : props.tone}
      data-weight={props.isStrong === true ? 'strong' : undefined}
    >
      {props.icon ? <Icon kind={props.icon} /> : null}
      {props.children}
    </span>
  );
}

type BadgeProps = {
  children: ReactNode;
  icon?: IconKind;
  isExample?: boolean;
  isStrong?: boolean;
  tone: BadgeTone;
};
