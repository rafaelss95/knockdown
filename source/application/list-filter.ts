import type { OpportunityListItem } from "#source/application/opportunities.ts";
import type { BoardColumn } from "#source/domain/board.ts";
import type { PropertyKind } from "#source/domain/lot.ts";
import { DecisionOutcome } from "#source/domain/decision.ts";
import { normalizedPlaceName } from "#source/domain/lot.ts";
import { verdictRank } from "#source/domain/verdict.ts";

const LOTS_PER_PAGE = 50;
const ASCENDING = 1;
const DESCENDING = -1;

export enum LotOrder {
  AUCTION = "auction",
  DISCOUNT = "discount",
  NEWEST = "newest",
  PRICE = "price",
  RETURN = "return",
  VERDICT = "verdict",
}

const lotOrders = [
  LotOrder.VERDICT,
  LotOrder.AUCTION,
  LotOrder.RETURN,
  LotOrder.DISCOUNT,
  LotOrder.PRICE,
  LotOrder.NEWEST,
] as const;

export function lotOrderList(): readonly LotOrder[] {
  return lotOrders;
}

export function emptyListFilter(): ListFilter {
  return { city: "", column: null, isAwaitingMyVote: false, kind: null, order: LotOrder.VERDICT };
}

export function isFiltering(filter: ListFilter): boolean {
  return (
    filter.city.trim().length > 0 ||
    filter.column != null ||
    filter.isAwaitingMyVote ||
    filter.kind != null
  );
}

export function filterOpportunities(
  items: readonly OpportunityListItem[],
  filter: ListFilter,
): OpportunityListItem[] {
  const city = normalizedPlaceName(filter.city);
  const matches: OpportunityListItem[] = [];
  for (const item of items) {
    const { lot } = item.opportunity;
    if (filter.column != null && item.opportunity.boardColumn !== filter.column) {
      continue;
    }
    if (filter.kind != null && lot.kind !== filter.kind) {
      continue;
    }
    if (city.length > 0 && !normalizedPlaceName(lot.city ?? "").includes(city)) {
      continue;
    }
    if (filter.isAwaitingMyVote && !isAwaitingVote(item)) {
      continue;
    }
    matches.push(item);
  }
  return matches;
}

export function sortedLots(
  items: readonly OpportunityListItem[],
  order: LotOrder,
): OpportunityListItem[] {
  return items.toSorted(
    (one, other) =>
      firstComparison(one, other, order) ||
      byVerdict(one, other) ||
      compareNumbers(daysToAuction(one), daysToAuction(other), ASCENDING),
  );
}

function firstComparison(
  one: OpportunityListItem,
  other: OpportunityListItem,
  order: LotOrder,
): number {
  switch (order) {
    case LotOrder.AUCTION: {
      return compareNumbers(daysToAuction(one), daysToAuction(other), ASCENDING);
    }
    case LotOrder.DISCOUNT: {
      return compareNumbers(
        one.opportunity.lot.discountInBasisPoints,
        other.opportunity.lot.discountInBasisPoints,
        DESCENDING,
      );
    }
    case LotOrder.NEWEST: {
      return other.opportunity.createdAt.localeCompare(one.opportunity.createdAt);
    }
    case LotOrder.PRICE: {
      return compareNumbers(priceOf(one), priceOf(other), ASCENDING);
    }
    case LotOrder.RETURN: {
      return compareNumbers(
        one.analysis.judgment.returnOnTotalCostInBasisPoints,
        other.analysis.judgment.returnOnTotalCostInBasisPoints,
        DESCENDING,
      );
    }
    case LotOrder.VERDICT: {
      return 0;
    }
  }
}

function byVerdict(one: OpportunityListItem, other: OpportunityListItem): number {
  return verdictRank(one.analysis.judgment.verdict) - verdictRank(other.analysis.judgment.verdict);
}

function compareNumbers(one: number | null, other: number | null, direction: number): number {
  if (one == null || other == null) {
    return Number(one == null) - Number(other == null);
  }
  return (one - other) * direction;
}

function daysToAuction(item: OpportunityListItem): number | null {
  return item.analysis.upcomingStage?.dayCount ?? null;
}

function priceOf(item: OpportunityListItem): number | null {
  return item.analysis.judgment.bidInCents ?? item.opportunity.lot.priceInCents;
}

export function pageOf<T>(items: readonly T[], requestedPageNumber: number): ListPage<T> {
  const pageCount = Math.max(1, Math.ceil(items.length / LOTS_PER_PAGE));
  const pageNumber = Math.min(Math.max(1, requestedPageNumber), pageCount);
  const start = (pageNumber - 1) * LOTS_PER_PAGE;
  return { items: items.slice(start, start + LOTS_PER_PAGE), pageCount, pageNumber };
}

function isAwaitingVote(item: OpportunityListItem): boolean {
  return item.myTriageChoice == null && item.triage.outcome === DecisionOutcome.OPEN;
}

export type ListFilter = {
  city: string;
  column: BoardColumn | null;
  isAwaitingMyVote: boolean;
  kind: PropertyKind | null;
  order: LotOrder;
};

export type ListPage<T> = {
  items: readonly T[];
  pageCount: number;
  pageNumber: number;
};
