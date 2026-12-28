import type { ReactNode } from 'react';
import { problemsOf } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import { useCurrentGroupId } from '#source/client/current-group';
import { Button, ButtonLink, ButtonLook } from '#source/client/design-system/button';
import { EmptyState } from '#source/client/design-system/empty-state';
import { LogOutIcon, StopIcon } from '#source/client/design-system/icon';
import { StatePage } from '#source/client/design-system/state-page';
import { Tone } from '#source/client/design-system/tone';
import { MissingScreen } from '#source/client/features/common/missing-screen';
import { groupLotsPath, groupsPath, signOutPath } from '#source/client/paths';
import { useSessionExpired } from '#source/client/session';
import { ApiProblem } from '#source/contract/api-problem';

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
        />
      </StatePage>
    );
  }
  if (problems.includes(ApiProblem.ACCESS_REFUSED)) {
    return (
      <StatePage isAnnounced>
        <EmptyState icon={StopIcon} text={copy.access.refusedHelp} title={copy.access.refusedTitle}>
          <ButtonLink href={signOutPath()}>{copy.account.signOut}</ButtonLink>
        </EmptyState>
      </StatePage>
    );
  }
  return (
    <StatePage isAnnounced>
      <EmptyState
        icon={StopIcon}
        text={copy.app.failedHelp}
        title={copy.app.failedTitle}
        tone={Tone.DANGER}
      >
        <Button onClick={props.onRetry}>{copy.action.tryAgain}</Button>
        <ButtonLink
          href={groupId == null ? groupsPath() : groupLotsPath(groupId)}
          look={ButtonLook.TEXT}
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
      >
        <Button
          onClick={() => {
            location.reload();
          }}
        >
          {copy.account.signInWithGoogle}
        </Button>
      </EmptyState>
    </StatePage>
  );
}

type FailurePanelProps = { error: unknown; onRetry: () => void };
