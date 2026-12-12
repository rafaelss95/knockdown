import type { ReactNode } from 'react';
import '#source/client/design-system/avatar.css';

export enum AvatarSize {
  LARGE = 'large',
  MEDIUM = 'medium',
  SMALL = 'small',
}

export function Avatar(props: AvatarProps): ReactNode {
  return (
    <span
      aria-hidden={props.isDecorative === true ? 'true' : undefined}
      className="avatar"
      data-size={props.size}
    >
      {props.text}
    </span>
  );
}

type AvatarProps = {
  isDecorative?: boolean | undefined;
  size: AvatarSize;
  text: string;
};
