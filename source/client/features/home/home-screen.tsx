import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { useAccount } from '#source/client/account';
import { Loaded } from '#source/client/features/common/loaded';
import { HomeSkeleton } from '#source/client/features/common/screen-skeletons';
import { hasFinishedOnboarding } from '#source/client/onboarding';
import { groupLotsPath, groupsPath, onboardingPath } from '#source/client/paths';
import { invitationsAddress } from '#source/contract/app-addresses';

export function HomeScreen(): ReactNode {
  const account = useAccount();
  return (
    <Loaded fallback={<HomeSkeleton />} loaded={account}>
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
    </Loaded>
  );
}

function firstPath(groupId: string | null): string {
  if (groupId == null) {
    return groupsPath();
  }
  return hasFinishedOnboarding() ? groupLotsPath(groupId) : onboardingPath();
}
