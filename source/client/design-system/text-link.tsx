import type { ReactNode } from 'react';
import type { IconKind } from '#source/client/design-system/icon.tsx';
import { Icon } from '#source/client/design-system/icon.tsx';

export function TextLink(props: TextLinkProps): ReactNode {
  return (
    <a className="text-link" href={props.href}>
      {props.icon == null ? null : <Icon kind={props.icon} />}
      {props.children}
    </a>
  );
}

type TextLinkProps = {
  children: ReactNode;
  href: string;
  icon?: IconKind | undefined;
};
