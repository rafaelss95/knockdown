import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api';
import type { DealMember } from '#source/contract/shared';
import { initialsOf } from '#source/client/account';
import { chooseShareMode, joinDeal, updateDealMember } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { Avatar, AvatarSize } from '#source/client/design-system/avatar';
import { Badge } from '#source/client/design-system/badge';
import { Button, ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { Dialog } from '#source/client/design-system/dialog';
import { dialogRoute } from '#source/client/design-system/dialog-route';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { FieldRow } from '#source/client/design-system/form-section';
import { PenIcon, UsersIcon } from '#source/client/design-system/icon';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout';
import { List, ListLook } from '#source/client/design-system/list';
import { MoneyField } from '#source/client/design-system/money-field';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { PercentField } from '#source/client/design-system/percent-field';
import { ProblemList } from '#source/client/design-system/problem-list';
import { SelectField } from '#source/client/design-system/select-field';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, Text, TextSize, TextWeight } from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { optionsOf, shareModeOptions } from '#source/client/features/common/select-options';
import { useViewAction } from '#source/client/features/common/view-action';
import { SimulationTool } from '#source/client/features/lot/simulation-tool';
import {
  basisPointsToField,
  centsToField,
  formatMoney,
  formatPercent,
} from '#source/client/format';
import { formText, optionalBasisPoints, optionalCents } from '#source/client/forms';
import { groupProblemLabel, roleLabel } from '#source/client/texts/group-labels';
import { editMemberText, memberTermsText } from '#source/client/texts/group-texts';
import { screenCopy } from '#source/client/texts/screen-copy';
import { DialogName } from '#source/contract/app-addresses';
import { GroupProblem, MemberRole, ShareMode } from '#source/domain/group';

const roleOptions = optionsOf(Object.values(MemberRole), roleLabel);

export function DealPanel(props: DealPanelProps): ReactNode {
  const action = useViewAction<LotPageView>(props.onView);
  const opportunityId: string = props.view.opportunity.id;
  const chooseMode = (value: string): void => {
    const shareMode = enumValue(Object.values(ShareMode), value) ?? ShareMode.EQUAL;
    action.run(() => chooseShareMode(opportunityId, { shareMode })).catch(reportError);
  };
  return (
    <Panel
      action={
        <Button
          look={ButtonLook.SECONDARY}
          onClick={() => action.run(() => joinDeal(opportunityId))}
          size={ButtonSize.SMALL}
        >
          {screenCopy.deal.join}
        </Button>
      }
      look={PanelLook.PLAIN}
      title={screenCopy.deal.title}
    >
      <SelectField
        label={screenCopy.deal.shareMode}
        onChange={chooseMode}
        options={shareModeOptions}
        value={props.view.opportunity.shareMode}
      />
      <ProblemList problems={action.problems()} />
      <DealMembers onView={props.onView} view={props.view} />
      <DealNotes analysis={props.view.analysis} />
      <Dialog
        route={DialogName.SIMULATE_GROUP}
        title={screenCopy.scenario.simulateGroup}
        triggerIcon={UsersIcon}
        triggerLabel={screenCopy.scenario.simulateGroup}
        triggerLook={ButtonLook.SECONDARY}
        triggerSize={ButtonSize.SMALL}
      >
        {() => <SimulationTool lot={props.view} />}
      </Dialog>
    </Panel>
  );
}

function MemberItem(props: MemberItemProps): ReactNode {
  const action = useViewAction<LotPageView>(props.onView);
  const submit = (form: FormData): Promise<boolean> =>
    action.run(() =>
      updateDealMember(props.view.opportunity.id, props.member.personId, {
        maximumContributionInCents: optionalCents(form, 'maximumContribution'),
        role: enumValue(Object.values(MemberRole), formText(form, 'role')) ?? MemberRole.MEMBER,
        typedShareInBasisPoints: optionalBasisPoints(form, 'typedShare'),
      }),
    );
  return (
    <List.Item>
      <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM}>
        <Avatar size={AvatarSize.SMALL} text={String(props.index + 1)} />
        <MemberSummary index={props.index} member={props.member} view={props.view} />
        <FormDialog
          doneText={copy.common.changesSaved}
          isSaving={action.isSaving()}
          onSubmit={submit}
          problems={action.problems()}
          route={dialogRoute(DialogName.DEAL_MEMBER, props.member.personId)}
          title={editMemberText(props.member.displayName)}
          triggerIcon={PenIcon}
          triggerLabel={editMemberText(props.member.displayName)}
          triggerSize={ButtonSize.SMALL}
        >
          <MemberFields member={props.member} />
        </FormDialog>
      </Stack>
    </List.Item>
  );
}

