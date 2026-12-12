import type { Database, PreparedStatement, Row } from '#source/adapters/database/database';
import type { ScenarioRepository, StoredCostLine, StoredScenario } from '#source/application/ports';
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
    find: async (opportunityId) => {
      const row = await database
        .prepare('SELECT * FROM scenarios WHERE opportunity_id = ?')
        .bind(opportunityId)
        .first();
      if (row == null) {
        return null;
      }
      const { results } = await database
        .prepare(
          'SELECT * FROM cost_lines WHERE opportunity_id = ? AND is_deleted = 0 ORDER BY position',
        )
        .bind(opportunityId)
        .all();
      return scenarioFrom(
        row,
        results.map((line) => costLineFrom(line)),
      );
    },
    forGroup: async (groupId) => {
      const scenarios = await database
        .prepare(`SELECT * FROM scenarios WHERE opportunity_id IN (${GROUP_OPPORTUNITIES})`)
        .bind(groupId)
        .all();
      const lines = await database
        .prepare(
          `SELECT * FROM cost_lines WHERE opportunity_id IN (${GROUP_OPPORTUNITIES}) AND is_deleted = 0 ORDER BY position`,
        )
        .bind(groupId)
        .all();
      const linesByOpportunity = groupedByOpportunity(lines.results, (row) => costLineFrom(row));
      const found = new Map<string, StoredScenario>();
      for (const row of scenarios.results) {
        const opportunityId = textColumn(row, 'opportunity_id');
        found.set(opportunityId, scenarioFrom(row, linesByOpportunity.get(opportunityId) ?? []));
      }
      return found;
    },
    save: async (opportunityId, scenario, stamp) => {
      const statements: PreparedStatement[] = [
        database
          .prepare(
            'INSERT INTO scenarios (opportunity_id, sale_price_cents, sale_price_evidence_class, sale_price_source, months_to_sale, planned_bid_cents, target_profit_cents, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (opportunity_id) DO UPDATE SET sale_price_cents = excluded.sale_price_cents, sale_price_evidence_class = excluded.sale_price_evidence_class, sale_price_source = excluded.sale_price_source, months_to_sale = excluded.months_to_sale, planned_bid_cents = excluded.planned_bid_cents, target_profit_cents = excluded.target_profit_cents, updated_at = excluded.updated_at, updated_by = excluded.updated_by',
          )
          .bind(
            opportunityId,
            scenario.salePriceInCents,
            scenario.salePriceEvidence.evidenceClass,
            scenario.salePriceEvidence.source,
            scenario.monthsToSale,
            scenario.plannedBidInCents,
            scenario.targetProfitInCents,
            stamp.at,
            stamp.by,
            stamp.at,
            stamp.by,
          ),
        database
          .prepare(
            'UPDATE cost_lines SET is_deleted = 1, updated_at = ?, updated_by = ? WHERE opportunity_id = ? AND is_deleted = 0 AND id NOT IN (SELECT value FROM json_each(?))',
          )
          .bind(
            stamp.at,
            stamp.by,
            opportunityId,
            JSON.stringify(scenario.costLines.map((line) => line.id)),
          ),
      ];
      for (const [position, line] of scenario.costLines.entries()) {
        statements.push(
          database
            .prepare(
              'INSERT INTO cost_lines (id, opportunity_id, position, cost_group, kind, label, amount_cents, rate_basis_points, timing, evidence_class, evidence_source, is_itemized, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET position = excluded.position, cost_group = excluded.cost_group, kind = excluded.kind, label = excluded.label, amount_cents = excluded.amount_cents, rate_basis_points = excluded.rate_basis_points, timing = excluded.timing, evidence_class = excluded.evidence_class, evidence_source = excluded.evidence_source, is_itemized = excluded.is_itemized, is_deleted = 0, updated_at = excluded.updated_at, updated_by = excluded.updated_by WHERE cost_lines.opportunity_id = excluded.opportunity_id',
            )
            .bind(
              line.id,
              opportunityId,
              position,
              line.group,
              line.kind,
              line.label,
              line.amountInCents,
              line.rateInBasisPoints,
              line.timing,
              line.evidence.evidenceClass,
              line.evidence.source,
              line.isItemized ? 1 : 0,
              stamp.at,
              stamp.by,
              stamp.at,
              stamp.by,
            ),
        );
      }
      await database.batch(statements);
    },
  };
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
