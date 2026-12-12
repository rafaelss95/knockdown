import type { ReactNode } from 'react';
import '#source/client/design-system/menu.css';
import '#source/client/design-system/separator.css';

export enum SeparatorLook {
  MENU = 'menu-divider',
  PLAIN = 'separator',
}

export function Separator(props: SeparatorProps): ReactNode {
  return <hr className={props.look ?? SeparatorLook.PLAIN} />;
}

type SeparatorProps = { readonly look?: SeparatorLook | undefined };
