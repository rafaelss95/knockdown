import type { InferOutput } from 'valibot';
import { instantFrom } from '@rafaelss95/toolkit/parsed-date';
import { nullable, number, object, string } from 'valibot';
import type { Evidence } from '#source/domain/evidence';
import { isAboveCeiling } from '#source/domain/bid';
import {
  calendarDateOf,
  DAY_IN_MILLISECONDS,
  dayCountBetween,
  shiftedDate,
  weekDayOf,
} from '#source/domain/calendar';
import { EvidenceClass } from '#source/domain/evidence';
import { listSchema } from '#source/domain/list-schema';
import { ratioInBasisPoints } from '#source/domain/money';

const MILLISECONDS_PER_HOUR = 3_600_000;
export const TRIAGE_WINDOW_DAY_COUNT = 2;
const TRIAGE_WINDOW_IN_MILLISECONDS = TRIAGE_WINDOW_DAY_COUNT * DAY_IN_MILLISECONDS;
const WEEK_DAY_COUNT = 7;
const SHOWN_WEEK_COUNT = 4;
const MONDAY_ALIGNMENT = 6;
const PAIR_COUNT = 2;

export function pilotMetrics(input: PilotInput): PilotMetrics {
  const createdAt = new Map(input.creations.map((event) => [event.opportunityId, event.at]));
  const waitsInMilliseconds: number[] = [];
  for (const decision of input.triageDecisions) {
    const created = createdAt.get(decision.opportunityId);
    if (created == null) {
      continue;
    }
    waitsInMilliseconds.push(instantFrom(decision.at).getTime() - instantFrom(created).getTime());
  }
  const quickCount = waitsInMilliseconds.filter(
    (wait) => wait <= TRIAGE_WINDOW_IN_MILLISECONDS,
  ).length;
  const confirmedCount = input.decidedEvidence.filter(
    (evidence) => evidence.evidenceClass === EvidenceClass.CONFIRMED,
  ).length;
  return {
    bidsAboveCeilingCount: input.bids.filter((bid) =>
      isAboveCeiling(bid.amountInCents, bid.ceilingInCents),
    ).length,
    confirmedInputShareInBasisPoints: ratioInBasisPoints(
      confirmedCount,
      input.decidedEvidence.length,
    ),
    medianDecisionHours: medianHours(waitsInMilliseconds),
    quickTriageShareInBasisPoints: ratioInBasisPoints(quickCount, waitsInMilliseconds.length),
    weeklyTriageCounts: weeklyCounts(input.triageDecisions, calendarDateOf(input.now)),
  };
}

function medianHours(durationsInMilliseconds: ReadonlyArray<number>): number | null {
  if (durationsInMilliseconds.length === 0) {
    return null;
  }
  const sorted = durationsInMilliseconds.toSorted((one, other) => one - other);
  const middle = Math.floor(sorted.length / PAIR_COUNT);
  const median =
    sorted.length % PAIR_COUNT === 1
      ? (sorted[middle] ?? 0)
      : ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / PAIR_COUNT;
  return Math.round(median / MILLISECONDS_PER_HOUR);
}

function weeklyCounts(
  decisions: ReadonlyArray<TimedEvent>,
  today: string,
): ReadonlyArray<WeekCount> {
  const currentWeekStart = weekStartOf(today);
  const weeks: WeekCount[] = [];
  for (let index = SHOWN_WEEK_COUNT - 1; index >= 0; index -= 1) {
    const weekStart = shiftedDate(currentWeekStart, -index * WEEK_DAY_COUNT);
    const count = decisions.filter((decision) => {
      const dayCount = dayCountBetween(weekStart, calendarDateOf(decision.at));
      return dayCount >= 0 && dayCount < WEEK_DAY_COUNT;
    }).length;
    weeks.push({ count, weekStart });
  }
  return weeks;
}

function weekStartOf(day: string): string {
  return shiftedDate(day, -((weekDayOf(day) + MONDAY_ALIGNMENT) % WEEK_DAY_COUNT));
}

const weekCountSchema = object({ count: number(), weekStart: string() });
export const pilotMetricsSchema = object({
  bidsAboveCeilingCount: number(),
  confirmedInputShareInBasisPoints: nullable(number()),
  medianDecisionHours: nullable(number()),
  quickTriageShareInBasisPoints: nullable(number()),
  weeklyTriageCounts: listSchema(weekCountSchema),
});

type PilotBid = { amountInCents: number; ceilingInCents: number | null };

type PilotInput = {
  bids: ReadonlyArray<PilotBid>;
  creations: ReadonlyArray<TimedEvent>;
  decidedEvidence: ReadonlyArray<Evidence>;
  now: string;
  triageDecisions: ReadonlyArray<TimedEvent>;
};

export type PilotMetrics = InferOutput<typeof pilotMetricsSchema>;

export type TimedEvent = { at: string; opportunityId: string };

type WeekCount = InferOutput<typeof weekCountSchema>;
