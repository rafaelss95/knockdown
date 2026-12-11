import type { ReactNode } from 'react';
import type { SettingsView } from '#source/contract/api.ts';
import {
  copy,
  decisionOutcomeText,
  decisionRuleLabel,
  decisionRuleText,
  groupDecisionTitle,
  voteNamesText,
} from '#source/client/copy.ts';
import { Space, Stack } from '#source/client/design-system/layout.tsx';
import { List, ListItem, ListLook } from '#source/client/design-system/list.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import { TextLink } from '#source/client/design-system/text-link.tsx';
import { Paragraph, Text, TextSize, TextTone } from '#source/client/design-system/typography.tsx';
import { formatLocalDay, formatMoney } from '#source/client/format.ts';
import { lotPath } from '#source/client/paths.ts';

export function DecisionsPanel(props: DecisionsPanelProps): ReactNode {
  const { decisions } = props.view;
  return (
    <Panel look={PanelStyle.PLAIN} note={copy.groupDecisionsNote} title={copy.groupDecisions}>
      {decisions.length === 0 ? (
        <Paragraph size={TextSize.SMALL} tone={TextTone.SOFT}>
          {copy.emptyGroupDecisions}
        </Paragraph>
      ) : (
        <List gap={Space.NONE} look={ListLook.DIVIDED}>
          {decisions.map((decision) => (
            <ListItem key={`${decision.opportunityId}-${decision.subject}`}>
              <Stack gap={Space.XXSMALL}>
                <TextLink href={lotPath(decision.opportunityId)} size={TextSize.MEDIUM}>
                  {groupDecisionTitle(
                    decision.subject,
                    decision.lotIdentifier,
                    decision.amountInCents == null ? '' : formatMoney(decision.amountInCents),
                  )}
                </TextLink>
                <Text size={TextSize.SMALL} tone={TextTone.FAINT}>
                  {decisionRuleText(decisionRuleLabel(decision.rule))}
                </Text>
                <Text size={TextSize.SMALL}>
                  {voteNamesText(decision.forNames, decision.againstNames, decision.waitingNames)}
                </Text>
                <Text size={TextSize.SMALL} tone={TextTone.SOFT}>
                  {decisionOutcomeText(
                    decision.outcome,
                    decision.subject,
                    formatLocalDay(decision.decidedAt),
                    decision.waitingNames,
                  )}
                </Text>
              </Stack>
            </ListItem>
          ))}
        </List>
      )}
    </Panel>
  );
}

type DecisionsPanelProps = {
  view: SettingsView;
};
