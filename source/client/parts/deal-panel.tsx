import type { ReactNode } from 'react';
import type { FormSubmit } from '#source/client/forms.ts';
import type { LotPageView } from '#source/contract/api.ts';
import type { DealMember } from '#source/contract/shared.ts';
import type { GroupPlan } from '#source/domain/group.ts';
import { chooseShareMode, joinDeal, updateDealMember } from '#source/client/api/lots.ts';
import {
  bindingLabel,
  copy,
  groupProblemLabel,
  roleLabel,
  shareModeLabel,
} from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import {
  basisPointsToField,
  centsToField,
  formatMoney,
  formatPercent,
} from '#source/client/format.ts';
import {
  formText,
  optionalBasisPoints,
  optionalCents,
  submittedForm,
} from '#source/client/forms.ts';
import { contentKey } from '#source/client/keys.ts';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';
import { groupSimulationPath } from '#source/client/paths.ts';
import { GroupProblem, MemberRole, ShareMode, typedShareGap } from '#source/domain/group.ts';

export function DealPanel(props: DealPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const opportunityId: string = props.view.opportunity.id;
  const plan: GroupPlan | null = props.view.analysis.groupPlan;
  const chooseMode = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    const shareMode =
      enumValue(Object.values(ShareMode), formText(form, 'shareMode')) ?? ShareMode.EQUAL;
    await action.run(async () => chooseShareMode(opportunityId, { shareMode }));
  };
  return (
    <section aria-labelledby="deal-title" className="panel">
      <h2 id="deal-title">{copy.members}</h2>
      <p>
        <button
          className="button button-quiet"
          disabled={action.isSaving()}
          onClick={() => action.run(async () => joinDeal(opportunityId))}
          type="button"
        >
          {copy.join}
        </button>
      </p>
      <form
        className="form form-inline"
        key={props.view.opportunity.shareMode}
        onSubmit={chooseMode}
      >
        <label htmlFor="share-mode">{copy.shareMode}</label>
        <select defaultValue={props.view.opportunity.shareMode} id="share-mode" name="shareMode">
          {Object.values(ShareMode).map((mode) => (
            <option key={mode} value={mode}>
              {shareModeLabel(mode)}
            </option>
          ))}
        </select>
        <button className="button" disabled={action.isSaving()} type="submit">
          {copy.save}
        </button>
      </form>
      <ProblemList problems={action.problems()} />
      <ul className="stack">
        {props.view.analysis.members.map((member, index) => (
          <MemberItem
            key={contentKey(member)}
            index={index}
            member={member}
            onView={props.onView}
            opportunityId={opportunityId}
            view={props.view}
          />
        ))}
      </ul>
      {props.view.analysis.groupProblems.map((problem) => (
        <p key={problem} className="warning">
          {groupProblemText(problem, props.view.analysis.members)}
        </p>
      ))}
      {((current) =>
        current ? (
          <>
            <dl className="figures">
              <div className="figure-item">
                <dt>{copy.pocketCeiling}</dt>
                <dd>{formatMoney(current.pocketCeilingInCents)}</dd>
              </div>
              <div className="figure-item">
                <dt>{copy.pocketBidLimit}</dt>
                <dd>{formatMoney(current.pocketBidLimitInCents)}</dd>
              </div>
              <div className="figure-item">
                <dt>{copy.ceiling}</dt>
                <dd>{formatMoney(current.groupBidCeilingInCents)}</dd>
              </div>
            </dl>
            <p className="muted">{bindingLabel(current.bindingLimit)}</p>
          </>
        ) : null)(plan)}
      <a href={groupSimulationPath(opportunityId)}>{copy.simulateGroup}</a>
    </section>
  );
}

function MemberItem(props: MemberItemProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const memberPlan = (): MemberPlan | null =>
    props.view.analysis.groupPlan?.members[props.index] ?? null;
  const isLimiting = (): boolean =>
    props.view.analysis.groupPlan?.limitingMemberIndexes.includes(props.index) === true;
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    await action.run(async () =>
      updateDealMember(props.opportunityId, props.member.personId, {
        maximumContributionInCents: optionalCents(form, 'maximumContribution'),
        role: enumValue(Object.values(MemberRole), formText(form, 'role')) ?? MemberRole.MEMBER,
        typedShareInBasisPoints: optionalBasisPoints(form, 'typedShare'),
      }),
    );
  };
  return (
    <li className="member">
      <p>
        <span className="person-mark">{props.index + 1}</span> {props.member.displayName} ·{' '}
        {roleLabel(props.member.role)}
        {isLimiting() ? (
          <>
            {' '}
            <span className="badge">{copy.limitingMember}</span>
          </>
        ) : null}
      </p>
      {((current) =>
        current ? (
          <p className="muted">
            {copy.bidAmount} {formatMoney(current.bidShareInCents)} · {copy.cashBeforeSale}{' '}
            {formatMoney(current.cashBeforeSaleInCents)} · {copy.profitShare}{' '}
            {formatMoney(current.profitShareInCents)} · {copy.shortfall}{' '}
            {formatMoney(current.shortfallInCents)}
          </p>
        ) : null)(memberPlan())}
      <form className="form form-inline" key={contentKey(props.member)} onSubmit={submit}>
        <label htmlFor={`contribution-${props.member.personId}`}>{copy.maximumContribution}</label>
        <input
          defaultValue={centsToField(props.member.maximumContributionInCents)}
          id={`contribution-${props.member.personId}`}
          inputMode="decimal"
          name="maximumContribution"
          type="text"
        />
        <label htmlFor={`typed-share-${props.member.personId}`}>{copy.typedShare}</label>
        <input
          defaultValue={basisPointsToField(props.member.typedShareInBasisPoints)}
          id={`typed-share-${props.member.personId}`}
          inputMode="decimal"
          name="typedShare"
          type="text"
        />
        <label htmlFor={`role-${props.member.personId}`}>{copy.role}</label>
        <select defaultValue={props.member.role} id={`role-${props.member.personId}`} name="role">
          {Object.values(MemberRole).map((role) => (
            <option key={role} value={role}>
              {roleLabel(role)}
            </option>
          ))}
        </select>
        <ProblemList problems={action.problems()} />
        <button className="button" disabled={action.isSaving()} type="submit">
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

type MemberPlan = GroupPlan['members'][number];
