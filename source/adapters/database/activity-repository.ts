import type { Database, PreparedStatement, Row } from '#source/adapters/database/database';
import type { ActivityRepository, LoggedActivity } from '#source/application/ports';
import type { Activity, ActivityDetail } from '#source/application/stored-records';
import {
  booleanColumn,
  enumColumn,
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
    add: addActivity(database),
    byOthers: activitiesByOthers(database),
    feed: activityFeed(database),
    forOpportunity: activitiesOfLot(database),
    latest: latestActivity(database),
    latestForGroup: latestActivities(database),
  };
}

function addActivity(database: Database): ActivityRepository['add'] {
  return async (activity): Promise<void> => {
    await activityStatement(database, activity).run();
  };
}

function activitiesByOthers(database: Database): ActivityRepository['byOthers'] {
  return async (groupIds, kinds, personId, page): Promise<ReadonlyArray<LoggedActivity>> => {
    const pages = await Promise.all(
      groupIds.map((groupId) =>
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
  };
}

function activityFeed(database: Database): ActivityRepository['feed'] {
  return async (groupId, kinds, limit): Promise<ReadonlyArray<Activity>> => {
    const { results } = await database
      .prepare(
        'SELECT * FROM activities WHERE group_id = ? AND kind IN (SELECT value FROM json_each(?)) ORDER BY -id LIMIT ?',
      )
      .bind(groupId, JSON.stringify(kinds), limit)
      .all();
    return results.map((row) => activityFrom(row));
  };
}

function activitiesOfLot(database: Database): ActivityRepository['forOpportunity'] {
  return async (opportunityId): Promise<ReadonlyArray<Activity>> => {
    const { results } = await database
      .prepare('SELECT * FROM activities WHERE opportunity_id = ? ORDER BY -id')
      .bind(opportunityId)
      .all();
    return results.map((row) => activityFrom(row));
  };
}

function latestActivity(database: Database): ActivityRepository['latest'] {
  return async (opportunityId, kind): Promise<Activity | null> => {
    const row = await database
      .prepare(
        'SELECT * FROM activities WHERE opportunity_id = ? AND kind = ? ORDER BY -id LIMIT 1',
      )
      .bind(opportunityId, kind)
      .first();
    return row == null ? null : activityFrom(row);
  };
}

function latestActivities(database: Database): ActivityRepository['latestForGroup'] {
  return async (groupId, kind): Promise<ReadonlyMap<string, Activity>> => {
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
  };
}

function activityFrom(row: Row): Activity {
  return {
    createdAt: textColumn(row, 'created_at'),
    createdBy: nullableTextColumn(row, 'created_by'),
    detail: detailFrom(textColumn(row, 'detail')),
    groupId: textColumn(row, 'group_id'),
    isAutomatic: booleanColumn(row, 'is_automatic'),
    kind: enumColumn(Object.values(ActivityKind), row, 'kind'),
    opportunityId: nullableTextColumn(row, 'opportunity_id'),
  };
}

function detailFrom(text: string): ActivityDetail {
  const detail: Record<string, number | string> = {};
  for (const [key, item] of Object.entries(parseObject(text))) {
    if (typeof item !== 'number' && typeof item !== 'string') {
      continue;
    }
    detail[key] = item;
  }
  return detail;
}
