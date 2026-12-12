import type { ReactNode } from 'react';
import { problemsOf } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import { useCurrentGroupId } from '#source/client/current-group';
import { Button, ButtonLink, ButtonTone } from '#source/client/design-system/button';
import { EmptyState, EmptyTone } from '#source/client/design-system/empty-state';
import { LogOutIcon, StopIcon } from '#source/client/design-system/icon';
import { StatePage } from '#source/client/design-system/state-page';
import { MissingScreen } from '#source/client/features/common/missing-screen';
import { groupLotsPath, groupsPath } from '#source/client/paths';
import { useSessionExpired } from '#source/client/session';
import { ApiProblem } from '#source/contract/api';

export function FailurePanel(props: FailurePanelProps): ReactNode {
  const groupId = useCurrentGroupId();
  const isSessionExpired = useSessionExpired();
  const problems = problemsOf(props.error);
  if (problems.includes(ApiProblem.MISSING)) {
    return <MissingScreen />;
  }
  if (problems.includes(ApiProblem.SIGNED_OUT) && isSessionExpired) {
    return <SessionExpiredPage />;
  }
  if (problems.includes(ApiProblem.SIGNED_OUT)) {
    return (
      <StatePage isAnnounced>
        <EmptyState
          icon={LogOutIcon}
          text={copy.account.signInHelp}
          title={copy.account.signInTitle}
          tone={EmptyTone.QUIET}
        />
      </StatePage>
    );
  }
  return (
    <StatePage isAnnounced>
      <EmptyState
        icon={StopIcon}
        text={copy.app.failedHelp}
        title={copy.app.failedTitle}
        tone={EmptyTone.ERROR}
      >
        <Button onClick={props.onRetry}>{copy.action.tryAgain}</Button>
        <ButtonLink
          href={groupId == null ? groupsPath() : groupLotsPath(groupId)}
          tone={ButtonTone.TEXT}
        >
          {copy.lot.goTo}
        </ButtonLink>
      </EmptyState>
    </StatePage>
  );
}

export function SessionExpiredPage(): ReactNode {
  return (
    <StatePage isAnnounced>
      <EmptyState
        icon={LogOutIcon}
        text={copy.account.sessionExpiredHelp}
        title={copy.account.sessionExpiredTitle}
        tone={EmptyTone.QUIET}
      >
        <Button
          onClick={() => {
            window.location.reload();
          }}
        >
          {copy.account.signInWithGoogle}
        </Button>
      </EmptyState>
    </StatePage>
  );
}

type FailurePanelProps = { error: unknown; onRetry: () => void };
