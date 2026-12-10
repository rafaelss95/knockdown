import type { JSX } from "@solidjs/web";
import { createEffect, Show } from "solid-js";
import { Icon, IconName } from "#source/client/components/icon.tsx";

export function Dialog(props: DialogProps): JSX.Element {
  createEffect(
    () => props.open,
    (open) => {
      if (!open) {
        return;
      }
      const onKey = (event: KeyboardEvent): void => {
        if (event.key === "Escape") {
          props.onClose();
        }
      };
      document.addEventListener("keydown", onKey);
      return () => {
        document.removeEventListener("keydown", onKey);
      };
    },
  );
  return (
    <Show when={props.open}>
      <div
        class="dialog-backdrop"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            props.onClose();
          }
        }}
      >
        <div aria-labelledby="dialog-title" aria-modal="true" class="dialog" role="dialog">
          <div class="heading-row">
            <h2 class="dialog-title" id="dialog-title">
              {props.title}
            </h2>
            <button
              aria-label={props.closeLabel}
              class="icon-button"
              onClick={props.onClose}
              type="button"
            >
              <Icon name={IconName.CLOSE} />
            </button>
          </div>
          {props.children}
        </div>
      </div>
    </Show>
  );
}

type DialogProps = {
  children?: JSX.Element;
  closeLabel: string;
  onClose: () => void;
  open: boolean;
  title: string;
};
