import type { Database, Row } from "#source/adapters/database/database.ts";
import type { Activity, ActivityDetail, ActivityRepository } from "#source/application/ports.ts";
import {
  booleanColumn,
  enumMember,
  nullableTextColumn,
  parseObject,
  textColumn,
} from "#source/adapters/database/rows.ts";
import { ActivityKind } from "#source/application/ports.ts";

export function activityRepository(database: Database): ActivityRepository {
  return {
    add: async (activity) => {
      await database
        .prepare(
          "INSERT INTO activities (group_id, opportunity_id, kind, detail, is_automatic, created_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)",
        )
        .bind(
          activity.groupId,
          activity.opportunityId,
          activity.kind,
          JSON.stringify(activity.detail),
          activity.isAutomatic ? 1 : 0,
          activity.createdAt,
          activity.createdBy,
        )
        .run();
    },
    feed: async (groupId, kinds, limit) => {
      const { results } = await database
        .prepare(
          "SELECT * FROM activities WHERE group_id = ? AND kind IN (SELECT value FROM json_each(?)) ORDER BY -id LIMIT ?",
        )
        .bind(groupId, JSON.stringify(kinds), limit)
        .all();
      return results.map((row) => activityFrom(row));
    },
    forOpportunity: async (opportunityId) => {
      const { results } = await database
        .prepare("SELECT * FROM activities WHERE opportunity_id = ? ORDER BY -id")
        .bind(opportunityId)
        .all();
      return results.map((row) => activityFrom(row));
    },
    latest: async (opportunityId, kind) => {
      const row = await database
        .prepare(
          "SELECT * FROM activities WHERE opportunity_id = ? AND kind = ? ORDER BY -id LIMIT 1",
        )
        .bind(opportunityId, kind)
        .first();
      return row == null ? null : activityFrom(row);
    },
    recent: async (groupId, limit) => {
      const { results } = await database
        .prepare("SELECT * FROM activities WHERE group_id = ? ORDER BY -id LIMIT ?")
        .bind(groupId, limit)
        .all();
      return results.map((row) => activityFrom(row));
    },
  };
}

function activityFrom(row: Row): Activity {
  return {
    createdAt: textColumn(row, "created_at"),
    createdBy: nullableTextColumn(row, "created_by"),
    detail: detailFrom(textColumn(row, "detail")),
    groupId: textColumn(row, "group_id"),
    isAutomatic: booleanColumn(row, "is_automatic"),
    kind: enumMember(Object.values(ActivityKind), textColumn(row, "kind")),
    opportunityId: nullableTextColumn(row, "opportunity_id"),
  };
}

function detailFrom(text: string): ActivityDetail {
  const detail: Record<string, number | string> = {};
  for (const [key, item] of Object.entries(parseObject(text))) {
    if (typeof item === "number" || typeof item === "string") {
      detail[key] = item;
    }
  }
  return detail;
}
