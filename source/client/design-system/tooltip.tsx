import type { ReactElement, ReactNode } from 'react';
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import '#source/client/design-system/tooltip.css';

const OPEN_DELAY_IN_MILLISECONDS = 300;
const OFFSET_IN_PIXELS = 6;

export function TooltipProvider(props: TooltipProviderProps): ReactNode {
  return (
    <BaseTooltip.Provider delay={OPEN_DELAY_IN_MILLISECONDS}>{props.children}</BaseTooltip.Provider>
  );
}

export function Tooltip(props: TooltipProps): ReactNode {
  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger render={props.children} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner className="tooltip-positioner" sideOffset={OFFSET_IN_PIXELS}>
          <BaseTooltip.Popup className="tooltip">{props.label}</BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}

type TooltipProps = { readonly children: ReactElement; readonly label: string };

type TooltipProviderProps = { readonly children: ReactNode };
