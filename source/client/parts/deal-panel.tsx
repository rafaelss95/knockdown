import type { ReactNode } from 'react';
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
import { formText, optionalBasisPoints, optionalCents } from '#source/client/forms.ts';
import { Badge, BadgeTone } from '#source/client/parts/badge.tsx';
import { Button, ButtonSize, ButtonTone } from '#source/client/parts/button.tsx';
import { Dialog } from '#source/client/parts/dialog.tsx';
import { SelectField, TextField, TextKind } from '#source/client/parts/fields.tsx';
import { FigureList } from '#source/client/parts/figure-list.tsx';
import { FormDialog } from '#source/client/parts/form-dialog.tsx';
import { IconKind } from '#source/client/parts/icon.tsx';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { SimulationTool } from '#source/client/parts/simulation-tool.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';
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
  const plan: GroupPlan | null = props.view.analysis.groupPlan;
  const chooseMode = (value: string): void => {
    const shareMode = enumValue(Object.values(ShareMode), value) ?? ShareMode.EQUAL;
    void action.run(async () => chooseShareMode(opportunityId, { shareMode }));
  };
  return (
    <section aria-labelledby="deal-title" className="panel">
      <div className="panel-head">
        <h2 id="deal-title">{copy.members}</h2>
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
      </ul>
      {props.view.analysis.groupProblems.map((problem) => (
        <p key={problem} className="warning">
          {groupProblemText(problem, props.view.analysis.members)}
        </p>
      ))}
      {plan == null ? null : (
        <>
          <FigureList
            figures={[
              { label: copy.pocketCeiling, value: formatMoney(plan.pocketCeilingInCents) },
              { label: copy.pocketBidLimit, value: formatMoney(plan.pocketBidLimitInCents) },
              { label: copy.ceiling, value: formatMoney(plan.groupBidCeilingInCents) },
            ]}
          />
          <p className="panel-note">{bindingLabel(plan.bindingLimit)}</p>
        </>
      )}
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
        title={props.member.displayName}
        triggerIcon={IconKind.PEN}
        triggerLabel={copy.editMember}
        triggerSize={ButtonSize.SMALL}
      >
        <div className="field-row">
          <TextField
            defaultValue={centsToField(props.member.maximumContributionInCents)}
            kind={TextKind.DECIMAL}
            label={copy.maximumContribution}
            name="maximumContribution"
          />
          <TextField
            defaultValue={basisPointsToField(props.member.typedShareInBasisPoints)}
            kind={TextKind.DECIMAL}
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
