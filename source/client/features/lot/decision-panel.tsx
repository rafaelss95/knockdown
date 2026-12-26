import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api';
import type { DecisionView } from '#source/contract/shared';
import { initialsOf } from '#source/client/account';
import { castVote } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { ActionGroup } from '#source/client/design-system/action-group';
import { AvatarChip, ChipList } from '#source/client/design-system/avatar-chip';
import { Badge } from '#source/client/design-system/badge';
import { Button, ButtonSize, ButtonLook } from '#source/client/design-system/button';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { List, ListLook } from '#source/client/design-system/list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { ProblemList } from '#source/client/design-system/problem-list';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, Text, TextSize, TextWeight } from '#source/client/design-system/typography';
import { useViewAction } from '#source/client/features/common/view-action';
import { formatLocalDay, formatMoney } from '#source/client/format';
import { contentKey } from '#source/client/keys';
import {
  approvedCeilingText,
  ceilingProposalText,
  ceilingVoteText,
  decisionRuleText,
} from '#source/client/texts/decision-texts';
import {
  decisionRuleLabel,
  decisionSubjectLabel,
  outcomeLabel,
} from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { DecisionOutcome, DecisionSubject, VoteChoice } from '#source/domain/decision';

export function DecisionPanel(props: DecisionPanelProps): ReactNode {
  const action = useViewAction<LotPageView>(props.onView);
  const vote = (subject: DecisionSubject, choice: VoteChoice): Promise<boolean> =>
    action.run(() => castVote(props.view.opportunity.id, { choice, subject }));
  const { ceilingInCents } = props.view.analysis;
  const votesOf = (decision: DecisionView): ReactNode => {
    switch (decision.subject) {
      case DecisionSubject.ACCEPT_OFFER:
        return null;
      case DecisionSubject.ENTER_AUCTION:
        return (
          <VoteButtons
            isBusy={action.isSaving()}
            label={decisionSubjectLabel(DecisionSubject.ENTER_AUCTION)}
            onVote={(choice) => vote(DecisionSubject.ENTER_AUCTION, choice)}
          />
        );
      case DecisionSubject.RENOVATION_OVER_BUDGET:
        return null;
      case DecisionSubject.SET_CEILING:
        return ceilingInCents == null ? null : (
          <VoteButtons
            caption={ceilingVoteText(formatMoney(ceilingInCents))}
            isBusy={action.isSaving()}
            label={ceilingVoteText(formatMoney(ceilingInCents))}
            onVote={(choice) => vote(DecisionSubject.SET_CEILING, choice)}
          />
        );
      case DecisionSubject.TRIAGE:
        return null;
    }
  };
  return (
    <Panel look={PanelLook.PLAIN} title={screenCopy.decision.voting}>
      <List.Root gap={Space.NONE} look={ListLook.DIVIDED}>
        {props.view.decisions.map((decision) => (
          <DecisionItem
            approved={props.view.approvedCeiling}
            decision={decision}
            key={contentKey(decision)}
            votes={votesOf(decision)}
          />
        ))}
      </List.Root>
      <ProblemList problems={action.problems()} />
    </Panel>
  );
}

function VoteButtons(props: VoteButtonsProps): ReactNode {
  return (
    <Stack gap={Space.XSMALL}>
      {props.caption == null ? null : (
        <Text size={TextSize.SMALL} tone={Emphasis.SOFT}>
          {props.caption}
        </Text>
      )}
      <ActionGroup label={props.label}>
        <Button
          disabledReason={props.isBusy ? copy.action.wait : undefined}
          look={ButtonLook.SECONDARY}
          onClick={() => props.onVote(VoteChoice.AGAINST)}
          size={ButtonSize.SMALL}
        >
          {screenCopy.decision.voteAgainst}
        </Button>
        <Button
          disabledReason={props.isBusy ? copy.action.wait : undefined}
          onClick={() => props.onVote(VoteChoice.FOR)}
          size={ButtonSize.SMALL}
        >
          {screenCopy.decision.voteFor}
        </Button>
      </ActionGroup>
    </Stack>
  );
}

function DecisionItem(props: DecisionItemProps): ReactNode {
  const { decision } = props;
  return (
    <List.Item>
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
        <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
          {decisionRuleText(decisionRuleLabel(decision.rule))}
        </Paragraph>
        {decision.amountInCents == null ? null : (
          <Paragraph size={TextSize.SMALL}>
            {ceilingProposalText(formatMoney(decision.amountInCents))}
          </Paragraph>
        )}
        {decision.subject === DecisionSubject.SET_CEILING && props.approved != null ? (
          <Paragraph size={TextSize.SMALL} tone={Tone.SUCCESS}>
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
    </List.Item>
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

function choiceTone(choice: VoteChoice | null): Tone {
  switch (choice) {
    case VoteChoice.AGAINST:
      return Tone.DANGER;
    case VoteChoice.FOR:
      return Tone.SUCCESS;
    case null:
      return Tone.NEUTRAL;
  }
}

function choiceText(choice: VoteChoice | null): string {
  switch (choice) {
    case VoteChoice.AGAINST:
      return screenCopy.decision.voteAgainstShort;
    case VoteChoice.FOR:
      return screenCopy.decision.voteForShort;
    case null:
      return screenCopy.decision.voteWaiting;
  }
}

function outcomeTone(outcome: DecisionOutcome): Tone {
  switch (outcome) {
    case DecisionOutcome.APPROVED:
      return Tone.SUCCESS;
    case DecisionOutcome.OPEN:
      return Tone.NEUTRAL;
    case DecisionOutcome.REJECTED:
      return Tone.DANGER;
  }
}

type DecisionItemProps = {
  approved: LotPageView['approvedCeiling'];
  decision: DecisionView;
  votes: ReactNode;
};

type DecisionPanelProps = { onView: (view: LotPageView) => void; view: LotPageView };

type VoteChipProps = { choice: VoteChoice | null; name: string };

type VoteButtonsProps = {
  caption?: string | undefined;
  isBusy: boolean;
  label: string;
  onVote: (choice: VoteChoice) => Promise<boolean>;
};
