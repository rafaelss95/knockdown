import type { InferOutput } from 'valibot';
import { enum_, nullable, number, object, string } from 'valibot';
import type { Ports, StoredVote } from '#source/application/ports';
import type { Opportunity, Person } from '#source/application/stored-records';
import type { ApprovedAmount, Voter } from '#source/domain/decision';
import { requireOpportunity } from '#source/application/access';
import { analyzeOpportunity } from '#source/application/analysis';
import { memberActivity } from '#source/application/audit';
import { settleOpportunity } from '#source/application/funnel-automation';
import { namesAmong } from '#source/application/names';
import { ruleAmong, ruleFor } from '#source/application/people';
import { ValidationError } from '#source/application/validation-error';
import { votersFor } from '#source/application/voters';
import { ActivityKind } from '#source/domain/activity';
import {
  approvedAmount,
  DecisionOutcome,
  DecisionRule,
  DecisionSubject,
  isCeilingSubject,
  proposalRule,
  proposalVotes,
  tallyVotes,
  VoteChoice,
  VoteProblem,
  lastVotedAt,
} from '#source/domain/decision';
import { listSchema } from '#source/domain/list-schema';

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
  { choice, subject }: CastVote,
): Promise<Opportunity> {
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
  await ports.activities.add(
    memberActivity(actor, opportunity, {
      createdAt: now,
      entries: { amountInCents, choice, subject },
      kind: ActivityKind.VOTE_CAST,
    }),
  );
  return settleOpportunity(ports, opportunity);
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
): Promise<ReadonlyArray<GroupDecision>> {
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
  const decisions: GroupDecision[] = [];
  for (const opportunity of opportunities) {
    if (opportunity.archive != null) {
      continue;
    }
    const counted = [
      auctionVotes.get(opportunity.id) ?? [],
      proposalVotes(ceilingVotes.get(opportunity.id) ?? []),
    ];
    const members = dealMembers.get(opportunity.id) ?? [];
    const voters = votersFor(people, members, opportunity.shareMode);
    decisions.push(...lotDecisions(opportunity, counted, { names, voters }));
  }
  return decisions
    .toSorted((one, other) => other.decidedAt.localeCompare(one.decidedAt))
    .slice(0, MAXIMUM_GROUP_DECISION_COUNT);
}

function lotDecisions(
  opportunity: Opportunity,
  counted: ReadonlyArray<ReadonlyArray<StoredVote>>,
  { names, voters }: DecisionPeople,
): ReadonlyArray<GroupDecision> {
  const decisions: GroupDecision[] = [];
  for (const votes of counted) {
    const latest = votes.at(-1);
    if (latest == null) {
      continue;
    }
    decisions.push({
      ...decisionView({ currentRule: latest.rule, names, subject: latest.subject, voters, votes }),
      decidedAt: lastVotedAt(votes),
      lotIdentifier: opportunity.lot.sourceIdentifier,
      opportunityId: opportunity.id,
    });
  }
  return decisions;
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
): Promise<ReadonlyArray<StoredVote>> {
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
  return subjectVotes.map(({ subject, votes }) =>
    decisionView({ currentRule: ruleAmong(rules, subject), names, subject, voters, votes }),
  );
}

function decisionView({
  currentRule,
  names,
  subject,
  voters,
  votes,
}: CountedDecision): DecisionView {
  const namesOf = (personIds: ReadonlyArray<string>): ReadonlyArray<string> =>
    personIds.map((personId) => names.get(personId) ?? '');
  const rule = proposalRule(votes, currentRule);
  const tally = tallyVotes(rule, voters, votes);
  return {
    againstNames: namesOf(votersOf(votes, VoteChoice.AGAINST)),
    amountInCents: votes.at(-1)?.amountInCents ?? null,
    forNames: namesOf(votersOf(votes, VoteChoice.FOR)),
    outcome: tally.outcome,
    rule,
    subject,
    waitingNames: namesOf(tally.pendingPersonIds),
  };
}

function votersOf(votes: ReadonlyArray<StoredVote>, choice: VoteChoice): ReadonlyArray<string> {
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
  againstNames: listSchema(string()),
  amountInCents: nullable(number()),
  forNames: listSchema(string()),
  outcome: enum_(DecisionOutcome),
  rule: enum_(DecisionRule),
  subject: enum_(DecisionSubject),
  waitingNames: listSchema(string()),
});
export const groupDecisionPlaceSchema = object({
  decidedAt: string(),
  lotIdentifier: string(),
  opportunityId: string(),
});

type CastVote = { choice: VoteChoice; subject: DecisionSubject };

type CountedDecision = {
  currentRule: DecisionRule;
  names: ReadonlyMap<string, string>;
  subject: DecisionSubject;
  voters: ReadonlyArray<Voter>;
  votes: ReadonlyArray<StoredVote>;
};

type DecisionPeople = { names: ReadonlyMap<string, string>; voters: ReadonlyArray<Voter> };

export type DecisionView = InferOutput<typeof decisionViewSchema>;

export type GroupDecision = DecisionView & GroupDecisionPlace;

type GroupDecisionPlace = InferOutput<typeof groupDecisionPlaceSchema>;
