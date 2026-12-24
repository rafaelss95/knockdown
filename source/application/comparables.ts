import type { Opportunity, Person, Ports, StoredComparable } from '#source/application/ports';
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

export async function addComparable(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  comparable: Comparable,
): Promise<StoredComparable> {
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
  const stored = {
    comparable: cleaned,
    createdAt: ports.clock(),
    createdBy: actor.id,
    id: ports.identifiers(),
  };
  await ports.comparables.add(opportunity.id, stored);
  await ports.activities.add(
    memberActivity(
      actor,
      opportunity,
      ActivityKind.COMPARABLE_ADDED,
      stored.createdAt,
      comparableEntries(cleaned),
    ),
  );
  return stored;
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
    memberActivity(
      actor,
      opportunity,
      ActivityKind.COMPARABLE_REMOVED,
      ports.clock(),
      comparableEntries(removed.comparable),
    ),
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
  const { lot } = opportunity;
  const summary = comparableSummary(
    comparables.map((entry) => entry.comparable),
    lot.privateAreaInSquareDecimeters ?? lot.totalAreaInSquareDecimeters,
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

function comparableEntries(comparable: Comparable): ComparableEntries {
  return {
    areaInSquareDecimeters: comparable.areaInSquareDecimeters,
    link: comparable.link,
    priceInCents: comparable.priceInCents,
    reach: comparable.reach,
  };
}

type ComparableEntries = Readonly<Record<string, number | string | null>>;
