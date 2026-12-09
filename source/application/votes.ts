import type { Opportunity, Person, Ports } from "#source/application/ports.ts";
import type { DecisionSubject, Tally, VoteChoice } from "#source/domain/decision.ts";
import { requireOpportunity } from "#source/application/access.ts";
import { settleOpportunity } from "#source/application/board-automation.ts";
import { ruleFor } from "#source/application/people.ts";
import { ActivityKind } from "#source/application/ports.ts";
import { tallyVotes } from "#source/domain/decision.ts";

export async function castVote(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  subject: DecisionSubject,
  choice: VoteChoice,
): Promise<VoteResult> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const rule = await ruleFor(ports, opportunity.groupId, subject);
  const now = ports.clock();
  await ports.votes.add(opportunity.id, {
    choice,
    createdAt: now,
    personId: actor.id,
    rule,
    subject,
  });
  await ports.activities.add({
    createdAt: now,
    createdBy: actor.id,
    detail: { choice, subject },
    groupId: opportunity.groupId,
    isAutomatic: false,
    kind: ActivityKind.VOTE_CAST,
    opportunityId: opportunity.id,
  });
  const people = await ports.groups.members(opportunity.groupId);
  const voters = people.map((person) => ({ personId: person.id, weight: 1 }));
  const tally = tallyVotes(rule, voters, await ports.votes.latest(opportunity.id, subject));
  return { opportunity: await settleOpportunity(ports, opportunity), tally };
}

export type VoteResult = {
  opportunity: Opportunity;
  tally: Tally;
};
