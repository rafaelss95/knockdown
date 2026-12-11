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
import { Avatar, AvatarSize } from '#source/client/design-system/avatar.tsx';
import { Badge, BadgeTone } from '#source/client/design-system/badge.tsx';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button.tsx';
import { Dialog } from '#source/client/design-system/dialog.tsx';
import { DecimalField } from '#source/client/design-system/fields/decimal-field.tsx';
import { MoneyField } from '#source/client/design-system/fields/money-field.tsx';
import { SelectField } from '#source/client/design-system/fields/select-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { FieldRow } from '#source/client/design-system/form-section.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout.tsx';
import { List, ListItem, ListLook } from '#source/client/design-system/list.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import { ProblemList } from '#source/client/design-system/problem-list.tsx';
import {
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography.tsx';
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
    <Panel
      action={
        <Button
          isDisabled={action.isSaving()}
          onClick={() => action.run(async () => joinDeal(opportunityId))}
          size={ButtonSize.SMALL}
          tone={ButtonTone.SECONDARY}
        >
          {copy.join}
        </Button>
      }
      look={PanelStyle.PLAIN}
      title={copy.dealTitle}
    >
      <SelectField
        label={copy.shareMode}
        onChange={chooseMode}
        options={shareModeOptions}
        value={props.view.opportunity.shareMode}
      />
      <ProblemList problems={action.problems()} />
      <List gap={Space.NONE} look={ListLook.DIVIDED}>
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
          <ListItem key={person.id}>
            <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM}>
              <Avatar size={AvatarSize.SMALL} text={initialsOf(person.displayName)} />
              <Stack gap={Space.XXSMALL} isGrowing>
                <Text size={TextSize.SMALL} tone={TextTone.SOFT} weight={TextWeight.SEMIBOLD}>
                  {person.displayName} · {copy.outsideDeal}
                </Text>
                <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
                  {copy.outsideDealNote}
                </Paragraph>
              </Stack>
            </Stack>
          </ListItem>
        ))}
      </List>
      <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
        {copy.dealNote}
      </Paragraph>
      {props.view.analysis.groupProblems.map((problem) => (
        <Paragraph key={problem} size={TextSize.BODY} tone={TextTone.HIGHLIGHT}>
          {groupProblemText(problem, props.view.analysis.members)}
        </Paragraph>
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
            {isLimiting ? <Badge tone={BadgeTone.WARNING}>{copy.limitingMember}</Badge> : null}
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
              {copy.bidAmount} {formatMoney(memberPlan.bidShareInCents)} · {copy.cashBeforeSale}{' '}
              {formatMoney(memberPlan.cashBeforeSaleInCents)} · {copy.profitShare}{' '}
              {formatMoney(memberPlan.profitShareInCents)} · {copy.shortfall}{' '}
              {formatMoney(memberPlan.shortfallInCents)}
            </Paragraph>
          )}
        </Stack>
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
          <FieldRow>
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
          </FieldRow>
          <SelectField
            defaultValue={props.member.role}
            label={copy.role}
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
