import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import type { LotPageView } from "#source/contract/api.ts";
import type { DealMember } from "#source/contract/shared.ts";
import type { GroupPlan } from "#source/domain/group.ts";
import { chooseShareMode, joinDeal, updateDealMember } from "#source/client/api/lots.ts";
import {
  bindingLabel,
  copy,
  groupProblemLabel,
  roleLabel,
  shareModeLabel,
} from "#source/client/copy.ts";
import { enumValue } from "#source/client/enums.ts";
import {
  basisPointsToField,
  centsToField,
  formatMoney,
  formatPercent,
} from "#source/client/format.ts";
import {
  formText,
  optionalBasisPoints,
  optionalCents,
  submittedForm,
} from "#source/client/forms.ts";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { createViewAction } from "#source/client/parts/view-action.ts";
import { groupSimulationPath } from "#source/client/paths.ts";
import { GroupProblem, MemberRole, ShareMode, typedShareGap } from "#source/domain/group.ts";

export function DealPanel(props: DealPanelProps): JSX.Element {
  const action = createViewAction<LotPageView>((view) => props.onView(view));
  const opportunityId = (): string => props.view.opportunity.id;
  const plan = (): GroupPlan | null => props.view.analysis.groupPlan;
  const chooseMode = async (event: SubmitEvent): Promise<void> => {
    const form = submittedForm(event);
    const shareMode =
      enumValue(Object.values(ShareMode), formText(form, "shareMode")) ?? ShareMode.EQUAL;
    await action.run(async () => chooseShareMode(opportunityId(), { shareMode }));
  };
  return (
    <section aria-labelledby="deal-title" class="panel">
      <h2 id="deal-title">{copy.members}</h2>
      <p>
        <button
          class="button button-quiet"
          disabled={action.isSaving()}
          onClick={() => action.run(async () => joinDeal(opportunityId()))}
          type="button"
        >
          {copy.join}
        </button>
      </p>
      <form class="form form-inline" onSubmit={chooseMode}>
        <label for="share-mode">{copy.shareMode}</label>
        <select id="share-mode" name="shareMode">
          <For each={Object.values(ShareMode)}>
            {(mode) => (
              <option selected={props.view.opportunity.shareMode === mode} value={mode}>
                {shareModeLabel(mode)}
              </option>
            )}
          </For>
        </select>
        <button class="button" disabled={action.isSaving()} type="submit">
          {copy.save}
        </button>
      </form>
      <ProblemList problems={action.problems()} />
      <ul class="stack">
        <For each={props.view.analysis.members}>
          {(member, index) => (
            <MemberItem
              index={index()}
              member={member}
              onView={props.onView}
              opportunityId={opportunityId()}
              view={props.view}
            />
          )}
        </For>
      </ul>
      <For each={props.view.analysis.groupProblems}>
        {(problem) => (
          <p class="warning">{groupProblemText(problem, props.view.analysis.members)}</p>
        )}
      </For>
      <Show when={plan()}>
        {(current) => (
          <>
            <dl class="figures">
              <div class="figure-item">
                <dt>{copy.pocketCeiling}</dt>
                <dd>{formatMoney(current().pocketCeilingInCents)}</dd>
              </div>
              <div class="figure-item">
                <dt>{copy.pocketBidLimit}</dt>
                <dd>{formatMoney(current().pocketBidLimitInCents)}</dd>
              </div>
              <div class="figure-item">
                <dt>{copy.ceiling}</dt>
                <dd>{formatMoney(current().groupBidCeilingInCents)}</dd>
              </div>
            </dl>
            <p class="muted">{bindingLabel(current().bindingLimit)}</p>
          </>
        )}
      </Show>
      <a href={groupSimulationPath(opportunityId())}>{copy.simulateGroup}</a>
    </section>
  );
}

function MemberItem(props: MemberItemProps): JSX.Element {
  const action = createViewAction<LotPageView>((view) => props.onView(view));
  const memberPlan = (): MemberPlan | null =>
    props.view.analysis.groupPlan?.members[props.index] ?? null;
  const isLimiting = (): boolean =>
    props.view.analysis.groupPlan?.limitingMemberIndexes.includes(props.index) === true;
  const submit = async (event: SubmitEvent): Promise<void> => {
    const form = submittedForm(event);
    await action.run(async () =>
      updateDealMember(props.opportunityId, props.member.personId, {
        maximumContributionInCents: optionalCents(form, "maximumContribution"),
        role: enumValue(Object.values(MemberRole), formText(form, "role")) ?? MemberRole.MEMBER,
        typedShareInBasisPoints: optionalBasisPoints(form, "typedShare"),
      }),
    );
  };
  return (
    <li class="member">
      <p>
        <span class="person-mark">{props.index + 1}</span> {props.member.displayName} ·{" "}
        {roleLabel(props.member.role)}
        <Show when={isLimiting()}>
          {" "}
          <span class="badge">{copy.limitingMember}</span>
        </Show>
      </p>
      <Show when={memberPlan()}>
        {(current) => (
          <p class="muted">
            {copy.bidAmount} {formatMoney(current().bidShareInCents)} · {copy.cashBeforeSale}{" "}
            {formatMoney(current().cashBeforeSaleInCents)} · {copy.profitShare}{" "}
            {formatMoney(current().profitShareInCents)} · {copy.shortfall}{" "}
            {formatMoney(current().shortfallInCents)}
          </p>
        )}
      </Show>
      <form class="form form-inline" onSubmit={submit}>
        <label for={`contribution-${props.member.personId}`}>{copy.maximumContribution}</label>
        <input
          defaultValue={centsToField(props.member.maximumContributionInCents)}
          id={`contribution-${props.member.personId}`}
          inputmode="decimal"
          name="maximumContribution"
          type="text"
        />
        <label for={`typed-share-${props.member.personId}`}>{copy.typedShare}</label>
        <input
          defaultValue={basisPointsToField(props.member.typedShareInBasisPoints)}
          id={`typed-share-${props.member.personId}`}
          inputmode="decimal"
          name="typedShare"
          type="text"
        />
        <label for={`role-${props.member.personId}`}>{copy.role}</label>
        <select id={`role-${props.member.personId}`} name="role">
          <For each={Object.values(MemberRole)}>
            {(role) => (
              <option selected={props.member.role === role} value={role}>
                {roleLabel(role)}
              </option>
            )}
          </For>
        </select>
        <ProblemList problems={action.problems()} />
        <button class="button" disabled={action.isSaving()} type="submit">
          {copy.save}
        </button>
      </form>
    </li>
  );
}

function groupProblemText(problem: GroupProblem, members: readonly DealMember[]): string {
  const label = groupProblemLabel(problem);
  if (problem !== GroupProblem.TYPED_SHARES_TOTAL) {
    return label;
  }
  const gapInBasisPoints = typedShareGap(members);
  const gapLabel = gapInBasisPoints > 0 ? copy.sharesMissing : copy.sharesOver;
  return `${label}. ${gapLabel} ${formatPercent(Math.abs(gapInBasisPoints))}`;
}

type DealPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};

type MemberItemProps = {
  index: number;
  member: DealMember;
  onView: (view: LotPageView) => void;
  opportunityId: string;
  view: LotPageView;
};

type MemberPlan = GroupPlan["members"][number];
