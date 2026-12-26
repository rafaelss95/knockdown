import type { Database, PreparedStatement, Row } from '#source/adapters/database/database';
import type { OpportunityRepository } from '#source/application/ports';
import type { LotVersion, Opportunity } from '#source/application/stored-records';
import type { PricedLot } from '#source/domain/neighborhood';
import { activityStatement } from '#source/adapters/database/activity-repository';
import { lotFromJson, recordReadingFromJson } from '#source/adapters/database/lot-json';
import {
  booleanColumn,
  enumColumn,
  enumMember,
  GROUP_OPPORTUNITIES,
  groupedBy,
  nullableEnumColumn,
  nullableIntegerColumn,
  nullableTextColumn,
  parseTextArray,
  textColumn,
} from '#source/adapters/database/rows';
import { FunnelColumn } from '#source/domain/funnel';
import { PurchaseStructure, ShareMode } from '#source/domain/group';
import { LotField, PropertyKind } from '#source/domain/lot';

const PRICED_LOTS =
  "SELECT json_extract(lot, '$.appraisalValueInCents') AS appraisal_value, json_extract(lot, '$.city') AS city, json_extract(lot, '$.kind') AS kind, COALESCE(json_extract(lot, '$.neighborhood'), json_extract(lot, '$.district')) AS neighborhood, json_extract(lot, '$.privateAreaInSquareDecimeters') AS private_area, json_extract(lot, '$.state') AS state, json_extract(lot, '$.totalAreaInSquareDecimeters') AS total_area FROM opportunities WHERE group_id = ?";

export function opportunityRepository(database: Database): OpportunityRepository {
  return {
    addVersion: addVersion(database),
    changeArchive: changeArchive(database),
    create: createOpportunity(database),
    find: findOpportunity(database),
    forGroup: opportunitiesOfGroup(database),
    forSourceIdentifiers: opportunitiesFromSource(database),
    identified: identifiedOpportunities(database),
    latestVersions: latestVersions(database),
    moveCards: moveCards(database),
    pricedLots: pricedLots(database),
    saveRecordReading: saveRecordReading(database),
    settleCards: settleCards(database),
    update: updateOpportunity(database),
    versions: versionsOfLot(database),
    versionsOfRecordedLots: versionsOfRecordedLots(database),
  };
}

function addVersion(database: Database): OpportunityRepository['addVersion'] {
  return async (opportunityId, version): Promise<void> => {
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
  };
}

function changeArchive(database: Database): OpportunityRepository['changeArchive'] {
  return async (change): Promise<void> => {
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
  };
}

function createOpportunity(database: Database): OpportunityRepository['create'] {
  return async (opportunity, createdBy): Promise<void> => {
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
  };
}

function findOpportunity(database: Database): OpportunityRepository['find'] {
  return async (opportunityId): Promise<Opportunity | null> => {
    const row = await database
      .prepare('SELECT * FROM opportunities WHERE id = ?')
      .bind(opportunityId)
      .first();
    return row == null ? null : opportunityFrom(row);
  };
}

function opportunitiesOfGroup(database: Database): OpportunityRepository['forGroup'] {
  return async (groupId): Promise<ReadonlyArray<Opportunity>> => {
    const { results } = await database
      .prepare('SELECT * FROM opportunities WHERE group_id = ? ORDER BY created_at, id')
      .bind(groupId)
      .all();
    return results.map((row) => opportunityFrom(row));
  };
}

function opportunitiesFromSource(
  database: Database,
): OpportunityRepository['forSourceIdentifiers'] {
  return async (groupId, sourceIdentifiers): Promise<ReadonlyArray<Opportunity>> => {
    const { results } = await database
      .prepare(
        'SELECT * FROM opportunities WHERE group_id = ? AND source_identifier IN (SELECT value FROM json_each(?)) ORDER BY created_at, id',
      )
      .bind(groupId, JSON.stringify(sourceIdentifiers))
      .all();
    return results.map((row) => opportunityFrom(row));
  };
}

