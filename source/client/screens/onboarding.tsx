import type { JSX } from "@solidjs/web";
import { createMemo, For } from "solid-js";
import { loadGroups } from "#source/client/api/groups.ts";
import { Button } from "#source/client/components/button.tsx";
import { Icon, IconName } from "#source/client/components/icon.tsx";
import { copy, onboardingTitle } from "#source/client/copy.ts";
import { usePageTitle } from "#source/client/page-title.ts";
import { groupsPath } from "#source/client/paths.ts";

const stepNames = [
  copy.onboardingStepOne,
  copy.onboardingStepTwo,
  copy.onboardingStepThree,
  copy.onboardingStepFour,
] as const;

const numberClasses = [
  { dot: "success", name: copy.numberConfirmed, note: copy.numberConfirmedText },
  { dot: "accent", name: copy.numberUnconfirmed, note: copy.numberUnconfirmedText },
  { dot: "danger", name: copy.numberAbsent, note: copy.numberAbsentText },
] as const;

const limits = [
  { tag: copy.neverBids, text: copy.neverBidsText },
  { tag: copy.neverHoldsMoney, text: copy.neverHoldsMoneyText },
  { tag: copy.neverAdvises, text: copy.neverAdvisesText },
] as const;

const nextSteps = [
  { name: copy.onboardingNextGroupsName, note: copy.onboardingNextGroupsNote, number: "2" },
  { name: copy.onboardingNextNumbersName, note: copy.onboardingNextNumbersNote, number: "3" },
  { name: copy.onboardingNextStartName, note: copy.onboardingNextStartNote, number: "4" },
] as const;

export function OnboardingScreen(): JSX.Element {
  const view = createMemo(async () => loadGroups());
  const title = createMemo(() => onboardingTitle(view().groups[0]?.name ?? null));
  usePageTitle(() => title());
  return (
    <article class="page onboarding">
      <Steps />
      <div class="onboarding-grid">
        <IdentityCard title={title()} />
        <NumberClassesCard />
        <NextCard />
        <Actions />
      </div>
    </article>
  );
}

function Steps(): JSX.Element {
  return (
    <ol class="onboarding-steps">
      <For each={stepNames}>
        {(name, index) => (
          <li class="onboarding-step" data-current={index() === 0 ? "true" : undefined}>
            <span class="onboarding-step-bar" />
            <span class="onboarding-step-number">{index() + 1}</span>
            <span class="onboarding-step-name">{name}</span>
          </li>
        )}
      </For>
    </ol>
  );
}

function IdentityCard(props: IdentityCardProps): JSX.Element {
  return (
    <section class="onboarding-identity card" data-surface="true">
      <p class="label">{copy.onboardingStep}</p>
      <h1 class="onboarding-title">{props.title}</h1>
      <div class="example" data-example="true">
        <p class="label">{copy.exampleMark}</p>
        <p>{copy.onboardingInvite}</p>
      </div>
      <p class="muted">{copy.onboardingText}</p>
      <div class="onboarding-limits">
        <For each={limits}>
          {(limit) => (
            <div class="onboarding-limit">
              <span class="onboarding-limit-tag">{limit.tag}</span>
              <span class="onboarding-limit-text">{limit.text}</span>
            </div>
          )}
        </For>
      </div>
    </section>
  );
}

function NumberClassesCard(): JSX.Element {
  return (
    <section class="onboarding-number-classes card" data-surface="true">
      <p class="label">{copy.numberClassTitle}</p>
      <p class="onboarding-classes-lead">{copy.numberClassLead}</p>
      <ul class="onboarding-classes">
        <For each={numberClasses}>
          {(item) => (
            <li class="onboarding-class">
              <span class="onboarding-class-dot" data-tone={item.dot} />
              <span class="onboarding-class-name">{item.name}</span>
              <span class="onboarding-class-note">{item.note}</span>
            </li>
          )}
        </For>
      </ul>
    </section>
  );
}

function NextCard(): JSX.Element {
  return (
    <section class="onboarding-next card" data-surface="true">
      <p class="label">{copy.onboardingNext}</p>
      <ul class="onboarding-next-list">
        <For each={nextSteps}>
          {(step) => (
            <li class="onboarding-next-item">
              <span class="onboarding-next-item-number">{step.number}</span>
              <span class="onboarding-next-item-body">
                <span class="onboarding-next-item-name">{step.name}</span>
                <span class="onboarding-next-item-note">{step.note}</span>
              </span>
            </li>
          )}
        </For>
      </ul>
      <div class="onboarding-warning">
        <p class="onboarding-warning-title">{copy.onboardingNextWarningTitle}</p>
        <p class="onboarding-warning-text">{copy.onboardingNextWarning}</p>
      </div>
    </section>
  );
}

function Actions(): JSX.Element {
  return (
    <div class="onboarding-actions">
      <Button href={groupsPath()}>
        {copy.continue}
        <Icon class="onboarding-continue-icon" name={IconName.ARROW_RIGHT} />
      </Button>
      <a class="onboarding-skip" href={groupsPath()}>
        {copy.seeGroupFirst}
      </a>
    </div>
  );
}

type IdentityCardProps = {
  title: string;
};
