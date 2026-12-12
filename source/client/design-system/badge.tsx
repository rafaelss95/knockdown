import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import '#source/client/design-system/badge.css';
import type { Tone } from '#source/client/design-system/tone';

export enum BadgeLook {
  OUTLINE = 'outline',
}

export function Badge(props: BadgeProps): ReactNode {
  return (
    <span
      className="badge"
      data-example={props.isExample === true ? 'true' : undefined}
      data-look={props.look}
      data-tone={props.tone}
      data-weight={props.isStrong === true ? 'strong' : undefined}
    >
      {props.icon ? <props.icon /> : null}
      {props.children}
    </span>
  );
}

type BadgeProps = {
  children: ReactNode;
  icon?: IconComponent;
  isExample?: boolean;
  isStrong?: boolean;
  look?: BadgeLook;
  tone?: Tone;
};
