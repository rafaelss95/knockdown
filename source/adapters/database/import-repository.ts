import type { BoundValue, Database, PreparedStatement } from '#source/adapters/database/database';
import type { ImportRepository, ListingChange, VersionRecord } from '#source/application/ports';
import type { Activity, Opportunity } from '#source/application/stored-records';
import { jsonChunks, jsonFields } from '#source/adapters/database/json-rows';

const activityColumns = {
  createdAt: 'created_at',
  createdBy: 'created_by',
  detail: 'detail',
  groupId: 'group_id',
  isAutomatic: 'is_automatic',
  kind: 'kind',
  opportunityId: 'opportunity_id',
  updatedAt: 'updated_at',
  updatedBy: 'updated_by',
} as const;
const opportunityColumns = {
  createdAt: 'created_at',
  createdBy: 'created_by',
  exitRule: 'exit_rule',
  funnelColumn: 'funnel_column',
  groupId: 'group_id',
  id: 'id',
  isHeld: 'is_held',
  isInLatestList: 'is_in_latest_list',
  lot: 'lot',
  noticeLink: 'notice_link',
  propertyRecordLink: 'property_record_link',
  purchaseStructure: 'purchase_structure',
  shareMode: 'share_mode',
  source: 'source',
  sourceIdentifier: 'source_identifier',
  updatedAt: 'updated_at',
  updatedBy: 'updated_by',
} as const;
const versionColumns = {
  changedFields: 'changed_fields',
  createdAt: 'created_at',
  createdBy: 'created_by',
  lot: 'lot',
  opportunityId: 'opportunity_id',
  origin: 'origin',
  updatedAt: 'updated_at',
  updatedBy: 'updated_by',
} as const;
const UPDATE_LISTINGS =
  "UPDATE opportunities SET is_in_latest_list = json_extract(changes.value, '$.isInLatestList'), lot = json_extract(changes.value, '$.lot'), updated_at = json_extract(changes.value, '$.updatedAt'), updated_by = json_extract(changes.value, '$.updatedBy') FROM json_each(?) AS changes WHERE opportunities.id = json_extract(changes.value, '$.id')";

export function importRepository(database: Database): ImportRepository {
  return {
    save: async (changes): Promise<void> => {
      const statements = [
        chunkStatements(
          database,
          insertQuery('opportunities', opportunityColumns),
          changes.createdOpportunities.map((opportunity) => opportunityRow(opportunity)),
        ),
        chunkStatements(
          database,
          UPDATE_LISTINGS,
          changes.listingChanges.map((change) => listingRow(change)),
        ),
        chunkStatements(
          database,
          insertQuery('lot_versions', versionColumns),
          changes.versions.map((record) => versionRow(record)),
        ),
        chunkStatements(
          database,
          insertQuery('activities', activityColumns),
          changes.activities.map((activity) => activityRow(activity)),
        ),
      ].flat();
      if (statements.length === 0) {
        return;
      }
      await database.batch(statements);
    },
  };
}

function insertQuery(table: string, columns: ColumnNames): string {
  const names = Object.values(columns).join(', ');
  return `INSERT INTO ${table} (${names}) SELECT ${jsonFields(Object.keys(columns))} FROM json_each(?) ORDER BY key`;
}

function chunkStatements(
  database: Database,
  query: string,
  rows: ReadonlyArray<JsonRow>,
): ReadonlyArray<PreparedStatement> {
  return jsonChunks(rows).map((chunk) => database.prepare(query).bind(chunk));
}

function opportunityRow(opportunity: Opportunity): OpportunityRow {
  return {
    createdAt: opportunity.createdAt,
    createdBy: opportunity.createdBy,
    exitRule: opportunity.exitRule,
    funnelColumn: opportunity.funnelColumn,
    groupId: opportunity.groupId,
    id: opportunity.id,
    isHeld: opportunity.isHeld ? 1 : 0,
    isInLatestList: opportunity.isInLatestList ? 1 : 0,
    lot: JSON.stringify(opportunity.lot),
    noticeLink: opportunity.noticeLink,
    propertyRecordLink: opportunity.propertyRecordLink,
    purchaseStructure: opportunity.purchaseStructure,
    shareMode: opportunity.shareMode,
    source: opportunity.lot.source,
    sourceIdentifier: opportunity.lot.sourceIdentifier,
    updatedAt: opportunity.updatedAt,
    updatedBy: opportunity.createdBy,
  };
}

function listingRow(change: ListingChange): JsonRow {
  return {
    id: change.id,
    isInLatestList: change.isInLatestList ? 1 : 0,
    lot: JSON.stringify(change.lot),
    updatedAt: change.updatedAt,
    updatedBy: change.updatedBy,
  };
}

function versionRow(record: VersionRecord): VersionRow {
  return {
    changedFields: JSON.stringify(record.version.changedFields),
    createdAt: record.version.createdAt,
    createdBy: record.version.createdBy,
    lot: JSON.stringify(record.version.lot),
    opportunityId: record.opportunityId,
    origin: record.version.origin,
    updatedAt: record.version.createdAt,
    updatedBy: record.version.createdBy,
  };
}

function activityRow(activity: Activity): ActivityRow {
  return {
    createdAt: activity.createdAt,
    createdBy: activity.createdBy,
    detail: JSON.stringify(activity.detail),
    groupId: activity.groupId,
    isAutomatic: activity.isAutomatic ? 1 : 0,
    kind: activity.kind,
    opportunityId: activity.opportunityId,
    updatedAt: activity.createdAt,
    updatedBy: activity.createdBy,
  };
}

type ActivityRow = Readonly<Record<keyof typeof activityColumns, BoundValue>>;

type ColumnNames = Readonly<Record<string, string>>;

type JsonRow = Readonly<Record<string, BoundValue>>;

type OpportunityRow = Readonly<Record<keyof typeof opportunityColumns, BoundValue>>;

type VersionRow = Readonly<Record<keyof typeof versionColumns, BoundValue>>;
