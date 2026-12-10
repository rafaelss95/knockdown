import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

export function Field(props: FieldProps): JSX.Element {
  return (
    <label class="field">
      <span class="field-label">{props.label}</span>
      {props.children}
      <Show
        fallback={
          <Show when={props.hint != null}>
            <span class="field-hint">{props.hint}</span>
          </Show>
        }
        when={props.error != null}
      >
        {(error) => (
          <span class="field-error" role="alert">
            {error()}
          </span>
        )}
      </Show>
    </label>
  );
}

type FieldProps = {
  children?: JSX.Element;
  error?: string | null;
  hint?: string | null;
  label: string;
};
