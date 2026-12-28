import type { AuditStamp } from '#source/application/audit-stamp';
import type { Ports } from '#source/application/ports';
import type {
  Activity,
  ActivityDetail,
  Opportunity,
  Person,
} from '#source/application/stored-records';
import type { ActivityKind } from '#source/domain/activity';

export function auditStamp(ports: Ports, actor: Person): AuditStamp {
  return { at: ports.clock(), by: actor.id };
}

export function memberActivity(
  actor: Person,
  opportunity: Opportunity,
  { createdAt, entries, kind }: ActivityEntry,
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
  { createdAt, entries, kind }: ActivityEntry,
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

type ActivityEntry = { createdAt: string; entries: DetailEntries; kind: ActivityKind };

export type DetailEntries = Readonly<Record<string, number | string | null>>;
