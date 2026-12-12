import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import '#source/client/design-system/avatar.css';
import type { Tone } from '#source/client/design-system/tone';

export enum AvatarSize {
  LARGE = 'large',
  MEDIUM = 'medium',
  SMALL = 'small',
  TINY = 'tiny',
}

export enum AvatarLook {
  HIGHLIGHTED = 'highlighted',
  MUTED = 'muted',
}

export function Avatar(props: AvatarProps): ReactNode {
  return (
    <span
      aria-hidden={props.isDecorative === true ? 'true' : undefined}
      className="avatar"
      data-look={props.look}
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
  look?: AvatarLook | undefined;
  size: AvatarSize;
  text?: string | undefined;
  tone?: Tone | undefined;
};
