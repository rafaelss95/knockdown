import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { useAccount } from '#source/client/account';
import { LoadedScreen } from '#source/client/features/common/loaded';
import { hasFinishedOnboarding } from '#source/client/onboarding';
import { groupLotsPath, groupsPath, onboardingPath } from '#source/client/paths';
import { invitationsAddress } from '#source/contract/app-addresses';

export function HomeScreen(): ReactNode {
  const account = useAccount();
  return (
    <LoadedScreen loaded={account}>
      {(view) => (
        <Navigate
          replace
          to={
            view.pendingInvitationCount > 0
              ? invitationsAddress()
              : firstPath(view.groups[0]?.id ?? null)
          }
        />
      )}
    </LoadedScreen>
  );
}

function firstPath(groupId: string | null): string {
  if (groupId == null) {
    return groupsPath();
  }
  return hasFinishedOnboarding() ? groupLotsPath(groupId) : onboardingPath();
}
