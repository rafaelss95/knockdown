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
import { LegendList, NoteGrid, NumberedSteps, Wizard } from '#source/client/design-system/wizard';
import { BrandMark } from '#source/client/features/common/brand-mark';
import { finishOnboarding } from '#source/client/onboarding';
import { groupLotsPath, groupsPath, membersPath, signOutPath } from '#source/client/paths';
import { onboardingStepLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { joinedGroupText, numberedText } from '#source/client/texts/sentences';

const STEP_COUNT = 4;
const FIRST_NEXT_STEP_NUMBER = 2;
const stepNames = [
  screenCopy.onboarding.stepGroup,
  screenCopy.onboarding.stepView,
  screenCopy.onboarding.stepNumbers,
  screenCopy.onboarding.stepFirst,
] as const;
const limits = [
  [screenCopy.onboarding.limitBid, screenCopy.onboarding.limitBidText],
  [screenCopy.onboarding.limitMoney, screenCopy.onboarding.limitMoneyText],
  [screenCopy.onboarding.limitAdvice, screenCopy.onboarding.limitAdviceText],
] as const;
const evidenceClasses = [
  [FillLevel.FULL, screenCopy.onboarding.classConfirmed, screenCopy.onboarding.classConfirmedNote],
  [
    FillLevel.HALF,
    screenCopy.onboarding.classUnconfirmed,
    screenCopy.onboarding.classUnconfirmedNote,
  ],
  [FillLevel.EMPTY, screenCopy.onboarding.classAbsent, screenCopy.onboarding.classAbsentNote],
] as const;
const nextSteps = [
  [screenCopy.onboarding.nextGroups, screenCopy.onboarding.nextGroupsNote],
  [screenCopy.onboarding.nextClasses, screenCopy.onboarding.nextClassesNote],
  [screenCopy.onboarding.nextFirstStep, screenCopy.onboarding.nextFirstStepNote],
] as const;

export function onboardingStepName(stepNumber: number): string {
  return stepNames[stepNumber - 1] ?? screenCopy.onboarding.stepGroup;
}

export function OnboardingFlow(props: OnboardingFlowProps): ReactNode {
  const current = props.group;
  return current ? (
    <Wizard.Root>
      <Wizard.Bar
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
      <Wizard.Columns>
        <EvidenceClasses />
        <StepCard group={current} onStep={props.onStep} stepNumber={props.stepNumber} />
        <NextSteps />
      </Wizard.Columns>
    </Wizard.Root>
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
    <Wizard.Card
      actions={
        <>
          <Button
            look={ButtonLook.TEXT}
            onClick={() => {
              leave(groupLotsPath(props.group.id));
            }}
          >
            {screenCopy.onboarding.skip}
          </Button>
          <Button onClick={advance} trailingIcon={ArrowRightIcon}>
            {props.stepNumber === STEP_COUNT
              ? screenCopy.assumption.open
              : copy.action.continueStep}
          </Button>
        </>
      }
      eyebrow={onboardingStepLabel(
        props.stepNumber,
        STEP_COUNT,
        isFirst ? screenCopy.onboarding.identity : (stepNames[props.stepNumber - 1] ?? ''),
      )}
      text={
        isFirst ? (
          <>
            <Text isExample>{screenCopy.onboarding.invitation}</Text> {screenCopy.onboarding.access}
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
          <Wizard.Source>{copy.common.exampleShort}</Wizard.Source>
        </>
      ) : null}
      {props.stepNumber === STEP_COUNT ? (
        <Callout title={screenCopy.onboarding.why} tone={Tone.WARNING}>
          {screenCopy.onboarding.whyText}
        </Callout>
      ) : null}
    </Wizard.Card>
  );
}

function EvidenceClasses(): ReactNode {
  return (
    <Wizard.Aside
      eyebrow={screenCopy.onboarding.classLabel}
      title={screenCopy.onboarding.classTitle}
    >
      <LegendList entries={evidenceClasses.map(([fill, name, note]) => ({ fill, name, note }))} />
      <Wizard.Footnote>{screenCopy.onboarding.classFooter}</Wizard.Footnote>
    </Wizard.Aside>
  );
}

function NextSteps(): ReactNode {
  return (
    <Wizard.Aside title={screenCopy.onboarding.nextLabel}>
      <NumberedSteps
        firstNumber={FIRST_NEXT_STEP_NUMBER}
        steps={nextSteps.map(([name, note]) => ({ name, note }))}
      />
      <Wizard.Why title={screenCopy.onboarding.why}>{screenCopy.onboarding.whyText}</Wizard.Why>
    </Wizard.Aside>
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
          {screenCopy.invitation.joinShort}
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
