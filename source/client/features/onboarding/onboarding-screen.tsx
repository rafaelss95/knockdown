import type { ReactNode } from 'react';
import { useState } from 'react';
import { useAccount } from '#source/client/account';
import { LoadedScreen } from '#source/client/features/common/loaded';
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
    <LoadedScreen loaded={account}>
      {({ groups: [group = null] }) => (
        <OnboardingFlow group={group} onStep={setStepNumber} stepNumber={stepNumber} />
      )}
    </LoadedScreen>
  );
}
