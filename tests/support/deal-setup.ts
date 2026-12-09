import type { Opportunity, Person, Ports } from "#source/application/ports.ts";
import { joinDeal, updateDealMember } from "#source/application/deal.ts";
import { importLots } from "#source/application/opportunities.ts";
import {
  removeCostLine,
  saveCostLine,
  saveScenarioInputs,
} from "#source/application/scenario-editing.ts";
import { EvidenceClass } from "#source/domain/evidence.ts";
import { MemberRole } from "#source/domain/group.ts";
import { groupWithPeople, sampleLot, testPorts } from "#tests/support/ports.ts";
import {
  aggregateLine,
  FIRST_CONTRIBUTION_IN_CENTS,
  REFERENCE_BID_IN_CENTS,
  REFERENCE_MONTHS_TO_SALE,
  REFERENCE_SALE_PRICE_IN_CENTS,
  SECOND_CONTRIBUTION_IN_CENTS,
  THIRD_CONTRIBUTION_IN_CENTS,
} from "#tests/support/reference-example.ts";

export async function referenceDeal(): Promise<ReferenceDeal> {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, [
    "first@example.test",
    "second@example.test",
    "third@example.test",
  ]);
  const [first, second, third] = people;
  if (first == null || second == null || third == null) {
    throw new RangeError("the reference deal needs three people");
  }
  await importLots(ports, first, group.id, [sampleLot()], "list.csv");
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  if (opportunity == null) {
    throw new RangeError("the reference deal needs an opportunity");
  }
  await saveScenarioInputs(ports, first, opportunity.id, {
    monthsToSale: REFERENCE_MONTHS_TO_SALE,
    plannedBidInCents: REFERENCE_BID_IN_CENTS,
    salePriceEvidence: { evidenceClass: EvidenceClass.HYPOTHESIS, source: "" },
    salePriceInCents: REFERENCE_SALE_PRICE_IN_CENTS,
    targetProfitInCents: 0,
  });
  const stored = await ports.scenarios.find(opportunity.id);
  for (const line of stored?.costLines ?? []) {
    await removeCostLine(ports, first, opportunity.id, line.id);
  }
  await saveCostLine(ports, first, opportunity.id, aggregateLine(), null);
  const contributions = [
    FIRST_CONTRIBUTION_IN_CENTS,
    SECOND_CONTRIBUTION_IN_CENTS,
    THIRD_CONTRIBUTION_IN_CENTS,
  ];
  for (const [index, person] of people.entries()) {
    await joinDeal(ports, person, opportunity.id);
    await updateDealMember(ports, first, opportunity.id, {
      maximumContributionInCents: contributions[index] ?? null,
      personId: person.id,
      role: index === 0 ? MemberRole.BIDDER : MemberRole.MEMBER,
      typedShareInBasisPoints: null,
    });
  }
  return { opportunity, people, ports };
}

export type ReferenceDeal = {
  opportunity: Opportunity;
  people: readonly Person[];
  ports: Ports;
};
