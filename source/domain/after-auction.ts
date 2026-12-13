import type { InferOutput } from 'valibot';
import { enum_, nullable, object, string } from 'valibot';
import { auctionDateOf, shiftedDate } from '#source/domain/calendar';
import { chargesCommission, SaleType } from '#source/domain/diligence';
import { Occupancy } from '#source/domain/sale-terms';

const HOUR_COUNT_PER_DAY = 24;
export const CERTIFICATE_MAXIMUM_DAY_COUNT = 5;
export const CERTIFICATE_MINIMUM_DAY_COUNT = 2;
export const CHALLENGE_BUSINESS_DAY_COUNT = 10;
export const EVICTION_INJUNCTION_DAY_COUNT = 60;
export const LEASE_EXIT_DAY_COUNT = 90;
export const LEASE_NOTICE_DAY_COUNT = 90;
export const PAYMENT_HOUR_COUNT = 24;
const PAYMENT_DAY_COUNT = PAYMENT_HOUR_COUNT / HOUR_COUNT_PER_DAY;
const SATURDAY = 6;
const SUNDAY = 0;

export enum AfterAuctionStep {
  END_LEASE = 'end-lease',
  EVICT = 'evict',
  PAY_BID = 'pay-bid',
  PAY_COMMISSION = 'pay-commission',
  PAY_TRANSFER_TAX = 'pay-transfer-tax',
  REGISTER = 'register',
  REQUEST_TITLE = 'request-title',
  WAIT_CHALLENGE = 'wait-challenge',
}

export enum ResaleDocument {
  CONDOMINIUM_CERTIFICATE = 'condominium-certificate',
  COURT_CERTIFICATES = 'court-certificates',
  MUNICIPAL_TAX_CERTIFICATE = 'municipal-tax-certificate',
  PERSONAL_DOCUMENTS = 'personal-documents',
  PROPERTY_RECORD = 'property-record',
}

export const resaleChecklist = [
  ResaleDocument.PROPERTY_RECORD,
  ResaleDocument.MUNICIPAL_TAX_CERTIFICATE,
  ResaleDocument.CONDOMINIUM_CERTIFICATE,
  ResaleDocument.PERSONAL_DOCUMENTS,
  ResaleDocument.COURT_CERTIFICATES,
] as const;

export function afterAuctionSteps(facts: AfterAuctionFacts): AfterAuctionEntry[] {
  const wonOn = auctionDateOf(facts.wonAt);
  const paymentDue = shiftedDate(wonOn, PAYMENT_DAY_COUNT);
  const isJudicial = facts.saleType === SaleType.JUDICIAL;
  const challengeEnd = isJudicial ? businessDayAfter(wonOn, CHALLENGE_BUSINESS_DAY_COUNT) : null;
  const steps: AfterAuctionEntry[] = [{ dueOn: paymentDue, step: AfterAuctionStep.PAY_BID }];
  if (chargesCommission(facts.saleType)) {
    steps.push({ dueOn: paymentDue, step: AfterAuctionStep.PAY_COMMISSION });
  }
  if (challengeEnd != null) {
    steps.push({ dueOn: challengeEnd, step: AfterAuctionStep.WAIT_CHALLENGE });
  }
  steps.push(
    { dueOn: challengeEnd, step: AfterAuctionStep.REQUEST_TITLE },
    { dueOn: null, step: AfterAuctionStep.PAY_TRANSFER_TAX },
    { dueOn: null, step: AfterAuctionStep.REGISTER },
  );
  if (facts.hasLease) {
    steps.push({ dueOn: null, step: AfterAuctionStep.END_LEASE });
  }
  if (needsEviction(facts.occupancy)) {
    steps.push({ dueOn: null, step: AfterAuctionStep.EVICT });
  }
  return steps;
}

function needsEviction(occupancy: Occupancy): boolean {
  switch (occupancy) {
    case Occupancy.OCCUPIED:
    case Occupancy.UNKNOWN:
      return true;
    case Occupancy.VACANT:
      return false;
  }
}

export function businessDayAfter(date: string, businessDayCount: number): string {
  let current = date;
  let counted = 0;
  while (counted < businessDayCount) {
    current = shiftedDate(current, 1);
    const weekDay = new Date(`${current}T12:00:00.000Z`).getUTCDay();
    if (weekDay === SATURDAY || weekDay === SUNDAY) {
      continue;
    }
    counted += 1;
  }
  return current;
}

export const afterAuctionEntrySchema = object({
  dueOn: nullable(string()),
  step: enum_(AfterAuctionStep),
});

export type AfterAuctionFacts = {
  hasLease: boolean;
  occupancy: Occupancy;
  saleType: SaleType | null;
  wonAt: string;
};

export type AfterAuctionEntry = InferOutput<typeof afterAuctionEntrySchema>;
