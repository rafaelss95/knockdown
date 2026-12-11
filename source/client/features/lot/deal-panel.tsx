import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import type { DealMember } from '#source/contract/shared.ts';
import { initialsOf } from '#source/client/account.ts';
import { chooseShareMode, joinDeal, updateDealMember } from '#source/client/api/lots.ts';
import {
  copy,
  editMemberText,
  groupProblemLabel,
  memberTermsText,
  roleLabel,
  shareModeLabel,
} from '#source/client/copy.ts';
import { Badge, BadgeTone } from '#source/client/design-system/badge.tsx';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button.tsx';
import { Dialog } from '#source/client/design-system/dialog.tsx';
import { DecimalField } from '#source/client/design-system/fields/decimal-field.tsx';
import { MoneyField } from '#source/client/design-system/fields/money-field.tsx';
import { SelectField } from '#source/client/design-system/fields/select-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { ProblemList } from '#source/client/design-system/problem-list.tsx';
import { enumValue } from '#source/client/enums.ts';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { SimulationTool } from '#source/client/features/lot/simulation-tool.tsx';
import {
  basisPointsToField,
  centsToField,
  formatMoney,
  formatPercent,
} from '#source/client/format.ts';
import { formText, optionalBasisPoints, optionalCents } from '#source/client/forms.ts';
import { GroupProblem, MemberRole, ShareMode, typedShareGap } from '#source/domain/group.ts';

const shareModeOptions = Object.values(ShareMode).map((mode) => ({
  label: shareModeLabel(mode),
  value: mode,
}));
const roleOptions = Object.values(MemberRole).map((role) => ({
  label: roleLabel(role),
  value: role,
}));

export function DealPanel(props: DealPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const opportunityId: string = props.view.opportunity.id;
  const dealPersonIds = new Set(props.view.analysis.members.map((member) => member.personId));
  const outsiders = props.view.people.filter((person) => !dealPersonIds.has(person.id));
  const chooseMode = (value: string): void => {
    const shareMode = enumValue(Object.values(ShareMode), value) ?? ShareMode.EQUAL;
    void action.run(async () => chooseShareMode(opportunityId, { shareMode }));
  };
  return (
    <section aria-labelledby="deal-title" className="panel">
      <div className="panel-head">
        <h2 id="deal-title">{copy.dealTitle}</h2>
        <Button
          isDisabled={action.isSaving()}
          onClick={() => action.run(async () => joinDeal(opportunityId))}
          size={ButtonSize.SMALL}
          tone={ButtonTone.SECONDARY}
        >
          {copy.join}
        </Button>
      </div>
      <SelectField
        label={copy.shareMode}
        onChange={chooseMode}
        options={shareModeOptions}
        value={props.view.opportunity.shareMode}
      />
      <ProblemList problems={action.problems()} />
      <ul className="member-list">
        {props.view.analysis.members.map((member, index) => (
          <MemberItem
            key={member.personId}
            index={index}
            member={member}
            onView={props.onView}
            opportunityId={opportunityId}
            view={props.view}
          />
        ))}
        {outsiders.map((person) => (
          <li className="member-row" data-tone="outside" key={person.id}>
            <span className="person-mark">{initialsOf(person.displayName)}</span>
            <div className="member-text">
              <p className="member-name">
                {person.displayName} · {copy.outsideDeal}
              </p>
              <p className="panel-note">{copy.outsideDealNote}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="panel-note">{copy.dealNote}</p>
      {props.view.analysis.groupProblems.map((problem) => (
        <p key={problem} className="warning">
          {groupProblemText(problem, props.view.analysis.members)}
        </p>
      ))}
      <Dialog
        title={copy.simulateGroup}
        triggerIcon={IconKind.USERS}
        triggerLabel={copy.simulateGroup}
        triggerSize={ButtonSize.SMALL}
        triggerTone={ButtonTone.SECONDARY}
      >
        {() => <SimulationTool lot={props.view} opportunityId={opportunityId} />}
      </Dialog>
    </section>
  );
}

function MemberItem(props: MemberItemProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const memberPlan = props.view.analysis.groupPlan?.members[props.index] ?? null;
  const isLimiting =
    props.view.analysis.groupPlan?.limitingMemberIndexes.includes(props.index) === true;
  const submit = async (form: FormData): Promise<boolean> =>
    action.run(async () =>
      updateDealMember(props.opportunityId, props.member.personId, {
        maximumContributionInCents: optionalCents(form, 'maximumContribution'),
        role: enumValue(Object.values(MemberRole), formText(form, 'role')) ?? MemberRole.MEMBER,
        typedShareInBasisPoints: optionalBasisPoints(form, 'typedShare'),
      }),
    );
  return (
    <li className="member-row">
      <span className="person-mark">{props.index + 1}</span>
      <div className="member-text">
        <p className="member-name">
          {props.member.displayName} · {roleLabel(props.member.role)}
          {isLimiting ? <Badge tone={BadgeTone.WARNING}>{copy.limitingMember}</Badge> : null}
        </p>
        <p className="panel-note">
          {memberTermsText(
            formatMoney(props.member.maximumContributionInCents),
            formatPercent(props.view.analysis.groupPlan?.sharesInBasisPoints[props.index] ?? null),
          )}
        </p>
        {memberPlan == null ? null : (
          <p className="panel-note">
            {copy.bidAmount} {formatMoney(memberPlan.bidShareInCents)} · {copy.cashBeforeSale}{' '}
            {formatMoney(memberPlan.cashBeforeSaleInCents)} · {copy.profitShare}{' '}
            {formatMoney(memberPlan.profitShareInCents)} · {copy.shortfall}{' '}
            {formatMoney(memberPlan.shortfallInCents)}
          </p>
        )}
      </div>
      <FormDialog
        isSaving={action.isSaving()}
        onSubmit={submit}
        problems={action.problems()}
        submitLabel={copy.save}
        title={editMemberText(props.member.displayName)}
        triggerIcon={IconKind.PEN}
        triggerLabel={editMemberText(props.member.displayName)}
        triggerSize={ButtonSize.SMALL}
      >
        <div className="field-row">
          <MoneyField
            defaultValue={centsToField(props.member.maximumContributionInCents)}
            label={copy.maximumContribution}
            name="maximumContribution"
          />
          <DecimalField
            defaultValue={basisPointsToField(props.member.typedShareInBasisPoints)}
            label={copy.typedShare}
            name="typedShare"
          />
        </div>
        <SelectField
          defaultValue={props.member.role}
          label={copy.role}
          name="role"
          options={roleOptions}
        />
      </FormDialog>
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
