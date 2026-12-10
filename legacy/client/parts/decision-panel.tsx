import type { JSX } from "@solidjs/web";
import { For } from "solid-js";
import type { LotPageView } from "#source/contract/api.ts";
import type { DecisionView } from "#source/contract/shared.ts";
import { castVote } from "#source/client/api/lots.ts";
import {
  copy,
  decisionRuleLabel,
  decisionSubjectLabel,
  outcomeLabel,
} from "#source/client/copy.ts";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { createViewAction } from "#source/client/parts/view-action.ts";
import { DecisionSubject, VoteChoice } from "#source/domain/decision.ts";

export function DecisionPanel(props: DecisionPanelProps): JSX.Element {
  const action = createViewAction<LotPageView>((view) => props.onView(view));
  const vote = async (choice: VoteChoice): Promise<boolean> =>
    action.run(async () =>
      castVote(props.view.opportunity.id, { choice, subject: DecisionSubject.ENTER_AUCTION }),
    );
  return (
    <section aria-labelledby="decision-title" class="panel">
      <h2 id="decision-title">{copy.vote}</h2>
      <For each={props.view.decisions}>
        {(decision) => (
          <div>
            <p>
              {decisionSubjectLabel(decision.subject)}: {outcomeLabel(decision.outcome)} ·{" "}
              {decisionRuleLabel(decision.rule)}
            </p>
            <p class="muted">{votersText(decision)}</p>
          </div>
        )}
      </For>
      <div
        aria-label={decisionSubjectLabel(DecisionSubject.ENTER_AUCTION)}
        class="vote-form"
        role="group"
      >
        <button
          class="button"
          disabled={action.isSaving()}
          onClick={() => vote(VoteChoice.FOR)}
          type="button"
        >
          {copy.voteFor}
        </button>
        <button
          class="button button-quiet"
          disabled={action.isSaving()}
          onClick={() => vote(VoteChoice.AGAINST)}
          type="button"
        >
          {copy.voteAgainst}
        </button>
      </div>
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
    .join(" · ");
}

function namedGroup(label: string, names: readonly string[]): string {
  return names.length === 0 ? "" : `${label}: ${names.join(", ")}`;
}

type DecisionPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
