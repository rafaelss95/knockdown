import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import '#source/client/design-system/avatar.css';

export enum AvatarSize {
  LARGE = 'large',
  MEDIUM = 'medium',
  SMALL = 'small',
  TINY = 'tiny',
}

export enum AvatarTone {
  DANGER = 'danger',
  HIGHLIGHTED = 'highlighted',
  MUTED = 'muted',
  NEUTRAL = 'neutral',
  SUCCESS = 'success',
}

export function Avatar(props: AvatarProps): ReactNode {
  return (
    <span
      aria-hidden={props.isDecorative === true ? 'true' : undefined}
      className="avatar"
      data-size={props.size}
      data-tone={props.tone}
    >
      {props.icon == null ? props.text : <props.icon />}
    </span>
  );
}

type AvatarProps = {
  icon?: IconComponent | undefined;
  isDecorative?: boolean | undefined;
  size: AvatarSize;
  text?: string | undefined;
  tone?: AvatarTone | undefined;
};
