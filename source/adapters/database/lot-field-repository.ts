import type { Database, Row } from '#source/adapters/database/database.ts';
import type { LotFieldRepository } from '#source/application/ports.ts';
import type { FieldVersion } from '#source/domain/lot-evidence.ts';
import type { LotFieldValue } from '#source/domain/lot.ts';
import {
  enumMember,
  GROUP_OPPORTUNITIES,
  groupedByOpportunity,
  textColumn,
} from '#source/adapters/database/rows.ts';
import { SaleType } from '#source/domain/diligence.ts';
import { EvidenceClass } from '#source/domain/evidence.ts';
import { LotField } from '#source/domain/lot.ts';

export function lotFieldRepository(database: Database): LotFieldRepository {
  return {
    add: async (opportunityId, record) => {
      await database
        .prepare(
          'INSERT INTO lot_field_records (opportunity_id, field, value, evidence_class, source, created_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          opportunityId,
          record.field,
          JSON.stringify(record.value),
          record.evidence.evidenceClass,
          record.evidence.source,
          record.createdAt,
          record.createdBy,
        )
        .run();
    },
    forGroup: async (groupId) => {
      const { results } = await database
        .prepare(
          `SELECT lot_field_records.*, people.display_name FROM lot_field_records JOIN people ON people.id = lot_field_records.created_by WHERE opportunity_id IN (${GROUP_OPPORTUNITIES}) ORDER BY lot_field_records.id`,
        )
        .bind(groupId)
        .all();
      return groupedByOpportunity(results, (row) => recordFrom(row));
    },
    forOpportunities: async (opportunityIds) => {
      const { results } = await database
        .prepare(
          'SELECT lot_field_records.*, people.display_name FROM lot_field_records JOIN people ON people.id = lot_field_records.created_by WHERE opportunity_id IN (SELECT value FROM json_each(?)) ORDER BY lot_field_records.id',
        )
        .bind(JSON.stringify(opportunityIds))
        .all();
      return groupedByOpportunity(results, (row) => recordFrom(row));
    },
    forOpportunity: async (opportunityId) => {
      const { results } = await database
        .prepare(
          'SELECT lot_field_records.*, people.display_name FROM lot_field_records JOIN people ON people.id = lot_field_records.created_by WHERE opportunity_id = ? ORDER BY lot_field_records.id',
        )
        .bind(opportunityId)
        .all();
      return results.map((row) => recordFrom(row));
    },
  };
}

function recordFrom(row: Row): FieldVersion {
  return {
    authorName: textColumn(row, 'display_name'),
    createdAt: textColumn(row, 'created_at'),
    evidence: {
      evidenceClass: enumMember(Object.values(EvidenceClass), textColumn(row, 'evidence_class')),
      source: textColumn(row, 'source'),
    },
    field: enumMember(Object.values(LotField), textColumn(row, 'field')),
    isFromList: false,
    value: valueFrom(textColumn(row, 'value')),
  };
}

function valueFrom(text: string): LotFieldValue {
  const parsed: unknown = JSON.parse(text);
  if (typeof parsed === 'number') {
    return parsed;
  }
  return typeof parsed === 'string' ? enumMember(Object.values(SaleType), parsed) : null;
}
