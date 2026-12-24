import type { ListedLot, LotAnalysis } from '#source/contract/shared';

const RULER_WIDTH_IN_PIXELS = 1000;
const RULER_HEIGHT_IN_PIXELS = 24;
const HAMMER_WIDTH_IN_PIXELS = 6;
const HAMMER_HALF_WIDTH_IN_PIXELS = 3;
const TICK_WIDTH_IN_PIXELS = 2;

export function rulerWidth(): number {
  return RULER_WIDTH_IN_PIXELS;
}

export function rulerHeight(): number {
  return RULER_HEIGHT_IN_PIXELS;
}

export function hammerWidth(): number {
  return HAMMER_WIDTH_IN_PIXELS;
}

export function tickWidth(): number {
  return TICK_WIDTH_IN_PIXELS;
}

export function tickPositions(analysis: LotAnalysis): readonly number[] {
  const result = analysis.evaluation.result;
  if (result == null) {
    return [];
  }
  const scale = Math.max(result.salePriceInCents, 1);
  const amounts = [
    analysis.groupPlan?.pocketBidLimitInCents ?? null,
    analysis.scenario.plannedBidInCents,
    analysis.breakEven?.bidLimitInCents ?? null,
  ];
  const positions: number[] = [];
  for (const amount of amounts) {
    if (amount != null) {
      positions.push(Math.round((amount / scale) * RULER_WIDTH_IN_PIXELS));
    }
  }
  return positions;
}

export function hammerPosition(geometry: RulerGeometry): number {
  return Math.max(0, geometry.hammer - HAMMER_HALF_WIDTH_IN_PIXELS);
}

export function rulerGeometry(analysis: RuledAnalysis): RulerGeometry | null {
  const result = analysis.evaluation.result;
  if (result == null) {
    return null;
  }
  const scale = Math.max(result.salePriceInCents, result.totalCostInCents, 1);
  const width = (amount: number): number =>
    Math.round((Math.max(0, amount) / scale) * RULER_WIDTH_IN_PIXELS);
  const bidWidth = width(result.bidInCents);
  const costWidth = width(result.totalCostInCents - result.bidInCents);
  return {
    bid: { start: 0, width: bidWidth },
    costs: { start: bidWidth, width: costWidth },
    hammer: bidWidth,
    isLoss: result.profitInCents < 0,
    profit: { start: bidWidth + costWidth, width: width(result.profitInCents) },
    sale: width(result.salePriceInCents),
  };
}

export type RuledAnalysis = Pick<ListedLot['analysis'], 'evaluation'>;

type Segment = { start: number; width: number };

export type RulerGeometry = {
  bid: Segment;
  costs: Segment;
  hammer: number;
  isLoss: boolean;
  profit: Segment;
  sale: number;
};
