import { createSignal } from 'solid-js';
import type { OpportunityListItem } from '#source/contract/shared.ts';
import type { VoteChoice } from '#source/domain/decision.ts';
import { castVote } from '#source/client/api/lots.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import { DecisionSubject } from '#source/domain/decision.ts';

export function createTriageVote(
  item: () => OpportunityListItem,
  onChanged: () => void,
): TriageVote {
  const [problems, setProblems] = createSignal<readonly string[]>([]);
  const [chosen, setChosen] = createSignal<VoteChoice | null>(null);
  const [sending, setSending] = createSignal<VoteChoice | null>(null);
  const vote = async (choice: VoteChoice): Promise<void> => {
    setChosen(choice);
    setSending(choice);
    try {
      await castVote(item().opportunity.id, { choice, subject: DecisionSubject.TRIAGE });
      setProblems([]);
      onChanged();
    } catch (error) {
      setChosen(null);
      setProblems(problemsOf(error));
    } finally {
      setSending(null);
    }
  };
  return {
    problems,
    sending,
    shownChoice: () => chosen() ?? item().myTriageChoice,
    vote,
  };
}

type TriageVote = {
  problems: () => readonly string[];
  sending: () => VoteChoice | null;
  shownChoice: () => VoteChoice | null;
  vote: (choice: VoteChoice) => Promise<void>;
};
