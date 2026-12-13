import type { InferOutput } from 'valibot';
import { array, enum_, number, object, pipe, readonly, string } from 'valibot';

export enum DecisionOutcome {
  APPROVED = 'approved',
  OPEN = 'open',
  REJECTED = 'rejected',
}

export enum DecisionRule {
  EVERYONE = 'everyone',
  MAJORITY_OF_PEOPLE = 'majority-of-people',
  MAJORITY_OF_SHARES = 'majority-of-shares',
}

export enum DecisionSubject {
  ACCEPT_OFFER = 'accept-offer',
  ENTER_AUCTION = 'enter-auction',
  RENOVATION_OVER_BUDGET = 'renovation-over-budget',
  SET_CEILING = 'set-ceiling',
  TRIAGE = 'triage',
}

export enum VoteProblem {
  CEILING_MISSING = 'ceiling-missing',
}

export enum VoteChoice {
  AGAINST = 'against',
  FOR = 'for',
}

const MAJORITY_FACTOR = 2;
const subjectOrder = [
  DecisionSubject.TRIAGE,
  DecisionSubject.SET_CEILING,
  DecisionSubject.ENTER_AUCTION,
  DecisionSubject.RENOVATION_OVER_BUDGET,
  DecisionSubject.ACCEPT_OFFER,
] as const;

export function isCeilingSubject(subject: DecisionSubject): boolean {
  switch (subject) {
    case DecisionSubject.ACCEPT_OFFER:
    case DecisionSubject.ENTER_AUCTION:
    case DecisionSubject.RENOVATION_OVER_BUDGET:
    case DecisionSubject.TRIAGE:
      return false;
    case DecisionSubject.SET_CEILING:
      return true;
  }
}

export function decisionSubjects(): readonly DecisionSubject[] {
  return subjectOrder;
}

export function defaultRule(subject: DecisionSubject): DecisionRule {
  switch (subject) {
    case DecisionSubject.ACCEPT_OFFER:
    case DecisionSubject.RENOVATION_OVER_BUDGET:
      return DecisionRule.MAJORITY_OF_SHARES;
    case DecisionSubject.ENTER_AUCTION:
    case DecisionSubject.SET_CEILING:
      return DecisionRule.EVERYONE;
    case DecisionSubject.TRIAGE:
      return DecisionRule.MAJORITY_OF_PEOPLE;
  }
}

export function tallyVotes(
  rule: DecisionRule,
  voters: readonly Voter[],
  votes: readonly Vote[],
): Tally {
  const choices = new Map(votes.map((vote) => [vote.personId, vote.choice]));
  const pendingPersonIds: string[] = [];
  let forCount = 0;
  let againstCount = 0;
  let forWeight = 0;
  let againstWeight = 0;
  for (const voter of voters) {
    const choice = choices.get(voter.personId) ?? null;
    if (choice == null) {
      pendingPersonIds.push(voter.personId);
      continue;
    }
    switch (choice) {
      case VoteChoice.AGAINST:
        againstCount += 1;
        againstWeight += voter.weight;
        break;
      case VoteChoice.FOR:
        forCount += 1;
        forWeight += voter.weight;
        break;
    }
  }
  const totalWeight = voters.reduce((accumulator, voter) => accumulator + voter.weight, 0);
  const counts = { againstCount, againstWeight, forCount, forWeight, totalWeight };
  return { outcome: outcomeFor(rule, voters.length, counts), pendingPersonIds };
}

function outcomeFor(rule: DecisionRule, voterCount: number, counts: Counts): DecisionOutcome {
  switch (rule) {
    case DecisionRule.EVERYONE:
      return majorityOutcome(counts.forCount === voterCount, counts.againstCount > 0);
    case DecisionRule.MAJORITY_OF_PEOPLE:
      return majorityOutcome(
        counts.forCount * MAJORITY_FACTOR > voterCount,
        counts.againstCount * MAJORITY_FACTOR > voterCount,
      );
    case DecisionRule.MAJORITY_OF_SHARES:
      return majorityOutcome(
        counts.forWeight * MAJORITY_FACTOR > counts.totalWeight,
        counts.againstWeight * MAJORITY_FACTOR > counts.totalWeight,
      );
  }
}

function majorityOutcome(isApproved: boolean, isRejected: boolean): DecisionOutcome {
  if (isApproved) {
    return DecisionOutcome.APPROVED;
  }
  return isRejected ? DecisionOutcome.REJECTED : DecisionOutcome.OPEN;
}

function isApprovedOutcome(outcome: DecisionOutcome): boolean {
  switch (outcome) {
    case DecisionOutcome.APPROVED:
      return true;
    case DecisionOutcome.OPEN:
    case DecisionOutcome.REJECTED:
      return false;
  }
}

export function proposalVotes<T extends PricedVote>(votes: readonly T[]): readonly T[] {
  const latest = votes.at(-1);
  if (latest?.amountInCents == null) {
    return [];
  }
  return latestByPerson(votes.filter((vote) => vote.amountInCents === latest.amountInCents));
}

export function approvedAmount(
  currentRule: DecisionRule,
  voters: readonly Voter[],
  votes: readonly RuledVote[],
): ApprovedAmount | null {
  const amounts: number[] = [];
  for (const vote of votes.toReversed()) {
    if (vote.amountInCents == null || amounts.includes(vote.amountInCents)) {
      continue;
    }
    amounts.push(vote.amountInCents);
  }
  for (const amountInCents of amounts) {
    const counted = latestByPerson(votes.filter((vote) => vote.amountInCents === amountInCents));
    const rule = proposalRule(counted, currentRule);
    if (!isApprovedOutcome(tallyVotes(rule, voters, counted).outcome)) {
      continue;
    }
    const approvedAt = counted.reduce(
      (accumulator, vote) => (vote.createdAt > accumulator ? vote.createdAt : accumulator),
      '',
    );
    return { amountInCents, approvedAt };
  }
  return null;
}

export function proposalRule(votes: readonly RuledVote[], currentRule: DecisionRule): DecisionRule {
  let earliest: RuledVote | null = null;
  for (const vote of votes) {
    if (earliest != null && earliest.createdAt <= vote.createdAt) {
      continue;
    }
    earliest = vote;
  }
  return earliest?.rule ?? currentRule;
}

function latestByPerson<T extends PricedVote>(votes: readonly T[]): readonly T[] {
  const byPerson = new Map<string, T>();
  for (const vote of votes) {
    byPerson.set(vote.personId, vote);
  }
  return [...byPerson.values()];
}

export const approvedAmountSchema = object({ amountInCents: number(), approvedAt: string() });
export const tallySchema = object({
  outcome: enum_(DecisionOutcome),
  pendingPersonIds: pipe(array(string()), readonly()),
});

type Counts = {
  againstCount: number;
  againstWeight: number;
  forCount: number;
  forWeight: number;
  totalWeight: number;
};

type PricedVote = Vote & PriceAndTime;

type PriceAndTime = { amountInCents: number | null; createdAt: string };

type RuledVote = PricedVote & RuleOfVote;

type RuleOfVote = { rule: DecisionRule };

export type Vote = { choice: VoteChoice; personId: string };

export type Voter = { personId: string; weight: number };

export type ApprovedAmount = InferOutput<typeof approvedAmountSchema>;

export type Tally = InferOutput<typeof tallySchema>;
