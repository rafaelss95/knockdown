import type { CostLine } from "#source/domain/cost-line.ts";
import type { Member } from "#source/domain/group.ts";
import type { Scenario } from "#source/domain/scenario.ts";
import { CostGroup, CostLineKind, CostTiming } from "#source/domain/cost-line.ts";
import { EvidenceClass } from "#source/domain/evidence.ts";
import { MemberRole } from "#source/domain/group.ts";

export const REFERENCE_BID_IN_CENTS = 7_855_678;
export const REFERENCE_SALE_PRICE_IN_CENTS = 13_500_000;
export const REFERENCE_AGGREGATE_COST_IN_CENTS = 3_357_411;
export const REFERENCE_MONTHS_TO_SALE = 12;
export const FIRST_CONTRIBUTION_IN_CENTS = 4_000_000;
export const SECOND_CONTRIBUTION_IN_CENTS = 3_000_000;
export const THIRD_CONTRIBUTION_IN_CENTS = 5_000_000;
export const FOURTH_CONTRIBUTION_IN_CENTS = 3_500_000;

export function aggregateLine(amountInCents: number = REFERENCE_AGGREGATE_COST_IN_CENTS): CostLine {
  return costLine({
    amountInCents,
    kind: CostLineKind.AGGREGATE,
    label: "Costs, exit, renovation, and income tax",
  });
}

export function costLine(overrides: Partial<CostLine>): CostLine {
  return {
    amountInCents: null,
    evidence: { evidenceClass: EvidenceClass.HYPOTHESIS, source: "" },
    group: CostGroup.ACQUISITION,
    kind: CostLineKind.FIXED,
    label: "Line",
    isItemized: false,
    rateInBasisPoints: null,
    timing: CostTiming.BEFORE_SALE,
    ...overrides,
  };
}

export function referenceScenario(overrides: Partial<Scenario> = {}): Scenario {
  return {
    costLines: [aggregateLine()],
    monthsToSale: REFERENCE_MONTHS_TO_SALE,
    plannedBidInCents: REFERENCE_BID_IN_CENTS,
    salePriceInCents: REFERENCE_SALE_PRICE_IN_CENTS,
    targetProfitInCents: 0,
    ...overrides,
  };
}

export function referenceMembers(
  contributions: readonly number[] = [
    FIRST_CONTRIBUTION_IN_CENTS,
    SECOND_CONTRIBUTION_IN_CENTS,
    THIRD_CONTRIBUTION_IN_CENTS,
  ],
): Member[] {
  return contributions.map((maximumContributionInCents, index) => ({
    maximumContributionInCents,
    role: index === 0 ? MemberRole.BIDDER : MemberRole.MEMBER,
    typedShareInBasisPoints: null,
  }));
}
