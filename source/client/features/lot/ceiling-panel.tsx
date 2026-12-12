import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api';
import { Space, Stack } from '#source/client/design-system/layout';
import { DefinitionList, DefinitionLook } from '#source/client/design-system/list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { Emphasis } from '#source/client/design-system/tone';
import { Text, TextSize, TextWeight } from '#source/client/design-system/typography';
import { formatMoney } from '#source/client/format';
import { bindingLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { pocketBindingText } from '#source/client/texts/sentences';

export function CeilingPanel(props: CeilingPanelProps): ReactNode {
  const { analysis } = props.view;
  const plan = analysis.groupPlan;
  const limiting = (plan?.limitingMemberIndexes ?? []).flatMap((index) => {
    const member = analysis.members[index];
    return member == null ? [] : [member];
  });
  return (
    <Panel look={PanelLook.PLAIN} title={screenCopy.verdict.ceiling}>
      <DefinitionList.Root look={DefinitionLook.ROWS}>
        <CeilingRow
          label={screenCopy.verdict.ceilingToday}
          note={
            plan == null ? screenCopy.verdict.calculationPending : bindingLabel(plan.bindingLimit)
          }
          value={formatMoney(analysis.ceilingInCents)}
        />
        {limiting.length === 0 ? null : (
          <CeilingRow
            label={screenCopy.deal.whoBinds}
            note={limiting
              .map((member) =>
                pocketBindingText(
                  member.displayName,
                  formatMoney(member.maximumContributionInCents),
                ),
              )
              .join(' · ')}
            value={limiting.map((member) => member.displayName).join(', ')}
          />
        )}
        {plan == null ? null : (
          <>
            <CeilingRow
              label={screenCopy.verdict.pocketCeiling}
              note={null}
              value={formatMoney(plan.pocketCeilingInCents)}
            />
            <CeilingRow
              label={screenCopy.verdict.pocketBidLimit}
              note={null}
              value={formatMoney(plan.pocketBidLimitInCents)}
            />
          </>
        )}
      </DefinitionList.Root>
    </Panel>
  );
}

function CeilingRow(props: CeilingRowProps): ReactNode {
  return (
    <DefinitionList.Item
      term={
        <Stack gap={Space.XXSMALL}>
          <Text size={TextSize.BODY} weight={TextWeight.MEDIUM}>
            {props.label}
          </Text>
          {props.note == null ? null : (
            <Text size={TextSize.TINY} tone={Emphasis.SOFT}>
              {props.note}
            </Text>
          )}
        </Stack>
      }
    >
      <Text isNumeric size={TextSize.MEDIUM} weight={TextWeight.BOLD}>
        {props.value}
      </Text>
    </DefinitionList.Item>
  );
}

type CeilingPanelProps = { view: LotPageView };

type CeilingRowProps = { label: string; note: string | null; value: string };
