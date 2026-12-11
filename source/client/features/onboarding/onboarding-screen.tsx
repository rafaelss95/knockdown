import type { ReactNode } from 'react';
import { useState } from 'react';
import { useAccount } from '#source/client/account';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton';
import { Loaded } from '#source/client/features/common/loaded';
import {
  OnboardingFlow,
  onboardingStepName,
} from '#source/client/features/onboarding/onboarding-flow';
import { usePageTitle } from '#source/client/page-title';

const SKELETON_ROW_COUNT = 3;
const SKELETON_COLUMN_COUNT = 3;

export function OnboardingScreen(): ReactNode {
  const [stepNumber, setStepNumber] = useState(1);
  usePageTitle(onboardingStepName(stepNumber));
  const account = useAccount();
  return (
    <Loaded
      fallback={
        <ScreenSkeleton
          columnCount={SKELETON_COLUMN_COUNT}
          rowCount={SKELETON_ROW_COUNT}
          variant={SkeletonVariant.FORM}
        />
      }
      loaded={account}
    >
      {(view) => (
        <OnboardingFlow
          group={view.groups[0] ?? null}
          onStep={setStepNumber}
          stepNumber={stepNumber}
        />
      )}
    </Loaded>
  );
}
