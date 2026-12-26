import type {
  ComponentType,
  FocusEvent,
  KeyboardEvent,
  MouseEvent,
  PointerEvent,
  ReactElement,
  ReactNode,
} from 'react';
import { cloneElement, useEffect, useMemo, useState } from 'react';
import type { TooltipPopupProps } from '#source/client/design-system/tooltip-popup';
import { TooltipTurn } from '#source/client/design-system/tooltip-turn';

const CLOSE_KEY = 'Escape';
const TOUCH_POINTER = 'touch';

export function Tooltip(props: TooltipProps): ReactNode {
  const [frame, setFrame] = useState<TooltipFrame | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const turn = useMemo(() => new TooltipTurn(setIsOpen), []);
  useEffect(
    () => (): void => {
      turn.close();
    },
    [turn],
  );
  const prepare = async (anchor: Element): Promise<void> => {
    const popup = frame?.popup ?? (await loadedPopup());
    setFrame(popup == null ? null : { anchor, popup });
  };
  const Popup = frame?.popup;
  return (
    <>
      {cloneElement(
        props.children,
        tooltipHandlers(props.children.props, turn, {
          isShown: frame != null && isOpen,
          prepare: (anchor) => {
            prepare(anchor).catch(reportError);
          },
        }),
      )}
      {frame == null || Popup == null ? null : (
        <Popup
          anchor={frame.anchor}
          isOpen={isOpen}
          label={props.label}
          onClose={() => {
            turn.close();
          }}
          onPointerEnter={() => {
            turn.keep();
          }}
          onPointerLeave={() => {
            turn.closeSoon();
          }}
        />
      )}
    </>
  );
}

function tooltipHandlers(
  trigger: TooltipTriggerProps,
  turn: TooltipTurn,
  { isShown, prepare }: TooltipState,
): TooltipTriggerProps {
  return {
    onBlur: (event): void => {
      trigger.onBlur?.(event);
      turn.leave(event.currentTarget);
    },
    onClick: (event): void => {
      trigger.onClick?.(event);
      turn.close();
    },
    onFocus: (event): void => {
      trigger.onFocus?.(event);
      if (event.target.matches(':focus-visible') && !turn.isClosedAway) {
        prepare(event.currentTarget);
        turn.open();
      }
    },
    onKeyDown: (event): void => {
      trigger.onKeyDown?.(event);
      if (event.key === CLOSE_KEY && isShown) {
        event.preventDefault();
        event.stopPropagation();
        turn.close();
      }
    },
    onPointerDown: (event): void => {
      trigger.onPointerDown?.(event);
      turn.close();
    },
    onPointerEnter: (event): void => {
      trigger.onPointerEnter?.(event);
      if (event.pointerType !== TOUCH_POINTER) {
        prepare(event.currentTarget);
        turn.openSoon();
      }
    },
    onPointerLeave: (event): void => {
      trigger.onPointerLeave?.(event);
      turn.closeSoon();
    },
  };
}

async function loadedPopup(): Promise<ComponentType<TooltipPopupProps> | null> {
  try {
    const module = await import('#source/client/design-system/tooltip-popup');
    return module.TooltipPopup;
  } catch {
    return null;
  }
}

type TooltipFrame = { anchor: Element; popup: ComponentType<TooltipPopupProps> };

type TooltipState = { isShown: boolean; prepare: (anchor: Element) => void };

type TooltipProps = { children: ReactElement<TooltipTriggerProps>; label: string };

type TooltipTriggerProps = {
  onBlur?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  onClick?: ((event: MouseEvent<HTMLElement>) => void) | undefined;
  onFocus?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  onKeyDown?: ((event: KeyboardEvent<HTMLElement>) => void) | undefined;
  onPointerDown?: ((event: PointerEvent<HTMLElement>) => void) | undefined;
  onPointerEnter?: ((event: PointerEvent<HTMLElement>) => void) | undefined;
  onPointerLeave?: ((event: PointerEvent<HTMLElement>) => void) | undefined;
};
