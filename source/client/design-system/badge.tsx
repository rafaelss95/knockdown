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
      data-look={props.look}
      data-part="badge"
      data-tone={props.tone}
      data-weight={props.isStrong === true ? 'strong' : undefined}
      data-wrap={props.isMultiline === true ? 'lines' : undefined}
    >
      {props.icon ? <props.icon /> : null}
      {props.children}
    </span>
  );
}

type BadgeProps = {
  children: ReactNode;
  icon?: IconComponent;
  isMultiline?: boolean;
  isStrong?: boolean;
  look?: BadgeLook;
  tone?: Tone;
};
