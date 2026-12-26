import type { DetailEntries } from '#source/application/audit';
import type { Ports } from '#source/application/ports';
import type { Opportunity, Person } from '#source/application/stored-records';
import type { Comparable } from '#source/domain/comparable';
import { requireOpportunity } from '#source/application/access';
import { auditStamp, memberActivity } from '#source/application/audit';
import { comparablesSource } from '#source/application/cost-template';
import { storedScenario } from '#source/application/lot-records';
import { saveScenarioInputs } from '#source/application/scenario-editing';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind } from '#source/domain/activity';
import {
  comparableProblems,
  comparableSummary,
  ComparableProblem,
} from '#source/domain/comparable';
import { EvidenceClass } from '#source/domain/evidence';
import { areaOf } from '#source/domain/lot';

export async function addComparable(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  comparable: Comparable,
): Promise<void> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const cleaned = {
    ...comparable,
    link: comparable.link.trim(),
    observedOn: comparable.observedOn.trim(),
  };
  const problems = comparableProblems(cleaned);
  if (problems.length > 0) {
    throw new ValidationError(problems);
  }
  const stamp = auditStamp(ports, actor);
  const stored = { comparable: cleaned, id: ports.identifiers() };
  await ports.comparables.add(opportunity.id, stored, stamp);
  await ports.activities.add(
    memberActivity(actor, opportunity, {
      createdAt: stamp.at,
      entries: comparableEntries(cleaned),
      kind: ActivityKind.COMPARABLE_ADDED,
    }),
  );
}

export async function removeComparable(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  comparableId: string,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const comparables = await ports.comparables.forOpportunity(opportunity.id);
  const removed = comparables.find((entry) => entry.id === comparableId) ?? null;
  if (removed == null) {
    return opportunity;
  }
  await ports.comparables.remove(opportunity.id, comparableId, auditStamp(ports, actor));
  await ports.activities.add(
    memberActivity(actor, opportunity, {
      createdAt: ports.clock(),
      entries: comparableEntries(removed.comparable),
      kind: ActivityKind.COMPARABLE_REMOVED,
    }),
  );
  return opportunity;
}

export async function useComparablePrice(
  ports: Ports,
  actor: Person,
  opportunityId: string,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const comparables = await ports.comparables.forOpportunity(opportunity.id);
  const summary = comparableSummary(
    comparables.map((entry) => entry.comparable),
    areaOf(opportunity.lot),
  );
  const salePriceInCents = summary?.suggestedSalePriceInCents ?? null;
  if (summary == null || salePriceInCents == null) {
    throw new ValidationError([ComparableProblem.AREA]);
  }
  const stored = await storedScenario(ports, opportunity, actor.id);
  return saveScenarioInputs(ports, actor, opportunity.id, {
    monthsToSale: stored.monthsToSale,
    plannedBidInCents: stored.plannedBidInCents,
    salePriceEvidence: {
      evidenceClass: EvidenceClass.HYPOTHESIS,
      source: comparablesSource(summary.count, summary.negotiationDiscountInBasisPoints),
    },
    salePriceInCents,
    targetProfitInCents: stored.targetProfitInCents,
  });
}

function comparableEntries(comparable: Comparable): DetailEntries {
  return {
    areaInSquareDecimeters: comparable.areaInSquareDecimeters,
    link: comparable.link,
    priceInCents: comparable.priceInCents,
    reach: comparable.reach,
  };
}
