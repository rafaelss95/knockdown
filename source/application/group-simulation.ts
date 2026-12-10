import type { Opportunity, Person, Ports } from '#source/application/ports.ts';
import type { GroupPlan, GroupProblem, Member, ShareMode } from '#source/domain/group.ts';
import { requireOpportunity } from '#source/application/access.ts';
import { opportunityScenario } from '#source/application/analysis.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { groupPlan, groupProblems, MemberRole } from '#source/domain/group.ts';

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
  const members: Member[] = contributions.map((amount, index) => ({
    maximumContributionInCents: amount,
    role: index === 0 ? MemberRole.BIDDER : MemberRole.MEMBER,
    typedShareInBasisPoints: simulation.typedSharesInBasisPoints[index] ?? null,
  }));
  const { bidInCents, scenario } = await opportunityScenario(ports, opportunity);
  return {
    bidInCents,
    opportunity,
    plan: groupPlan(scenario, bidInCents, members, simulation.shareMode),
    problems: groupProblems(members, simulation.shareMode),
  };
}

type GroupSimulation = {
  contributionsInCents: readonly number[];
  shareMode: ShareMode;
  typedSharesInBasisPoints: readonly (number | null)[];
};

export type SimulatedGroup = {
  bidInCents: number;
  opportunity: Opportunity;
  plan: GroupPlan | null;
  problems: readonly GroupProblem[];
};
