import type { Database, PreparedStatement, Row } from '#source/adapters/database/database';
import type {
  Activity,
  ActivityDetail,
  ActivityRepository,
  LoggedActivity,
} from '#source/application/ports';
import {
  booleanColumn,
  enumMember,
  nullableTextColumn,
  integerColumn,
  parseObject,
  textColumn,
} from '#source/adapters/database/rows';
import { ActivityKind } from '#source/domain/activity';

export function activityStatement(database: Database, activity: Activity): PreparedStatement {
  return database
    .prepare(
      'INSERT INTO activities (group_id, opportunity_id, kind, detail, is_automatic, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .bind(
      activity.groupId,
      activity.opportunityId,
      activity.kind,
      JSON.stringify(activity.detail),
      activity.isAutomatic ? 1 : 0,
      activity.createdAt,
      activity.createdBy,
      activity.createdAt,
      activity.createdBy,
    );
}

export function activityRepository(database: Database): ActivityRepository {
  return {
    add: async (activity) => {
      await activityStatement(database, activity).run();
    },
    byOthers: async (groupIds, kinds, personId, page) => {
      const pages = await Promise.all(
        groupIds.map(async (groupId) =>
          database
            .prepare(
              'SELECT * FROM activities WHERE group_id = ? AND -id > ? AND kind IN (SELECT value FROM json_each(?)) AND (created_by IS NULL OR created_by != ?) ORDER BY -id LIMIT ?',
            )
            .bind(
              groupId,
              -(page.beforeNumber ?? Number.MAX_SAFE_INTEGER),
              JSON.stringify(kinds),
              personId,
              page.limit,
            )
            .all(),
        ),
      );
      const numbered: LoggedActivity[] = [];
      for (const { results } of pages) {
        for (const row of results) {
          numbered.push(
            Object.assign(activityFrom(row), { activityNumber: integerColumn(row, 'id') }),
          );
        }
      }
      return numbered
        .toSorted((one, other) => other.activityNumber - one.activityNumber)
        .slice(0, page.limit);
    },
    feed: async (groupId, kinds, limit) => {
      const { results } = await database
        .prepare(
          'SELECT * FROM activities WHERE group_id = ? AND kind IN (SELECT value FROM json_each(?)) ORDER BY -id LIMIT ?',
        )
        .bind(groupId, JSON.stringify(kinds), limit)
        .all();
      return results.map((row) => activityFrom(row));
    },
    forOpportunity: async (opportunityId) => {
      const { results } = await database
        .prepare('SELECT * FROM activities WHERE opportunity_id = ? ORDER BY -id')
        .bind(opportunityId)
        .all();
      return results.map((row) => activityFrom(row));
    },
    latest: async (opportunityId, kind) => {
      const row = await database
        .prepare(
          'SELECT * FROM activities WHERE opportunity_id = ? AND kind = ? ORDER BY -id LIMIT 1',
        )
        .bind(opportunityId, kind)
        .first();
      return row == null ? null : activityFrom(row);
    },
    latestForGroup: async (groupId, kind) => {
      const { results } = await database
        .prepare(
          'SELECT * FROM activities WHERE id IN (SELECT MAX(id) FROM activities WHERE group_id = ? AND kind = ? AND opportunity_id IS NOT NULL GROUP BY opportunity_id)',
        )
        .bind(groupId, kind)
        .all();
      const latest = new Map<string, Activity>();
      for (const row of results) {
        const activity = activityFrom(row);
        if (activity.opportunityId == null) {
          continue;
        }
        latest.set(activity.opportunityId, activity);
      }
      return latest;
    },
    recent: async (groupId, limit) => {
      const { results } = await database
        .prepare('SELECT * FROM activities WHERE group_id = ? ORDER BY -id LIMIT ?')
        .bind(groupId, limit)
        .all();
      return results.map((row) => activityFrom(row));
    },
  };
}

function activityFrom(row: Row): Activity {
  return {
    createdAt: textColumn(row, 'created_at'),
    createdBy: nullableTextColumn(row, 'created_by'),
    detail: detailFrom(textColumn(row, 'detail')),
    groupId: textColumn(row, 'group_id'),
    isAutomatic: booleanColumn(row, 'is_automatic'),
    kind: enumMember(Object.values(ActivityKind), textColumn(row, 'kind')),
    opportunityId: nullableTextColumn(row, 'opportunity_id'),
  };
}

function detailFrom(text: string): ActivityDetail {
  const detail: Record<string, number | string> = {};
  for (const [key, item] of Object.entries(parseObject(text))) {
    if (typeof item === 'number' || typeof item === 'string') {
      detail[key] = item;
    }
  }
  return detail;
}
