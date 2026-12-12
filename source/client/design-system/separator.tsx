import type { ReactNode } from 'react';
import '#source/client/design-system/menu.css';
import '#source/client/design-system/separator.css';

export enum SeparatorLook {
  MENU = 'menu',
  PLAIN = 'plain',
}

export function Separator(props: SeparatorProps): ReactNode {
  return <hr className={separatorClass(props.look ?? SeparatorLook.PLAIN)} />;
}

function separatorClass(look: SeparatorLook): string {
  switch (look) {
    case SeparatorLook.MENU:
      return 'menu-divider';
    case SeparatorLook.PLAIN:
      return 'separator';
  }
}

type SeparatorProps = {
  look?: SeparatorLook | undefined;
};
