import type { JSX } from '@solidjs/web';
import { useNavigate } from '@solidjs/router';
import { createEffect, createMemo, Show } from 'solid-js';
import { useAccount } from '#source/client/account.ts';
import { hasFinishedOnboarding } from '#source/client/onboarding.ts';
import { groupLotsPath, groupsPath, onboardingPath } from '#source/client/paths.ts';

export function HomeScreen(): JSX.Element {
  const account = useAccount();
  const firstPath = createMemo(() => {
    const groupId = account.view().groups[0]?.id ?? null;
    if (groupId == null) {
      return groupsPath();
    }
    return hasFinishedOnboarding() ? groupLotsPath(groupId) : onboardingPath();
  });
  return <Show when={firstPath()}>{(path) => <Redirect path={path()} />}</Show>;
}

function Redirect(props: RedirectProps): JSX.Element {
  const navigate = useNavigate();
  createEffect(
    () => props.path,
    (path) => {
      navigate(path, { replace: true });
    },
  );
  return null;
}

type RedirectProps = {
  path: string;
};
