import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import '#source/client/design-system/badge.css';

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
      data-tone={props.tone}
      data-weight={props.isStrong === true ? 'strong' : undefined}
    >
      {props.icon ? <props.icon /> : null}
      {props.children}
    </span>
  );
}

type BadgeProps = {
  readonly children: ReactNode;
  readonly icon?: IconComponent;
  readonly isExample?: boolean;
  readonly isStrong?: boolean;
  readonly tone: BadgeTone;
};
