import type { JSX } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import { Icon, IconName } from "#source/client/components/icon.tsx";
import { copy } from "#source/client/copy.ts";

const TOAST_DURATION_IN_MILLISECONDS = 4000;

export enum ToastTone {
  DANGER = "danger",
  SUCCESS = "success",
}

const [toasts, setToasts] = createSignal<readonly ToastItem[]>([]);
let nextToastId = 0;

export function showToast(tone: ToastTone, message: string): void {
  nextToastId += 1;
  const id = nextToastId;
  setToasts((current) => [...current, { id, message, tone }]);
  window.setTimeout(() => closeToast(id), TOAST_DURATION_IN_MILLISECONDS);
}

function closeToast(id: number): void {
  setToasts((current) => current.filter((toast) => toast.id !== id));
}

export function ToastRegion(): JSX.Element {
  return (
    <Show when={toasts().length > 0}>
      <div class="toast-region">
        <For each={toasts()}>
          {(toast) => (
            <div class="toast" data-tone={toast.tone} role="status">
              <span>{toast.message}</span>
              <button
                aria-label={copy.close}
                class="icon-button toast-close"
                onClick={() => closeToast(toast.id)}
                type="button"
              >
                <Icon name={IconName.CLOSE} />
              </button>
            </div>
          )}
        </For>
      </div>
    </Show>
  );
}

type ToastItem = {
  id: number;
  message: string;
  tone: ToastTone;
};
