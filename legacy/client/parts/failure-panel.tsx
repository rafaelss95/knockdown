import type { JSX } from "@solidjs/web";
import { Match, Switch } from "solid-js";
import { problemsOf } from "#source/client/api/transport.ts";
import { copy } from "#source/client/copy.ts";
import { MissingScreen } from "#source/client/screens/missing.tsx";
import { ApiProblem } from "#source/contract/api.ts";

export function FailurePanel(props: FailurePanelProps): JSX.Element {
  const hasProblem = (problem: ApiProblem): boolean => problemsOf(props.error).includes(problem);
  return (
    <Switch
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
    >
      <Match when={hasProblem(ApiProblem.MISSING)}>
        <MissingScreen />
      </Match>
      <Match when={hasProblem(ApiProblem.SIGNED_OUT)}>
        <section class="panel" role="alert">
          <h1>{copy.signInTitle}</h1>
          <p>{copy.signInHelp}</p>
        </section>
      </Match>
    </Switch>
  );
}

type FailurePanelProps = {
  error: unknown;
  onRetry: () => void;
};
