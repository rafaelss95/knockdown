import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import type { DecisionView } from '#source/contract/shared.ts';
import { initialsOf } from '#source/client/account.ts';
import { castVote } from '#source/client/api/lots.ts';
import {
  approvedCeilingText,
  ceilingProposalText,
  ceilingVoteText,
  copy,
  decisionRuleLabel,
  decisionRuleText,
  decisionSubjectLabel,
  outcomeLabel,
} from '#source/client/copy.ts';
import { ActionGroup } from '#source/client/design-system/action-group.tsx';
import { AvatarChip, AvatarChipTone, ChipList } from '#source/client/design-system/avatar-chip.tsx';
import { Badge, BadgeTone } from '#source/client/design-system/badge.tsx';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button.tsx';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout.tsx';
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
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { formatLocalDay, formatMoney } from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';
import { DecisionOutcome, DecisionSubject, VoteChoice } from '#source/domain/decision.ts';

export function DecisionPanel(props: DecisionPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const vote = async (subject: DecisionSubject, choice: VoteChoice): Promise<boolean> =>
    action.run(async () => castVote(props.view.opportunity.id, { choice, subject }));
  const ceilingInCents = props.view.analysis.ceilingInCents;
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.vote}>
      <List gap={Space.NONE} look={ListLook.DIVIDED}>
        {props.view.decisions.map((decision) => (
          <DecisionItem
            approved={props.view.approvedCeiling}
            decision={decision}
            key={contentKey(decision)}
          />
        ))}
      </List>
      <ActionGroup label={decisionSubjectLabel(DecisionSubject.ENTER_AUCTION)}>
        <Button
          isDisabled={action.isSaving()}
          onClick={() => vote(DecisionSubject.ENTER_AUCTION, VoteChoice.AGAINST)}
          size={ButtonSize.SMALL}
          tone={ButtonTone.SECONDARY}
        >
          {copy.voteAgainst}
        </Button>
        <Button
          isDisabled={action.isSaving()}
          onClick={() => vote(DecisionSubject.ENTER_AUCTION, VoteChoice.FOR)}
          size={ButtonSize.SMALL}
        >
          {copy.voteFor}
        </Button>
      </ActionGroup>
      {ceilingInCents == null ? null : (
        <ActionGroup label={ceilingVoteText(formatMoney(ceilingInCents))}>
          <Button
            isDisabled={action.isSaving()}
            onClick={() => vote(DecisionSubject.SET_CEILING, VoteChoice.AGAINST)}
            size={ButtonSize.SMALL}
            tone={ButtonTone.SECONDARY}
          >
            {copy.voteAgainst}
          </Button>
          <Button
            isDisabled={action.isSaving()}
            onClick={() => vote(DecisionSubject.SET_CEILING, VoteChoice.FOR)}
            size={ButtonSize.SMALL}
          >
            {copy.voteFor}
          </Button>
        </ActionGroup>
      )}
      <ProblemList problems={action.problems()} />
    </Panel>
  );
}

function DecisionItem(props: DecisionItemProps): ReactNode {
  const { decision } = props;
  return (
    <ListItem>
      <Stack gap={Space.SMALL}>
        <Stack
          align={Alignment.CENTER}
          direction={Direction.ROW}
          gap={Space.LARGE}
          justify={Justification.BETWEEN}
        >
          <Text size={TextSize.BODY} weight={TextWeight.MEDIUM}>
            {decisionSubjectLabel(decision.subject)}
          </Text>
          <Badge tone={outcomeTone(decision.outcome)}>{outcomeLabel(decision.outcome)}</Badge>
        </Stack>
        <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
          {decisionRuleText(decisionRuleLabel(decision.rule))}
        </Paragraph>
        {decision.amountInCents == null ? null : (
          <Paragraph size={TextSize.SMALL}>
            {ceilingProposalText(formatMoney(decision.amountInCents))}
          </Paragraph>
        )}
        {decision.subject === DecisionSubject.SET_CEILING && props.approved != null ? (
          <Paragraph size={TextSize.SMALL} tone={TextTone.SUCCESS}>
            {approvedCeilingText(
              formatMoney(props.approved.amountInCents),
              formatLocalDay(props.approved.approvedAt),
            )}
          </Paragraph>
        ) : null}
        <ChipList>
          {decision.forNames.map((name) => (
            <VoteChip choice={VoteChoice.FOR} key={`for-${name}`} name={name} />
          ))}
          {decision.againstNames.map((name) => (
            <VoteChip choice={VoteChoice.AGAINST} key={`against-${name}`} name={name} />
          ))}
          {decision.waitingNames.map((name) => (
            <VoteChip choice={null} key={`waiting-${name}`} name={name} />
          ))}
        </ChipList>
      </Stack>
    </ListItem>
  );
}

function VoteChip(props: VoteChipProps): ReactNode {
  return (
    <AvatarChip
      initials={initialsOf(props.name)}
      label={choiceText(props.choice)}
      name={props.name}
      tone={choiceTone(props.choice)}
    />
  );
}

function choiceTone(choice: VoteChoice | null): AvatarChipTone {
  switch (choice) {
    case VoteChoice.AGAINST:
      return AvatarChipTone.DANGER;
    case VoteChoice.FOR:
      return AvatarChipTone.SUCCESS;
    case null:
      return AvatarChipTone.NEUTRAL;
  }
}

function choiceText(choice: VoteChoice | null): string {
  switch (choice) {
    case VoteChoice.AGAINST:
      return copy.voteAgainstShort;
    case VoteChoice.FOR:
      return copy.voteForShort;
    case null:
      return copy.voteWaiting;
  }
}

function outcomeTone(outcome: DecisionOutcome): BadgeTone {
  switch (outcome) {
    case DecisionOutcome.APPROVED:
      return BadgeTone.SUCCESS;
    case DecisionOutcome.OPEN:
      return BadgeTone.NEUTRAL;
    case DecisionOutcome.REJECTED:
      return BadgeTone.DANGER;
  }
}

type DecisionItemProps = {
  approved: LotPageView['approvedCeiling'];
  decision: DecisionView;
};

type DecisionPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};

type VoteChipProps = {
  choice: VoteChoice | null;
  name: string;
};
