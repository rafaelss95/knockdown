import type { SafeHtml } from "#source/adapters/http/html.ts";
import type { LotAnalysis } from "#source/application/analysis.ts";
import { copy } from "#source/adapters/http/copy.ts";
import { centsToInput, formatMoney, formatPercent } from "#source/adapters/http/format.ts";
import { markup } from "#source/adapters/http/html.ts";

const RULER_WIDTH_IN_PIXELS = 1000;
const RULER_HEIGHT_IN_PIXELS = 24;
const BID_STEP_IN_CENTS = 10_000;
const HAMMER_WIDTH_IN_PIXELS = 6;
const TICK_WIDTH_IN_PIXELS = 2;
const HAMMER_HALF_WIDTH_IN_PIXELS = 3;

export function rulerGeometry(analysis: LotAnalysis): RulerGeometry | null {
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

export function miniRuler(analysis: LotAnalysis): SafeHtml {
  const geometry = rulerGeometry(analysis);
  if (geometry == null) {
    return markup`<p class="muted">${copy.calculationPending}</p>`;
  }
  return markup`<svg
    aria-hidden="true"
    class="ruler ruler-small"
    preserveAspectRatio="none"
    viewBox="0 0 ${RULER_WIDTH_IN_PIXELS} ${RULER_HEIGHT_IN_PIXELS}"
  >
    ${segments(geometry)}
  </svg>`;
}

export function dealRuler(analysis: LotAnalysis, opportunityId: string): SafeHtml {
  const geometry = rulerGeometry(analysis);
  const result = analysis.evaluation.result;
  if (geometry == null || result == null) {
    return markup`<p class="muted">${copy.calculationPending}</p>`;
  }
  return markup`<section
    aria-labelledby="ruler-title"
    class="panel ruler-panel"
    data-part="ruler"
    data-simulation="/opportunities/${opportunityId}/simulation"
  >
    <h2 id="ruler-title">${copy.ruler}</h2>
    <svg
      aria-hidden="true"
      class="ruler ruler-large"
      data-part="ruler-drawing"
      preserveAspectRatio="none"
      viewBox="0 0 ${RULER_WIDTH_IN_PIXELS} ${RULER_HEIGHT_IN_PIXELS}"
    >
      ${segments(geometry)}${marks(analysis, result.salePriceInCents)}
    </svg>
    <p class="muted">${copy.pocketBidLimit} ${formatMoney(analysis.groupPlan?.pocketBidLimitInCents ?? null)} · ${copy.plannedBid} ${formatMoney(analysis.scenario.plannedBidInCents)} · ${copy.bidLimit} ${formatMoney(analysis.breakEven?.bidLimitInCents ?? null)} · ${copy.salePrice} ${formatMoney(result.salePriceInCents)}</p>
    <form action="/opportunities/${opportunityId}" class="hammer-form" method="get">
      <label class="label" for="hammer">${copy.bidAmount}</label>
      <input
        class="hammer"
        data-part="hammer"
        id="hammer"
        max="${centsToInput(result.salePriceInCents)}"
        min="0"
        name="bid"
        step="${centsToInput(BID_STEP_IN_CENTS)}"
        type="range"
        value="${centsToInput(result.bidInCents)}"
      />
      <p class="muted">${copy.rulerHelp}</p>
      <button class="button" type="submit">${copy.simulate}</button>
    </form>
    <dl class="figures" data-part="ruler-figures">${figures(analysis)}</dl>
  </section>`;
}

export function figures(analysis: LotAnalysis): SafeHtml {
  const result = analysis.evaluation.result;
  if (result == null) {
    return markup``;
  }
  const tone = result.profitInCents < 0 ? "loss" : "profit";
  return markup`<div class="figure-item">
      <dt>${copy.bidAmount}</dt>
      <dd data-part="bid">${formatMoney(result.bidInCents)}</dd>
    </div>
    <div class="figure-item">
      <dt>${copy.profit}</dt>
      <dd data-part="profit" data-tone="${tone}">${formatMoney(result.profitInCents)}</dd>
    </div>
    <div class="figure-item">
      <dt>${copy.returnOnTotalCost}</dt>
      <dd data-part="return-on-total-cost">
        ${formatPercent(result.returnOnTotalCostInBasisPoints)}
      </dd>
    </div>
    <div class="figure-item">
      <dt>${copy.returnOnBid}</dt>
      <dd data-part="return-on-bid">${formatPercent(result.returnOnBidInBasisPoints)}</dd>
    </div>
    <div class="figure-item">
      <dt>${copy.ceiling}</dt>
      <dd data-part="ceiling">${formatMoney(analysis.ceilingInCents)}</dd>
    </div>`;
}

function segments(geometry: RulerGeometry): SafeHtml {
  return markup`<rect
      class="segment-bid"
      data-part="segment-bid"
      height="${RULER_HEIGHT_IN_PIXELS}"
      width="${geometry.bid.width}"
      x="${geometry.bid.start}"
      y="0"
    ></rect
    ><rect
      class="segment-cost"
      data-part="segment-cost"
      height="${RULER_HEIGHT_IN_PIXELS}"
      width="${geometry.costs.width}"
      x="${geometry.costs.start}"
      y="0"
    ></rect
    ><rect
      class="${geometry.isLoss ? "segment-loss" : "segment-profit"}"
      data-part="segment-profit"
      height="${RULER_HEIGHT_IN_PIXELS}"
      width="${geometry.profit.width}"
      x="${geometry.profit.start}"
      y="0"
    ></rect
    ><rect
      class="hammer-mark"
      data-part="hammer-mark"
      height="${RULER_HEIGHT_IN_PIXELS}"
      width="${HAMMER_WIDTH_IN_PIXELS}"
      x="${Math.max(0, geometry.hammer - HAMMER_HALF_WIDTH_IN_PIXELS)}"
      y="0"
    ></rect>`;
}

function marks(analysis: LotAnalysis, salePriceInCents: number): SafeHtml {
  const scale = Math.max(salePriceInCents, 1);
  const position = (amount: number | null): number | null =>
    amount == null ? null : Math.round((amount / scale) * RULER_WIDTH_IN_PIXELS);
  const ticks = [
    position(analysis.groupPlan?.pocketBidLimitInCents ?? null),
    position(analysis.scenario.plannedBidInCents),
    position(analysis.breakEven?.bidLimitInCents ?? null),
  ];
  return markup`${ticks.map((tick) =>
    tick == null
      ? markup``
      : markup`<rect class="tick" height="${RULER_HEIGHT_IN_PIXELS}" width="${TICK_WIDTH_IN_PIXELS}" x="${tick}" y="0"></rect>`,
  )}`;
}

type Segment = {
  start: number;
  width: number;
};

export type RulerGeometry = {
  bid: Segment;
  costs: Segment;
  hammer: number;
  isLoss: boolean;
  profit: Segment;
  sale: number;
};
