import type { BoundValue, Database, Row } from '#source/adapters/database/database';
import type {
  AuditStamp,
  ScenarioRepository,
  StoredCostLine,
  StoredInputs,
  StoredScenario,
} from '#source/application/ports';
import {
  booleanColumn,
  enumMember,
  GROUP_OPPORTUNITIES,
  groupedByOpportunity,
  integerColumn,
  nullableIntegerColumn,
  textColumn,
} from '#source/adapters/database/rows';
import { CostGroup, CostLineKind, CostTiming } from '#source/domain/cost-line';
import { EvidenceClass } from '#source/domain/evidence';

export function scenarioRepository(database: Database): ScenarioRepository {
  return {
    create: async (opportunityId, scenario, stamp) => {
      await database.batch([
        ...scenario.costLines.map((line, position) =>
          database
            .prepare(
              'INSERT INTO cost_lines (id, opportunity_id, position, cost_group, kind, label, amount_cents, rate_basis_points, timing, evidence_class, evidence_source, is_itemized, created_at, created_by, updated_at, updated_by) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM scenarios WHERE opportunity_id = ?)',
            )
            .bind(
              ...[
                [line.id, opportunityId, position],
                costLineFields(line),
                stampValues(stamp),
                [opportunityId],
              ].flat(),
            ),
        ),
        database
          .prepare(
            'INSERT INTO scenarios (opportunity_id, sale_price_cents, sale_price_evidence_class, sale_price_source, months_to_sale, planned_bid_cents, target_profit_cents, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (opportunity_id) DO NOTHING',
          )
          .bind(...scenarioValues(opportunityId, scenario, stamp)),
      ]);
    },
    find: async (opportunityId) => {
      const [row, lines] = await Promise.all([
        database
          .prepare('SELECT * FROM scenarios WHERE opportunity_id = ?')
          .bind(opportunityId)
          .first(),
        database
          .prepare(
            'SELECT * FROM cost_lines WHERE opportunity_id = ? AND is_deleted = 0 ORDER BY position',
          )
          .bind(opportunityId)
          .all(),
      ]);
      return row == null
        ? null
        : scenarioFrom(
            row,
            lines.results.map((line) => costLineFrom(line)),
          );
    },
    forGroup: async (groupId) => {
      const [scenarios, lines] = await Promise.all([
        database
          .prepare(`SELECT * FROM scenarios WHERE opportunity_id IN (${GROUP_OPPORTUNITIES})`)
          .bind(groupId)
          .all(),
        database
          .prepare(
            `SELECT * FROM cost_lines WHERE opportunity_id IN (${GROUP_OPPORTUNITIES}) AND is_deleted = 0 ORDER BY position`,
          )
          .bind(groupId)
          .all(),
      ]);
      const linesByOpportunity = groupedByOpportunity(lines.results, (row) => costLineFrom(row));
      const found = new Map<string, StoredScenario>();
      for (const row of scenarios.results) {
        const opportunityId = textColumn(row, 'opportunity_id');
        found.set(opportunityId, scenarioFrom(row, linesByOpportunity.get(opportunityId) ?? []));
      }
      return found;
    },
    removeCostLine: async (opportunityId, costLineId, stamp) => {
      await database
        .prepare(
          'UPDATE cost_lines SET is_deleted = 1, updated_at = ?, updated_by = ? WHERE id = ? AND opportunity_id = ? AND is_deleted = 0',
        )
        .bind(stamp.at, stamp.by, costLineId, opportunityId)
        .run();
    },
    saveCostLine: async (opportunityId, line, stamp) => {
      await database
        .prepare(
          'INSERT INTO cost_lines (id, opportunity_id, position, cost_group, kind, label, amount_cents, rate_basis_points, timing, evidence_class, evidence_source, is_itemized, created_at, created_by, updated_at, updated_by) SELECT ?, ?, COALESCE(MAX(position), -1) + 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? FROM cost_lines WHERE opportunity_id = ? ON CONFLICT (id) DO UPDATE SET cost_group = excluded.cost_group, kind = excluded.kind, label = excluded.label, amount_cents = excluded.amount_cents, rate_basis_points = excluded.rate_basis_points, timing = excluded.timing, evidence_class = excluded.evidence_class, evidence_source = excluded.evidence_source, is_itemized = excluded.is_itemized, updated_at = excluded.updated_at, updated_by = excluded.updated_by WHERE cost_lines.opportunity_id = excluded.opportunity_id AND cost_lines.is_deleted = 0',
        )
        .bind(
          ...[
            [line.id, opportunityId],
            costLineFields(line),
            stampValues(stamp),
            [opportunityId],
          ].flat(),
        )
        .run();
    },
    saveInputs: async (opportunityId, inputs, stamp) => {
      await database
        .prepare(
          'INSERT INTO scenarios (opportunity_id, sale_price_cents, sale_price_evidence_class, sale_price_source, months_to_sale, planned_bid_cents, target_profit_cents, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (opportunity_id) DO UPDATE SET sale_price_cents = excluded.sale_price_cents, sale_price_evidence_class = excluded.sale_price_evidence_class, sale_price_source = excluded.sale_price_source, months_to_sale = excluded.months_to_sale, planned_bid_cents = excluded.planned_bid_cents, target_profit_cents = excluded.target_profit_cents, updated_at = excluded.updated_at, updated_by = excluded.updated_by',
        )
        .bind(...scenarioValues(opportunityId, inputs, stamp))
        .run();
    },
  };
}

