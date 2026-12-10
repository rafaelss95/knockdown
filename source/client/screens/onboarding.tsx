import type { JSX } from '@solidjs/web';
import { useNavigate } from '@solidjs/router';
import { createSignal, For, Loading, Match, Show, Switch } from 'solid-js';
import type { GroupsView } from '#source/contract/api.ts';
import { useAccount } from '#source/client/account.ts';
import { copy, joinedGroupText, numberedText, onboardingStepLabel } from '#source/client/copy.ts';
import { finishOnboarding } from '#source/client/onboarding.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { EmptyState, EmptyTone } from '#source/client/parts/empty-state.tsx';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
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

export function OnboardingScreen(): JSX.Element {
  const [stepNumber, setStepNumber] = createSignal(1);
  usePageTitle(() => stepNames[stepNumber() - 1] ?? copy.onboardingStepGroup);
  return (
    <Loading
      fallback={
        <ScreenSkeleton
          columnCount={SKELETON_COLUMN_COUNT}
          rowCount={SKELETON_ROW_COUNT}
          variant={SkeletonVariant.FORM}
        />
      }
    >
      <OnboardingContent onStep={setStepNumber} stepNumber={stepNumber()} />
    </Loading>
  );
}

function OnboardingContent(props: OnboardingContentProps): JSX.Element {
  const account = useAccount();
  const group = (): GroupItem | null => account.view().groups[0] ?? null;
  return (
    <Show fallback={<FirstGroup />} when={group()}>
      {(current) => (
        <div class="onboarding">
          <header class="onboarding-bar">
            <span class="onboarding-brand">
              <span aria-hidden="true" class="brand-mark" data-variant="onboarding">
                <Icon kind={IconKind.HAMMER} />
              </span>
              <span class="brand-name">{copy.productName}</span>
            </span>
            <span class="onboarding-bar-end">
              <span>{current().name}</span>
              <a href={signOutPath()}>{copy.signOut}</a>
            </span>
          </header>
          <ol class="onboarding-steps">
            <For each={stepNames}>
              {(name, index) => (
                <li data-state={stepState(index() + 1, props.stepNumber)}>
                  <span class="step-number">{String(index() + 1)}</span>
                  <span class="step-name">{name}</span>
                  <span class="step-name-numbered">{numberedText(index() + 1, name)}</span>
                </li>
              )}
            </For>
          </ol>
          <div class="onboarding-columns">
            <EvidenceClasses />
            <StepCard group={current()} onStep={props.onStep} stepNumber={props.stepNumber} />
            <NextSteps />
          </div>
        </div>
      )}
    </Show>
  );
}

function StepCard(props: StepCardProps): JSX.Element {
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
    <section aria-labelledby="onboarding-title" class="onboarding-card">
      <p class="onboarding-eyebrow">
        {onboardingStepLabel(
          props.stepNumber,
          STEP_COUNT,
          props.stepNumber === 1
            ? copy.onboardingIdentity
            : (stepNames[props.stepNumber - 1] ?? ''),
        )}
      </p>
      <Switch>
        <Match when={props.stepNumber === 1}>
          <h1 class="onboarding-title" id="onboarding-title">
            {joinedGroupText(props.group.name)}
          </h1>
          <p class="onboarding-text">
            <span data-example="true">{copy.onboardingInvitation}</span> {copy.onboardingAccess}
          </p>
          <ul class="onboarding-limits">
            <For each={limits}>
              {([tag, text]) => (
                <li>
                  <span class="limit-tag">{tag}</span>
                  <span class="limit-text">{text}</span>
                </li>
              )}
            </For>
          </ul>
          <p class="onboarding-source">
            {copy.onboardingSource} · {copy.exampleShort}
          </p>
        </Match>
        <Match when={props.stepNumber > 1}>
          <h1 class="onboarding-title" id="onboarding-title">
            {nextSteps[props.stepNumber - FIRST_NEXT_STEP_NUMBER]?.[0]}
          </h1>
          <p class="onboarding-text">{nextSteps[props.stepNumber - FIRST_NEXT_STEP_NUMBER]?.[1]}</p>
          <Show when={props.stepNumber === STEP_COUNT}>
            <p class="notice">
              <strong>{copy.onboardingWhy}</strong> {copy.onboardingWhyText}
            </p>
          </Show>
        </Match>
      </Switch>
      <div class="onboarding-actions">
        <button
          class="text-link"
          onClick={() => leave(groupLotsPath(props.group.id))}
          type="button"
        >
          {copy.onboardingSkip}
        </button>
        <button class="button" data-size="step" onClick={advance} type="button">
          {props.stepNumber === STEP_COUNT ? copy.openAssumptions : copy.continueStep}
          <Icon kind={IconKind.ARROW_RIGHT} />
        </button>
      </div>
    </section>
  );
}

function EvidenceClasses(): JSX.Element {
  return (
    <aside aria-labelledby="classes-title" class="onboarding-aside" data-part="classes">
      <p class="onboarding-eyebrow">{copy.onboardingClassLabel}</p>
      <h2 class="onboarding-aside-title" id="classes-title">
        {copy.onboardingClassTitle}
      </h2>
      <ul class="evidence-classes">
        <For each={evidenceClasses}>
          {([kind, name, note]) => (
            <li>
              <span class="evidence-token" data-evidence={kind} />
              <span class="evidence-name">{name}</span>
              <span class="evidence-note">{note}</span>
            </li>
          )}
        </For>
      </ul>
      <p class="onboarding-footnote">{copy.onboardingClassFooter}</p>
    </aside>
  );
}

function NextSteps(): JSX.Element {
  return (
    <aside aria-labelledby="next-title" class="onboarding-aside" data-part="next">
      <h2 class="onboarding-eyebrow" id="next-title">
        {copy.onboardingNextLabel}
      </h2>
      <ol class="next-steps">
        <For each={nextSteps}>
          {([name, note], index) => (
            <li>
              <span class="next-number">{String(index() + FIRST_NEXT_STEP_NUMBER)}</span>
              <span class="next-name">{name}</span>
              <span class="next-note">{note}</span>
            </li>
          )}
        </For>
      </ol>
      <p class="onboarding-why">
        <strong>{copy.onboardingWhy}</strong>
        <span>{copy.onboardingWhyText}</span>
      </p>
    </aside>
  );
}

function FirstGroup(): JSX.Element {
  return (
    <div class="state-page">
      <EmptyState
        icon={IconKind.USERS}
        text={copy.firstGroupText}
        title={copy.firstGroupTitle}
        tone={EmptyTone.QUIET}
      >
        <a class="button" href={groupsPath()}>
          {copy.createGroupShort}
        </a>
        <button aria-disabled="true" class="button button-quiet" data-example="true" type="button">
          {copy.joinWithInvite}
        </button>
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
  onStep: (stepNumber: number) => void;
  stepNumber: number;
};

type StepCardProps = {
  group: GroupItem;
  onStep: (stepNumber: number) => void;
  stepNumber: number;
};
