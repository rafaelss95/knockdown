import type { ReactNode } from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import type { GroupsView } from '#source/contract/api.ts';
import { useAccount } from '#source/client/account.ts';
import { copy, joinedGroupText, numberedText, onboardingStepLabel } from '#source/client/copy.ts';
import { finishOnboarding } from '#source/client/onboarding.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { Button, ButtonLink, ButtonTone } from '#source/client/parts/button.tsx';
import { EmptyState, EmptyTone } from '#source/client/parts/empty-state.tsx';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { groupLotsPath, groupsPath, membersPath, signOutPath } from '#source/client/paths.ts';

const STEP_COUNT = 4;
const FIRST_NEXT_STEP_NUMBER = 2;
const SKELETON_ROW_COUNT = 3;
const SKELETON_COLUMN_COUNT = 3;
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
  ['confirmed', copy.onboardingClassConfirmed, copy.onboardingClassConfirmedNote],
  ['unconfirmed', copy.onboardingClassUnconfirmed, copy.onboardingClassUnconfirmedNote],
  ['absent', copy.onboardingClassAbsent, copy.onboardingClassAbsentNote],
] as const;
const nextSteps = [
  [copy.onboardingNextGroups, copy.onboardingNextGroupsNote],
  [copy.onboardingNextClasses, copy.onboardingNextClassesNote],
  [copy.onboardingNextFirstStep, copy.onboardingNextFirstStepNote],
] as const;

export function OnboardingScreen(): ReactNode {
  const [stepNumber, setStepNumber] = useState(1);
  usePageTitle(stepNames[stepNumber - 1] ?? copy.onboardingStepGroup);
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
        <OnboardingContent
          group={view.groups[0] ?? null}
          onStep={setStepNumber}
          stepNumber={stepNumber}
        />
      )}
    </Loaded>
  );
}

function OnboardingContent(props: OnboardingContentProps): ReactNode {
  const current = props.group;
  return current ? (
    <div className="onboarding">
      <header className="onboarding-bar">
        <span className="onboarding-brand">
          <span aria-hidden="true" className="brand-mark" data-variant="onboarding">
            <Icon kind={IconKind.HAMMER} />
          </span>
          <span className="brand-name">{copy.productName}</span>
        </span>
        <span className="onboarding-bar-end">
          <span>{current.name}</span>
          <a href={signOutPath()}>{copy.signOut}</a>
        </span>
      </header>
      <ol className="onboarding-steps">
        {stepNames.map((name, index) => (
          <li key={name} data-state={stepState(index + 1, props.stepNumber)}>
            <span className="step-number">{String(index + 1)}</span>
            <span className="step-name">{name}</span>
            <span className="step-name-numbered">{numberedText(index + 1, name)}</span>
          </li>
        ))}
      </ol>
      <div className="onboarding-columns">
        <EvidenceClasses />
        <StepCard group={current} onStep={props.onStep} stepNumber={props.stepNumber} />
        <NextSteps />
      </div>
    </div>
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
  return (
    <section aria-labelledby="onboarding-title" className="onboarding-card">
      <p className="onboarding-eyebrow">
        {onboardingStepLabel(
          props.stepNumber,
          STEP_COUNT,
          props.stepNumber === 1
            ? copy.onboardingIdentity
            : (stepNames[props.stepNumber - 1] ?? ''),
        )}
      </p>
      {props.stepNumber === 1 ? (
        <>
          <h1 className="onboarding-title" id="onboarding-title">
            {joinedGroupText(props.group.name)}
          </h1>
          <p className="onboarding-text">
            <span data-example="true">{copy.onboardingInvitation}</span> {copy.onboardingAccess}
          </p>
          <ul className="onboarding-limits">
            {limits.map(([tag, text]) => (
              <li key={tag}>
                <span className="limit-tag">{tag}</span>
                <span className="limit-text">{text}</span>
              </li>
            ))}
          </ul>
          <p className="onboarding-source">
            {copy.onboardingSource} · {copy.exampleShort}
          </p>
        </>
      ) : (
        <>
          <h1 className="onboarding-title" id="onboarding-title">
            {nextSteps[props.stepNumber - FIRST_NEXT_STEP_NUMBER]?.[0]}
          </h1>
          <p className="onboarding-text">
            {nextSteps[props.stepNumber - FIRST_NEXT_STEP_NUMBER]?.[1]}
          </p>
          {props.stepNumber === STEP_COUNT ? (
            <p className="notice">
              <strong>{copy.onboardingWhy}</strong> {copy.onboardingWhyText}
            </p>
          ) : null}
        </>
      )}
      <div className="onboarding-actions">
        <Button onClick={() => leave(groupLotsPath(props.group.id))} tone={ButtonTone.TEXT}>
          {copy.onboardingSkip}
        </Button>
        <Button onClick={advance} trailingIcon={IconKind.ARROW_RIGHT}>
          {props.stepNumber === STEP_COUNT ? copy.openAssumptions : copy.continueStep}
        </Button>
      </div>
    </section>
  );
}

function EvidenceClasses(): ReactNode {
  return (
    <aside aria-labelledby="classes-title" className="onboarding-aside" data-part="classes">
      <p className="onboarding-eyebrow">{copy.onboardingClassLabel}</p>
      <h2 className="onboarding-aside-title" id="classes-title">
        {copy.onboardingClassTitle}
      </h2>
      <ul className="evidence-classes">
        {evidenceClasses.map(([kind, name, note]) => (
          <li key={kind}>
            <span className="evidence-token" data-evidence={kind} />
            <span className="evidence-name">{name}</span>
            <span className="evidence-note">{note}</span>
          </li>
        ))}
      </ul>
      <p className="onboarding-footnote">{copy.onboardingClassFooter}</p>
    </aside>
  );
}

function NextSteps(): ReactNode {
  return (
    <aside aria-labelledby="next-title" className="onboarding-aside" data-part="next">
      <h2 className="onboarding-eyebrow" id="next-title">
        {copy.onboardingNextLabel}
      </h2>
      <ol className="next-steps">
        {nextSteps.map(([name, note], index) => (
          <li key={name}>
            <span className="next-number">{String(index + FIRST_NEXT_STEP_NUMBER)}</span>
            <span className="next-name">{name}</span>
            <span className="next-note">{note}</span>
          </li>
        ))}
      </ol>
      <p className="onboarding-why">
        <strong>{copy.onboardingWhy}</strong>
        <span>{copy.onboardingWhyText}</span>
      </p>
    </aside>
  );
}

function FirstGroup(): ReactNode {
  return (
    <div className="state-page">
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
    </div>
  );
}

function stepState(stepNumber: number, currentNumber: number): string {
  if (stepNumber === currentNumber) {
    return 'current';
  }
  return stepNumber < currentNumber ? 'done' : 'next';
}

type GroupItem = GroupsView['groups'][number];

type OnboardingContentProps = {
  group: GroupItem | null;
  onStep: (stepNumber: number) => void;
  stepNumber: number;
};

type StepCardProps = {
  group: GroupItem;
  onStep: (stepNumber: number) => void;
  stepNumber: number;
};
