import type { ReactNode } from 'react';
import { useState } from 'react';
import { useAccount } from '#source/client/account';
import { Loaded } from '#source/client/features/common/loaded';
import { OnboardingSkeleton } from '#source/client/features/common/screen-skeletons';
import {
  OnboardingFlow,
  onboardingStepName,
} from '#source/client/features/onboarding/onboarding-flow';
import { usePageTitle } from '#source/client/page-title';

export function OnboardingScreen(): ReactNode {
  const [stepNumber, setStepNumber] = useState(1);
  usePageTitle(onboardingStepName(stepNumber));
  const account = useAccount();
  return (
    <Loaded fallback={<OnboardingSkeleton />} loaded={account}>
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
