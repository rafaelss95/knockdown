import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import type { GroupsView } from '#source/contract/api';
import { copy } from '#source/client/copy';
import { Button, ButtonLink, ButtonLook } from '#source/client/design-system/button';
import { Callout } from '#source/client/design-system/callout';
import { EmptyState } from '#source/client/design-system/empty-state';
import { FillLevel } from '#source/client/design-system/fill-mark';
import { ArrowRightIcon, UsersIcon } from '#source/client/design-system/icon';
import { StatePage } from '#source/client/design-system/state-page';
import { Stepper, StepState } from '#source/client/design-system/stepper';
import { TextLink } from '#source/client/design-system/text-link';
import { Tone } from '#source/client/design-system/tone';
import { Text } from '#source/client/design-system/typography';
import {
  LegendList,
  NoteGrid,
  NumberedSteps,
  WizardAside,
  WizardCard,
  WizardFootnote,
  WizardSource,
  WizardWhy,
} from '#source/client/design-system/wizard';
import { Wizard, WizardBar, WizardColumns } from '#source/client/design-system/wizard-frame';
import { BrandMark } from '#source/client/features/common/brand-mark';
import { finishOnboarding } from '#source/client/onboarding';
import { groupLotsPath, groupsPath, membersPath, signOutPath } from '#source/client/paths';
import { onboardingStepLabel } from '#source/client/texts/group-labels';
import { joinedGroupText, numberedText } from '#source/client/texts/sentences';

const STEP_COUNT = 4;
const FIRST_NEXT_STEP_NUMBER = 2;
const stepNames = [
  copy.onboarding.stepGroup,
  copy.onboarding.stepView,
  copy.onboarding.stepNumbers,
  copy.onboarding.stepFirst,
] as const;
const limits = [
  [copy.onboarding.limitBid, copy.onboarding.limitBidText],
  [copy.onboarding.limitMoney, copy.onboarding.limitMoneyText],
  [copy.onboarding.limitAdvice, copy.onboarding.limitAdviceText],
] as const;
const evidenceClasses = [
  [FillLevel.FULL, copy.onboarding.classConfirmed, copy.onboarding.classConfirmedNote],
  [FillLevel.HALF, copy.onboarding.classUnconfirmed, copy.onboarding.classUnconfirmedNote],
  [FillLevel.EMPTY, copy.onboarding.classAbsent, copy.onboarding.classAbsentNote],
] as const;
const nextSteps = [
  [copy.onboarding.nextGroups, copy.onboarding.nextGroupsNote],
  [copy.onboarding.nextClasses, copy.onboarding.nextClassesNote],
  [copy.onboarding.nextFirstStep, copy.onboarding.nextFirstStepNote],
] as const;

export function onboardingStepName(stepNumber: number): string {
  return stepNames[stepNumber - 1] ?? copy.onboarding.stepGroup;
}

export function OnboardingFlow(props: OnboardingFlowProps): ReactNode {
  const current = props.group;
  return current ? (
    <Wizard>
      <WizardBar
        brandMark={<BrandMark tone={Tone.ACCENT} />}
        brandName={copy.app.productName}
        end={
          <>
            <Text>{current.name}</Text>
            <TextLink href={signOutPath()}>{copy.account.signOut}</TextLink>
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
    void navigate(path);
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
          <Button
            look={ButtonLook.TEXT}
            onClick={() => {
              leave(groupLotsPath(props.group.id));
            }}
          >
            {copy.onboarding.skip}
          </Button>
          <Button onClick={advance} trailingIcon={ArrowRightIcon}>
            {props.stepNumber === STEP_COUNT ? copy.assumption.open : copy.action.continueStep}
          </Button>
        </>
      }
      eyebrow={onboardingStepLabel(
        props.stepNumber,
        STEP_COUNT,
        isFirst ? copy.onboarding.identity : (stepNames[props.stepNumber - 1] ?? ''),
      )}
      text={
        isFirst ? (
          <>
            <Text isExample>{copy.onboarding.invitation}</Text> {copy.onboarding.access}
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
          <WizardSource>{copy.common.exampleShort}</WizardSource>
        </>
      ) : null}
      {props.stepNumber === STEP_COUNT ? (
        <Callout title={copy.onboarding.why} tone={Tone.WARNING}>
          {copy.onboarding.whyText}
        </Callout>
      ) : null}
    </WizardCard>
  );
}

function EvidenceClasses(): ReactNode {
  return (
    <WizardAside eyebrow={copy.onboarding.classLabel} title={copy.onboarding.classTitle}>
      <LegendList entries={evidenceClasses.map(([fill, name, note]) => ({ fill, name, note }))} />
      <WizardFootnote>{copy.onboarding.classFooter}</WizardFootnote>
    </WizardAside>
  );
}

function NextSteps(): ReactNode {
  return (
    <WizardAside title={copy.onboarding.nextLabel}>
      <NumberedSteps
        firstNumber={FIRST_NEXT_STEP_NUMBER}
        steps={nextSteps.map(([name, note]) => ({ name, note }))}
      />
      <WizardWhy title={copy.onboarding.why}>{copy.onboarding.whyText}</WizardWhy>
    </WizardAside>
  );
}

function FirstGroup(): ReactNode {
  return (
    <StatePage>
      <EmptyState
        icon={UsersIcon}
        text={copy.group.firstGroupText}
        title={copy.group.firstGroupTitle}
      >
        <ButtonLink href={groupsPath()}>{copy.group.createShort}</ButtonLink>
        <Button isExample look={ButtonLook.SECONDARY}>
          {copy.invitation.joinShort}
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

type StepCardProps = { group: GroupItem; onStep: (stepNumber: number) => void; stepNumber: number };
