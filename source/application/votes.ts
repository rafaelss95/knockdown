import type { Opportunity, Person, Ports, StoredVote } from '#source/application/ports.ts';
import type {
  ApprovedAmount,
  DecisionOutcome,
  DecisionRule,
  Tally,
} from '#source/domain/decision.ts';
import { requireOpportunity } from '#source/application/access.ts';
import { analyzeOpportunity } from '#source/application/analysis.ts';
import { ruleFor } from '#source/application/people.ts';
import { settleOpportunity } from '#source/application/pipeline-automation.ts';
import { ActivityKind } from '#source/application/ports.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import {
  approvedAmount,
  DecisionSubject,
  defaultRule,
  proposalVotes,
  tallyVotes,
  VoteChoice,
  VoteProblem,
} from '#source/domain/decision.ts';

export async function castVote(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  subject: DecisionSubject,
  choice: VoteChoice,
): Promise<VoteResult> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const amountInCents = await votedAmount(ports, opportunity, subject);
  const rule = await ruleFor(ports, opportunity.groupId, subject);
  const now = ports.clock();
  await ports.votes.add(opportunity.id, {
    amountInCents,
    choice,
    createdAt: now,
    personId: actor.id,
    rule,
    subject,
  });
  await ports.activities.add({
    createdAt: now,
    createdBy: actor.id,
    detail: amountInCents == null ? { choice, subject } : { amountInCents, choice, subject },
    groupId: opportunity.groupId,
    isAutomatic: false,
    kind: ActivityKind.VOTE_CAST,
    opportunityId: opportunity.id,
  });
  const people = await ports.groups.members(opportunity.groupId);
  const voters = people.map((person) => ({ personId: person.id, weight: 1 }));
  const tally = tallyVotes(rule, voters, await countedVotes(ports, opportunity.id, subject));
  return { opportunity: await settleOpportunity(ports, opportunity), tally };
}

export async function approvedCeiling(
  ports: Ports,
  opportunity: Opportunity,
  people: readonly Person[],
): Promise<ApprovedAmount | null> {
  const voters = people.map((person) => ({ personId: person.id, weight: 1 }));
  const rule = await ruleFor(ports, opportunity.groupId, DecisionSubject.SET_CEILING);
  const votes = await ports.votes.history(opportunity.id, DecisionSubject.SET_CEILING);
  return approvedAmount(rule, voters, votes);
}

async function votedAmount(
  ports: Ports,
  opportunity: Opportunity,
  subject: DecisionSubject,
): Promise<number | null> {
  if (subject !== DecisionSubject.SET_CEILING) {
    return null;
  }
  const analysis = await analyzeOpportunity(ports, opportunity, null, null);
  if (analysis.ceilingInCents == null) {
    throw new ValidationError([VoteProblem.CEILING_MISSING]);
  }
  return analysis.ceilingInCents;
}

async function countedVotes(
  ports: Ports,
  opportunityId: string,
  subject: DecisionSubject,
): Promise<readonly StoredVote[]> {
  if (subject !== DecisionSubject.SET_CEILING) {
    return ports.votes.latest(opportunityId, subject);
  }
  return proposalVotes(await ports.votes.history(opportunityId, subject));
}

export async function decisionViews(
  ports: Ports,
  opportunity: Opportunity,
  people: readonly Person[],
): Promise<DecisionView[]> {
  const voters = people.map((person) => ({ personId: person.id, weight: 1 }));
  const names = new Map(people.map((person) => [person.id, person.displayName]));
  const nameOf = (personId: string): string => names.get(personId) ?? '';
  const rules = await ports.groups.rules(opportunity.groupId);
  const views: DecisionView[] = [];
  for (const subject of [
    DecisionSubject.TRIAGE,
    DecisionSubject.ENTER_AUCTION,
    DecisionSubject.SET_CEILING,
  ]) {
    const votes = await countedVotes(ports, opportunity.id, subject);
    const rule = rules.find((item) => item.subject === subject)?.rule ?? defaultRule(subject);
    const tally = tallyVotes(rule, voters, votes);
    views.push({
      againstNames: votersOf(votes, VoteChoice.AGAINST).map((personId) => nameOf(personId)),
      amountInCents: votes.at(-1)?.amountInCents ?? null,
      forNames: votersOf(votes, VoteChoice.FOR).map((personId) => nameOf(personId)),
      outcome: tally.outcome,
      rule,
      subject,
      waitingNames: tally.pendingPersonIds.map((personId) => nameOf(personId)),
    });
  }
  return views;
}

function votersOf(votes: readonly StoredVote[], choice: VoteChoice): string[] {
  const personIds: string[] = [];
  for (const vote of votes) {
    if (vote.choice !== choice) {
      continue;
    }
    personIds.push(vote.personId);
  }
  return personIds;
}

export type DecisionView = {
  againstNames: readonly string[];
  amountInCents: number | null;
  forNames: readonly string[];
  outcome: DecisionOutcome;
  rule: DecisionRule;
  subject: DecisionSubject;
  waitingNames: readonly string[];
};

export type VoteResult = {
  opportunity: Opportunity;
  tally: Tally;
};
