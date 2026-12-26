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
      {({ groups: [firstGroup], pendingInvitationCount }) => (
        <Navigate
          replace
          to={pendingInvitationCount > 0 ? invitationsAddress() : firstPath(firstGroup?.id ?? null)}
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
