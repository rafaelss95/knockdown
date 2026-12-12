import type { Database, PreparedStatement, Row } from '#source/adapters/database/database';
import type { LotVersion, Opportunity, OpportunityRepository } from '#source/application/ports';
import { activityStatement } from '#source/adapters/database/activity-repository';
import { lotFromJson, recordReadingFromJson } from '#source/adapters/database/lot-json';
import {
  booleanColumn,
  enumMember,
  GROUP_OPPORTUNITIES,
  groupedByOpportunity,
  nullableEnumColumn,
  nullableTextColumn,
  parseTextArray,
  textColumn,
} from '#source/adapters/database/rows';
import { FunnelColumn } from '#source/domain/funnel';
import { PurchaseStructure, ShareMode } from '#source/domain/group';
import { LotField } from '#source/domain/lot';

export function opportunityRepository(database: Database): OpportunityRepository {
  return {
    addVersion: async (opportunityId, version) => {
      await database
        .prepare(
          'INSERT INTO lot_versions (opportunity_id, lot, changed_fields, origin, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          opportunityId,
          JSON.stringify(version.lot),
          JSON.stringify(version.changedFields),
          version.origin,
          version.createdAt,
          version.createdBy,
          version.createdAt,
          version.createdBy,
        )
        .run();
    },
    changeArchive: async (change) => {
      const statements: PreparedStatement[] = [];
      for (const opportunityId of change.opportunityIds) {
        statements.push(
          database
            .prepare(
              'UPDATE opportunities SET archived_at = ?, archived_by = ?, updated_at = ?, updated_by = ? WHERE id = ?',
            )
            .bind(
              change.archive?.archivedAt ?? null,
              change.archive?.archivedBy ?? null,
              change.stamp.at,
              change.stamp.by,
              opportunityId,
            ),
        );
      }
      for (const activity of change.activities) {
        statements.push(activityStatement(database, activity));
      }
      if (statements.length === 0) {
        return;
      }
      await database.batch(statements);
    },
    create: async (opportunity, createdBy) => {
      await database
        .prepare(
          'INSERT INTO opportunities (id, group_id, source, source_identifier, lot, funnel_column, share_mode, notice_link, property_record_link, is_in_latest_list, created_at, created_by, updated_at, updated_by, purchase_structure, exit_rule, is_held) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          opportunity.id,
          opportunity.groupId,
          opportunity.lot.source,
          opportunity.lot.sourceIdentifier,
          JSON.stringify(opportunity.lot),
          opportunity.funnelColumn,
          opportunity.shareMode,
          opportunity.noticeLink,
          opportunity.propertyRecordLink,
          opportunity.isInLatestList ? 1 : 0,
          opportunity.createdAt,
          createdBy,
          opportunity.updatedAt,
          createdBy,
          opportunity.purchaseStructure,
          opportunity.exitRule,
          opportunity.isHeld ? 1 : 0,
        )
        .run();
    },
    find: async (opportunityId) => {
      const row = await database
        .prepare('SELECT * FROM opportunities WHERE id = ?')
        .bind(opportunityId)
        .first();
      return row == null ? null : opportunityFrom(row);
    },
    findBySource: async (groupId, source, sourceIdentifier) => {
      const row = await database
        .prepare(
          'SELECT * FROM opportunities WHERE group_id = ? AND source = ? AND source_identifier = ?',
        )
        .bind(groupId, source, sourceIdentifier)
        .first();
      return row == null ? null : opportunityFrom(row);
    },
    forGroup: async (groupId) => {
      const { results } = await database
        .prepare('SELECT * FROM opportunities WHERE group_id = ? ORDER BY created_at, id')
        .bind(groupId)
        .all();
      return results.map((row) => opportunityFrom(row));
    },
    forSourceIdentifiers: async (groupId, sourceIdentifiers) => {
      const { results } = await database
        .prepare(
          'SELECT * FROM opportunities WHERE group_id = ? AND source_identifier IN (SELECT value FROM json_each(?)) ORDER BY created_at, id',
        )
        .bind(groupId, JSON.stringify(sourceIdentifiers))
        .all();
      return results.map((row) => opportunityFrom(row));
    },
    latestVersions: async (opportunityIds) => {
      const { results } = await database
        .prepare(
          'SELECT lot_versions.*, people.display_name FROM lot_versions JOIN people ON people.id = lot_versions.created_by WHERE lot_versions.id IN (SELECT MAX(id) FROM lot_versions WHERE opportunity_id IN (SELECT value FROM json_each(?)) GROUP BY opportunity_id)',
        )
        .bind(JSON.stringify(opportunityIds))
        .all();
      return new Map(results.map((row) => [textColumn(row, 'opportunity_id'), versionFrom(row)]));
    },
    moveCards: async (cards, stamp) => {
      const statements: PreparedStatement[] = [];
      for (const card of cards) {
        statements.push(
          database
            .prepare(
              'UPDATE opportunities SET funnel_column = ?, is_held = ?, updated_at = ?, updated_by = ? WHERE id = ?',
            )
            .bind(card.funnelColumn, card.isHeld ? 1 : 0, stamp.at, stamp.by, card.id),
          activityStatement(database, card.activity),
        );
      }
      if (statements.length === 0) {
        return;
      }
      await database.batch(statements);
    },
    saveRecordReading: async (opportunityId, reading, stamp) => {
      await database
        .prepare(
          'UPDATE opportunities SET record_reading = ?, updated_at = ?, updated_by = ? WHERE id = ?',
        )
        .bind(JSON.stringify(reading), stamp.at, stamp.by, opportunityId)
        .run();
    },
    settleCards: async (cards) => {
      const statements: PreparedStatement[] = [];
      for (const card of cards) {
        statements.push(
          database
            .prepare(
              'UPDATE opportunities SET funnel_column = ?, updated_at = ?, updated_by = NULL WHERE id = ?',
            )
            .bind(card.funnelColumn, card.updatedAt, card.id),
        );
        for (const activity of card.activities) {
          statements.push(activityStatement(database, activity));
        }
      }
      if (statements.length === 0) {
        return;
      }
      await database.batch(statements);
    },
    update: async (opportunity, stamp) => {
      await database
        .prepare(
          'UPDATE opportunities SET lot = ?, funnel_column = ?, share_mode = ?, notice_link = ?, property_record_link = ?, is_in_latest_list = ?, updated_at = ?, updated_by = ?, purchase_structure = ?, exit_rule = ?, is_held = ? WHERE id = ?',
        )
        .bind(
          JSON.stringify(opportunity.lot),
          opportunity.funnelColumn,
          opportunity.shareMode,
          opportunity.noticeLink,
          opportunity.propertyRecordLink,
          opportunity.isInLatestList ? 1 : 0,
          stamp.at,
          stamp.by,
          opportunity.purchaseStructure,
          opportunity.exitRule,
          opportunity.isHeld ? 1 : 0,
          opportunity.id,
        )
        .run();
    },
    versions: async (opportunityId) => {
      const { results } = await database
        .prepare(
          'SELECT lot_versions.*, people.display_name FROM lot_versions JOIN people ON people.id = lot_versions.created_by WHERE opportunity_id = ? ORDER BY lot_versions.id',
        )
        .bind(opportunityId)
        .all();
      return results.map((row) => versionFrom(row));
    },
    versionsForGroup: async (groupId) => {
      const { results } = await database
        .prepare(
          `SELECT lot_versions.*, people.display_name FROM lot_versions JOIN people ON people.id = lot_versions.created_by WHERE opportunity_id IN (${GROUP_OPPORTUNITIES}) ORDER BY lot_versions.id`,
        )
        .bind(groupId)
        .all();
      return groupedByOpportunity(results, (row) => versionFrom(row));
    },
  };
}