function groupProblemText(problem: GroupProblem, gapInBasisPoints: number): string {
  const label = groupProblemLabel(problem);
  switch (problem) {
    case GroupProblem.BIDDER_COUNT:
    case GroupProblem.MEMBER_COUNT:
    case GroupProblem.MISSING_CONTRIBUTION:
      return label;
    case GroupProblem.TYPED_SHARES_TOTAL: {
      const gapLabel =
        gapInBasisPoints > 0 ? screenCopy.deal.sharesMissing : screenCopy.deal.sharesOver;
      return `${label}. ${gapLabel} ${formatPercent(Math.abs(gapInBasisPoints))}`;
    }
  }
}

function OutsiderItem({ person }: OutsiderItemProps): ReactNode {
  return (
    <List.Item>
      <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM}>
        <Avatar size={AvatarSize.SMALL} text={initialsOf(person.displayName)} />
        <Stack gap={Space.XXSMALL} isGrowing>
          <Text size={TextSize.SMALL} tone={Emphasis.SOFT} weight={TextWeight.SEMIBOLD}>
            {person.displayName} · {screenCopy.deal.outsideDeal}
          </Text>
          <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
            {screenCopy.deal.outsideDealNote}
          </Paragraph>
        </Stack>
      </Stack>
    </List.Item>
  );
}

function DealNotes({ analysis }: DealNotesProps): ReactNode {
  return (
    <>
      <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
        {screenCopy.deal.note}
      </Paragraph>
      {analysis.groupProblems.map((problem) => (
        <Paragraph key={problem} size={TextSize.BODY} tone={Tone.WARNING}>
          {groupProblemText(problem, analysis.typedShareGapInBasisPoints)}
        </Paragraph>
      ))}
    </>
  );
}

function MemberSummary({ index, member, view }: MemberSummaryProps): ReactNode {
  const plan = view.analysis.groupPlan;
  const memberPlan = plan?.members[index] ?? null;
  return (
    <Stack gap={Space.XXSMALL} isGrowing>
      <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.SMALL} isWrapped>
        <Text size={TextSize.SMALL} weight={TextWeight.SEMIBOLD}>
          {member.displayName} · {roleLabel(member.role)}
        </Text>
        {plan?.limitingMemberIndexes.includes(index) === true ? (
          <Badge tone={Tone.WARNING}>{screenCopy.deal.limitingMember}</Badge>
        ) : null}
      </Stack>
      <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
        {memberTermsText(
          formatMoney(member.maximumContributionInCents),
          formatPercent(plan?.sharesInBasisPoints[index] ?? null),
        )}
      </Paragraph>
      {memberPlan == null ? null : (
        <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
          {copy.bid.amount} {formatMoney(memberPlan.bidShareInCents)} ·{' '}
          {screenCopy.scenario.cashBeforeSale} {formatMoney(memberPlan.cashBeforeSaleInCents)} ·{' '}
          {screenCopy.deal.profitShare} {formatMoney(memberPlan.profitShareInCents)} ·{' '}
          {screenCopy.verdict.shortfall} {formatMoney(memberPlan.shortfallInCents)}
        </Paragraph>
      )}
    </Stack>
  );
}

function MemberFields({ member }: MemberFieldsProps): ReactNode {
  return (
    <>
      <FieldRow>
        <MoneyField
          defaultValue={centsToField(member.maximumContributionInCents)}
          label={screenCopy.deal.maximumContribution}
          name="maximumContribution"
        />
        <PercentField
          defaultValue={basisPointsToField(member.typedShareInBasisPoints)}
          label={screenCopy.deal.typedShare}
          name="typedShare"
        />
      </FieldRow>
      <SelectField
        defaultValue={member.role}
        label={screenCopy.member.role}
        name="role"
        options={roleOptions}
      />
    </>
  );
}

function DealMembers(props: DealPanelProps): ReactNode {
  const dealPersonIds = new Set(props.view.analysis.members.map((member) => member.personId));
  const outsiders = props.view.people.filter((person) => !dealPersonIds.has(person.id));
  return (
    <List.Root gap={Space.NONE} look={ListLook.DIVIDED}>
      {props.view.analysis.members.map((member, index) => (
        <MemberItem
          index={index}
          key={member.personId}
          member={member}
          onView={props.onView}
          view={props.view}
        />
      ))}
      {outsiders.map((person) => (
        <OutsiderItem key={person.id} person={person} />
      ))}
    </List.Root>
  );
}

type DealNotesProps = { analysis: LotPageView['analysis'] };

type DealPanelProps = { onView: (view: LotPageView) => void; view: LotPageView };

type MemberFieldsProps = { member: DealMember };

type MemberItemProps = {
  index: number;
  member: DealMember;
  onView: (view: LotPageView) => void;
  view: LotPageView;
};

type MemberSummaryProps = { index: number; member: DealMember; view: LotPageView };

type OutsiderItemProps = { person: LotPageView['people'][number] };
