import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { problemsOf } from "#source/client/api/transport.ts";
import { copy } from "#source/client/copy.ts";
import { MissingScreen } from "#source/client/screens/missing.tsx";
import { ApiProblem } from "#source/contract/api.ts";

export function FailurePanel(props: FailurePanelProps): JSX.Element {
  return (
    <Show
      fallback={
        <section class="panel" role="alert">
          <h1>{copy.failedTitle}</h1>
          <p>{copy.failedHelp}</p>
          <p>
            <button class="button" onClick={() => props.onRetry()} type="button">
              {copy.tryAgain}
            </button>
          </p>
        </section>
      }
      when={problemsOf(props.error).includes(ApiProblem.MISSING)}
    >
      <MissingScreen />
    </Show>
  );
}

type FailurePanelProps = {
  error: unknown;
  onRetry: () => void;
};
