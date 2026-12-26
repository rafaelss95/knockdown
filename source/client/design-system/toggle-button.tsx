import type { ReactNode } from 'react';
import '#source/client/design-system/button.css';

export enum ToggleLook {
  SEGMENT = 'segment',
  VIEW = 'view',
}

export function ToggleButton(props: ToggleButtonProps): ReactNode {
  return (
    <button
      aria-pressed={props.isPressed}
      className="toggle"
      data-look={props.look}
      onClick={props.onClick}
      type="button"
    >
      {props.children}
    </button>
  );
}

type ToggleButtonProps = {
  children: ReactNode;
  isPressed: boolean;
  look: ToggleLook;
  onClick: () => void;
};
