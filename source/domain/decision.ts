import type { InferOutput } from 'valibot';
import { instantFrom } from '@rafaelss95/toolkit/parsed-date';
import { enum_, number, object, string } from 'valibot';
import { listSchema } from '#source/domain/list-schema';
import { totalOf } from '#source/domain/total';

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
      return false;
    case DecisionSubject.SET_CEILING:
      return true;
    case DecisionSubject.TRIAGE:
      return false;
  }
}

export function decisionSubjects(): ReadonlyArray<DecisionSubject> {
  return subjectOrder;
}

export function defaultRule(subject: DecisionSubject): DecisionRule {
  switch (subject) {
    case DecisionSubject.ACCEPT_OFFER:
      return DecisionRule.MAJORITY_OF_SHARES;
    case DecisionSubject.ENTER_AUCTION:
      return DecisionRule.EVERYONE;
    case DecisionSubject.RENOVATION_OVER_BUDGET:
      return DecisionRule.MAJORITY_OF_SHARES;
    case DecisionSubject.SET_CEILING:
      return DecisionRule.EVERYONE;
    case DecisionSubject.TRIAGE:
      return DecisionRule.MAJORITY_OF_PEOPLE;
  }
}

export function tallyVotes(
  rule: DecisionRule,
  voters: ReadonlyArray<Voter>,
  votes: ReadonlyArray<Vote>,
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
  const totalWeight = totalOf(voters.map((voter) => voter.weight));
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

export function proposalVotes<T extends PricedVote>(votes: ReadonlyArray<T>): ReadonlyArray<T> {
  const latest = votes.at(-1);
  if (latest?.amountInCents == null) {
    return [];
  }
  return latestByPerson(votes.filter((vote) => vote.amountInCents === latest.amountInCents));
}

export function approvedAmount(
  currentRule: DecisionRule,
  voters: ReadonlyArray<Voter>,
  votes: ReadonlyArray<RuledVote>,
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
    const approvedAt = lastVotedAt(counted);
    return { amountInCents, approvedAt };
  }
  return null;
}

export function lastVotedAt(votes: ReadonlyArray<Pick<RuledVote, 'createdAt'>>): string {
  return (
    votes
      .map((vote) => vote.createdAt)
      .toSorted()
      .at(-1) ?? ''
  );
}

export function proposalRule(
  votes: ReadonlyArray<RuledVote>,
  currentRule: DecisionRule,
): DecisionRule {
  let earliest: RuledVote | null = null;
  for (const vote of votes) {
    if (earliest != null && instantFrom(earliest.createdAt) <= instantFrom(vote.createdAt)) {
      continue;
    }
    earliest = vote;
  }
  return earliest?.rule ?? currentRule;
}

function latestByPerson<T extends PricedVote>(votes: ReadonlyArray<T>): ReadonlyArray<T> {
  const byPerson = new Map<string, T>();
  for (const vote of votes) {
    byPerson.set(vote.personId, vote);
  }
  return [...byPerson.values()];
}

export const approvedAmountSchema = object({ amountInCents: number(), approvedAt: string() });
export const tallySchema = object({
  outcome: enum_(DecisionOutcome),
  pendingPersonIds: listSchema(string()),
});

export type ApprovedAmount = InferOutput<typeof approvedAmountSchema>;

type Counts = {
  againstCount: number;
  againstWeight: number;
  forCount: number;
  forWeight: number;
  totalWeight: number;
};

type PriceAndTime = { amountInCents: number | null; createdAt: string };

type PricedVote = Vote & PriceAndTime;

type RuleOfVote = { rule: DecisionRule };

type RuledVote = PricedVote & RuleOfVote;

export type Tally = InferOutput<typeof tallySchema>;

export type Vote = { choice: VoteChoice; personId: string };

export type Voter = { personId: string; weight: number };
