import type { ReactNode } from 'react';
import '#source/client/design-system/divider.css';
import '#source/client/design-system/menu.css';

export enum DividerLook {
  MENU = 'menu',
  PLAIN = 'plain',
}

export function Divider(props: DividerProps): ReactNode {
  return <hr className={dividerClass(props.look ?? DividerLook.PLAIN)} />;
}

function dividerClass(look: DividerLook): string {
  switch (look) {
    case DividerLook.MENU:
      return 'menu-divider';
    case DividerLook.PLAIN:
      return 'divider';
  }
}

type DividerProps = { look?: DividerLook | undefined };
