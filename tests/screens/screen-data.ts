import type { Ports } from '#source/application/ports';
import type { Opportunity, Person } from '#source/application/stored-records';
import type { Lot } from '#source/domain/lot';
import type { TrioGroup } from '#tests/support/lot-setup';
import { allowEmail } from '#source/application/access-emails';
import { recordBid } from '#source/application/bids';
import { addComparable } from '#source/application/comparables';
import { joinDeal, updateDealMember } from '#source/application/deal';
import { recordDebt } from '#source/application/debts';
import { answerChecklistItem, recordReview } from '#source/application/diligence';
import { moveCard } from '#source/application/funnel-moves';
import { inviteMember } from '#source/application/invitations';
import { archiveLots } from '#source/application/lot-archive';
import { saveSaleTerms } from '#source/application/sale-terms';
import { saveCostLine, saveScenarioInputs } from '#source/application/scenario-editing';
import { castVote } from '#source/application/votes';
import { BidProgressStatus, PaymentMethod } from '#source/domain/bid';
import { calendarDateOf, shiftedDate } from '#source/domain/calendar';
import { ComparableReach } from '#source/domain/comparable';
import { DecisionSubject, VoteChoice } from '#source/domain/decision';
import { ChecklistAnswerStatus, ChecklistItem } from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import { FunnelColumn } from '#source/domain/funnel';
import { PropertyKind } from '#source/domain/lot';
import { Acceptance, Occupancy } from '#source/domain/sale-terms';
import { fakeAddresses, fakeCompany, fakeSource, OTHER_CITY } from '#tests/support/fake';
import { importLots, trioGroup } from '#tests/support/lot-setup';
import { groupWithPeople, sampleLot } from '#tests/support/ports';
import {
  aggregateLine,
  REFERENCE_MONTHS_TO_SALE,
  REFERENCE_SALE_PRICE_IN_CENTS,
  referenceMembers,
} from '#tests/support/reference-example';
import { required } from '#tests/support/required';
import { sampleDebt } from '#tests/support/sample-debt';
import { lawyerReview } from '#tests/support/sample-review';

const BID_IN_CENTS = 7_000_000;
const FIRST_IDENTIFIER = 1_000_000_000_010;
const FIRST_PRICE_IN_CENTS = 6_000_000;
const FIRST_STAGE_DAY_COUNT = 5;
const LOT_COUNT = 14;
const PRICE_STEP_IN_CENTS = 1_234_567;
const SECOND_STAGE_DAY_COUNT = 19;
const comparableReaches = [
  ComparableReach.BUILDING,
  ComparableReach.STREET,
  ComparableReach.NEIGHBORHOOD,
] as const;
const propertyKinds = Object.values(PropertyKind);

export async function recordScreenData(ports: Ports): Promise<ScreenData> {
  const trio = await trioGroup(ports);
  const { group, owner, partner } = trio;
  await importLots(ports, owner, group.id, {
    lots: screenLots(),
    origin: 'list.csv',
    rejectedRowCount: 2,
  });
  const [first, second, third, fourth, fifth, sixth] = await ports.opportunities.forGroup(group.id);
  const analyzed = required(first);
  const bidden = required(second);
  const visited = required(third);
  for (const opportunity of [analyzed, bidden, visited]) {
    await saveNumbers(ports, owner, opportunity);
  }
  await recordAnalysis(trio, analyzed.id);
  await recordDecisions(trio, analyzed.id);
  await recordBid(ports, partner, bidden.id, {
    amountInCents: BID_IN_CENTS,
    progressStatus: BidProgressStatus.PLACED,
  });
  await moveCard(ports, partner, visited.id, { reason: fakeSource(), to: FunnelColumn.DILIGENCE });
  await moveCard(ports, partner, required(fourth).id, {
    reason: fakeSource(),
    to: FunnelColumn.DISCARDED,
  });
  await moveCard(ports, partner, required(fifth).id, { reason: '', to: FunnelColumn.IN_ANALYSIS });
  await archiveLots(ports, owner, group.id, [required(sixth).id]);
  await inviteMember(ports, owner, group.id, 'guest@example.test');
  await inviteToOtherGroup(ports, owner.email);
  await allowEmail(ports, owner, partner.email);
  await allowEmail(ports, owner, 'guest@example.test');
  return { groupId: group.id, opportunityId: analyzed.id, ownerEmail: owner.email };
}

