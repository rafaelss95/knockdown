import type { Opportunity, Person, Ports, StoredVote } from '#source/application/ports';
import type { ApprovedAmount, DecisionOutcome, DecisionRule, Tally } from '#source/domain/decision';
import { requireOpportunity } from '#source/application/access';
import { analyzeOpportunity } from '#source/application/analysis';
import { ruleFor } from '#source/application/people';
import { settleOpportunity } from '#source/application/pipeline-automation';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind } from '#source/domain/activity';
import {
  approvedAmount,
  DecisionSubject,
  defaultRule,
  isCeilingSubject,
  proposalVotes,
  tallyVotes,
  VoteChoice,
  VoteProblem,
} from '#source/domain/decision';

const MAXIMUM_GROUP_DECISION_COUNT = 10;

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

export async function groupDecisions(
  ports: Ports,
  groupId: string,
  people: readonly Person[],
): Promise<readonly GroupDecision[]> {
  const voters = people.map((person) => ({ personId: person.id, weight: 1 }));
  const names = new Map(people.map((person) => [person.id, person.displayName]));
  const nameOf = (personId: string): string => names.get(personId) ?? '';
  const auctionVotes = await ports.votes.latestForGroup(groupId, DecisionSubject.ENTER_AUCTION);
  const ceilingVotes = await ports.votes.historyForGroup(groupId, DecisionSubject.SET_CEILING);
  const decisions: GroupDecision[] = [];
  for (const opportunity of await ports.opportunities.forGroup(groupId)) {
    if (opportunity.archive != null) {
      continue;
    }
    const counted = [
      auctionVotes.get(opportunity.id) ?? [],
      proposalVotes(ceilingVotes.get(opportunity.id) ?? []),
    ];
    for (const votes of counted) {
      const latest = votes.at(-1);
      if (latest == null) {
        continue;
      }
      const tally = tallyVotes(latest.rule, voters, votes);
      decisions.push({
        againstNames: votersOf(votes, VoteChoice.AGAINST).map((personId) => nameOf(personId)),
        amountInCents: latest.amountInCents,
        decidedAt: votes.reduce(
          (accumulator, vote) => (vote.createdAt > accumulator ? vote.createdAt : accumulator),
          '',
        ),
        forNames: votersOf(votes, VoteChoice.FOR).map((personId) => nameOf(personId)),
        lotIdentifier: opportunity.lot.sourceIdentifier,
        opportunityId: opportunity.id,
        outcome: tally.outcome,
        rule: latest.rule,
        subject: latest.subject,
        waitingNames: tally.pendingPersonIds.map((personId) => nameOf(personId)),
      });
    }
  }
  return decisions
    .toSorted((one, other) => other.decidedAt.localeCompare(one.decidedAt))
    .slice(0, MAXIMUM_GROUP_DECISION_COUNT);
}

async function votedAmount(
  ports: Ports,
  opportunity: Opportunity,
  subject: DecisionSubject,
): Promise<number | null> {
  if (!isCeilingSubject(subject)) {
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
  if (!isCeilingSubject(subject)) {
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

export type GroupDecision = DecisionView & GroupDecisionPlace;

type GroupDecisionPlace = {
  readonly decidedAt: string;
  readonly lotIdentifier: string;
  readonly opportunityId: string;
};

export type DecisionView = {
  readonly againstNames: readonly string[];
  readonly amountInCents: number | null;
  readonly forNames: readonly string[];
  readonly outcome: DecisionOutcome;
  readonly rule: DecisionRule;
  readonly subject: DecisionSubject;
  readonly waitingNames: readonly string[];
};

export type VoteResult = { readonly opportunity: Opportunity; readonly tally: Tally };
