import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import { problemText } from "#source/client/copy.ts";

export function ProblemList(props: ProblemListProps): JSX.Element {
  return (
    <Show when={props.problems.length > 0}>
      <ul class="stack" role="alert">
        <For each={props.problems}>
          {(problem) => <li class="warning">{problemText(problem)}</li>}
        </For>
      </ul>
    </Show>
  );
}

type ProblemListProps = {
  problems: readonly string[];
};
