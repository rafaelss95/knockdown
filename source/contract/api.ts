import type { GroupBid } from "#source/application/bids.ts";
import type { FeedEntry } from "#source/application/board-moves.ts";
import type { ListFilter, ListPage } from "#source/application/list-filter.ts";
import type { OpportunityListItem } from "#source/application/opportunities.ts";
import type { GroupDetails } from "#source/application/people.ts";
import type { GroupRule, Person, PurchaseGroup } from "#source/application/ports.ts";
import type { SavedSearch } from "#source/domain/lot.ts";
import type { PilotMetrics } from "#source/domain/pilot-metrics.ts";

export enum ApiProblem {
  CROSS_ORIGIN = "cross-origin",
  FAILED = "failed",
  MISSING = "missing",
  SIGNED_OUT = "signed-out",
}

export type ApiError = {
  problems: readonly string[];
};

export type BidsView = {
  bids: readonly GroupBid[];
};

export type BoardView = {
  group: PurchaseGroup;
  items: readonly OpportunityListItem[];
};

export type CreatedGroup = {
  group: PurchaseGroup;
};

export type GroupLotsView = {
  feed: readonly FeedEntry[];
  group: PurchaseGroup;
  list: LotListView;
};

export type GroupsView = {
  groups: readonly PurchaseGroup[];
  person: Person;
};

type LotListView = {
  filter: ListFilter;
  matchCount: number;
  page: ListPage<OpportunityListItem>;
  totalCount: number;
};

export type MemberRequest = {
  email: string;
};

export type NewGroupRequest = {
  name: string;
};

export type RuleRequest = GroupRule;

export type SearchRequest = SavedSearch;

export type SettingsView = {
  details: GroupDetails;
  metrics: PilotMetrics;
};
