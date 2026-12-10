import type { JSX } from '@solidjs/web';
import { Match, Switch } from 'solid-js';
import { problemsOf } from '#source/client/api/transport.ts';
import { copy } from '#source/client/copy.ts';
import { currentGroupId } from '#source/client/current-group.ts';
import { Button, ButtonLink, ButtonTone } from '#source/client/parts/button.tsx';
import { EmptyState, EmptyTone } from '#source/client/parts/empty-state.tsx';
import { IconKind } from '#source/client/parts/icon.tsx';
import { groupLotsPath, groupsPath } from '#source/client/paths.ts';
import { MissingScreen } from '#source/client/screens/missing.tsx';
import { ApiProblem } from '#source/contract/api.ts';

export function FailurePanel(props: FailurePanelProps): JSX.Element {
  const groupId = currentGroupId();
  const hasProblem = (problem: ApiProblem): boolean => problemsOf(props.error).includes(problem);
  const lotsPath = (): string => {
    const id = groupId();
    return id == null ? groupsPath() : groupLotsPath(id);
  };
  return (
    <Switch
      fallback={
        <div class="state-page" role="alert">
          <EmptyState
            icon={IconKind.STOP}
            text={copy.failedHelp}
            title={copy.failedTitle}
            tone={EmptyTone.ERROR}
          >
            <Button onClick={() => props.onRetry()}>{copy.tryAgain}</Button>
            <ButtonLink href={lotsPath()} tone={ButtonTone.TEXT}>
              {copy.backToLots}
            </ButtonLink>
          </EmptyState>
        </div>
      }
    >
      <Match when={hasProblem(ApiProblem.MISSING)}>
        <MissingScreen />
      </Match>
      <Match when={hasProblem(ApiProblem.SIGNED_OUT)}>
        <div class="state-page" role="alert">
          <EmptyState
            icon={IconKind.LOG_OUT}
            text={copy.signInHelp}
            title={copy.signInTitle}
            tone={EmptyTone.QUIET}
          />
        </div>
      </Match>
    </Switch>
  );
}

type FailurePanelProps = {
  error: unknown;
  onRetry: () => void;
};
