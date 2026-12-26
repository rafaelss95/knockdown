import type { ListedLot, LotAnalysis } from '#source/contract/shared';

export const RULER_WIDTH_IN_PIXELS = 1000;
export const RULER_HEIGHT_IN_PIXELS = 24;
export const HAMMER_WIDTH_IN_PIXELS = 6;
const HAMMER_HALF_WIDTH_IN_PIXELS = 3;
export const TICK_WIDTH_IN_PIXELS = 2;

export function tickPositions(analysis: LotAnalysis): ReadonlyArray<number> {
  const { result } = analysis.evaluation;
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
    if (amount == null) {
      continue;
    }
    positions.push(Math.round((amount / scale) * RULER_WIDTH_IN_PIXELS));
  }
  return positions;
}

export function hammerPosition(geometry: RulerGeometry): number {
  return Math.max(0, geometry.bid.width - HAMMER_HALF_WIDTH_IN_PIXELS);
}

export function rulerGeometry(analysis: RuledAnalysis): RulerGeometry | null {
  const { result } = analysis.evaluation;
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
    isLoss: result.profitInCents < 0,
    profit: { start: bidWidth + costWidth, width: width(result.profitInCents) },
  };
}

export type RuledAnalysis = Pick<ListedLot['analysis'], 'evaluation'>;

export type RulerGeometry = { bid: Segment; costs: Segment; isLoss: boolean; profit: Segment };

type Segment = { start: number; width: number };