function opportunityFrom(row: Row): Opportunity {
  const archivedAt = nullableTextColumn(row, 'archived_at');
  const archivedBy = nullableTextColumn(row, 'archived_by');
  return {
    archive: archivedAt == null || archivedBy == null ? null : { archivedAt, archivedBy },
    createdAt: textColumn(row, 'created_at'),
    createdBy: textColumn(row, 'created_by'),
    exitRule: textColumn(row, 'exit_rule'),
    funnelColumn: enumMember(Object.values(FunnelColumn), textColumn(row, 'funnel_column')),
    groupId: textColumn(row, 'group_id'),
    id: textColumn(row, 'id'),
    isHeld: booleanColumn(row, 'is_held'),
    isInLatestList: booleanColumn(row, 'is_in_latest_list'),
    lot: lotFromJson(textColumn(row, 'lot')),
    noticeLink: textColumn(row, 'notice_link'),
    propertyRecordLink: textColumn(row, 'property_record_link'),
    purchaseStructure: nullableEnumColumn(
      Object.values(PurchaseStructure),
      row,
      'purchase_structure',
    ),
    recordReading: recordReadingFromJson(textColumn(row, 'record_reading')),
    shareMode: enumMember(Object.values(ShareMode), textColumn(row, 'share_mode')),
    updatedAt: textColumn(row, 'updated_at'),
  };
}

function versionFrom(row: Row): LotVersion {
  return {
    authorName: textColumn(row, 'display_name'),
    changedFields: parseTextArray(textColumn(row, 'changed_fields')).map((field) =>
      enumMember(Object.values(LotField), field),
    ),
    createdAt: textColumn(row, 'created_at'),
    createdBy: textColumn(row, 'created_by'),
    lot: lotFromJson(textColumn(row, 'lot')),
    origin: textColumn(row, 'origin'),
  };
}
