import type { ReactNode } from 'react';
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import '#source/client/design-system/tooltip.css';

const OFFSET_IN_PIXELS = 6;

export function TooltipPopup(props: TooltipPopupProps): ReactNode {
  return (
    <BaseTooltip.Root
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          props.onClose();
        }
      }}
      open={props.isOpen}
    >
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner
          anchor={props.anchor}
          className="tooltip-positioner"
          sideOffset={OFFSET_IN_PIXELS}
        >
          <BaseTooltip.Popup
            className="tooltip"
            onPointerEnter={props.onPointerEnter}
            onPointerLeave={props.onPointerLeave}
          >
            {props.label}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}

export type TooltipPopupProps = {
  anchor: Element;
  isOpen: boolean;
  label: string;
  onClose: () => void;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
};
