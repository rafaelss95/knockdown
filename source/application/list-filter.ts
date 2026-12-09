import type { OpportunityListItem } from "#source/application/opportunities.ts";
import type { BoardColumn } from "#source/domain/board.ts";
import type { PropertyKind } from "#source/domain/lot.ts";
import { DecisionOutcome } from "#source/domain/decision.ts";
import { normalizedPlaceName } from "#source/domain/lot.ts";
import { verdictRank } from "#source/domain/verdict.ts";

const LOTS_PER_PAGE = 50;
const UNDATED_DAY_COUNT = Number.MAX_SAFE_INTEGER;

export function emptyListFilter(): ListFilter {
  return { city: "", column: null, isAwaitingMyVote: false, kind: null };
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

export function byVerdict(items: readonly OpportunityListItem[]): OpportunityListItem[] {
  return items.toSorted(
    (one, other) =>
      verdictRank(one.analysis.judgment.verdict) - verdictRank(other.analysis.judgment.verdict) ||
      daysToAuction(one) - daysToAuction(other),
  );
}

function daysToAuction(item: OpportunityListItem): number {
  return item.analysis.upcomingStage?.dayCount ?? UNDATED_DAY_COUNT;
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
};

export type ListPage<T> = {
  items: readonly T[];
  pageCount: number;
  pageNumber: number;
};
