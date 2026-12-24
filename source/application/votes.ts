import type { InferOutput } from 'valibot';
import { array, enum_, nullable, number, object, pipe, readonly, string } from 'valibot';
import type { Opportunity, Person, Ports, StoredVote } from '#source/application/ports';
import type { ApprovedAmount, Tally } from '#source/domain/decision';
import { requireOpportunity } from '#source/application/access';
import { analyzeOpportunity } from '#source/application/analysis';
import { settleOpportunity } from '#source/application/funnel-automation';
import { namesAmong } from '#source/application/names';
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
  const [amountInCents, earlier, groupRule] = await Promise.all([
    votedAmount(ports, opportunity, subject),
    countedVotes(ports, opportunity.id, subject),
    ruleFor(ports, opportunity.groupId, subject),
  ]);
  const rule = proposalRule(
    earlier.filter((vote) => vote.amountInCents === amountInCents),
    groupRule,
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
  const [members, people, votes] = await Promise.all([
    ports.deals.members(opportunity.id),
    ports.groups.members(opportunity.groupId),
    countedVotes(ports, opportunity.id, subject),
  ]);
  const tally = tallyVotes(rule, votersFor(people, members, opportunity.shareMode), votes);
  return { opportunity: await settleOpportunity(ports, opportunity), tally };
}

export async function approvedCeiling(
  ports: Ports,
  opportunity: Opportunity,
): Promise<ApprovedAmount | null> {
  const [members, people, rule, votes] = await Promise.all([
    ports.deals.members(opportunity.id),
    ports.groups.members(opportunity.groupId),
    ruleFor(ports, opportunity.groupId, DecisionSubject.SET_CEILING),
    ports.votes.history(opportunity.id, DecisionSubject.SET_CEILING),
  ]);
  return approvedAmount(rule, votersFor(people, members, opportunity.shareMode), votes);
}

export async function groupDecisions(
  ports: Ports,
  groupId: string,
): Promise<readonly GroupDecision[]> {
  const [auctionVotes, ceilingVotes, dealMembers, everyone, opportunities, people] =
    await Promise.all([
      ports.votes.latestForGroup(groupId, DecisionSubject.ENTER_AUCTION),
      ports.votes.historyForGroup(groupId, DecisionSubject.SET_CEILING),
      ports.deals.membersForGroup(groupId),
      ports.groups.everyone(groupId),
      ports.opportunities.forGroup(groupId),
      ports.groups.members(groupId),
    ]);
  const names = await namesAmong(
    ports,
    everyone,
    [auctionVotes, ceilingVotes].flatMap((votesByLot) =>
      [...votesByLot.values()].flat().map((vote) => vote.personId),
    ),
  );
  const nameOf = (personId: string): string => names.get(personId) ?? '';
  const decisions: GroupDecision[] = [];
  for (const opportunity of opportunities) {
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
): Promise<DecisionView[]> {
  const [everyone, members, people, rules, subjectVotes] = await Promise.all([
    ports.groups.everyone(opportunity.groupId),
    ports.deals.members(opportunity.id),
    ports.groups.members(opportunity.groupId),
    ports.groups.rules(opportunity.groupId),
    Promise.all(
      viewedSubjects.map(async (subject) => ({
        subject,
        votes: await countedVotes(ports, opportunity.id, subject),
      })),
    ),
  ]);
  const voters = votersFor(people, members, opportunity.shareMode);
  const names = await namesAmong(
    ports,
    everyone,
    subjectVotes.flatMap((entry) => entry.votes.map((vote) => vote.personId)),
  );
  const nameOf = (personId: string): string => names.get(personId) ?? '';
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
