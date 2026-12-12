import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api';
import type { DealMember } from '#source/contract/shared';
import { initialsOf } from '#source/client/account';
import { chooseShareMode, joinDeal, updateDealMember } from '#source/client/api/lots';
import {
  copy,
  editMemberText,
  groupProblemLabel,
  memberTermsText,
  roleLabel,
  shareModeLabel,
} from '#source/client/copy';
import { Avatar, AvatarSize } from '#source/client/design-system/avatar';
import { Badge, BadgeTone } from '#source/client/design-system/badge';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { Dialog } from '#source/client/design-system/dialog';
import { dialogRoute } from '#source/client/design-system/dialog-route';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { FieldRow } from '#source/client/design-system/form-section';
import { PenIcon, UsersIcon } from '#source/client/design-system/icon';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout';
import { List, ListItem, ListLook } from '#source/client/design-system/list';
import { MoneyField } from '#source/client/design-system/money-field';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { PercentField } from '#source/client/design-system/percent-field';
import { ProblemList } from '#source/client/design-system/problem-list';
import { SelectField } from '#source/client/design-system/select-field';
import {
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { useViewAction } from '#source/client/features/common/view-action';
import { SimulationTool } from '#source/client/features/lot/simulation-tool';
import {
  basisPointsToField,
  centsToField,
  formatMoney,
  formatPercent,
} from '#source/client/format';
import { formText, optionalBasisPoints, optionalCents } from '#source/client/forms';
import { GroupProblem, MemberRole, ShareMode, typedShareGap } from '#source/domain/group';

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
    <Panel
      action={
        <Button
          onClick={async () => action.run(async () => joinDeal(opportunityId))}
          size={ButtonSize.SMALL}
          tone={ButtonTone.SECONDARY}
        >
          {copy.deal.join}
        </Button>
      }
      look={PanelStyle.PLAIN}
      title={copy.deal.title}
    >
      <SelectField
        label={copy.deal.shareMode}
        onChange={chooseMode}
        options={shareModeOptions}
        value={props.view.opportunity.shareMode}
      />
      <ProblemList problems={action.problems()} />
      <List gap={Space.NONE} look={ListLook.DIVIDED}>
        {props.view.analysis.members.map((member, index) => (
          <MemberItem
            index={index}
            key={member.personId}
            member={member}
            onView={props.onView}
            opportunityId={opportunityId}
            view={props.view}
          />
        ))}
        {outsiders.map((person) => (
          <ListItem key={person.id}>
            <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM}>
              <Avatar size={AvatarSize.SMALL} text={initialsOf(person.displayName)} />
              <Stack gap={Space.XXSMALL} isGrowing>
                <Text size={TextSize.SMALL} tone={TextTone.SOFT} weight={TextWeight.SEMIBOLD}>
                  {person.displayName} · {copy.deal.outsideDeal}
                </Text>
                <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
                  {copy.deal.outsideDealNote}
                </Paragraph>
              </Stack>
            </Stack>
          </ListItem>
        ))}
      </List>
      <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
        {copy.deal.note}
      </Paragraph>
      {props.view.analysis.groupProblems.map((problem) => (
        <Paragraph key={problem} size={TextSize.BODY} tone={TextTone.HIGHLIGHT}>
          {groupProblemText(problem, props.view.analysis.members)}
        </Paragraph>
      ))}
      <Dialog
        route="simulate-group"
        title={copy.scenario.simulateGroup}
        triggerIcon={UsersIcon}
        triggerLabel={copy.scenario.simulateGroup}
        triggerSize={ButtonSize.SMALL}
        triggerTone={ButtonTone.SECONDARY}
      >
        {() => <SimulationTool lot={props.view} opportunityId={opportunityId} />}
      </Dialog>
    </Panel>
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
    <ListItem>
      <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM}>
        <Avatar size={AvatarSize.SMALL} text={String(props.index + 1)} />
        <Stack gap={Space.XXSMALL} isGrowing>
          <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.SMALL} isWrapped>
            <Text size={TextSize.SMALL} weight={TextWeight.SEMIBOLD}>
              {props.member.displayName} · {roleLabel(props.member.role)}
            </Text>
            {isLimiting ? <Badge tone={BadgeTone.WARNING}>{copy.deal.limitingMember}</Badge> : null}
          </Stack>
          <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
            {memberTermsText(
              formatMoney(props.member.maximumContributionInCents),
              formatPercent(
                props.view.analysis.groupPlan?.sharesInBasisPoints[props.index] ?? null,
              ),
            )}
          </Paragraph>
          {memberPlan == null ? null : (
            <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
              {copy.bid.amount} {formatMoney(memberPlan.bidShareInCents)} ·{' '}
              {copy.scenario.cashBeforeSale} {formatMoney(memberPlan.cashBeforeSaleInCents)} ·{' '}
              {copy.deal.profitShare} {formatMoney(memberPlan.profitShareInCents)} ·{' '}
              {copy.verdict.shortfall} {formatMoney(memberPlan.shortfallInCents)}
            </Paragraph>
          )}
        </Stack>
        <FormDialog
          doneText={copy.common.changesSaved}
          isSaving={action.isSaving()}
          onSubmit={submit}
          problems={action.problems()}
          route={dialogRoute('deal-member', props.member.personId)}
          submitLabel={copy.action.save}
          title={editMemberText(props.member.displayName)}
          triggerIcon={PenIcon}
          triggerLabel={editMemberText(props.member.displayName)}
          triggerSize={ButtonSize.SMALL}
        >
          <FieldRow>
            <MoneyField
              defaultValue={centsToField(props.member.maximumContributionInCents)}
              label={copy.deal.maximumContribution}
              name="maximumContribution"
            />
            <PercentField
              defaultValue={basisPointsToField(props.member.typedShareInBasisPoints)}
              label={copy.deal.typedShare}
              name="typedShare"
            />
          </FieldRow>
          <SelectField
            defaultValue={props.member.role}
            label={copy.member.role}
            name="role"
            options={roleOptions}
          />
        </FormDialog>
      </Stack>
    </ListItem>
  );
}

function groupProblemText(problem: GroupProblem, members: readonly DealMember[]): string {
  const label = groupProblemLabel(problem);
  switch (problem) {
    case GroupProblem.BIDDER_COUNT:
    case GroupProblem.MEMBER_COUNT:
    case GroupProblem.MISSING_CONTRIBUTION:
      return label;
    case GroupProblem.TYPED_SHARES_TOTAL: {
      const gapInBasisPoints = typedShareGap(members);
      const gapLabel = gapInBasisPoints > 0 ? copy.deal.sharesMissing : copy.deal.sharesOver;
      return `${label}. ${gapLabel} ${formatPercent(Math.abs(gapInBasisPoints))}`;
    }
  }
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