function screenLots(): ReadonlyArray<Lot> {
  return fakeAddresses(LOT_COUNT).map((address, index) =>
    sampleLot({
      address,
      city: index % propertyKinds.length === 0 ? OTHER_CITY : sampleLot().city,
      kind: propertyKinds[index % propertyKinds.length] ?? PropertyKind.HOUSE,
      priceInCents: FIRST_PRICE_IN_CENTS + index * PRICE_STEP_IN_CENTS,
      sourceIdentifier: String(FIRST_IDENTIFIER + index),
    }),
  );
}

async function saveNumbers(ports: Ports, owner: Person, opportunity: Opportunity): Promise<void> {
  await saveScenarioInputs(ports, owner, opportunity.id, {
    monthsToSale: REFERENCE_MONTHS_TO_SALE,
    plannedBidInCents: opportunity.lot.priceInCents,
    salePriceEvidence: { evidenceClass: EvidenceClass.HYPOTHESIS, source: '' },
    salePriceInCents: REFERENCE_SALE_PRICE_IN_CENTS,
    targetProfitInCents: 0,
  });
}

async function recordAnalysis(trio: TrioGroup, opportunityId: string): Promise<void> {
  const { owner, partner, ports } = trio;
  const today = calendarDateOf(ports.clock());
  await saveCostLine(ports, owner, opportunityId, { costLineId: null, line: aggregateLine() });
  await saveSaleTerms(ports, owner, opportunityId, {
    auctioneer: fakeCompany(),
    commissionRule: fakeSource(),
    declaredDebts: fakeSource(),
    fgtsAcceptance: Acceptance.ACCEPTED,
    financingAcceptance: Acceptance.REFUSED,
    occupancy: Occupancy.OCCUPIED,
    paymentRules: fakeSource(),
    source: fakeSource(),
    stages: [
      {
        minimumPriceInCents: BID_IN_CENTS,
        startsAt: '10:00',
        startsOn: shiftedDate(today, FIRST_STAGE_DAY_COUNT),
      },
      {
        minimumPriceInCents: FIRST_PRICE_IN_CENTS,
        startsAt: null,
        startsOn: shiftedDate(today, SECOND_STAGE_DAY_COUNT),
      },
    ],
  });
  const yesterday = shiftedDate(today, -1);
  for (const reach of comparableReaches) {
    await addComparable(ports, partner, opportunityId, {
      areaInSquareDecimeters: 5000,
      link: 'https://example.test/listing',
      observedOn: yesterday,
      priceInCents: REFERENCE_SALE_PRICE_IN_CENTS,
      reach,
    });
  }
  await recordDebt(ports, owner, opportunityId, sampleDebt({ referenceDate: yesterday }));
  await answerChecklistItem(ports, partner, opportunityId, {
    answerStatus: ChecklistAnswerStatus.CONCERN,
    item: ChecklistItem.LIENS,
    note: fakeSource(),
    source: fakeSource(),
  });
  await recordReview(ports, partner, opportunityId, lawyerReview({ reviewedOn: yesterday }));
}

async function recordDecisions(trio: TrioGroup, opportunityId: string): Promise<void> {
  const { owner, partner, ports, third } = trio;
  const people = [owner, partner, third];
  for (const [index, member] of referenceMembers().entries()) {
    const person = people[index] ?? owner;
    await joinDeal(ports, person, opportunityId);
    await updateDealMember(ports, owner, opportunityId, { ...member, personId: person.id });
  }
  await castVote(ports, partner, opportunityId, {
    choice: VoteChoice.FOR,
    subject: DecisionSubject.TRIAGE,
  });
  await castVote(ports, third, opportunityId, {
    choice: VoteChoice.AGAINST,
    subject: DecisionSubject.TRIAGE,
  });
  await castVote(ports, partner, opportunityId, {
    choice: VoteChoice.FOR,
    subject: DecisionSubject.ENTER_AUCTION,
  });
  await recordBid(ports, owner, opportunityId, {
    amountInCents: BID_IN_CENTS,
    progressStatus: BidProgressStatus.PLANNED,
    terms: { depositInCents: 500_000, paymentMethod: PaymentMethod.CASH, stageNumber: 1 },
  });
}

async function inviteToOtherGroup(ports: Ports, email: string): Promise<void> {
  const { group, people } = await groupWithPeople(ports, ['host@example.test']);
  const [host] = people;
  if (host != null) {
    await inviteMember(ports, host, group.id, email);
  }
}

type ScreenData = { groupId: string; opportunityId: string; ownerEmail: string };
