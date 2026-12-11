import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import type { GroupsView } from '#source/contract/api';
import { copy, joinedGroupText, numberedText, onboardingStepLabel } from '#source/client/copy';
import { Button, ButtonLink, ButtonTone } from '#source/client/design-system/button';
import { Callout, CalloutTone } from '#source/client/design-system/callout';
import { EmptyState, EmptyTone } from '#source/client/design-system/empty-state';
import { FillLevel } from '#source/client/design-system/fill-mark';
import { IconKind } from '#source/client/design-system/icon';
import { StatePage } from '#source/client/design-system/state-page';
import { TextLink } from '#source/client/design-system/text-link';
import { Tone } from '#source/client/design-system/tone';
import { Text } from '#source/client/design-system/typography';
import {
  LegendList,
  NoteGrid,
  NumberedSteps,
  Stepper,
  StepState,
  Wizard,
  WizardAside,
  WizardBar,
  WizardCard,
  WizardColumns,
  WizardFootnote,
  WizardSource,
  WizardWhy,
} from '#source/client/design-system/wizard';
import { BrandMark } from '#source/client/features/common/brand-mark';
import { finishOnboarding } from '#source/client/onboarding';
import { groupLotsPath, groupsPath, membersPath, signOutPath } from '#source/client/paths';

const STEP_COUNT = 4;
const FIRST_NEXT_STEP_NUMBER = 2;
const stepNames = [
  copy.onboardingStepGroup,
  copy.onboardingStepView,
  copy.onboardingStepNumbers,
  copy.onboardingStepFirst,
] as const;
const limits = [
  [copy.onboardingLimitBid, copy.onboardingLimitBidText],
  [copy.onboardingLimitMoney, copy.onboardingLimitMoneyText],
  [copy.onboardingLimitAdvice, copy.onboardingLimitAdviceText],
] as const;
const evidenceClasses = [
  [FillLevel.FULL, copy.onboardingClassConfirmed, copy.onboardingClassConfirmedNote],
  [FillLevel.HALF, copy.onboardingClassUnconfirmed, copy.onboardingClassUnconfirmedNote],
  [FillLevel.EMPTY, copy.onboardingClassAbsent, copy.onboardingClassAbsentNote],
] as const;
const nextSteps = [
  [copy.onboardingNextGroups, copy.onboardingNextGroupsNote],
  [copy.onboardingNextClasses, copy.onboardingNextClassesNote],
  [copy.onboardingNextFirstStep, copy.onboardingNextFirstStepNote],
] as const;

export function onboardingStepName(stepNumber: number): string {
  return stepNames[stepNumber - 1] ?? copy.onboardingStepGroup;
}

export function OnboardingFlow(props: OnboardingFlowProps): ReactNode {
  const current = props.group;
  return current ? (
    <Wizard>
      <WizardBar
        brandMark={<BrandMark tone={Tone.ACTION} />}
        brandName={copy.productName}
        end={
          <>
            <Text>{current.name}</Text>
            <TextLink href={signOutPath()}>{copy.signOut}</TextLink>
          </>
        }
      />
      <Stepper
        steps={stepNames.map((name, index) => ({
          name,
          numberedName: numberedText(index + 1, name),
          state: stepState(index + 1, props.stepNumber),
        }))}
      />
      <WizardColumns>
        <EvidenceClasses />
        <StepCard group={current} onStep={props.onStep} stepNumber={props.stepNumber} />
        <NextSteps />
      </WizardColumns>
    </Wizard>
  ) : (
    <FirstGroup />
  );
}

function StepCard(props: StepCardProps): ReactNode {
  const navigate = useNavigate();
  const leave = (path: string): void => {
    finishOnboarding();
    navigate(path);
  };
  const advance = (): void => {
    if (props.stepNumber >= STEP_COUNT) {
      leave(membersPath(props.group.id));
      return;
    }
    props.onStep(props.stepNumber + 1);
  };
  const next = nextSteps[props.stepNumber - FIRST_NEXT_STEP_NUMBER];
  const isFirst = props.stepNumber === 1;
  return (
    <WizardCard
      actions={
        <>
          <Button onClick={() => leave(groupLotsPath(props.group.id))} tone={ButtonTone.TEXT}>
            {copy.onboardingSkip}
          </Button>
          <Button onClick={advance} trailingIcon={IconKind.ARROW_RIGHT}>
            {props.stepNumber === STEP_COUNT ? copy.openAssumptions : copy.continueStep}
          </Button>
        </>
      }
      eyebrow={onboardingStepLabel(
        props.stepNumber,
        STEP_COUNT,
        isFirst ? copy.onboardingIdentity : (stepNames[props.stepNumber - 1] ?? ''),
      )}
      text={
        isFirst ? (
          <>
            <Text isExample>{copy.onboardingInvitation}</Text> {copy.onboardingAccess}
          </>
        ) : (
          (next?.[1] ?? '')
        )
      }
      title={isFirst ? joinedGroupText(props.group.name) : (next?.[0] ?? '')}
    >
      {isFirst ? (
        <>
          <NoteGrid notes={limits.map(([tag, text]) => ({ tag, text }))} />
          <WizardSource>{copy.exampleShort}</WizardSource>
        </>
      ) : null}
      {props.stepNumber === STEP_COUNT ? (
        <Callout title={copy.onboardingWhy} tone={CalloutTone.WARNING}>
          {copy.onboardingWhyText}
        </Callout>
      ) : null}
    </WizardCard>
  );
}

function EvidenceClasses(): ReactNode {
  return (
    <WizardAside eyebrow={copy.onboardingClassLabel} title={copy.onboardingClassTitle}>
      <LegendList entries={evidenceClasses.map(([fill, name, note]) => ({ fill, name, note }))} />
      <WizardFootnote>{copy.onboardingClassFooter}</WizardFootnote>
    </WizardAside>
  );
}

function NextSteps(): ReactNode {
  return (
    <WizardAside title={copy.onboardingNextLabel}>
      <NumberedSteps
        firstNumber={FIRST_NEXT_STEP_NUMBER}
        steps={nextSteps.map(([name, note]) => ({ name, note }))}
      />
      <WizardWhy title={copy.onboardingWhy}>{copy.onboardingWhyText}</WizardWhy>
    </WizardAside>
  );
}

function FirstGroup(): ReactNode {
  return (
    <StatePage>
      <EmptyState
        icon={IconKind.USERS}
        text={copy.firstGroupText}
        title={copy.firstGroupTitle}
        tone={EmptyTone.QUIET}
      >
        <ButtonLink href={groupsPath()}>{copy.createGroupShort}</ButtonLink>
        <Button isExample tone={ButtonTone.SECONDARY}>
          {copy.joinWithInvite}
        </Button>
      </EmptyState>
    </StatePage>
  );
}

function stepState(stepNumber: number, currentNumber: number): StepState {
  if (stepNumber === currentNumber) {
    return StepState.CURRENT;
  }
  return stepNumber < currentNumber ? StepState.DONE : StepState.NEXT;
}

type GroupItem = GroupsView['groups'][number];

type OnboardingFlowProps = {
  group: GroupItem | null;
  onStep: (stepNumber: number) => void;
  stepNumber: number;
};

type StepCardProps = {
  group: GroupItem;
  onStep: (stepNumber: number) => void;
  stepNumber: number;
};
