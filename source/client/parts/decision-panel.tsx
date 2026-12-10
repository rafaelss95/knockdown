import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import type { DecisionView } from '#source/contract/shared.ts';
import { initialsOf } from '#source/client/account.ts';
import { castVote } from '#source/client/api/lots.ts';
import {
  copy,
  decisionRuleLabel,
  decisionRuleText,
  decisionSubjectLabel,
  outcomeLabel,
} from '#source/client/copy.ts';
import { contentKey } from '#source/client/keys.ts';
import { Badge, BadgeTone } from '#source/client/parts/badge.tsx';
import { Button, ButtonSize, ButtonTone } from '#source/client/parts/button.tsx';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { Tooltip } from '#source/client/parts/tooltip.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';
import { DecisionOutcome, DecisionSubject, VoteChoice } from '#source/domain/decision.ts';

export function DecisionPanel(props: DecisionPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const vote = async (choice: VoteChoice): Promise<boolean> =>
    action.run(async () =>
      castVote(props.view.opportunity.id, { choice, subject: DecisionSubject.ENTER_AUCTION }),
    );
  return (
    <section aria-labelledby="decision-title" className="panel">
      <h2 id="decision-title">{copy.vote}</h2>
      <ul className="decision-list">
        {props.view.decisions.map((decision) => (
          <DecisionItem decision={decision} key={contentKey(decision)} />
        ))}
      </ul>
      <fieldset
        aria-label={decisionSubjectLabel(DecisionSubject.ENTER_AUCTION)}
        className="vote-actions"
      >
        <Button
          isDisabled={action.isSaving()}
          onClick={() => vote(VoteChoice.AGAINST)}
          size={ButtonSize.SMALL}
          tone={ButtonTone.SECONDARY}
        >
          {copy.voteAgainst}
        </Button>
        <Button
          isDisabled={action.isSaving()}
          onClick={() => vote(VoteChoice.FOR)}
          size={ButtonSize.SMALL}
        >
          {copy.voteFor}
        </Button>
      </fieldset>
      <ProblemList problems={action.problems()} />
    </section>
  );
}

function DecisionItem(props: DecisionItemProps): ReactNode {
  const { decision } = props;
  return (
    <li className="decision-item">
      <div className="decision-head">
        <span className="decision-name">{decisionSubjectLabel(decision.subject)}</span>
        <Badge tone={outcomeTone(decision.outcome)}>{outcomeLabel(decision.outcome)}</Badge>
      </div>
      <p className="panel-note">{decisionRuleText(decisionRuleLabel(decision.rule))}</p>
      <ul className="vote-chips">
        {decision.forNames.map((name) => (
          <VoteChip choice={VoteChoice.FOR} key={`for-${name}`} name={name} />
        ))}
        {decision.againstNames.map((name) => (
          <VoteChip choice={VoteChoice.AGAINST} key={`against-${name}`} name={name} />
        ))}
        {decision.waitingNames.map((name) => (
          <VoteChip choice={null} key={`waiting-${name}`} name={name} />
        ))}
      </ul>
    </li>
  );
}

function VoteChip(props: VoteChipProps): ReactNode {
  return (
    <Tooltip label={props.name}>
      <li className="vote-chip" data-choice={props.choice ?? 'waiting'}>
        <span aria-hidden="true" className="vote-initials">
          {initialsOf(props.name)}
        </span>
        <span className="visually-hidden">{props.name}</span>
        {choiceText(props.choice)}
      </li>
    </Tooltip>
  );
}

function choiceText(choice: VoteChoice | null): string {
  switch (choice) {
    case VoteChoice.AGAINST: {
      return copy.voteAgainstShort;
    }
    case VoteChoice.FOR: {
      return copy.voteForShort;
    }
    case null: {
      return copy.voteWaiting;
    }
  }
}

function outcomeTone(outcome: DecisionOutcome): BadgeTone {
  switch (outcome) {
    case DecisionOutcome.APPROVED: {
      return BadgeTone.PROFIT;
    }
    case DecisionOutcome.OPEN: {
      return BadgeTone.NEUTRAL;
    }
    case DecisionOutcome.REJECTED: {
      return BadgeTone.LOSS;
    }
  }
}

type DecisionItemProps = {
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
