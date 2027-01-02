import type { InferOutput } from 'valibot';
import { enum_, nullable, number, object } from 'valibot';
import type { Ports } from '#source/application/ports';
import type { Person } from '#source/application/stored-records';
import type { Member, ShareMode } from '#source/domain/group';
import { requireOpportunity } from '#source/application/access';
import { opportunityScenario } from '#source/application/analysis';
import { ValidationError } from '#source/application/validation-error';
import {
  groupPlan,
  groupPlanSchema,
  GroupProblem,
  groupProblems,
  MemberRole,
} from '#source/domain/group';
import { listSchema } from '#source/domain/list-schema';
import { isShareInBasisPoints } from '#source/domain/money';

export async function simulateGroup(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  simulation: GroupSimulation,
): Promise<SimulatedGroup> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const contributions = simulation.contributionsInCents;
  if (contributions.length === 0 || contributions.some((amount) => amount < 0)) {
    throw new ValidationError(['contributions']);
  }
  const shares = simulation.typedSharesInBasisPoints;
  if (shares.some((share) => share != null && !isShareInBasisPoints(share))) {
    throw new ValidationError(['percentage']);
  }
  const members: ReadonlyArray<Member> = contributions.map((amount, index) => ({
    maximumContributionInCents: amount,
    role: index === 0 ? MemberRole.BIDDER : MemberRole.MEMBER,
    typedShareInBasisPoints: simulation.typedSharesInBasisPoints[index] ?? null,
  }));
  const { bidInCents, scenario } = await opportunityScenario(ports, opportunity);
  return {
    bidInCents,
    plan: groupPlan(scenario, bidInCents, members, simulation.shareMode),
    problems: groupProblems(members, simulation.shareMode),
  };
}

export const simulatedGroupSchema = object({
  bidInCents: number(),
  plan: nullable(groupPlanSchema),
  problems: listSchema(enum_(GroupProblem)),
});

export type GroupSimulation = {
  contributionsInCents: ReadonlyArray<number>;
  shareMode: ShareMode;
  typedSharesInBasisPoints: ReadonlyArray<number | null>;
};

export type SimulatedGroup = InferOutput<typeof simulatedGroupSchema>;
