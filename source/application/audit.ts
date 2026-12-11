import type { Activity, ActivityDetail, Opportunity, Person } from '#source/application/ports';
import type { ActivityKind } from '#source/domain/activity';

export function memberActivity(
  actor: Person,
  opportunity: Opportunity,
  kind: ActivityKind,
  createdAt: string,
  entries: DetailEntries,
): Activity {
  return {
    createdAt,
    createdBy: actor.id,
    detail: presentEntries(entries),
    groupId: opportunity.groupId,
    isAutomatic: false,
    kind,
    opportunityId: opportunity.id,
  };
}

export function groupActivity(
  actor: Person,
  groupId: string,
  kind: ActivityKind,
  createdAt: string,
  entries: DetailEntries,
): Activity {
  return {
    createdAt,
    createdBy: actor.id,
    detail: presentEntries(entries),
    groupId,
    isAutomatic: false,
    kind,
    opportunityId: null,
  };
}

function presentEntries(entries: DetailEntries): ActivityDetail {
  const detail: Record<string, number | string> = {};
  for (const [key, value] of Object.entries(entries)) {
    if (value == null) {
      continue;
    }
    detail[key] = value;
  }
  return detail;
}

type DetailEntries = Readonly<Record<string, number | string | null>>;
