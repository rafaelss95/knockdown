import type { OpportunityListItem } from "#source/application/opportunities.ts";
import type { BoardColumn } from "#source/domain/board.ts";
import type { PropertyKind } from "#source/domain/lot.ts";
import { DecisionOutcome } from "#source/domain/decision.ts";
import { normalizedPlaceName } from "#source/domain/lot.ts";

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

function isAwaitingVote(item: OpportunityListItem): boolean {
  return item.myTriageChoice == null && item.triage.outcome === DecisionOutcome.OPEN;
}

export type ListFilter = {
  city: string;
  column: BoardColumn | null;
  isAwaitingMyVote: boolean;
  kind: PropertyKind | null;
};
