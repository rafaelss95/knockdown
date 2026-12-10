import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import type { DecisionView } from '#source/contract/shared.ts';
import { castVote } from '#source/client/api/lots.ts';
import {
  copy,
  decisionRuleLabel,
  decisionSubjectLabel,
  outcomeLabel,
} from '#source/client/copy.ts';
import { contentKey } from '#source/client/keys.ts';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';
import { DecisionSubject, VoteChoice } from '#source/domain/decision.ts';

export function DecisionPanel(props: DecisionPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const vote = async (choice: VoteChoice): Promise<boolean> =>
    action.run(async () =>
      castVote(props.view.opportunity.id, { choice, subject: DecisionSubject.ENTER_AUCTION }),
    );
  return (
    <section aria-labelledby="decision-title" className="panel">
      <h2 id="decision-title">{copy.vote}</h2>
      {props.view.decisions.map((decision) => (
        <div key={contentKey(decision)}>
          <p>
            {decisionSubjectLabel(decision.subject)}: {outcomeLabel(decision.outcome)} ·{' '}
            {decisionRuleLabel(decision.rule)}
          </p>
          <p className="muted">{votersText(decision)}</p>
        </div>
      ))}
      <fieldset
        aria-label={decisionSubjectLabel(DecisionSubject.ENTER_AUCTION)}
        className="vote-form"
      >
        <button
          className="button"
          disabled={action.isSaving()}
          onClick={() => vote(VoteChoice.FOR)}
          type="button"
        >
          {copy.voteFor}
        </button>
        <button
          className="button button-quiet"
          disabled={action.isSaving()}
          onClick={() => vote(VoteChoice.AGAINST)}
          type="button"
        >
          {copy.voteAgainst}
        </button>
      </fieldset>
      <ProblemList problems={action.problems()} />
    </section>
  );
}

function votersText(decision: DecisionView): string {
  return [
    namedGroup(copy.voteFor, decision.forNames),
    namedGroup(copy.voteAgainst, decision.againstNames),
    namedGroup(copy.waitingFor, decision.waitingNames),
  ]
    .filter((part) => part.length > 0)
    .join(' · ');
}

function namedGroup(label: string, names: readonly string[]): string {
  return names.length === 0 ? '' : `${label}: ${names.join(', ')}`;
}

type DecisionPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
