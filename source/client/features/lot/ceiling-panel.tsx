import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api';
import { bindingLabel, copy, pocketBindingText } from '#source/client/copy';
import { Space, Stack } from '#source/client/design-system/layout';
import { Definition, DefinitionList, DefinitionLook } from '#source/client/design-system/list';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { Text, TextSize, TextTone, TextWeight } from '#source/client/design-system/typography';
import { formatMoney } from '#source/client/format';

export function CeilingPanel(props: CeilingPanelProps): ReactNode {
  const { analysis } = props.view;
  const plan = analysis.groupPlan;
  const limiting = (plan?.limitingMemberIndexes ?? []).flatMap((index) => {
    const member = analysis.members[index];
    return member == null ? [] : [member];
  });
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.verdict.ceiling}>
      <DefinitionList look={DefinitionLook.ROWS}>
        <CeilingRow
          label={copy.verdict.ceilingToday}
          note={plan == null ? copy.verdict.calculationPending : bindingLabel(plan.bindingLimit)}
          value={formatMoney(analysis.ceilingInCents)}
        />
        {limiting.length === 0 ? null : (
          <CeilingRow
            label={copy.deal.whoBinds}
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
              label={copy.verdict.pocketCeiling}
              note={null}
              value={formatMoney(plan.pocketCeilingInCents)}
            />
            <CeilingRow
              label={copy.verdict.pocketBidLimit}
              note={null}
              value={formatMoney(plan.pocketBidLimitInCents)}
            />
          </>
        )}
      </DefinitionList>
    </Panel>
  );
}

function CeilingRow(props: CeilingRowProps): ReactNode {
  return (
    <Definition
      term={
        <Stack gap={Space.XXSMALL}>
          <Text size={TextSize.BODY} weight={TextWeight.MEDIUM}>
            {props.label}
          </Text>
          {props.note == null ? null : (
            <Text size={TextSize.TINY} tone={TextTone.SOFT}>
              {props.note}
            </Text>
          )}
        </Stack>
      }
    >
      <Text isNumeric size={TextSize.MEDIUM} weight={TextWeight.BOLD}>
        {props.value}
      </Text>
    </Definition>
  );
}

type CeilingPanelProps = { readonly view: LotPageView };

type CeilingRowProps = {
  readonly label: string;
  readonly note: string | null;
  readonly value: string;
};