function costLineFields(line: StoredCostLine): readonly BoundValue[] {
  return [
    line.group,
    line.kind,
    line.label,
    line.amountInCents,
    line.rateInBasisPoints,
    line.timing,
    line.evidence.evidenceClass,
    line.evidence.source,
    line.isItemized ? 1 : 0,
  ];
}

function scenarioValues(
  opportunityId: string,
  inputs: StoredInputs,
  stamp: AuditStamp,
): readonly BoundValue[] {
  return [
    opportunityId,
    inputs.salePriceInCents,
    inputs.salePriceEvidence.evidenceClass,
    inputs.salePriceEvidence.source,
    inputs.monthsToSale,
    inputs.plannedBidInCents,
    inputs.targetProfitInCents,
    ...stampValues(stamp),
  ];
}

function stampValues(stamp: AuditStamp): readonly BoundValue[] {
  return [stamp.at, stamp.by, stamp.at, stamp.by];
}

function scenarioFrom(row: Row, costLines: readonly StoredCostLine[]): StoredScenario {
  return {
    costLines,
    monthsToSale: nullableIntegerColumn(row, 'months_to_sale'),
    plannedBidInCents: nullableIntegerColumn(row, 'planned_bid_cents'),
    salePriceEvidence: {
      evidenceClass: enumMember(
        Object.values(EvidenceClass),
        textColumn(row, 'sale_price_evidence_class'),
      ),
      source: textColumn(row, 'sale_price_source'),
    },
    salePriceInCents: nullableIntegerColumn(row, 'sale_price_cents'),
    targetProfitInCents: integerColumn(row, 'target_profit_cents'),
  };
}

function costLineFrom(row: Row): StoredCostLine {
  return {
    amountInCents: nullableIntegerColumn(row, 'amount_cents'),
    evidence: {
      evidenceClass: enumMember(Object.values(EvidenceClass), textColumn(row, 'evidence_class')),
      source: textColumn(row, 'evidence_source'),
    },
    group: enumMember(Object.values(CostGroup), textColumn(row, 'cost_group')),
    id: textColumn(row, 'id'),
    isItemized: booleanColumn(row, 'is_itemized'),
    kind: enumMember(Object.values(CostLineKind), textColumn(row, 'kind')),
    label: textColumn(row, 'label'),
    rateInBasisPoints: nullableIntegerColumn(row, 'rate_basis_points'),
    timing: enumMember(Object.values(CostTiming), textColumn(row, 'timing')),
  };
}
