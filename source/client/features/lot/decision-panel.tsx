import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api';
import type { DecisionView } from '#source/contract/shared';
import { initialsOf } from '#source/client/account';
import { castVote } from '#source/client/api/lots';
import {
  approvedCeilingText,
  ceilingProposalText,
  ceilingVoteText,
  copy,
  decisionRuleLabel,
  decisionRuleText,
  decisionSubjectLabel,
  outcomeLabel,
} from '#source/client/copy';
import { ActionGroup } from '#source/client/design-system/action-group';
import { AvatarChip, AvatarChipTone, ChipList } from '#source/client/design-system/avatar-chip';
import { Badge, BadgeTone } from '#source/client/design-system/badge';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { List, ListItem, ListLook } from '#source/client/design-system/list';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { ProblemList } from '#source/client/design-system/problem-list';
import {
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';
import { useViewAction } from '#source/client/features/common/view-action';
import { formatLocalDay, formatMoney } from '#source/client/format';
import { contentKey } from '#source/client/keys';
import { DecisionOutcome, DecisionSubject, VoteChoice } from '#source/domain/decision';

export function DecisionPanel(props: DecisionPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const vote = async (subject: DecisionSubject, choice: VoteChoice): Promise<boolean> =>
    action.run(async () => castVote(props.view.opportunity.id, { choice, subject }));
  const ceilingInCents = props.view.analysis.ceilingInCents;
  const votesOf = (decision: DecisionView): ReactNode => {
    switch (decision.subject) {
      case DecisionSubject.ACCEPT_OFFER:
      case DecisionSubject.RENOVATION_OVER_BUDGET:
      case DecisionSubject.TRIAGE:
        return null;
      case DecisionSubject.ENTER_AUCTION:
        return (
          <VoteButtons
            isBusy={action.isSaving()}
            label={decisionSubjectLabel(DecisionSubject.ENTER_AUCTION)}
            onVote={(choice) => vote(DecisionSubject.ENTER_AUCTION, choice)}
          />
        );
      case DecisionSubject.SET_CEILING:
        return ceilingInCents == null ? null : (
          <VoteButtons
            caption={ceilingVoteText(formatMoney(ceilingInCents))}
            isBusy={action.isSaving()}
            label={ceilingVoteText(formatMoney(ceilingInCents))}
            onVote={(choice) => vote(DecisionSubject.SET_CEILING, choice)}
          />
        );
    }
  };
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.decision.voting}>
      <List gap={Space.NONE} look={ListLook.DIVIDED}>
        {props.view.decisions.map((decision) => (
          <DecisionItem
            approved={props.view.approvedCeiling}
            decision={decision}
            key={contentKey(decision)}
            votes={votesOf(decision)}
          />
        ))}
      </List>
      <ProblemList problems={action.problems()} />
    </Panel>
  );
}

function VoteButtons(props: VoteButtonsProps): ReactNode {
  return (
    <Stack gap={Space.XSMALL}>
      {props.caption == null ? null : (
        <Text size={TextSize.SMALL} tone={TextTone.SOFT}>
          {props.caption}
        </Text>
      )}
      <ActionGroup label={props.label}>
        <Button
          disabledReason={props.isBusy ? copy.action.wait : undefined}
          onClick={() => props.onVote(VoteChoice.AGAINST)}
          size={ButtonSize.SMALL}
          tone={ButtonTone.SECONDARY}
        >
          {copy.decision.voteAgainst}
        </Button>
        <Button
          disabledReason={props.isBusy ? copy.action.wait : undefined}
          onClick={() => props.onVote(VoteChoice.FOR)}
          size={ButtonSize.SMALL}
        >
          {copy.decision.voteFor}
        </Button>
      </ActionGroup>
    </Stack>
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
        {props.votes}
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
      return copy.decision.voteAgainstShort;
    case VoteChoice.FOR:
      return copy.decision.voteForShort;
    case null:
      return copy.decision.voteWaiting;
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
  readonly approved: LotPageView['approvedCeiling'];
  readonly decision: DecisionView;
  readonly votes: ReactNode;
};

type DecisionPanelProps = {
  readonly onView: (view: LotPageView) => void;
  readonly view: LotPageView;
};

type VoteChipProps = { readonly choice: VoteChoice | null; readonly name: string };

type VoteButtonsProps = {
  readonly caption?: string | undefined;
  readonly isBusy: boolean;
  readonly label: string;
  readonly onVote: (choice: VoteChoice) => Promise<boolean>;
};