function identifiedOpportunities(database: Database): OpportunityRepository['identified'] {
  return async (opportunityIds): Promise<ReadonlyArray<Opportunity>> => {
    const { results } = await database
      .prepare(
        'SELECT * FROM opportunities WHERE id IN (SELECT value FROM json_each(?)) ORDER BY id',
      )
      .bind(JSON.stringify(opportunityIds))
      .all();
    return results.map((row) => opportunityFrom(row));
  };
}

function latestVersions(database: Database): OpportunityRepository['latestVersions'] {
  return async (opportunityIds): Promise<ReadonlyMap<string, LotVersion>> => {
    const { results } = await database
      .prepare(
        'SELECT lot_versions.*, people.display_name FROM lot_versions JOIN people ON people.id = lot_versions.created_by WHERE lot_versions.id IN (SELECT MAX(id) FROM lot_versions WHERE opportunity_id IN (SELECT value FROM json_each(?)) GROUP BY opportunity_id)',
      )
      .bind(JSON.stringify(opportunityIds))
      .all();
    return new Map(results.map((row) => [textColumn(row, 'opportunity_id'), versionFrom(row)]));
  };
}

function moveCards(database: Database): OpportunityRepository['moveCards'] {
  return async (cards, stamp): Promise<void> => {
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
  };
}

function pricedLots(database: Database): OpportunityRepository['pricedLots'] {
  return async (groupId): Promise<ReadonlyArray<PricedLot>> => {
    const { results } = await database.prepare(PRICED_LOTS).bind(groupId).all();
    return results.map((row) => ({
      appraisalValueInCents: nullableIntegerColumn(row, 'appraisal_value'),
      city: nullableTextColumn(row, 'city'),
      kind: enumColumn(Object.values(PropertyKind), row, 'kind'),
      neighborhood: textColumn(row, 'neighborhood'),
      privateAreaInSquareDecimeters: nullableIntegerColumn(row, 'private_area'),
      state: textColumn(row, 'state'),
      totalAreaInSquareDecimeters: nullableIntegerColumn(row, 'total_area'),
    }));
  };
}

function saveRecordReading(database: Database): OpportunityRepository['saveRecordReading'] {
  return async (opportunityId, reading, stamp): Promise<void> => {
    await database
      .prepare(
        'UPDATE opportunities SET record_reading = ?, updated_at = ?, updated_by = ? WHERE id = ?',
      )
      .bind(JSON.stringify(reading), stamp.at, stamp.by, opportunityId)
      .run();
  };
}

function settleCards(database: Database): OpportunityRepository['settleCards'] {
  return async (cards): Promise<void> => {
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
  };
}

function updateOpportunity(database: Database): OpportunityRepository['update'] {
  return async (opportunity, stamp): Promise<void> => {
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
  };
}

function versionsOfLot(database: Database): OpportunityRepository['versions'] {
  return async (opportunityId): Promise<ReadonlyArray<LotVersion>> => {
    const { results } = await database
      .prepare(
        'SELECT lot_versions.*, people.display_name FROM lot_versions JOIN people ON people.id = lot_versions.created_by WHERE opportunity_id = ? ORDER BY lot_versions.id',
      )
      .bind(opportunityId)
      .all();
    return results.map((row) => versionFrom(row));
  };
}

function versionsOfRecordedLots(
  database: Database,
): OpportunityRepository['versionsOfRecordedLots'] {
  return async (groupId): Promise<ReadonlyMap<string, ReadonlyArray<LotVersion>>> => {
    const { results } = await database
      .prepare(
        `SELECT lot_versions.*, people.display_name FROM lot_versions JOIN people ON people.id = lot_versions.created_by WHERE opportunity_id IN (SELECT opportunity_id FROM lot_field_records WHERE opportunity_id IN (${GROUP_OPPORTUNITIES})) ORDER BY lot_versions.id`,
      )
      .bind(groupId)
      .all();
    return groupedBy(results, 'opportunity_id', (row) => versionFrom(row));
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
    funnelColumn: enumColumn(Object.values(FunnelColumn), row, 'funnel_column'),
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
    shareMode: enumColumn(Object.values(ShareMode), row, 'share_mode'),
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
