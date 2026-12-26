import type { ReactNode } from 'react';
import type { SettingsView } from '#source/contract/api';
import { Space, Stack } from '#source/client/design-system/layout';
import { List, ListLook } from '#source/client/design-system/list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { TextLink } from '#source/client/design-system/text-link';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, Text, TextSize } from '#source/client/design-system/typography';
import { formatLocalDay, formatMoney } from '#source/client/format';
import { lotPath } from '#source/client/paths';
import {
  decisionOutcomeText,
  decisionRuleText,
  groupDecisionTitle,
  voteNamesText,
} from '#source/client/texts/decision-texts';
import { decisionRuleLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';

export function DecisionsPanel(props: DecisionsPanelProps): ReactNode {
  const { decisions } = props.view;
  return (
    <Panel look={PanelLook.PLAIN} note={screenCopy.decision.note} title={screenCopy.decision.title}>
      {decisions.length === 0 ? (
        <Paragraph size={TextSize.SMALL} tone={Emphasis.SOFT}>
          {screenCopy.decision.empty}
        </Paragraph>
      ) : (
        <List.Root gap={Space.NONE} look={ListLook.DIVIDED}>
          {decisions.map((decision) => (
            <List.Item key={`${decision.opportunityId}-${decision.subject}`}>
              <Stack gap={Space.XXSMALL}>
                <TextLink href={lotPath(decision.opportunityId)} size={TextSize.MEDIUM}>
                  {groupDecisionTitle(
                    decision.subject,
                    decision.lotIdentifier,
                    decision.amountInCents == null ? '' : formatMoney(decision.amountInCents),
                  )}
                </TextLink>
                <Text size={TextSize.SMALL} tone={Emphasis.FAINT}>
                  {decisionRuleText(decisionRuleLabel(decision.rule))}
                </Text>
                <Text size={TextSize.SMALL}>
                  {voteNamesText(decision.forNames, decision.againstNames, decision.waitingNames)}
                </Text>
                <Text size={TextSize.SMALL} tone={Emphasis.SOFT}>
                  {decisionOutcomeText(
                    decision.outcome,
                    decision.subject,
                    formatLocalDay(decision.decidedAt),
                    decision.waitingNames,
                  )}
                </Text>
              </Stack>
            </List.Item>
          ))}
        </List.Root>
      )}
    </Panel>
  );
}

type DecisionsPanelProps = { view: SettingsView };
