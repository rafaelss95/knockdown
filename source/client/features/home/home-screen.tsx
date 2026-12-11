import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { useAccount } from '#source/client/account';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton';
import { Loaded } from '#source/client/features/common/loaded';
import { hasFinishedOnboarding } from '#source/client/onboarding';
import { groupLotsPath, groupsPath, onboardingPath } from '#source/client/paths';

const SKELETON_ROW_COUNT = 5;
const SKELETON_COLUMN_COUNT = 4;

export function HomeScreen(): ReactNode {
  const account = useAccount();
  return (
    <Loaded
      fallback={
        <ScreenSkeleton
          columnCount={SKELETON_COLUMN_COUNT}
          rowCount={SKELETON_ROW_COUNT}
          variant={SkeletonVariant.TABLE}
        />
      }
      loaded={account}
    >
      {(view) => <Navigate replace to={firstPath(view.groups[0]?.id ?? null)} />}
    </Loaded>
  );
}

function firstPath(groupId: string | null): string {
  if (groupId == null) {
    return groupsPath();
  }
  return hasFinishedOnboarding() ? groupLotsPath(groupId) : onboardingPath();
}
