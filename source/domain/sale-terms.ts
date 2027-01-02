import type { InferOutput } from 'valibot';
import { instantFrom } from '@rafaelss95/toolkit/parsed-date';
import { enum_, nullable, number, object, string } from 'valibot';
import {
  auctionDateOf,
  auctionInstant,
  dayCountBetween,
  isCalendarDate,
  isClockTime,
} from '#source/domain/calendar';
import { listSchema } from '#source/domain/list-schema';

export const AUCTION_WINDOW_DAY_COUNT = 7;
const FRESH_CHECK_DAY_COUNT = 7;
const LAST_MINUTE_OF_DAY = '23:59';

export enum Acceptance {
  ACCEPTED = 'accepted',
  PENDING = 'pending',
  REFUSED = 'refused',
}

export enum Occupancy {
  OCCUPIED = 'occupied',
  UNKNOWN = 'unknown',
  VACANT = 'vacant',
}

export enum SaleTermsPart {
  AUCTIONEER = 'auctioneer',
  COMMISSION_RULE = 'commission-rule',
  DECLARED_DEBTS = 'declared-debts',
  FGTS_ACCEPTANCE = 'fgts-acceptance',
  FINANCING_ACCEPTANCE = 'financing-acceptance',
  OCCUPANCY = 'occupancy',
  PAYMENT_RULES = 'payment-rules',
  SOURCE = 'source',
  STAGES = 'stages',
}

export enum SaleTermsProblem {
  ACCEPTANCE_WITHOUT_SOURCE = 'acceptance-without-source',
  STAGE_DATE = 'stage-date',
  STAGE_ORDER = 'stage-order',
  STAGE_PRICE = 'stage-price',
  STAGE_TIME = 'stage-time',
}

export function emptySaleTerms(): SaleTerms {
  return {
    auctioneer: '',
    commissionRule: '',
    declaredDebts: '',
    fgtsAcceptance: Acceptance.PENDING,
    financingAcceptance: Acceptance.PENDING,
    occupancy: Occupancy.UNKNOWN,
    paymentRules: '',
    source: '',
    stages: [],
  };
}

export function saleTermsProblems(terms: SaleTerms): SaleTermsProblem[] {
  const problems: SaleTermsProblem[] = [];
  const isAcceptanceKnown = [terms.financingAcceptance, terms.fgtsAcceptance].some(
    (acceptance) => acceptance !== Acceptance.PENDING,
  );
  if (isAcceptanceKnown && terms.source.trim().length === 0) {
    problems.push(SaleTermsProblem.ACCEPTANCE_WITHOUT_SOURCE);
  }
  if (!terms.stages.every((stage) => isCalendarDate(stage.startsOn))) {
    problems.push(SaleTermsProblem.STAGE_DATE);
  }
  if (hasStageOutOfOrder(terms.stages)) {
    problems.push(SaleTermsProblem.STAGE_ORDER);
  }
  if (terms.stages.some((stage) => (stage.minimumPriceInCents ?? 0) < 0)) {
    problems.push(SaleTermsProblem.STAGE_PRICE);
  }
  if (terms.stages.some((stage) => stage.startsAt != null && !isClockTime(stage.startsAt))) {
    problems.push(SaleTermsProblem.STAGE_TIME);
  }
  return problems;
}

function hasStageOutOfOrder(stages: ReadonlyArray<AuctionStage>): boolean {
  const [, ...laterStages] = stages;
  return laterStages.some(({ startsOn }, index) => {
    const previousDate = stages[index]?.startsOn ?? '';
    const areDates = isCalendarDate(previousDate) && isCalendarDate(startsOn);
    return areDates && dayCountBetween(previousDate, startsOn) <= 0;
  });
}

export function saleTermsChanges(
  previous: SaleTerms,
  next: SaleTerms,
): ReadonlyArray<SaleTermsPart> {
  return Object.values(SaleTermsPart).filter(
    (part) => partText(previous, part) !== partText(next, part),
  );
}

function partText(terms: SaleTerms, part: SaleTermsPart): string {
  switch (part) {
    case SaleTermsPart.AUCTIONEER:
      return terms.auctioneer;
    case SaleTermsPart.COMMISSION_RULE:
      return terms.commissionRule;
    case SaleTermsPart.DECLARED_DEBTS:
      return terms.declaredDebts;
    case SaleTermsPart.FGTS_ACCEPTANCE:
      return terms.fgtsAcceptance;
    case SaleTermsPart.FINANCING_ACCEPTANCE:
      return terms.financingAcceptance;
    case SaleTermsPart.OCCUPANCY:
      return terms.occupancy;
    case SaleTermsPart.PAYMENT_RULES:
      return terms.paymentRules;
    case SaleTermsPart.SOURCE:
      return terms.source;
    case SaleTermsPart.STAGES:
      return JSON.stringify(terms.stages);
  }
}

export function needsFreshCheck(terms: SaleTerms, checkedOn: string, today: string): boolean {
  const upcoming = nextStage(terms, today);
  if (upcoming == null) {
    return false;
  }
  return (
    dayCountBetween(today, upcoming.startsOn) <= FRESH_CHECK_DAY_COUNT &&
    dayCountBetween(checkedOn, upcoming.startsOn) > FRESH_CHECK_DAY_COUNT
  );
}

export function nextStage(terms: SaleTerms, today: string): AuctionStage | null {
  return terms.stages.find((stage) => dayCountBetween(today, stage.startsOn) >= 0) ?? null;
}

export function upcomingStages(
  stages: ReadonlyArray<AuctionStage>,
  now: string,
): ReadonlyArray<UpcomingStage> {
  const nowInstant = instantFrom(now);
  const today = auctionDateOf(now);
  const upcoming: UpcomingStage[] = [];
  for (const [index, stage] of stages.entries()) {
    const closesAt = auctionInstant(stage.startsOn, stage.startsAt ?? LAST_MINUTE_OF_DAY);
    if (closesAt < nowInstant) {
      continue;
    }
    upcoming.push({
      dayCount: dayCountBetween(today, stage.startsOn),
      minimumPriceInCents: stage.minimumPriceInCents,
      stageNumber: index + 1,
      startsAt: stage.startsAt,
      startsOn: stage.startsOn,
    });
  }
  return upcoming;
}

export const upcomingStageSchema = object({
  dayCount: number(),
  minimumPriceInCents: nullable(number()),
  stageNumber: number(),
  startsAt: nullable(string()),
  startsOn: string(),
});
const auctionStageSchema = object({
  minimumPriceInCents: nullable(number()),
  startsAt: nullable(string()),
  startsOn: string(),
});
export const saleTermsSchema = object({
  auctioneer: string(),
  commissionRule: string(),
  declaredDebts: string(),
  fgtsAcceptance: enum_(Acceptance),
  financingAcceptance: enum_(Acceptance),
  occupancy: enum_(Occupancy),
  paymentRules: string(),
  source: string(),
  stages: listSchema(auctionStageSchema),
});

export type AuctionStage = InferOutput<typeof auctionStageSchema>;

export type SaleTerms = InferOutput<typeof saleTermsSchema>;

export type UpcomingStage = InferOutput<typeof upcomingStageSchema>;
