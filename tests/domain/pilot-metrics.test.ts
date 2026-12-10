import { expect, test } from 'vitest';
import type { Evidence } from '#source/domain/evidence.ts';
import { EvidenceClass } from '#source/domain/evidence.ts';
import { pilotMetrics } from '#source/domain/pilot-metrics.ts';

const HALF_IN_BASIS_POINTS = 5000;
const MEDIAN_HOURS = 60;
const CEILING_IN_CENTS = 9000;
const ABOVE_CEILING_IN_CENTS = 10_000;
const BELOW_CEILING_IN_CENTS = 5000;

function evidence(evidenceClass: EvidenceClass): Evidence {
  return { evidenceClass, source: '' };
}

test('measures triage speed, decision time, confirmed inputs, and bids above the ceiling', () => {
  const metrics = pilotMetrics({
    bids: [
      { amountInCents: ABOVE_CEILING_IN_CENTS, ceilingInCents: CEILING_IN_CENTS },
      { amountInCents: BELOW_CEILING_IN_CENTS, ceilingInCents: CEILING_IN_CENTS },
      { amountInCents: BELOW_CEILING_IN_CENTS, ceilingInCents: null },
    ],
    creations: [
      { at: '2026-12-01T09:00:00.000Z', opportunityId: 'quick' },
      { at: '2026-12-01T09:00:00.000Z', opportunityId: 'slow' },
      { at: '2026-12-02T09:00:00.000Z', opportunityId: 'waiting' },
    ],
    decidedEvidence: [
      evidence(EvidenceClass.CONFIRMED),
      evidence(EvidenceClass.HYPOTHESIS),
      evidence(EvidenceClass.CONFIRMED),
      evidence(EvidenceClass.MISSING),
    ],
    now: '2026-12-09T12:00:00.000Z',
    triageDecisions: [
      { at: '2026-12-02T09:00:00.000Z', opportunityId: 'quick' },
      { at: '2026-12-05T09:00:00.000Z', opportunityId: 'slow' },
    ],
  });
  expect(metrics).toEqual({
    bidsAboveCeilingCount: 1,
    confirmedInputShareInBasisPoints: HALF_IN_BASIS_POINTS,
    medianDecisionHours: MEDIAN_HOURS,
    quickTriageShareInBasisPoints: HALF_IN_BASIS_POINTS,
    weeklyTriageCounts: [
      { count: 0, weekStart: '2026-11-16' },
      { count: 0, weekStart: '2026-11-23' },
      { count: 2, weekStart: '2026-11-30' },
      { count: 0, weekStart: '2026-12-07' },
    ],
  });
});

test('leaves every share and time open before the first decision', () => {
  expect(
    pilotMetrics({
      bids: [],
      creations: [],
      decidedEvidence: [],
      now: '2026-12-07T00:00:00.000Z',
      triageDecisions: [],
    }),
  ).toMatchObject({
    bidsAboveCeilingCount: 0,
    confirmedInputShareInBasisPoints: null,
    medianDecisionHours: null,
    quickTriageShareInBasisPoints: null,
  });
});
