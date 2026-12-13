import type { InferOutput } from 'valibot';
import { array, enum_, nullable, number, object, pipe, readonly, string } from 'valibot';
import type { Opportunity, Person, Ports, StoredVote } from '#source/application/ports';
import type { ApprovedAmount, Tally } from '#source/domain/decision';
import { requireOpportunity } from '#source/application/access';
import { analyzeOpportunity } from '#source/application/analysis';
import { settleOpportunity } from '#source/application/funnel-automation';
import { namesFor } from '#source/application/names';
import { ruleFor } from '#source/application/people';
import { ValidationError } from '#source/application/validation-error';
import { votersFor } from '#source/application/voters';
import { ActivityKind } from '#source/domain/activity';
import {
  approvedAmount,
  DecisionOutcome,
  DecisionRule,
  DecisionSubject,
  defaultRule,
  isCeilingSubject,
  proposalRule,
  proposalVotes,
  tallyVotes,
  VoteChoice,
  VoteProblem,
} from '#source/domain/decision';

const MAXIMUM_GROUP_DECISION_COUNT = 10;
const viewedSubjects = [
  DecisionSubject.TRIAGE,
  DecisionSubject.ENTER_AUCTION,
  DecisionSubject.SET_CEILING,
] as const;

export async function castVote(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  subject: DecisionSubject,
  choice: VoteChoice,
): Promise<VoteResult> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const amountInCents = await votedAmount(ports, opportunity, subject);
  const earlier = await countedVotes(ports, opportunity.id, subject);
  const rule = proposalRule(
    earlier.filter((vote) => vote.amountInCents === amountInCents),
    await ruleFor(ports, opportunity.groupId, subject),
  );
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
  const voters = votersFor(
    people,
    await ports.deals.members(opportunity.id),
    opportunity.shareMode,
  );
  const tally = tallyVotes(rule, voters, await countedVotes(ports, opportunity.id, subject));
  return { opportunity: await settleOpportunity(ports, opportunity), tally };
}

export async function approvedCeiling(
  ports: Ports,
  opportunity: Opportunity,
  people: readonly Person[],
): Promise<ApprovedAmount | null> {
  const voters = votersFor(
    people,
    await ports.deals.members(opportunity.id),
    opportunity.shareMode,
  );
  const rule = await ruleFor(ports, opportunity.groupId, DecisionSubject.SET_CEILING);
  const votes = await ports.votes.history(opportunity.id, DecisionSubject.SET_CEILING);
  return approvedAmount(rule, voters, votes);
}

export async function groupDecisions(
  ports: Ports,
  groupId: string,
  people: readonly Person[],
): Promise<readonly GroupDecision[]> {
  const dealMembers = await ports.deals.membersForGroup(groupId);
  const auctionVotes = await ports.votes.latestForGroup(groupId, DecisionSubject.ENTER_AUCTION);
  const ceilingVotes = await ports.votes.historyForGroup(groupId, DecisionSubject.SET_CEILING);
  const names = await namesFor(
    ports,
    groupId,
    [auctionVotes, ceilingVotes].flatMap((votesByLot) =>
      [...votesByLot.values()].flat().map((vote) => vote.personId),
    ),
  );
  const nameOf = (personId: string): string => names.get(personId) ?? '';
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
      const voters = votersFor(
        people,
        dealMembers.get(opportunity.id) ?? [],
        opportunity.shareMode,
      );
      const rule = proposalRule(votes, latest.rule);
      const tally = tallyVotes(rule, voters, votes);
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
        rule,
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
  const voters = votersFor(
    people,
    await ports.deals.members(opportunity.id),
    opportunity.shareMode,
  );
  const subjectVotes: SubjectVotes[] = [];
  for (const subject of viewedSubjects) {
    subjectVotes.push({ subject, votes: await countedVotes(ports, opportunity.id, subject) });
  }
  const names = await namesFor(
    ports,
    opportunity.groupId,
    subjectVotes.flatMap((entry) => entry.votes.map((vote) => vote.personId)),
  );
  const nameOf = (personId: string): string => names.get(personId) ?? '';
  const rules = await ports.groups.rules(opportunity.groupId);
  const views: DecisionView[] = [];
  for (const { subject, votes } of subjectVotes) {
    const rule = proposalRule(
      votes,
      rules.find((item) => item.subject === subject)?.rule ?? defaultRule(subject),
    );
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

export const decisionViewSchema = object({
  againstNames: pipe(array(string()), readonly()),
  amountInCents: nullable(number()),
  forNames: pipe(array(string()), readonly()),
  outcome: enum_(DecisionOutcome),
  rule: enum_(DecisionRule),
  subject: enum_(DecisionSubject),
  waitingNames: pipe(array(string()), readonly()),
});
export const groupDecisionPlaceSchema = object({
  decidedAt: string(),
  lotIdentifier: string(),
  opportunityId: string(),
});

export type GroupDecision = DecisionView & GroupDecisionPlace;

export type VoteResult = { opportunity: Opportunity; tally: Tally };

export type DecisionView = InferOutput<typeof decisionViewSchema>;

type GroupDecisionPlace = InferOutput<typeof groupDecisionPlaceSchema>;

type SubjectVotes = { subject: DecisionSubject; votes: readonly StoredVote[] };
