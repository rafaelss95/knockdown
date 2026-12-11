import type { ReactNode } from 'react';
import { problemsOf } from '#source/client/api/transport.ts';
import { copy } from '#source/client/copy.ts';
import { useCurrentGroupId } from '#source/client/current-group.ts';
import { Button, ButtonLink, ButtonTone } from '#source/client/design-system/button.tsx';
import { EmptyState, EmptyTone } from '#source/client/design-system/empty-state.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { MissingScreen } from '#source/client/features/missing/missing-screen.tsx';
import { groupLotsPath, groupsPath } from '#source/client/paths.ts';
import { useSessionExpired } from '#source/client/session.ts';
import { ApiProblem } from '#source/contract/api.ts';

export function FailurePanel(props: FailurePanelProps): ReactNode {
  const groupId = useCurrentGroupId();
  const isSessionExpired = useSessionExpired();
  const problems = problemsOf(props.error);
  if (problems.includes(ApiProblem.MISSING)) {
    return <MissingScreen />;
  }
  if (problems.includes(ApiProblem.SIGNED_OUT) && isSessionExpired) {
    return (
      <div className="state-page" role="alert">
        <EmptyState
          icon={IconKind.LOG_OUT}
          text={copy.sessionExpiredHelp}
          title={copy.sessionExpiredTitle}
          tone={EmptyTone.QUIET}
        >
          <Button onClick={() => window.location.reload()}>{copy.signInWithGoogle}</Button>
        </EmptyState>
      </div>
    );
  }
  if (problems.includes(ApiProblem.SIGNED_OUT)) {
    return (
      <div className="state-page" role="alert">
        <EmptyState
          icon={IconKind.LOG_OUT}
          text={copy.signInHelp}
          title={copy.signInTitle}
          tone={EmptyTone.QUIET}
        />
      </div>
    );
  }
  return (
    <div className="state-page" role="alert">
      <EmptyState
        icon={IconKind.STOP}
        text={copy.failedHelp}
        title={copy.failedTitle}
        tone={EmptyTone.ERROR}
      >
        <Button onClick={props.onRetry}>{copy.tryAgain}</Button>
        <ButtonLink
          href={groupId == null ? groupsPath() : groupLotsPath(groupId)}
          tone={ButtonTone.TEXT}
        >
          {copy.goToLots}
        </ButtonLink>
      </EmptyState>
    </div>
  );
}

type FailurePanelProps = {
  error: unknown;
  onRetry: () => void;
};
