import { expect, test } from 'vitest';
import { recordBid } from '#source/application/bids.ts';
import { updateDocuments } from '#source/application/opportunities.ts';
import { groupPilotMetrics } from '#source/application/pilot.ts';
import { resumeAutomaticMoves, undoAutomaticMove } from '#source/application/pipeline-moves.ts';
import { saveSaleTerms } from '#source/application/sale-terms.ts';
import { saveScenarioInputs } from '#source/application/scenario-editing.ts';
import { castVote } from '#source/application/votes.ts';
import { BidStatus } from '#source/domain/bid.ts';
import { DecisionSubject, VoteChoice } from '#source/domain/decision.ts';
import { EvidenceClass } from '#source/domain/evidence.ts';
import { emptySaleTerms } from '#source/domain/sale-terms.ts';
import { referenceDeal } from '#tests/support/deal-setup.ts';
import {
  REFERENCE_BID_IN_CENTS,
  REFERENCE_MONTHS_TO_SALE,
  REFERENCE_SALE_PRICE_IN_CENTS,
} from '#tests/support/reference-example.ts';

const AUCTION_DATE = '2027-01-15';
const APPRAISAL_LINK = 'https://example.test/appraisal.pdf';
const CURRENT_WEEK_START = '2026-12-07';
const DOUBLE = 2;
const HALF_IN_BASIS_POINTS = 5000;
const NOTICE_LINK = 'https://example.test/notice.pdf';
const POCKET_LIMIT_IN_CENTS = 5_642_589;
const RECORD_LINK = 'https://example.test/record.pdf';
const WHOLE_IN_BASIS_POINTS = 10_000;

test('measures the pilot from the triage moves, the scenarios, and the bids', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  for (const person of people) {
    await castVote(ports, person, opportunity.id, DecisionSubject.TRIAGE, VoteChoice.FOR);
  }
  const [first] = people;
  if (first == null) {
    return;
  }
  await recordBid(ports, first, opportunity.id, POCKET_LIMIT_IN_CENTS * DOUBLE, BidStatus.PLANNED);
  const metrics = await groupPilotMetrics(ports, first, opportunity.groupId);
  expect(metrics).toMatchObject({
    bidsAboveCeilingCount: 1,
    medianDecisionHours: 0,
    quickTriageShareInBasisPoints: WHOLE_IN_BASIS_POINTS,
  });
});

test('counts the inputs of the decided lots and only the first triage of each lot', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first] = people;
  if (first == null) {
    return;
  }
  await saveScenarioInputs(ports, first, opportunity.id, {
    monthsToSale: REFERENCE_MONTHS_TO_SALE,
    plannedBidInCents: REFERENCE_BID_IN_CENTS,
    salePriceEvidence: { evidenceClass: EvidenceClass.CONFIRMED, source: APPRAISAL_LINK },
    salePriceInCents: REFERENCE_SALE_PRICE_IN_CENTS,
    targetProfitInCents: 0,
  });
  for (const person of people) {
    await castVote(ports, person, opportunity.id, DecisionSubject.TRIAGE, VoteChoice.FOR);
  }
  await undoAutomaticMove(ports, first, opportunity.id);
  await resumeAutomaticMoves(ports, first, opportunity.id);
  const inAnalysis = await groupPilotMetrics(ports, first, opportunity.groupId);
  expect(inAnalysis.confirmedInputShareInBasisPoints).toBeNull();
  expect(inAnalysis.weeklyTriageCounts.at(-1)).toEqual({
    count: 1,
    weekStart: CURRENT_WEEK_START,
  });
  await updateDocuments(ports, first, opportunity.id, {
    noticeLink: NOTICE_LINK,
    propertyRecordLink: RECORD_LINK,
    sourceLink: '',
  });
  await saveSaleTerms(ports, first, opportunity.id, {
    ...emptySaleTerms(),
    stages: [{ minimumPriceInCents: null, startsAt: '10:00', startsOn: AUCTION_DATE }],
  });
  for (const person of people) {
    await castVote(ports, person, opportunity.id, DecisionSubject.ENTER_AUCTION, VoteChoice.FOR);
  }
  const readyToBid = await groupPilotMetrics(ports, first, opportunity.groupId);
  expect(readyToBid.confirmedInputShareInBasisPoints).toBe(HALF_IN_BASIS_POINTS);
});
