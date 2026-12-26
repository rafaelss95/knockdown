import type { Ports } from '#source/application/ports';
import type { Opportunity, Person } from '#source/application/stored-records';
import { joinDeal, updateDealMember } from '#source/application/deal';
import { saveSaleTerms } from '#source/application/sale-terms';
import {
  removeCostLine,
  saveCostLine,
  saveScenarioInputs,
} from '#source/application/scenario-editing';
import { castVote } from '#source/application/votes';
import { DecisionSubject, VoteChoice } from '#source/domain/decision';
import { EvidenceClass } from '#source/domain/evidence';
import { MemberRole } from '#source/domain/group';
import { emptySaleTerms } from '#source/domain/sale-terms';
import { importedSampleLot } from '#tests/support/lot-setup';
import { groupWithPeople, testPorts } from '#tests/support/ports';
import {
  aggregateLine,
  FIRST_CONTRIBUTION_IN_CENTS,
  REFERENCE_BID_IN_CENTS,
  REFERENCE_MONTHS_TO_SALE,
  REFERENCE_SALE_PRICE_IN_CENTS,
  SECOND_CONTRIBUTION_IN_CENTS,
  THIRD_CONTRIBUTION_IN_CENTS,
} from '#tests/support/reference-example';

export const FIRST_EMAIL = 'first@example.test';

export async function referenceDeal(): Promise<ReferenceDeal> {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, [
    FIRST_EMAIL,
    'second@example.test',
    'third@example.test',
  ]);
  const [first, second, third] = people;
  if (first == null || second == null || third == null) {
    throw new RangeError('The reference deal needs three people.');
  }
  const opportunity = await importedSampleLot(ports, first, group.id);
  await saveScenarioInputs(ports, first, opportunity.id, {
    monthsToSale: REFERENCE_MONTHS_TO_SALE,
    plannedBidInCents: REFERENCE_BID_IN_CENTS,
    salePriceEvidence: { evidenceClass: EvidenceClass.HYPOTHESIS, source: '' },
    salePriceInCents: REFERENCE_SALE_PRICE_IN_CENTS,
    targetProfitInCents: 0,
  });
  const stored = await ports.scenarios.find(opportunity.id);
  for (const line of stored?.costLines ?? []) {
    await removeCostLine(ports, first, opportunity.id, line.id);
  }
  await saveCostLine(ports, first, opportunity.id, { costLineId: null, line: aggregateLine() });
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
  return { first, opportunity, people, ports, second, third };
}

export async function voteToEnterAuction(entry: AuctionEntry): Promise<void> {
  const [first] = entry.people;
  if (first == null) {
    throw new RangeError('The deal needs a person.');
  }
  await saveSaleTerms(entry.ports, first, entry.opportunity.id, {
    ...emptySaleTerms(),
    stages: [{ minimumPriceInCents: null, startsAt: '10:00', startsOn: entry.auctionDate }],
  });
  for (const person of entry.people) {
    await castVote(entry.ports, person, entry.opportunity.id, {
      choice: VoteChoice.FOR,
      subject: DecisionSubject.ENTER_AUCTION,
    });
  }
}

type AuctionEntry = {
  auctionDate: string;
  opportunity: Opportunity;
  people: ReadonlyArray<Person>;
  ports: Ports;
};

export type ReferenceDeal = {
  first: Person;
  opportunity: Opportunity;
  people: ReadonlyArray<Person>;
  ports: Ports;
  second: Person;
  third: Person;
};
